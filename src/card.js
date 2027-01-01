import { num } from './now.js'

const W = 1080
const H = 1920
const PAD = 72
const INK = '#1c0b14'
const TANGERINE = '#ff5b1f'
const PINK = '#ff9ccf'
const LEMON = '#ffdf3a'
const GREEN = '#0c5a3e'
const SKY = '#a8d8ff'
const LOUD = '"Fira Sans Extra Condensed", "Arial Narrow", sans-serif'
const PLAIN = '"Segoe UI", system-ui, sans-serif'

// Draws a 1080x1920 summary. `s` must come from forSharing(), since this picture gets passed around.
export async function drawCard(s) {
  const years = Object.keys(s.years).filter((y) => s.years[y])
  const people = s.people.slice(0, 3)
  const [phrase, phraseCount] = s.phrases[0] ?? []
  const [emoji, emojiCount] = s.emoji[0] ?? []
  const words = `Telegram Wrapped 0123456789,.${people.map(([name]) => name).join('')}${phrase ?? ''}`
  await document.fonts.load(`800 100px ${LOUD}`, words).catch(() => {})

  const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H })
  const g = canvas.getContext('2d')

  // Shrinks the text until it fits. With `mid`, y is the middle of the capitals instead of the baseline.
  function write(text, x, y, size, { max = W - PAD * 2, color = INK, align = 'left', mid = false, font = `800 $px ${LOUD}` } = {}) {
    g.font = font.replace('$', size)
    const wide = g.measureText(text).width
    if (wide > max) {
      size *= max / wide
      g.font = font.replace('$', size)
    }
    g.fillStyle = color
    g.textAlign = align
    g.textBaseline = 'alphabetic'
    g.fillText(text, x, mid ? y + size * 0.33 : y)
  }
  const plain = (text, x, y, size, options) => write(text, x, y, size, { font: `600 $px ${PLAIN}`, ...options })
  function shape(color, draw) {
    g.fillStyle = color
    g.beginPath()
    draw()
    g.fill()
  }
  const circle = (x, y, r, color) => shape(color, () => g.arc(x, y, r, 0, Math.PI * 2))
  function bubble(x, y, w, h, r, color) {
    shape(color, () => (g.roundRect ? g.roundRect(x, y, w, h, [r, r, r, 0]) : g.rect(x, y, w, h)))
  }
  function widthOf(text, size) {
    g.font = `800 ${size}px ${LOUD}`
    return g.measureText(text).width
  }
  // Largest size at which the phrase fits on two lines and leaves room around it.
  function twoLines(text, max) {
    for (let size = 170; ; size -= 6) {
      const lines = ['']
      for (const word of text.split(' ')) {
        const longer = `${lines.at(-1)} ${word}`.trim()
        if (!lines.at(-1) || widthOf(longer, size) <= max) lines[lines.length - 1] = longer
        else lines.push(word)
      }
      if (size <= 50 || (lines.length * size <= 190 && lines.every((l) => widthOf(l, size) <= max))) return { size, lines: lines.slice(0, 2) }
    }
  }

  const bands = [
    {
      weight: 1.6,
      color: INK,
      draw(y, h) {
        const label = years.join(' + ')
        const w = widthOf(label, 64) + 56
        write('Telegram Wrapped', PAD, y + h / 2 + 36, 104, { color: LEMON, max: W - PAD * 2 - w - 40 })
        bubble(W - PAD - w, y + h / 2 - 48, w, 96, 30, '#ffffff')
        write(label, W - PAD - w / 2, y + h / 2 + 22, 64, { align: 'center' })
      },
    },
    {
      weight: 3.9,
      color: PINK,
      draw(y, h) {
        const text = num(s.total)
        const size = Math.min(230, (230 * (W - PAD * 2 - 120)) / widthOf(text, 230))
        const w = widthOf(text, size) + 120
        const tall = size * 1.02
        const top = y + (h - tall - 86) / 2
        bubble(PAD, top, w, tall, 60, INK)
        write(text, PAD + 60, top + tall / 2 + size * 0.34, size, { color: PINK })
        plain(`messages in ${years.length > 1 ? 'two years' : years[0]}`, PAD, top + tall + 74, 46)
      },
    },
    people.length > 1 && {
      weight: 5,
      color: GREEN,
      draw(y, h) {
        const top = y + (h - 440) / 2
        write('Who sent the most', PAD, top + 50, 66, { color: PINK })
        people.forEach(([name, count], i) => {
          const first = i === 0
          const middle = top + [158, 302, 396][i]
          const r = first ? 66 : 36
          circle(PAD + r, middle, r, [TANGERINE, LEMON, '#ffffff'][i])
          write([...name][0].toUpperCase(), PAD + r, middle + r * 0.44, r * 1.25, { align: 'center' })
          const color = first ? LEMON : PINK
          const amount = num(count)
          const size = first ? 74 : 60
          write(amount, W - PAD, middle, size, { color, align: 'right', mid: true })
          write(name, PAD + r * 2 + 28, middle, first ? 130 : 68, {
            color,
            mid: true,
            max: W - PAD * 2 - r * 2 - 64 - widthOf(amount, size),
          })
        })
      },
    },
    (s.videos.count > 0 || emoji) && {
      weight: 4.2,
      color: SKY,
      draw(y, h) {
        const halves = [
          s.videos.count > 0 && ((x, w) => {
            const r = Math.min(132, h / 2 - 70)
            const cy = y + h / 2 - 32
            circle(x + w / 2, cy, r, TANGERINE)
            circle(x + w / 2, cy, r - 12, INK)
            const text = num(s.videos.count)
            write(text, x + w / 2, cy + Math.min(130, (r * 3.6) / text.length) * 0.34, 130, { align: 'center', color: SKY, max: r * 1.5 })
            plain('video messages', x + w / 2, cy + 190, 44, { align: 'center', max: w - 40 })
          }),
          emoji && ((x, w, alone) => {
            if (!alone) shape(LEMON, () => g.rect(x, y, w, h))
            const cy = y + h / 2 - 32
            g.font = '220px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif'
            g.fillStyle = INK
            g.textAlign = 'center'
            g.textBaseline = 'middle'
            g.fillText(`${emoji}\uFE0F`, x + w / 2, cy + 12)
            plain(`sent ${num(emojiCount)} times`, x + w / 2, cy + 190, 44, { align: 'center', max: w - 40 })
          }),
        ].filter(Boolean)
        halves.forEach((draw, i) => draw((W / halves.length) * i, W / halves.length, halves.length === 1))
      },
    },
    phrase && {
      weight: 5.2,
      color: TANGERINE,
      draw(y, h) {
        const { size, lines } = twoLines(phrase, W - PAD * 2 - 88)
        const tall = lines.length * size * 1.02 + 56
        const top = y + (h - tall - 190) / 2
        write('The message sent the most', PAD, top + 52, 66)
        bubble(PAD, top + 88, Math.max(...lines.map((l) => widthOf(l, size))) + 88, tall, 46, '#ffffff')
        lines.forEach((line, i) => write(line, PAD + 44, top + 88 + 28 + size * (0.8 + i * 1.02), size))
        plain(`${num(phraseCount)} times`, PAD, top + 88 + tall + 64, 46)
      },
    },
  ].filter(Boolean)

  const weight = bands.reduce((sum, b) => sum + b.weight, 0)
  let y = 0
  for (const band of bands) {
    const h = (band.weight / weight) * H
    g.fillStyle = band.color
    g.fillRect(0, Math.floor(y), W, Math.ceil(h) + 1)
    band.draw(y, h)
    y += h
  }
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('The picture could not be made'))), 'image/png'),
  )
}
