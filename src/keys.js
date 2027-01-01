const STEP = { ArrowDown: 1, ArrowRight: 1, PageDown: 1, ArrowUp: -1, ArrowLeft: -1, PageUp: -1 }
let aim = 0
let aimedAt = -Infinity

// Arrow keys and space move one slide at a time.
export function moveBySlide(e) {
  if (e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey) return
  const step = e.key === ' ' ? (e.shiftKey ? -1 : 1) : STEP[e.key]
  const at = e.target instanceof Element ? e.target : document.body
  if (!step || at.closest('input, select, textarea, video, .messages')) return
  if (e.key === ' ' && at.closest('button, a, summary, label')) return

  const slides = [...document.querySelectorAll('header, .slide')]
  // A second press while still gliding counts from where we are heading.
  const gliding = performance.now() - aimedAt < 600 && aim < slides.length
  const i = gliding ? aim : slides.findIndex((el) => el.getBoundingClientRect().bottom > innerHeight / 2)
  const box = slides[i]?.getBoundingClientRect()
  if (!box) return
  // A slide taller than the screen scrolls normally until its edge. Left and right can't scroll, so they always move.
  const sideways = e.key === 'ArrowLeft' || e.key === 'ArrowRight'
  if (!gliding && !sideways && box.height > innerHeight + 8 && (step > 0 ? box.bottom > innerHeight + 8 : box.top < -8)) return
  if (!slides[i + step]) return
  e.preventDefault()
  aim = i + step
  aimedAt = performance.now()
  slides[aim].scrollIntoView()
}
