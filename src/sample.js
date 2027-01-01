// Made-up chats in Telegram's export format, so the page can be seen without a real export.
const CHATS = [
  ['New Year crew', 'private_group', ['Aru', 'Timur', 'Dana', 'Me'], 2600],
  ['Dana', 'personal_chat', ['Dana', 'Me'], 1400],
  ['Football Sunday', 'private_group', ['Timur', 'Sam', 'Me'], 700],
]
const LINES = [
  'are you coming tonight?', 'haha 😂', 'ok', 'on my way', 'who is bringing the mandarins 🍊',
  'с новым годом 🎄', 'call me later', 'that was the best day', '😂😂', 'see you at 8', 'love this ❤️', 'wait what',
]

export function sampleExport() {
  const start = Date.UTC(2025, 0, 1)
  const list = CHATS.map(([name, type, people, count], c) => ({
    id: `sample${c}`,
    name,
    type,
    messages: Array.from({ length: count }, (_, i) => {
      const day = Math.floor(729 * Math.sqrt(i / count))
      const hour = [9, 13, 18, 21, 22, 22, 23][(i * 5) % 7]
      const from = people[(i * 7 + (i >> 3)) % people.length]
      const date = new Date(start + day * 864e5 + hour * 36e5 + (i % 60) * 6e4).toISOString().slice(0, 19)
      const photo = i % 23 === 5
      const video = i % 31 === 7 && !photo
      return {
        id: i, type: 'message', date, from, from_id: from === 'Me' ? 'user1' : `user-${from}`,
        text: photo || video ? '' : LINES[(i * 5 + (i >> 4)) % LINES.length], ...(photo && { photo: 'none' }),
        ...(video && { media_type: 'video_message', duration_seconds: 5 + (i % 50) }),
      }
    }).sort((a, b) => a.date.localeCompare(b.date)),
  }))
  return { personal_information: { user_id: 1 }, chats: { list } }
}
