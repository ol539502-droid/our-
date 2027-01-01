// \b doesn't know Cyrillic, and older iPhones can't read lookbehind, so the character before is matched instead.
export const has = (words) => {
  const re = new RegExp(`(?:^|[^\\p{L}\\p{N}])(?:${words})(?![\\p{L}\\p{N}])`, 'iu')
  return (m) => re.test(m.text)
}
const photo = (test) => (m, before, after) => m.label === 'Photo' && test(m, before, after)
const only = (words) => {
  const re = new RegExp(`^(?:${words})[.! ]*$`, 'iu')
  return (m) => re.test(m.text.trim())
}

// Whole words only, so "рубля" and "учёба" are safe, and eBay ("ебей") is not a swear word. Slurs are left out on purpose.
const SWEAR = /^(?!ебе[йяю]$)(?:бля\p{L}*|сук(?:а+|и|у|е|ой)|муда\p{L}*|(?:на|по|ни|до|о|а)?ху[йиеёяю]\p{L}*|хули|(?:на|за|вы|у|до|по|при|подъ|съ|отъ?|про|пере|разъ|объ|въ|долбо)?[её]б\p{L}*|\p{L}*пизд\p{L}*|гандон\p{L}*|говн\p{L}*|жоп\p{L}*|залуп\p{L}*|(?:на|по)?хер|хера|нахера|fuck\p{L}*|shit|wtf)$/iu
export const swearsIn = (text) => (text.toLowerCase().match(/\p{L}+/gu) ?? []).filter((word) => SWEAR.test(word))

const isCaps = ({ text }) => (text.match(/\p{L}/gu)?.length ?? 0) >= 4 && text === text.toUpperCase()

export const laughs = (m) => /(?:[хxh][аaвп]){2}/i.test(m.text)
export const minutesBetween = (a, b) => (Date.parse(`${b.date}Z`) - Date.parse(`${a.date}Z`)) / 6e4
const quiet = (a, b) => Boolean(a && b) && minutesBetween(a, b) > 180
const isEnglish = ({ text }) => {
  const letters = text.match(/\p{L}/gu) ?? []
  return letters.length > 3 && !/https?:|www\.|@/.test(text) && letters.filter((c) => c < '\u0250').length / letters.length > 0.8
}

// Awards for two people keep both names in one string. With an arrow, only the first one won it.
export const PAIR = '\n'
export const winners = ({ pair }, names) => names.split(PAIR).slice(0, pair === ' → ' ? 1 : 2)

// `test` picks the messages that count, and also gets the messages before and after.
// `record` names a one-off result worked out in stats(). `pair` is what goes between two winners.
// Titles double as keys in the published file, so keep them unique.
// Groups are in the order their slides appear in Story.jsx.
export const GROUPS = [
  {
    title: 'Swearing Olympics',
    look: 'swears',
    awards: [
      { emoji: '🤬', title: 'Potty mouth', what: 'messages with a swear word', test: (m) => m.swears.length > 0 },
      { emoji: '🧨', title: 'Biggest swear combo', what: 'swear words in one message', record: 'combo' },
      { emoji: '🧪', title: 'Mad scientist of swearing', what: 'different swear words used', record: 'inventions' },
      { emoji: '🧳', title: 'Travel agent', what: 'times telling someone exactly where to go', test: (m) => /(?:иди|идите|пош[её]л|пошла|пошли|катись)(?: ты)? (?:нах|на ху|в жоп|в пизд)/i.test(m.text) },
      { emoji: '🩺', title: 'Free diagnosis', what: 'times calling someone an idiot', test: has('долбо\\p{L}*|еблан\\p{L}*|дебил\\p{L}*|ебанут\\p{L}*|тупой|тупорыл\\p{L}*|идиот\\p{L}*|клоун\\p{L}*|лох') },
      { emoji: '😇', title: 'Cleanest mouth', what: 'messages for every swear. The bar was low.', record: 'clean' },
    ],
  },
  {
    title: 'Professional arguers',
    look: 'fights',
    awards: [
      { emoji: '⚔️', title: 'War veteran', what: 'messages in the famous arguments', record: 'war' },
      { emoji: '🗑️', title: 'Calls everything bullshit', what: 'times “хуйня”, “бред” or “говно”', test: has('хуйн\\p{L}*|бред|чушь|говно|говна|пиздишь|пиздит') },
      { emoji: '🤓', title: 'Well, actually…', what: 'times “технически”, “буквально” or “по факту”', test: has('вообще-то|на самом деле|технически|буквально|факт|по факту|по фактам') },
      { emoji: '🙅', title: 'No. Just no.', what: 'messages that just say “нет”', test: only('нет|не|неа|нее+') },
      { emoji: '🧠', title: 'Use your brain!', what: 'times telling people to think', test: has('подумай|думай|пойми|ты же понимаешь|мозг\\p{L}*') },
      { emoji: '🏳️', title: 'Fine, whatever', what: 'times “ладно”, “забей” or “похуй”', test: has('ладно|забей|лан|похуй') },
    ],
  },
  {
    title: 'World records',
    look: 'records',
    awards: [
      { emoji: '🤣', title: 'Longest laugh', what: 'letters in one laugh', record: 'laugh' },
      { emoji: '📜', title: 'Wrote a whole novel', what: 'characters in one message', record: 'longest' },
      { emoji: '🗣️', title: 'Group chat of one', what: 'messages in a row', record: 'streak' },
      { emoji: '⌨️', title: 'Keyboard on fire', what: 'messages in one day', record: 'day' },
      { emoji: '🪑', title: 'Never left the chat', what: 'days with a message', record: 'days' },
      { emoji: '⁉️', title: 'Really wanted to know', what: 'question marks in one message', record: 'marks' },
    ],
  },
  {
    title: 'Running the chat',
    look: 'run',
    awards: [
      { emoji: '🗳️', title: 'Makes a poll for everything', what: 'polls', test: (m) => m.label === 'Poll' },
      { emoji: '🏷️', title: 'Renamed the group again', what: 'new group names', record: 'edit_group_title' },
      { emoji: '🖼️', title: 'Changed the photo again', what: 'new group photos', record: 'edit_group_photo' },
      { emoji: '⏰', title: 'Breaks the silence', what: 'times writing first after 3 quiet hours', test: (m, before) => quiet(before, m) },
      { emoji: '🪦', title: 'Killed the chat', what: 'times nobody wrote for 3 hours after', test: (m, before, after) => quiet(m, after) },
      { emoji: '👻', title: 'Ghosted everyone', what: 'days of silence, then came back', record: 'gap' },
    ],
  },
  {
    title: 'Friends forever',
    look: 'friends',
    awards: [
      { emoji: '🧲', title: 'Inseparable', what: 'replies to each other', record: 'mutual', pair: ' + ' },
      { emoji: '🏓', title: 'Take it to private chat', what: 'messages with nobody else getting a word in', record: 'two', pair: ' + ' },
      { emoji: '🤩', title: 'Biggest fan', what: 'reactions to one person', record: 'fan', pair: ' → ' },
      { emoji: '🎭', title: 'Best audience', what: 'laughs right after their messages', record: 'audience', pair: ' → ' },
      { emoji: '⚡', title: 'Fastest thumbs', what: 'seconds to answer, usually', record: 'fast' },
      { emoji: '🔔', title: 'Pings everyone', what: 'messages with an @', test: (m) => /(?:^|\s)@\w/.test(m.text) },
    ],
  },
  {
    title: 'How you talk',
    look: 'talk',
    awards: [
      { emoji: '🤙', title: 'Bro this, bro that', what: 'times “брат”, “бро” or “чувак”', test: has('бро|брат|братан\\p{L}*|братишк\\p{L}*|чувак\\p{L}*') },
      { emoji: '😂', title: 'Laughs at everything', what: 'laughs', test: laughs },
      { emoji: '📢', title: 'Caps lock is broken', what: 'messages IN ALL CAPS', test: isCaps },
      { emoji: '❓', title: 'Needs answers now', what: 'questions', test: (m) => m.text.includes('?') },
      { emoji: '🎩', title: 'The polite one', what: 'thank yous', test: has('спасибо|пасиб\\p{L}*|спс') },
      { emoji: '🤏', title: 'Too busy to type', what: 'messages that just say “да” or “ок”', test: only('да|ага|ок|окей|угу') },
    ],
  },
  {
    title: 'Words on repeat',
    look: 'words',
    awards: [
      { emoji: '🔥', title: 'Everything is имба', what: 'times “имба”', test: has('имб\\p{L}*') },
      { emoji: '🤷', title: 'Professor of “хз”', what: 'times “хз”', test: has('хз') },
      { emoji: '🤲', title: 'Still says 67', what: 'times “67”', test: has('67') },
      { emoji: '🧾', title: '“Короче…” and then an essay', what: 'times “короче”', test: has('короче') },
      { emoji: '🙄', title: 'Did anybody ask?', what: 'times “спрошен”', test: has('спрошен\\p{L}*') },
      { emoji: '🤞', title: 'I swear, bro', what: 'times swearing it’s true', test: has('клянусь|клянись|отвечаю') },
    ],
  },
  {
    title: 'Making plans',
    look: 'plans',
    awards: [
      { emoji: '📍', title: 'Where is everybody?', what: 'times asking “кто где”', test: has('кто где') },
      { emoji: '🏃', title: 'On my way (still in bed)', what: 'times “on the way”', test: has('выхожу|скоро буду|щас буду|иду|еду') },
      { emoji: '🏋️', title: 'Lives at the gym', what: 'messages about going to the gym', test: has('в зал') },
      { emoji: '🗓️', title: 'Tomorrow, I promise', what: 'messages with “завтра”', test: has('завтра') },
      { emoji: '🛋️', title: 'Too lazy today', what: 'times too lazy', test: has('лень|впадлу|влом') },
      { emoji: '🍔', title: 'Always hungry', what: 'messages about food', test: has('кушать|кушаю|покуша\\p{L}*|поесть|поем|шаурм\\p{L}*|бургер\\p{L}*|пицц\\p{L}*|суши|еда|голод\\p{L}*|мак|в маке') },
    ],
  },
  {
    title: 'What you send',
    look: 'sends',
    awards: [
      { emoji: '🦆', title: 'Sticker machine', what: 'stickers', test: (m) => m.label === 'Sticker' },
      { emoji: '🎞️', title: 'GIF dealer', what: 'GIFs', test: (m) => m.label === 'GIF' },
      { emoji: '🎬', title: 'Main character', what: 'video messages', test: (m) => m.isVideo },
      { emoji: '📸', title: 'Camera always out', what: 'photos', test: (m) => m.label === 'Photo' },
      { emoji: '🎙️', title: 'Runs a podcast', what: 'seconds of voice messages', record: 'podcast' },
      { emoji: '✏️', title: 'Typo? What typo?', what: 'edited messages', test: (m) => m.edited },
    ],
  },
  {
    title: 'Chat habits',
    look: 'habits',
    awards: [
      { emoji: '🌙', title: 'Never sleeps', what: 'messages between midnight and 5', test: (m) => m.date.slice(11, 13) < '05' },
      { emoji: '🌅', title: 'Up before the sun', what: 'messages between 5 and 8 AM', test: (m) => /^0[567]/.test(m.date.slice(11, 13)) },
      { emoji: '↩️', title: 'Replies to everything', what: 'replies', test: (m) => m.reply },
      { emoji: '💞', title: 'Reacts to everything', what: 'reactions given', record: 'reacts' },
      { emoji: '⭐', title: 'Crowd favourite', what: 'messages that got a reaction', test: (m) => m.reactedBy.length > 0 },
      { emoji: '😴', title: 'Should be asleep by now', what: 'messages about sleep', test: has('спать|сплю|уснул|проспал|спал') },
    ],
  },
  {
    title: 'Hobbies',
    look: 'hobbies',
    awards: [
      { emoji: '♟️', title: 'Chess brain', what: 'messages about chess', test: has('шахмат\\p{L}*') },
      { emoji: '⚽', title: 'Football expert', what: 'messages about football', test: has('футбол\\p{L}*|матч\\p{L}*|месси|роналд\\p{L}*') },
      { emoji: '🎮', title: 'One more game', what: 'messages about playing', test: has('играть|играем|поиграть|поиграем|катк\\p{L}*|дот[ауе]|роблокс\\p{L}*|майн\\p{L}*|осу') },
      { emoji: '🖥️', title: 'Tech support', what: 'messages about computers', test: has('комп|компа|компе|компьютер\\p{L}*|пк|ноут\\p{L}*|видеокарт\\p{L}*|винда') },
      { emoji: '🤖', title: 'Ask ChatGPT', what: 'messages about AI', test: has('гпт|чатгпт|чат чпт|chatgpt|gpt|джемини|ии') },
      { emoji: '📲', title: 'You have to see this', what: 'links', test: (m) => /https?:\/\/|www\./.test(m.text) },
    ],
  },
  {
    title: 'Your style',
    look: 'style',
    awards: [
      { emoji: '☝️', title: 'One word is enough', what: 'one-word messages', test: (m) => /^[\p{L}-]+[.!?)]*$/u.test(m.text.trim()) },
      { emoji: '🗽', title: 'Speaks English today', what: 'messages in English letters', test: isEnglish },
      { emoji: '😎', title: 'Talks in emoji', what: 'messages with emoji', test: (m) => /\p{Extended_Pictographic}/u.test(m.text) },
      { emoji: '🥺', title: 'Pretty please', what: 'times “пожалуйста”', test: has('пожалуйста|плиз|пж|пжлст|плз') },
      { emoji: '🐟', title: 'Goldfish memory', what: 'times “забыл”', test: has('забыл\\p{L}*') },
      { emoji: '🎱', title: 'Definitely maybe', what: 'messages with “может” or “наверное”', test: has('может|может быть|наверное|наверн|возможно') },
    ],
  },
  {
    title: 'Photo album',
    look: 'album',
    awards: [
      { emoji: '📱', title: 'Screenshots everything', what: 'screen-shaped photos', test: photo((m) => m.shape > 1.7) },
      { emoji: '🗂️', title: 'Dumps the whole gallery', what: 'photos in one day', record: 'photoDay' },
      { emoji: '🖼️', title: 'Answers with a picture', what: 'photos sent as a reply', test: photo((m) => m.reply) },
      { emoji: '😍', title: 'Photos people love', what: 'photos that got a reaction', test: photo((m) => m.reactedBy.length > 0) },
      { emoji: '💬', title: 'Post a photo, start a debate', what: 'replies to their photos', record: 'photoReplies' },
      { emoji: '🌃', title: 'Takes photos at 3 AM', what: 'photos between midnight and 5', test: photo((m) => m.date.slice(11, 13) < '05') },
      { emoji: '🌄', title: 'Turns the phone sideways', what: 'wide photos', test: photo((m) => m.shape < 1) },
      { emoji: '📝', title: 'Has to explain the photo', what: 'photos with a caption', test: photo((m) => m.text) },
    ],
  },
  {
    title: 'Real life',
    look: 'life',
    awards: [
      { emoji: '🎒', title: 'Still doing homework', what: 'messages about school', test: has('школ\\p{L}*|урок\\p{L}*|домашк\\p{L}*|экзамен\\p{L}*|учител\\p{L}*') },
      { emoji: '💸', title: 'It’s always about money', what: 'messages about money', test: has('деньги|денег|бабки|бабок|бакс\\p{L}*|доллар\\p{L}*|зарплат\\p{L}*') },
      { emoji: '🧰', title: 'Works so hard', what: 'messages about work', test: has('работа|работе|работу|работы|работой|работаю|работал|смена|смену|смены|ворк') },
      { emoji: '🛒', title: 'Bought it already', what: 'messages about buying things', test: has('купил\\p{L}*|куплю|купить|купи') },
      { emoji: '🚇', title: 'Lives on the subway', what: 'messages about trains and buses', test: has('метро|поезд\\p{L}*|автобус\\p{L}*|трейн\\p{L}*') },
      { emoji: '🚗', title: 'Car expert', what: 'messages about cars', test: has('машин\\p{L}*|тачк\\p{L}*|водить') },
      { emoji: '⛅', title: 'Weather reporter', what: 'messages about the weather', test: has('холодно|жарко|дождь|снег|погод\\p{L}*') },
    ],
  },
  {
    title: 'Famous last words',
    look: 'lines',
    awards: [
      { emoji: '🏁', title: 'Let’s goooo', what: 'times “го” or “погнали”', test: has('го|погнали|погнал|поехали') },
      { emoji: '⏳', title: 'Five more minutes', what: 'times “минут”', test: has('минут\\p{L}*') },
      { emoji: '🕰️', title: 'Later. Maybe. Never.', what: 'times “потом” or “позже”', test: has('потом|позже|попозже') },
      { emoji: '🫠', title: 'So done with everything', what: 'messages about being tired', test: has('устал|заебался|заебал|заебали') },
      { emoji: '🧐', title: 'But why though?', what: 'times “почему” or “зачем”', test: has('почему|зачем|нахуя') },
      { emoji: '😳', title: 'For real?', what: 'times “реально” or “правда”', test: has('реально|серьезно|серьёзно|правда') },
      { emoji: '🥱', title: 'Bored again', what: 'times bored', test: has('скучно|скука') },
    ],
  },
  {
    title: 'Good friend awards',
    look: 'nice',
    awards: [
      { emoji: '👋', title: 'Actually says hi', what: 'hellos', test: has('привет|ку|здарова|салам|хай|дарова') },
      { emoji: '🙏', title: 'Can say sorry', what: 'times “извини” or “сори”', test: has('извини|извините|сорри|прости|сори') },
      { emoji: '👏', title: 'Hypes everybody up', what: 'times “красава” or “хорош”', test: has('красава|красавчик|молодец|харош|хорош|красиво') },
      { emoji: '🤝', title: 'Agrees with you', what: 'times “согласен” or “база”', test: has('согласен|согл|база|плюс') },
      { emoji: '📎', title: 'Send it here', what: 'times “скинь”', test: has('скинь|скиньте|кинь') },
      { emoji: '🙈', title: 'It wasn’t me', what: 'times “не я”', test: has('не я') },
    ],
  },
]
