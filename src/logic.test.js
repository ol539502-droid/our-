import assert from 'node:assert/strict'
import test from 'node:test'
import { GROUPS } from './awards.js'
import { countdown, forSharing, readExport, stats } from './logic.js'

test('countdown ends at midnight UTC-5 on any computer', () => {
  assert.deepEqual(countdown(Date.UTC(2027, 0, 1, 4, 59, 59)), { left: 1, days: 0, hours: 0, minutes: 0, seconds: 1 })
  assert.equal(countdown(Date.UTC(2027, 0, 1, 5)).left, 0)
  assert.equal(countdown(Date.UTC(2027, 5, 1)).left, 0)
  assert.equal(countdown(Date.UTC(2027, 0, 1, 0, 36)).hours, 4)
})

test('message times are shown in UTC-5', () => {
  const at = (ms) => ({ date_unixtime: String(ms / 1000) })
  const messages = [
    msg(1, '2024-12-31T22:00:00', at(Date.UTC(2025, 0, 1, 6))),
    msg(2, '2027-01-01T00:30:00', at(Date.UTC(2027, 0, 1, 4, 30))),
  ]
  const [c] = readExport({ ...chat, messages })
  assert.deepEqual(c.messages.map((m) => m.date), ['2025-01-01T01:00:00', '2026-12-31T23:30:00'])
})

const msg = (id, date, extra) => ({ id, type: 'message', date, from: 'Ann', from_id: 'user7', text: 'hi', ...extra })
const chat = {
  id: 7,
  name: 'Ann',
  type: 'personal_chat',
  messages: [
    msg(1, '2024-12-31T23:59:59'),
    msg(2, '2025-01-01T00:00:00', { text: ['see ', { type: 'link', text: 'x.com' }] }),
    msg(3, '2026-05-05T10:00:00', { from_id: 'user1', media_type: 'video_message', duration_seconds: 12, file: 'round/a.mp4', text: '' }),
    msg(4, '2026-05-05T11:00:00', { photo: '(File not included.)' }),
    { id: 5, type: 'service', date: '2026-05-05T12:00:00' },
  ],
}

test('single-chat export: years, text, sender, video', () => {
  const video = {}
  const [c] = readExport(chat, 'Export/', new Map([['Export/round/a.mp4', video]]))
  assert.equal(c.messages.length, 3)
  assert.equal(c.messages[0].text, 'see x.com')
  assert.deepEqual(c.messages.map((m) => m.mine), [false, true, false])
  assert.equal(c.messages[1].video, video)
  assert.equal(c.messages[2].label, 'Photo')
})

test('full export and stats', () => {
  const chats = readExport({ personal_information: { user_id: 1 }, chats: { list: [chat] } })
  assert.deepEqual(chats[0].messages.map((m) => m.mine), [false, true, false])
  const s = stats(chats)
  assert.deepEqual(s.years, { 2025: 1, 2026: 2 })
  assert.deepEqual(s.day, ['2026-05-05', 2])
  assert.deepEqual(s.videos, { count: 1, seconds: 12, people: [['Ann', 1]] })
  const lines = [msg(1, '2025-01-01T23:10:00', { text: '❤️ ok 🎄🎄 12' }), msg(2, '2025-01-01T23:50:00', { text: '❤ 🎄' })]
  const e = stats(readExport({ ...chat, messages: lines }))
  assert.deepEqual(e.emoji, [['🎄', 3], ['❤', 2]])
  assert.deepEqual(e.hour, ['23', 2])
})

test('repeated messages, awards, first and latest', () => {
  const ben = { from: 'Ben', from_id: 'user8' }
  const messages = [
    msg(1, '2026-01-01T02:00:00', { text: 'Hello!', ...ben }),
    msg(2, '2026-01-01T09:00:00', { text: 'hello' }),
    msg(3, '2026-01-01T09:01:00', { text: 'HELLO))', ...ben }),
    msg(4, '2026-01-01T09:02:00', { text: 'ok' }),
    msg(5, '2026-01-02T08:00:00', { text: 'ok' }),
    msg(6, '2026-01-02T08:01:00', { text: '', photo: 'x', ...ben }),
    msg(7, '2026-01-02T08:02:00', { text: ')))' }),
  ]
  const chats = readExport({ ...chat, messages })
  const s = stats(chats)
  assert.deepEqual(s.phrases, [['hello', 3], ['ok', 2]])
  assert.deepEqual(stats(chats, new Set(['hello'])).phrases, [['ok', 2]])
  assert.deepEqual(s.awards['Never sleeps'], ['Ben', 1])
  assert.deepEqual(s.awards['Camera always out'], ['Ben', 1])
  assert.deepEqual(s.awards['Wrote a whole novel'], ['Ben', 7])
  assert.equal(s.first.key, '7/1')
  assert.equal(s.latest.key, '7/7')
})

test('the shared file has no messages or surnames', () => {
  const full = { from: 'Ann Secretname' }
  const messages = [
    msg(1, '2026-01-01T09:00:00', { ...full, text: 'my private story' }),
    msg(2, '2026-01-02T09:00:00', { ...full, text: 'ok' }),
    msg(3, '2026-01-03T09:00:00', { ...full, text: 'ok', media_type: 'video_message', file: 'round/a.mp4' }),
    msg(4, '2026-01-04T09:00:00', { ...full, text: 'ok' }),
  ]
  const chats = [1, 2].flatMap((id) => readExport({ ...chat, id, name: 'Ann Secretname', messages }))
  const file = JSON.stringify(forSharing(stats(chats)))
  assert.ok(!/private|Secretname|mp4/.test(file), file)
  assert.deepEqual(JSON.parse(file).phrases, [['ok', 6]])
  assert.deepEqual(JSON.parse(file).people, [['Ann', 8]])
  assert.deepEqual(JSON.parse(file).chats, [['Ann', 4], ['Ann', 4]])
})

test('awards spread out, and each winner really is first', () => {
  const ben = { from: 'Ben', from_id: 'user8' }
  let id = 0
  const say = (n, text, extra) => Array.from({ length: n }, () => msg(++id, '2026-03-01T12:00:00', { text, ...extra }))
  // Ann asks the most questions, but Ben asks in half of his messages.
  const messages = [...say(10, 'why?'), ...say(90, 'hm'), ...say(5, 'why?', ben), ...say(5, 'hm', ben)]
  const s = stats(readExport({ ...chat, messages }))
  assert.deepEqual(s.awards['Group chat of one'], ['Ann', 100])
  assert.deepEqual(s.awards['Needs answers now'], ['Ben', 5, 10])
  assert.equal(s.awards['Sticker machine'], undefined)
  assert.equal(stats(readExport({ ...chat, messages }), new Set(['Needs answers now'])).awards['Needs answers now'], undefined)
})

test('whole words only, and swears stay out of the common messages', () => {
  const messages = ['корабля', 'плохую учёбу', 'хлеб', 'маки', 'бля', 'бля', 'мак'].map((text, i) => msg(i, `2026-03-0${i + 1}T12:00:00`, { text }))
  const s = stats(readExport({ ...chat, messages }))
  assert.equal(s.facts.swears, 2)
  assert.deepEqual(s.phrases, [])
  assert.deepEqual(s.awards['Always hungry'], ['Ann', 1])
  assert.deepEqual(s.facts.silence, [24, '2026-03-01T12:00:00'])
  assert.equal(s.facts.quiet, 0)
})

test('only hand-picked quotes from the right chat are shared', () => {
  const messages = [msg(1, '2026-01-01T09:00:00', { from: 'Ann Secretname', text: 'funny line' }), msg(2, '2026-01-01T09:01:00', { text: 'private line' }),
    msg(3, '2026-01-01T10:00:00', { from: 'Ann Secretname', text: 'бля хуйилион' }), msg(4, '2026-01-01T10:05:00', { text: 'private, бля' }), msg(5, '2026-01-01T10:30:00', { text: 'no' })]
  const picks = { chat: '7', quotes: [1, 99], jokes: [['line', 'line'], ['none', 'none']], moments: [['2026-01-01', '❄️', 'Snow', 'It snowed.']], rare: ['хуйилион', 'бля'], fights: [{ title: 'Snow?', sides: ['Yes', 'No'], from: 3, to: 5, lines: [3, 5] }] }
  const s = forSharing(stats(readExport({ ...chat, messages }), new Set(), picks))
  assert.deepEqual(s.quotes, [['funny line', 'Ann']])
  assert.deepEqual(s.jokes, [['line', 2]])
  assert.equal(s.moments.length, 1)
  assert.deepEqual(s.swears, [['бля', 2, 'Ann', 1], ['хуйилион', 1, 'Ann', 1]])
  assert.deepEqual(s.rare, [['хуйилион', 'Ann']])
  assert.deepEqual(s.fights, [{ title: 'Snow?', sides: ['Yes', 'No'], count: 3, minutes: 30, lines: [['бля хуйилион', 'Ann'], ['no', 'Ann']] }])
  assert.ok(!/private|Secretname/.test(JSON.stringify(s)))
  const other = stats(readExport({ ...chat, id: 8, messages }), new Set(), picks)
  assert.deepEqual([other.quotes, other.jokes, other.moments, other.rare, other.fights], [[], [], [], [], []])
})

test('at least 50 awards, no two with the same title', () => {
  const titles = GROUPS.flatMap((g) => g.awards).map((a) => a.title)
  assert.ok(titles.length >= 50)
  assert.equal(new Set(titles).size, titles.length)
})

test('awards for two people, silences and group changes', () => {
  const at = (id, time, name, extra) => msg(id, `2026-03-${time}`, { from: `${name} Secretname`, from_id: name, text: 'hm', ...extra })
  const back = Array.from({ length: 12 }, (_, i) => at(i + 1, `01T12:00:${10 + i}`, i % 2 ? 'Ben' : 'Ann', i ? { reply_to_message_id: i } : {}))
  const messages = [
    ...back,
    at(20, '01T12:00:30', 'Cat', { text: 'хахаха', reactions: [{ count: 1, emoji: '❤', recent: [{ from: 'Ann Secretname' }] }] }),
    at(21, '01T12:00:31', 'Cat'),
    at(22, '09T12:00:00', 'Ann'),
    { id: 23, type: 'service', date: '2026-03-09T12:01:00', actor: 'Ben Secretname', action: 'edit_group_title', title: 'rude name' },
  ]
  const s = forSharing(stats(readExport({ ...chat, messages })))
  assert.deepEqual(s.awards.Inseparable, ['Ann\nBen', 11])
  assert.deepEqual(s.awards['Take it to private chat'], ['Ann\nBen', 12])
  assert.deepEqual(s.awards['Biggest fan'], ['Ann\nCat', 1])
  assert.deepEqual(s.awards['Best audience'], ['Cat\nBen', 1])
  assert.deepEqual(s.awards['Killed the chat'], ['Cat', 1])
  assert.deepEqual(s.awards['Breaks the silence'], ['Ann', 1])
  assert.deepEqual(s.awards['Ghosted everyone'], ['Ann', 7])
  assert.deepEqual(s.awards['Renamed the group again'], ['Ben', 1])
  assert.ok(!/rude|Secretname/.test(JSON.stringify(s)))
})

test('photo awards use the shape, time, replies and reactions', () => {
  const photo = (id, time, name, extra) => msg(id, `2026-03-${time}`, { from: name, from_id: name, text: '', photo: '(File not included.)', width: 1000, height: 1000, ...extra })
  const messages = [
    photo(1, '01T12:00:00', 'Ann', { height: 2000 }),
    photo(2, '01T12:01:00', 'Ann', { height: 500, text: 'the sea' }),
    photo(3, '02T02:00:00', 'Ben', { reply_to_message_id: 1, reactions: [{ count: 1, emoji: '❤', recent: [{ from: 'Ann' }] }] }),
    msg(4, '2026-03-02T12:00:00', { from: 'Cat', reply_to_message_id: 3 }),
    msg(5, '2026-03-02T12:01:00', { from: 'Ann', reply_to_message_id: 3 }),
  ]
  const { awards, facts } = stats(readExport({ ...chat, messages }))
  const row = (title) => awards[title]
  assert.deepEqual(row('Screenshots everything'), ['Ann', 1])
  assert.deepEqual(row('Turns the phone sideways'), ['Ann', 1])
  assert.deepEqual(row('Has to explain the photo'), ['Ann', 1])
  assert.deepEqual(row('Dumps the whole gallery'), ['Ann', 2])
  assert.deepEqual(row('Takes photos at 3 AM'), ['Ben', 1])
  assert.deepEqual(row('Answers with a picture'), ['Ben', 1])
  assert.deepEqual(row('Photos people love'), ['Ben', 1])
  assert.deepEqual(row('Post a photo, start a debate'), ['Ben', 2])
  assert.deepEqual(facts.photos, [3, '2026-03-01', 2])
})

test('rejects other JSON', () => assert.throws(() => readExport({ hello: 1 })))
