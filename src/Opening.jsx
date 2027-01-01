import { useEffect, useRef } from 'react'
import { Wall } from './bits.jsx'
import { countdown } from './logic.js'
import { now } from './now.js'

const GROW_AT = 3100

// The three typing dots grow into the countdown blocks that are already running underneath.
export default function Opening({ onDone }) {
  const ref = useRef()
  useEffect(() => {
    sessionStorage.setItem('opened', '1')
    const end = () => onDone(false)
    let growing = []
    const timer = setTimeout(() => {
      const targets = [...document.querySelectorAll('.digits > div')]
      const dots = [...ref.current.querySelectorAll('.typing i')]
      const box = (el) => {
        const r = el.getBoundingClientRect()
        return { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` }
      }
      const starts = targets.map((_, i) => box(dots[i] ?? dots.at(-1)))
      ref.current.classList.add('growing')
      growing = [...ref.current.querySelectorAll('.block')].slice(0, targets.length).map((block, i) =>
        block.animate(
          [
            { ...starts[i], borderRadius: '50%', opacity: 1 },
            { ...box(targets[i]), borderRadius: '0%', opacity: 1 },
          ],
          { duration: 700, delay: 120 + i * 90, easing: 'cubic-bezier(0.75, 0, 0.15, 1)', fill: 'both' },
        ),
      )
      Promise.all(growing.map((a) => a.finished)).then(end, () => {})
    }, GROW_AT)
    const onKey = (e) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return
      e.preventDefault()
      end()
    }
    addEventListener('keydown', onKey)
    addEventListener('wheel', end)
    return () => {
      clearTimeout(timer)
      growing.forEach((a) => a.cancel())
      removeEventListener('keydown', onKey)
      removeEventListener('wheel', end)
    }
  }, [onDone])

  const units = countdown(now()).days ? ['days', 'hours', 'minutes', 'seconds'] : ['hours', 'minutes', 'seconds']
  return (
    <div className="opening" ref={ref} onClick={() => onDone(false)}>
      <Wall />
      <div className="thread">
        <div><p className="pill">December 31</p></div>
        <div><p className="pill"><b>2026</b> is leaving the group</p></div>
        <div><p className="pill"><b>2027</b> was added to the group</p></div>
        <div className="from">
          <p>2027</p>
          <span className="typing" aria-hidden="true"><i /><i /><i /></span>
        </div>
      </div>
      {units.map((u) => <i key={u} className={`block ${u}`} aria-hidden="true" />)}
      <button className="skip">Skip</button>
    </div>
  )
}
