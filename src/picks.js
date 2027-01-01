// Hand-picked for one chat. Used only on this computer: the published site gets the result in wrapped.json.
export const PICKS = {
  chat: '2378287214',
  // The only messages that are ever published word for word.
  quotes: [42914, 68167, 69130, 76132, 79643, 57061],
  jokes: [
    ['имба', 'имб\\p{L}*'], ['кто где', 'кто где'], ['го в зал', '(?:го|кто|завтра|сегодня)(?: завтра| сегодня)? в зал'],
    ['го в кс', 'в кс'], ['коч', 'коч'], ['67', '67'], ['факторио', 'факторио'], ['сотка', 'сотк\\p{L}*'],
    ['спрошен', 'спрошен\\p{L}*'], ['воздухан', 'воздухан\\p{L}*'], ['бурмалда', 'бурмалд\\p{L}*'],
    ['без суеты', 'без суеты'], ['курымдык', 'курымдык\\p{L}*'], ['алмазно', 'алмазно'],
  ],
  // Swear words somebody invented. Each was written exactly once all year.
  rare: ['хуйилион', 'бляздец', 'ебобошка', 'хуезвуки', 'говнолизм', 'пиздадарье', 'хуетень', 'ебанцово', 'пиздаболка'],
  // Real arguments: the first and last message, and the lines worth replaying.
  fights: [
    { title: 'Chess or osu!?', sides: ['♟️ Chess', '🎯 osu!'], from: 75936, to: 76402, lines: [75936, 75957, 75962, 76005, 76008, 76013, 76104, 76142, 76146, 76213, 76216, 76224, { id: 76402, length: 87 }] },
    { title: 'Is GTA 6 trash?', sides: ['🗑️ Trash', '🔥 Masterpiece'], from: 79662, to: 79816, lines: [79670, 79675, 79687, 79722, 79746, 79755, 79774, 79797, 79799] },
    { title: 'Mouse or headphones?', sides: ['🖱️ Mouse', '🎧 Headphones'], from: 45914, to: 46122, lines: [45914, 45915, 45921, 45987, 45989, 45991, 46026, 46028, 46029, 46034, 46072, 46122] },
  ],
  moments: [
    ['2026-01-25', '❄️', 'The snowstorm', 'Two blocks out, then straight back home.'],
    ['2026-07-22', '🎢', 'Six Flags', 'The trip that actually happened.'],
    ['2026-10-03', '♟️', 'Chess or osu!?', 'Over 250 messages about which one is harder.'],
    ['2026-11-30', '💪', '100 kg', 'The bench press finally went up.'],
  ],
}
