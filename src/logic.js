import { GROUPS, has, laughs, minutesBetween, PAIR, swearsIn, winners } from './awards.js'

// Your time zone, used no matter what this computer is set to.
const ZONE = 'America/New_York'
export const NEW_YEAR = Date.parse('2027-01-01T00:00:00-05:00')

export function countdown(now) {
  const left = Math.max(0, Math.ceil((NEW_YEAR - now) / 1000))
  return {
    left,
    days: Math.floor(left / 86400),
    hours: Math.floor(left / 3600) % 24,
    minutes: Math.floor(left / 60) % 60,
    seconds: left % 60,
  }
}

// Telegram writes `date` in the exporting computer's zone, so prefer the absolute time.
const wall = new Intl.DateTimeFormat('sv-SE', { timeZone: ZONE, dateStyle: 'short', timeStyle: 'medium' })
const dateOf = (m) => (m.date_unixtime ? wall.format(m.date_unixtime * 1000).replace(' ', 'T') : m.date)

const LABELS = {
  video_message: 'Video message',
  voice_message: 'Voice message',
  video_file: 'Video',
  audio_file: 'Audio',
  animation: 'GIF',
  sticker: 'Sticker',
}

function labelOf(m) {
  if (m.photo) return 'Photo'
  if (m.media_type) return LABELS[m.media_type] ?? 'Media'
  if (m.file) return m.file_name ?? 'File'
  if (m.poll) return 'Poll'
  if (m.location_information) return 'Location'
  if (m.contact_information) return 'Contact'
  return ''
}

// Telegram stores formatted text as a mix of strings and {type, text} parts.
const plainText = (text) =>
  Array.isArray(text) ? text.map((p) => p.text ?? p).join('') : (text ?? '')

// Accepts both a single-chat export and a full-account export.
// `files` maps a path to a File, `base` is the folder result.json sits in.
export function readExport(data, base = '', files = new Map()) {
  const list = Array.isArray(data?.messages)
    ? [data]
    : [...(data?.chats?.list ?? []), ...(data?.left_chats?.list ?? [])]
  if (!list.length) throw new Error('No Telegram chats in this file')

  const myId = data.personal_information?.user_id
  return list
    .map((chat) => {
      const key = String(chat.id)
      const saved = chat.type === 'saved_messages'
      const oneToOne = chat.type === 'personal_chat' || chat.type === 'bot_chat'
      // A single group export doesn't say which member is you, so nothing is "mine" there.
      const isMine = (from) =>
        saved || (myId ? from === `user${myId}` : oneToOne && from !== `user${chat.id}`)
      return {
        key,
        isPerson: oneToOne,
        name: saved ? 'Saved Messages' : chat.name || 'Deleted account',
        messages: chat.messages
          .filter((m) => m.type === 'message')
          .map((m) => ({
            key: `${key}/${m.id}`,
            date: dateOf(m),
            from: m.from || 'Deleted account',
            mine: isMine(m.from_id),
            text: plainText(m.text),
            swears: swearsIn(plainText(m.text)),
            label: labelOf(m),
            isVideo: m.media_type === 'video_message',
            seconds: m.duration_seconds ?? 0,
            shape: m.photo && m.height / m.width, // above 1 is tall, below 1 is wide
            edited: Boolean(m.edited),
            reply: m.reply_to_message_id && `${key}/${m.reply_to_message_id}`,
            reactedBy: (m.reactions ?? []).flatMap((r) => r.recent ?? []).map((r) => r.from).filter(Boolean),
            video: m.media_type === 'video_message' ? files.get(base + m.file) : undefined,
          }))
          .filter((m) => /^202[56]-/.test(m.date)),
        // Only who changed the group's name or photo, never what it was changed to.
        changes: chat.messages
          .filter((m) => m.actor && /^edit_group_(title|photo)$/.test(m.action) && /^202[56]-/.test(dateOf(m)))
          .map((m) => [m.action, m.actor]),
      }
    })
    .filter((chat) => chat.messages.length)
    .sort((a, b) => b.messages.length - a.messages.length)
}

const EMOJI = /\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier}|\u200D\p{Extended_Pictographic})*/gu

// "Hello!", "hello" and "HELLO))" count as the same message.
export function phraseOf(text) {
  const phrase = text.trim().toLowerCase().replace(/\s+/g, ' ').replace(/[\s.,!?…()]+$/, '')
  return phrase.length <= 40 && /\p{L}/u.test(phrase) && !/https?:|www\./.test(phrase) ? phrase : ''
}

const TESTS = GROUPS.flatMap((g) => g.awards).filter((a) => a.test)
const RECORDS = GROUPS.flatMap((g) => g.awards).filter((a) => a.record)
const top = (counts) => Object.entries(counts).reduce((best, row) => (row[1] > (best?.[1] ?? 0) ? row : best), undefined)

// Two people can truthfully win an award: whoever did it most, and whoever did it in the biggest
// share of their own messages. Taking the one with fewer awards stops the busiest person winning all of them.
// Rows are [name, count], plus how many messages they sent when the share is what won.
function giveAwards(chats, people, total, skipped, fights) {
  const counts = Object.fromEntries(TESTS.map((a) => [a.title, {}]))
  const records = Object.fromEntries(RECORDS.map((a) => [a.record, {}]))
  const perDay = {}
  const photosPerDay = {}
  const add = (to, name, n = 1) => (to[name] = (to[name] ?? 0) + n)
  const best = (to, name, n) => (to[name] = Math.max(to[name] ?? 0, n))
  const regulars = Object.keys(people).filter((name) => people[name] >= total / 150)
  const answers = {}
  const rude = {}
  const words = {}
  for (const { messages, changes } of chats) {
    for (const [action, name] of changes) add(records[action], name)
    const authors = new Map(messages.map((m) => [m.key, m.from]))
    const photos = new Set(messages.filter((m) => m.label === 'Photo').map((m) => m.key))
    const last = {}
    let streak = []
    let two = { names: [], count: 0, block: 0 }
    for (const [i, m] of messages.entries()) {
      const before = messages[i - 1]
      const day = m.date.slice(0, 10)
      for (const a of TESTS) if (a.test(m, before, messages[i + 1])) add(counts[a.title], m.from)
      for (const name of m.reactedBy) {
        add(records.reacts, name)
        if (name !== m.from) add(records.fan, name + PAIR + m.from)
      }
      const author = authors.get(m.reply)
      if (author && author !== m.from) {
        add(records.mutual, [author, m.from].sort().join(PAIR))
        if (photos.has(m.reply)) add(records.photoReplies, author)
      }
      if (last[m.from]) best(records.gap, m.from, Math.floor(minutesBetween(last[m.from], m) / 1440))
      last[m.from] = m

      const wait = before ? minutesBetween(before, m) : Infinity
      if (before && before.from !== m.from) {
        if (wait < 10) (answers[m.from] ??= []).push(wait * 60)
        if (wait < 5 && laughs(m)) add(records.audience, m.from + PAIR + before.from)
      }
      // The longest stretch with only two people in it. `block` is how many in a row the last one sent.
      if (wait > 30) two = { names: [m.from], count: 1, block: 1 }
      else if (two.names.includes(m.from)) two = { names: two.names, count: two.count + 1, block: before.from === m.from ? two.block + 1 : 1 }
      else two = { names: [before.from, m.from], count: two.block + 1, block: 1 }
      if (two.names.length === 2 && two.count > 9) best(records.two, [...two.names].sort().join(PAIR), two.count)

      if (m.label === 'Voice message') add(records.podcast, m.from, m.seconds)
      if (m.label === 'Photo') add((photosPerDay[m.from] ??= {}), day)
      add((perDay[m.from] ??= {}), day)
      streak = [m.from, streak[0] === m.from ? streak[1] + 1 : 1]
      if (streak[1] > 2) best(records.streak, ...streak)
      best(records.longest, m.from, m.text.length)
      if (m.swears.length > 2) best(records.combo, m.from, m.swears.length)
      if (m.swears.length) {
        add(rude, m.from)
        for (const word of m.swears) (words[m.from] ??= new Set()).add(word)
      }
      const marks = m.text.match(/\?/g)?.length ?? 0
      if (marks > 2) best(records.marks, m.from, marks)
      for (const laugh of m.text.match(/[хxпвaаъh]{6,}/gi) ?? []) if (/[хxh]/i.test(laugh)) best(records.laugh, m.from, laugh.length)
    }
  }
  for (const [name, days] of Object.entries(perDay)) {
    records.days[name] = Object.keys(days).length
    records.day[name] = Math.max(...Object.values(days))
  }
  for (const [name, days] of Object.entries(photosPerDay)) records.photoDay[name] = Math.max(...Object.values(days))

  const medians = regulars.filter((name) => answers[name]?.length > 50).map((name) => [name, answers[name].sort((a, b) => a - b)[answers[name].length >> 1]])
  const [fastest] = medians.sort((a, b) => a[1] - b[1])
  if (fastest) records.fast = { [fastest[0]]: Math.round(fastest[1]) }
  records.gap = Object.fromEntries(regulars.filter((name) => records.gap[name] > 2).map((name) => [name, records.gap[name]]))

  for (const name of regulars) if (rude[name]) records.clean[name] = Math.round(people[name] / rude[name])
  for (const name in words) records.inventions[name] = words[name].size
  for (const { messages } of fights) for (const m of messages) add(records.war, m.from)

  const won = {}
  const awards = {}
  const give = (award, row) => {
    awards[award.title] = row
    for (const name of winners(award, row[0])) add(won, name)
  }
  for (const a of RECORDS) {
    const row = top(records[a.record])
    if (row && !skipped.has(a.title)) give(a, row)
  }
  for (const award of TESTS) {
    const { title } = award
    const most = top(counts[title])
    if (!most || skipped.has(title)) continue
    const name = top(Object.fromEntries(regulars.filter((n) => counts[title][n] > 4).map((n) => [n, counts[title][n] / people[n]])))?.[0]
    const share = name && (won[name] ?? 0) < (won[most[0]] ?? 0)
    give(award, share ? [name, counts[title][name], people[name]] : most)
  }
  return awards
}

// `picks` are hand-chosen quotes, jokes and moments that belong to one chat.
export function stats(chats, skipped = new Set(), picks) {
  const years = { 2025: 0, 2026: 0 }
  const days = {}
  const photoDays = {}
  const hours = {}
  const people = {}
  const emoji = {}
  const videoPeople = {}
  const videos = { count: 0, seconds: 0 }
  const phrases = {}
  const minutes = {}
  const dates = []
  let first, latest
  let letters = 0
  const swears = {}
  const sworeBy = {}
  const add = (counts, key) => (counts[key] = (counts[key] ?? 0) + 1)
  for (const { messages } of chats) {
    for (const m of messages) {
      add(years, m.date.slice(0, 4))
      add(days, m.date.slice(0, 10))
      add(hours, m.date.slice(11, 13))
      add(people, m.from)
      if (m.label === 'Photo') add(photoDays, m.date.slice(0, 10))
      if (m.isVideo) {
        videos.count++
        videos.seconds += m.seconds
        add(videoPeople, m.from)
      }
      for (const e of m.text.match(EMOJI) ?? []) add(emoji, e.replaceAll('\uFE0F', ''))
      const phrase = phraseOf(m.text)
      if (phrase && !m.swears.length && !skipped.has(phrase)) add(phrases, phrase)
      for (const word of m.swears) {
        add(swears, word)
        add((sworeBy[word] ??= {}), m.from)
      }
      letters += m.text.length
      add(minutes, m.date.slice(0, 16))
      dates.push(m.date)
      if (m.text) {
        if (!first || m.date < first.date) first = m
        if (!latest || m.date >= latest.date) latest = m
      }
    }
  }
  dates.sort()
  const silence = [0]
  for (let i = 1; i < dates.length; i++) {
    const hours = (Date.parse(`${dates[i]}Z`) - Date.parse(`${dates[i - 1]}Z`)) / 36e5
    if (hours > silence[0]) silence.splice(0, 2, hours, dates[i - 1])
  }
  const span = (Date.parse(dates.at(-1)?.slice(0, 10)) - Date.parse(dates[0]?.slice(0, 10))) / 864e5 + 1
  const total = years[2025] + years[2026]
  const picked = (picks && chats.find((c) => c.key === picks.chat)?.messages) ?? []
  const byKey = new Map(picked.map((m) => [m.key, m]))
  const keep = ([label]) => !skipped.has(label)
  const line = (id) => byKey.get(`${picks.chat}/${id}`)
  const number = (m) => Number(m.key.split('/')[1])
  const fights = (picked.length ? picks.fights : [])
    .filter((f) => !skipped.has(f.title))
    .map((f) => ({ ...f, messages: picked.filter((m) => number(m) >= f.from && number(m) <= f.to) }))
    .filter((f) => f.messages.length)
  const swearList = Object.entries(swears).sort((a, b) => b[1] - a[1])
  const ranked = (counts) => Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 5)
  return {
    years,
    total,
    day: ranked(days)[0],
    hour: ranked(hours)[0],
    people: ranked(people),
    videos: { ...videos, people: ranked(videoPeople) },
    emoji: ranked(emoji),
    phrases: ranked(phrases).filter(([, n]) => n > 1),
    awards: giveAwards(chats, people, total, skipped, fights),
    facts: { swears: swearList.reduce((sum, row) => sum + row[1], 0), letters, silence, minute: ranked(minutes)[0], quiet: span - Object.keys(days).length, photos: [Object.values(photoDays).reduce((sum, n) => sum + n, 0), ...(ranked(photoDays)[0] ?? [])] },
    // Rows are [word, count, who says it most, how often they said it].
    swears: swearList.filter(keep).slice(0, 10).map(([word, n]) => [word, n, ...top(sworeBy[word])]),
    once: swearList.filter((row) => row[1] === 1).length,
    rare: (picked.length ? picks.rare : []).filter((word) => swears[word] === 1 && !skipped.has(word)).map((word) => [word, top(sworeBy[word])[0]]),
    fights: fights.map(({ title, sides, lines, messages }) => ({
      title,
      sides,
      count: messages.length,
      minutes: Math.round(minutesBetween(messages[0], messages.at(-1))),
      lines: lines.map((l) => [line(l.id ?? l), l.length]).filter(([m]) => m).map(([m, length]) => [m.text.slice(0, length), m.from]),
    })),
    quotes: picked.length ? picks.quotes.map((id) => byKey.get(`${picks.chat}/${id}`)).filter(Boolean).map((m) => [m.text, m.from]).filter(keep) : [],
    jokes: picked.length ? picks.jokes.map(([joke, words]) => [joke, picked.filter(has(words)).length]).filter((row) => row[1] && keep(row)) : [],
    moments: picked.length ? picks.moments.filter((row) => !skipped.has(row[2])) : [],
    first,
    latest,
    chats: chats.map((c) => [c.name, c.messages.length, c.isPerson]).sort((a, b) => b[1] - a[1]).slice(0, 5),
  }
}

// Very short names like "А А" are nicknames, so they stay whole.
const firstName = (name) => (name.length < 4 ? name : name.split(/\s+/).find((word) => /\p{L}/u.test(word)) ?? name)
const shorten = ([name, ...rest]) => [firstName(name), ...rest]

// What the published site gets: totals, first names, emoji, common phrases and the hand-picked quotes. No other messages.
// Something sent only a few times could be an address or a password, so it stays out.
export function forSharing(s) {
  return {
    ...s,
    first: undefined,
    latest: undefined,
    phrases: s.phrases.filter(([, n]) => n >= 5),
    people: s.people.map(shorten),
    videos: { ...s.videos, people: s.videos.people.map(shorten) },
    awards: Object.fromEntries(Object.entries(s.awards).map(([award, row]) => [award, [row[0].split(PAIR).map(firstName).join(PAIR), ...row.slice(1)]])),
    quotes: s.quotes.map(([text, name]) => [text, firstName(name)]),
    swears: s.swears.map(([word, n, name, times]) => [word, n, firstName(name), times]),
    rare: s.rare.map(([word, name]) => [word, firstName(name)]),
    fights: s.fights.map((f) => ({ ...f, lines: f.lines.map(([text, name]) => [text, firstName(name)]) })),
    chats: s.chats.length > 1 ? s.chats.map((row) => (row[2] ? shorten(row.slice(0, 2)) : row.slice(0, 2))) : [],
  }
}
