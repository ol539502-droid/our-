// Off until someone turns it on. Browsers also keep a page silent until the first tap or key.
let audio
export const soundOn = () => localStorage.getItem('sound') === 'on'

function wake() {
  audio ??= new AudioContext()
  return audio.resume()
}
for (const event of ['pointerdown', 'keydown']) addEventListener(event, () => soundOn() && wake())

function note({ from, to = from, length, wait = 0, type = 'sine', volume = 0.3 }) {
  // Notes queued on a silent page would all play at once later, so drop them.
  if (!soundOn() || audio?.state !== 'running') return
  const start = audio.currentTime + wait
  const osc = new OscillatorNode(audio, { type, frequency: from })
  const gain = new GainNode(audio, { gain: volume })
  osc.frequency.exponentialRampToValueAtTime(to, start + length)
  gain.gain.setValueAtTime(volume, start)
  gain.gain.exponentialRampToValueAtTime(0.001, start + length)
  osc.connect(gain).connect(audio.destination)
  osc.start(start)
  osc.stop(start + length)
}

export const tick = (left) => note({ from: left <= 3 ? 1320 : 880, length: 0.07, type: 'triangle' })
export const pop = (wait = 0) => note({ from: 260, to: 1040, length: 0.16, wait, volume: 0.5 })

export function setSound(on) {
  localStorage.setItem('sound', on ? 'on' : 'off')
  if (on) wake().then(() => pop())
}
