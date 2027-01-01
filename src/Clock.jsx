import { useEffect, useRef, useState } from 'react'
import { Confetti, Typing } from './bits.jsx'
import { countdown } from './logic.js'
import { now, still } from './now.js'
import { pop, setSound, soundOn, tick } from './sound.js'

const MAX = { days: 365, hours: 24, minutes: 60, seconds: 60 }
const nowSec = () => Math.floor(now() / 1000)
// How long "2026 left the group" stays before the greeting. Matches the delays in index.css.
const FAREWELL = still ? 0 : 1300

const Reel = ({ digit }) => (
  <i className="reel">
    <i style={{ '--d': digit }}>{[...'0123456789'].map((d) => <i key={d}>{d}</i>)}</i>
  </i>
)

// Tap a block and it swells while its digits spin like a slot machine.
function spin({ currentTarget: block }) {
  if (still) return
  const size = Number(getComputedStyle(block).flexGrow)
  block.animate([{ flexGrow: size }, { flexGrow: size * 1.7, offset: 0.35 }, { flexGrow: size }], { duration: 900, easing: 'ease-out' })
  block.querySelectorAll('.reel > i').forEach((reel, i) => {
    reel.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-9em)' }], { duration: 160, iterations: 4 + i * 2 })
  })
}

export default function Clock({ ready, visitor, waiting, onDone }) {
  const [sec, setSec] = useState(nowSec)
  const c = countdown(sec * 1000)
  const done = !c.left
  const [sound, setSoundState] = useState(soundOn)
  const counted = useRef(false)

  useEffect(() => {
    if (done) return onDone(true)
    const id = setInterval(() => setSec(nowSec()), 200)
    return () => clearInterval(id)
  }, [done, onDone])

  useEffect(() => {
    if (c.left) {
      counted.current = true
      if (c.left <= 10) tick(c.left)
    } else if (counted.current) pop(FAREWELL / 1000)
  }, [c.left])

  if (done)
    return (
      <header className="midnight">
        <p className="pill farewell"><b>2026</b> left the group</p>
        <p className="sender">2027</p>
        <h1 className="bubble">Happy New Year! <small>12:00</small></h1>
        <a className="button" href={ready ? '#story' : '#load'}>Open {visitor ? 'the' : 'your'} Wrapped</a>
        <Confetti wait={FAREWELL} />
      </header>
    )

  if (c.left <= 10)
    return (
      <header className={`final tone${c.left % 4}`} role="timer">
        <b key={c.left}>{c.left}</b>
      </header>
    )

  const units = Object.keys(MAX)
    .filter((u) => u !== 'days' || c.days)
    .map((u) => [u, String(c[u]).padStart(2, '0')])
  return (
    <header className={`clock${waiting ? ' waiting' : ''}`}>
      <div className="top">
        <h1>2027 is typing<Typing /></h1>
        {visitor ? (
          <p>The Wrapped opens at 12:00</p>
        ) : (
          <p>Your Wrapped opens at 12:00. <a href="#load">Get your chats ready</a></p>
        )}
        <button
          className="sound"
          onClick={() => {
            setSound(!sound)
            setSoundState(!sound)
          }}
        >
          Sound: {sound ? 'on' : 'off'}
        </button>
      </div>
      <div
        className="digits"
        role="timer"
        aria-label={units.map(([u, v]) => `${Number(v)} ${u}`).join(', ')}
        style={{ '--n': units.map(([, v]) => v).join('').length / 2 }}
      >
        {units.map(([u, value]) => (
          <div key={u} className={u} aria-hidden="true" onClick={spin} style={{ flexGrow: value.length, '--level': c[u] / MAX[u] }}>
            <b>{[...value].map((d, i) => <Reel key={i} digit={d} />)}</b>
            <span>{u}</span>
          </div>
        ))}
      </div>
    </header>
  )
}
