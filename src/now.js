import { createContext } from 'react'

// Preview midnight with ?at=2026-12-31T23:59:45. Ignored on the published site, so nobody can skip the lock.
const at = import.meta.env.DEV && new URLSearchParams(location.search).get('at')
const offset = Date.parse(`${at}-05:00`) - Date.now() || 0
export const now = () => Date.now() + offset
export const still = matchMedia('(prefers-reduced-motion: reduce)').matches
export const num = (n) => n.toLocaleString()

export function download(blob, name) {
  const url = URL.createObjectURL(blob)
  Object.assign(document.createElement('a'), { href: url, download: name }).click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

// Call it with true or false after a guess.
export const Points = createContext(() => {})
