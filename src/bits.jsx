import { createContext, Fragment, startTransition, useContext, useEffect, useRef, useState } from 'react'
import { COLORS } from './colors.js'
import { num, still } from './now.js'

const Seen = createContext(true)
const Near = createContext(true)

// Animations inside wait until the slide is on screen. Slides more than a screen away are hidden,
// because a phone can't keep all of them in memory while scrolling.
export function Slide({ className, style, children }) {
  const ref = useRef()
  const [seen, setSeen] = useState(false)
  const [near, setNear] = useState(false)
  useEffect(() => {
    const entering = new IntersectionObserver((entries) => entries.at(-1).isIntersecting && setSeen(true), { threshold: 0.3 })
    const nearby = new IntersectionObserver((entries) => setNear(entries.at(-1).isIntersecting), { rootMargin: '100% 0px' })
    entering.observe(ref.current)
    nearby.observe(ref.current)
    return () => {
      entering.disconnect()
      nearby.disconnect()
    }
  }, [])
  return (
    <section ref={ref} className={`slide ${className}${seen ? ' in' : ''}${near ? '' : ' away'}`} style={style}>
      <Seen.Provider value={seen}>
        <Near.Provider value={near}>{children}</Near.Provider>
      </Seen.Provider>
    </section>
  )
}

// For heavy things in a box of a fixed size: they're built when their slide is close and the page isn't flying past.
// Building them in the middle of a fast scroll would make it stutter.
export function WhenNear({ children }) {
  const near = useContext(Near)
  const [built, setBuilt] = useState(false)
  useEffect(() => {
    if (!near || built) return
    let y = scrollY
    const check = setInterval(() => {
      if (Math.abs(scrollY - y) < innerHeight / 4) startTransition(() => setBuilt(true))
      y = scrollY
    }, 100)
    return () => clearInterval(check)
  }, [near, built])
  return built && children
}

export function CountUp({ value }) {
  const seen = useContext(Seen)
  const current = useRef(0)
  const [shown, setShown] = useState(0)
  useEffect(() => {
    if (!seen || still) return
    const from = current.current
    const start = performance.now()
    let frame
    const step = (t) => {
      const p = Math.min(Math.max((t - start) / 1400, 0), 1)
      current.current = Math.round(from + (value - from) * (1 - (1 - p) ** 4))
      setShown(current.current)
      if (p < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [seen, value])
  return num(still ? value : shown)
}

// Each letter drops in by itself. Screen readers get the whole title.
export function Title({ children }) {
  const words = children.split(' ')
  return (
    <h2 className="split" aria-label={children}>
      {words.map((word, w) => (
        <Fragment key={w}>
          <span aria-hidden="true">
            {[...word].map((letter, i) => <i key={i} style={{ '--i': words.slice(0, w).join('').length + i }}>{letter}</i>)}
          </span>{' '}
        </Fragment>
      ))}
    </h2>
  )
}

// Hidden the way Telegram hides spoilers: dots over the text until it's tapped.
export const Spoiler = ({ open, children }) => (
  <span className={`spoiler${open ? ' open' : ''}`}><span aria-hidden={!open}>{children}</span></span>
)

export const Remove = ({ what, onClick }) => <button className="remove" aria-label={`Remove ${what}`} onClick={onClick}>✕</button>

// \uFE0F asks for the colour version of symbols like the heart
export const Burst = ({ items }) => (
  <span className="burst" aria-hidden="true">
    {Array.from({ length: 14 }, (_, i) => (
      <i key={i} style={{ '--a': `${i * 26}deg`, '--far': 0.7 + ((i * 5) % 4) * 0.2 }}>{`${items[i % items.length]}\uFE0F`}</i>
    ))}
  </span>
)

// The same words all over the background. They drift by one repeat, so the loop has no visible end.
export const Echo = ({ children }) => {
  const words = `${children}   `
  const repeats = Math.ceil((Math.max(innerWidth, innerHeight) / (Math.min(innerWidth, innerHeight) * 0.05)) / words.length) + 2
  return (
    <div className="echo" aria-hidden="true">
      <div style={{ '--repeats': repeats }}>{Array.from({ length: 8 }, (_, i) => <p key={i}>{words.repeat(repeats)}</p>)}</div>
    </div>
  )
}

export const Typing = () => <span className="typing" aria-hidden="true"><i /><i /><i /></span>

export const Avatar = ({ name }) => <i className="avatar" aria-hidden="true">{[...name][0]}</i>

// An endless chat scrolling by in the background.
const WIDTHS = [62, 38, 80, 50, 70, 34, 58, 88, 44, 66]
export function Wall() {
  return (
    <div className="wall" aria-hidden="true">
      {[0, 1, 2, 3].map((column) => (
        <div key={column}>
          {[...WIDTHS, ...WIDTHS].map((_, i) => (
            <i
              key={i}
              className={((i % 10) + column) % 3 ? '' : 'right'}
              style={{ width: `${WIDTHS[(i + column * 3) % 10]}%` }}
            />
          ))}
        </div>
      ))}
    </div>
  )
}

// Confetti made of chat bubbles and round video messages.
export function Confetti({ wait = 0 }) {
  const ref = useRef()
  useEffect(() => {
    if (still) return
    const cv = ref.current
    const g = cv.getContext('2d')
    let pieces = []
    let next = 0
    let last = 0
    let begin
    let frame
    const burst = (x, y, count, power) => {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2
        const speed = Math.random() ** 0.5 * power
        pieces.push({
          x, y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - power * 0.4,
          size: 8 + Math.random() * 18,
          turn: Math.random() * 6,
          spin: (Math.random() - 0.5) * 0.25,
          round: Math.random() < 0.3,
          color: COLORS[i % COLORS.length],
        })
      }
    }
    const draw = (t) => {
      begin ??= t + wait
      if (t < begin) return (frame = requestAnimationFrame(draw))
      const dt = Math.min((t - last) / 16.7, 3) // same speed on any screen
      last = t
      const w = cv.offsetWidth
      const h = cv.offsetHeight
      const dpr = devicePixelRatio
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
        cv.width = Math.round(w * dpr)
        cv.height = Math.round(h * dpr)
      }
      if (!next) burst(w / 2, h * 0.6, 320, Math.max(w, h) / 36)
      else if (t > next) burst(Math.random() * w, Math.random() * h * 0.5, 70, 12)
      if (t > next) next = t + 1100
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      g.clearRect(0, 0, w, h)
      for (const p of pieces) {
        p.vx *= 0.97 ** dt
        p.vy = p.vy * 0.97 ** dt + 0.1 * dt
        p.x += p.vx * dt
        p.y += p.vy * dt
        p.turn += p.spin * dt
        g.save()
        g.translate(p.x, p.y)
        g.rotate(p.turn)
        g.fillStyle = p.color
        g.beginPath()
        if (p.round) g.arc(0, 0, p.size / 2, 0, Math.PI * 2)
        else if (!g.roundRect) g.rect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66)
        else g.roundRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66, [p.size / 3, p.size / 3, p.size / 3, 0])
        g.fill()
        g.restore()
      }
      pieces = pieces.filter((p) => p.y < h + 40)
      frame = requestAnimationFrame(draw)
    }
    // Off screen it stops completely
    const io = new IntersectionObserver((entries) => {
      cancelAnimationFrame(frame)
      if (entries.at(-1).isIntersecting) frame = requestAnimationFrame(draw)
    })
    io.observe(cv)
    return () => {
      io.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [wait])
  return <canvas ref={ref} aria-hidden="true" />
}
