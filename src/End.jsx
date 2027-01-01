import { useState } from 'react'
import { Wall } from './bits.jsx'
import { drawCard } from './card.js'
import { download } from './now.js'

// `s` is the shareable version of the stats. Only visitors get the buttons about the page itself.
export default function End({ s, onMake }) {
  const [copied, setCopied] = useState(false)
  const [picture, setPicture] = useState('')

  async function share() {
    const url = location.origin + location.pathname
    try {
      if (navigator.share) return await navigator.share({ title: document.title, url })
      await navigator.clipboard.writeText(url)
      setCopied(true)
    } catch {
      // They closed the share sheet.
    }
  }

  async function savePicture() {
    setPicture('Drawing…')
    try {
      const file = new File([await drawCard(s)], 'telegram-wrapped.png', { type: 'image/png' })
      // On a computer the share window has no "save", so only phones and tablets get it.
      if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file] })
          return setPicture('')
        } catch (error) {
          if (error.name === 'AbortError') return setPicture('')
        }
      }
      download(file, file.name)
      setPicture('Saved to your downloads.')
    } catch {
      setPicture('The picture could not be made. Try again.')
    }
  }

  return (
    <section className="slide end in">
      <Wall />
      <h2>That’s a wrap</h2>
      <div className="pickers">
        <button className="button" onClick={savePicture}>Save as picture</button>
        {onMake && <button className="button" onClick={share}>{copied ? 'Link copied' : 'Send it to someone'}</button>}
        <a className="button plain" href="#story">Watch again</a>
        {onMake && <button className="button plain" onClick={onMake}>Make one from your own chats</button>}
      </div>
      <p role="status">{picture}</p>
    </section>
  )
}
