import { COLORS } from './colors.js'
import { still } from './now.js'

// Little pieces fly out from wherever you tap. Keyboard clicks have no position, so they're skipped.
export function sparks(e) {
  if (still || !e.detail) return
  const box = document.createElement('div')
  box.className = 'sparks'
  box.style.left = `${e.clientX}px`
  box.style.top = `${e.clientY}px`
  for (let i = 0; i < COLORS.length; i++) {
    const piece = document.createElement('i')
    const turn = `rotate(${i * (360 / COLORS.length) + Math.random() * 20}deg)`
    piece.style.background = COLORS[i]
    box.append(piece)
    piece.animate(
      [{ transform: `${turn} translateX(8px)` }, { transform: `${turn} translateX(${34 + Math.random() * 40}px) scale(0)` }],
      { duration: 420 + Math.random() * 180, easing: 'cubic-bezier(0.1, 0.8, 0.3, 1)', fill: 'forwards' },
    )
  }
  document.body.append(box)
  setTimeout(() => box.remove(), 650)
}
