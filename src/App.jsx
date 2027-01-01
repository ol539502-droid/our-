import { useEffect, useMemo, useState } from 'react'
import { Wall } from './bits.jsx'
import Clock from './Clock.jsx'
import End from './End.jsx'
import { moveBySlide } from './keys.js'
import { sparks } from './sparks.js'
import { countdown, forSharing, readExport, stats } from './logic.js'
import { download, now, num, still } from './now.js'
import Opening from './Opening.jsx'
import { sampleExport } from './sample.js'
import { PICKS } from './picks.js'
import Story from './Story.jsx'

const PAGE = 200
const NO_CHATS = []
const picks = import.meta.env.DEV ? PICKS : undefined

function useSavedSet(name) {
  const [set, setSet] = useState(() => new Set(JSON.parse(localStorage.getItem(name) ?? '[]')))
  useEffect(() => localStorage.setItem(name, JSON.stringify([...set])), [name, set])
  return [set, setSet]
}

export default function App() {
  const [unlocked, setUnlocked] = useState(() => !countdown(now()).left)
  // Once per visit, and never so late that it would cover the last ten seconds.
  const [opening, setOpening] = useState(
    () => !still && countdown(now()).left > 16 && !sessionStorage.getItem('opened'),
  )
  const [chats, setChats] = useState([])
  const [status, setStatus] = useState('')
  const [shown, setShown] = useSavedSet('shown-chats')
  const [hidden, setHidden] = useSavedSet('hidden-messages')
  const [skipped, setSkipped] = useSavedSet('skipped-phrases')
  const [openKey, setOpenKey] = useState()
  const [shared, setShared] = useState()
  const [making, setMaking] = useState(false)

  // public/wrapped.json is what visitors see. Without it, this is a page for your own export.
  useEffect(() => {
    fetch('/wrapped.json')
      .then((r) => r.json())
      .then(setShared)
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (opening) return
    addEventListener('keydown', moveBySlide)
    return () => removeEventListener('keydown', moveBySlide)
  }, [opening])

  useEffect(() => {
    addEventListener('click', sparks)
    return () => removeEventListener('click', sparks)
  }, [])

  async function load(fileList) {
    const files = [...fileList]
    if (!files.length) return
    setStatus('Reading your export…')
    const byPath = new Map(files.map((f) => [f.webkitRelativePath || f.name, f]))
    const exports = files.filter((f) => !f.webkitRelativePath || f.name === 'result.json')
    if (!exports.length) {
      const html = files.some((f) => /^messages\d*\.html$/.test(f.name))
      return setStatus(
        html
          ? 'This export is in HTML format. Export again in Telegram with the format set to JSON.'
          : 'There is no result.json in that folder. Choose the folder Telegram created.',
      )
    }
    try {
      const found = new Map()
      for (const f of exports) {
        const base = (f.webkitRelativePath || '').replace(/[^/]*$/, '')
        for (const c of readExport(JSON.parse(await f.text()), base, byPath)) found.set(c.key, c)
      }
      setChats([...found.values()])
      setStatus(found.size ? 'Now tick the chats you want to see.' : 'That export has no messages from 2025 or 2026.')
    } catch {
      setStatus('That file could not be read. It should be the result.json from a finished Telegram export.')
    }
  }

  function loadSample() {
    const sample = readExport(sampleExport())
    setChats(sample)
    setShown(new Set([...shown, ...sample.map((c) => c.key)]))
    setStatus('These are made-up chats. Open your own export to replace them.')
  }

  function toggleChat(key) {
    const next = new Set(shown)
    if (!next.delete(key)) next.add(key)
    setShown(next)
  }

  const visible = useMemo(
    () =>
      chats
        .filter((c) => shown.has(c.key))
        .map((c) => ({ ...c, messages: c.messages.filter((m) => !hidden.has(m.key)) })),
    [chats, shown, hidden],
  )
  const own = useMemo(() => stats(visible, skipped, picks), [visible, skipped])
  const open = visible.find((c) => c.key === openKey) ?? visible[0]
  const visitor = Boolean(shared) && !making

  const clock = (
    <>
      <Clock ready={visitor || Boolean(open)} visitor={visitor} waiting={opening} onDone={setUnlocked} />
      {opening && !unlocked && <Opening onDone={setOpening} />}
    </>
  )

  if (visitor)
    return (
      <>
        {clock}
        {unlocked ? (
          <>
            <Story s={shared} chats={NO_CHATS} />
            <End s={shared} onMake={() => setMaking(true)} />
          </>
        ) : (
          <section className="slide load in" id="load">
            <Wall />
            <h2>Telegram Wrapped</h2>
            <Gate><p>The Wrapped opens at 12:00 midnight. Leave this page open and it starts by itself.</p></Gate>
            <button className="button quiet" onClick={() => setMaking(true)}>Make one from your own chats</button>
          </section>
        )}
      </>
    )

  return (
    <>
      {clock}
      <section className="slide load in" id="load">
        <Wall />
        <h2>Telegram Wrapped</h2>
        <p>
          Open your Telegram export. It is only read on this device and never sent anywhere, even if
          your browser calls it an “upload”.
        </p>
        <div className="pickers">
          <label className="button">
            Choose export folder
            <input type="file" webkitdirectory="" onChange={(e) => load(e.target.files)} />
          </label>
          <label className="button quiet">
            Only result.json (no videos)
            <input type="file" accept=".json,application/json" onChange={(e) => load(e.target.files)} />
          </label>
          <button className="button quiet" onClick={loadSample}>Try made-up chats</button>
        </div>
        <details>
          <summary>How do I get my export?</summary>
          <ol>
            <li>Open Telegram Desktop on a computer. The phone app can’t export.</li>
            <li>Open a chat, then choose ⋮ and “Export chat history”.</li>
            <li>Set the format to JSON and tick only “Video messages”.</li>
            <li>Choose that folder here. On a phone, send yourself result.json and open that instead.</li>
          </ol>
        </details>
        <p role="status">{status}</p>
        {chats.length > 0 && (
          <ul className="chooser" aria-label="Chats to show">
            {chats.map((c) => (
              <li key={c.key}>
                <label>
                  <input type="checkbox" checked={shown.has(c.key)} onChange={() => toggleChat(c.key)} />
                  <span>{c.name}</span>
                  <small>{num(c.messages.length)}</small>
                </label>
              </li>
            ))}
          </ul>
        )}
        {open && skipped.size > 0 && (
          <button className="button quiet" onClick={() => setSkipped(new Set())}>Bring back {skipped.size} removed from the slides</button>
        )}
        <Gate open={unlocked}>
          {!unlocked && <p>Your Wrapped opens at 12:00 midnight. {open && 'Your chats are ready, so keep this page open.'}</p>}
          {unlocked && (open ? <a className="button start" href="#story">Start</a> : <p>Your Wrapped is open. Choose your chats to start.</p>)}
        </Gate>
        {import.meta.env.DEV && open && (
          <p className="save">
            <button className="button quiet" onClick={() => download(new Blob([JSON.stringify(forSharing(own))], { type: 'application/json' }), 'wrapped.json')}>Save the version to publish</button>{' '}
            Totals, first names, awards, emoji, common phrases, swear words, and the hand-picked quotes and arguments. No other messages or videos.
          </p>
        )}
      </section>

      {unlocked && open && (
        <>
          <Story s={own} chats={visible} onSkip={(item) => setSkipped(new Set(skipped).add(item))} />
          {own.total > 0 && <End s={forSharing(own)} />}
          <section className="slide all in">
            <h2>All the messages</h2>
            <div className="reader">
              <nav aria-label="Chats">
                {visible.map((c) => (
                  <button key={c.key} aria-current={c === open} onClick={() => setOpenKey(c.key)}>
                    {c.name}
                  </button>
                ))}
              </nav>
              <Chat
                key={open.key}
                chat={open}
                hiddenCount={chats.find((c) => c.key === open.key).messages.length - open.messages.length}
                onHide={(key) => setHidden(new Set(hidden).add(key))}
                onUnhide={() => setHidden(new Set([...hidden].filter((k) => !k.startsWith(`${open.key}/`))))}
              />
            </div>
          </section>
        </>
      )}
    </>
  )
}

const Gate = ({ open, children }) => (
  <div className={`gate${open ? ' open' : ''}`}>
    <svg viewBox="0 0 60 72" aria-hidden="true">
      <path className="shackle" d="M16 36V20a14 14 0 0 1 28 0v16" />
      <path d="M14 30h32a10 10 0 0 1 10 10v20a10 10 0 0 1-10 10H4V40a10 10 0 0 1 10-10z" />
    </svg>
    {children}
  </div>
)

function Chat({ chat, hiddenCount, onHide, onUnhide }) {
  const [query, setQuery] = useState('')
  const [year, setYear] = useState('')
  const [limit, setLimit] = useState(PAGE)
  const q = query.trim().toLowerCase()
  const found = useMemo(
    () => chat.messages.filter((m) => m.date.startsWith(year) && (!q || m.text.toLowerCase().includes(q))),
    [chat, q, year],
  )
  const page = found.slice(0, limit)

  return (
    <div className="chat">
      <div className="tools">
        <input
          type="search"
          placeholder="Search messages"
          aria-label="Search messages"
          value={query}
          onChange={(e) => { setQuery(e.target.value); setLimit(PAGE) }}
        />
        <select aria-label="Year" value={year} onChange={(e) => { setYear(e.target.value); setLimit(PAGE) }}>
          <option value="">Both years</option>
          <option>2025</option>
          <option>2026</option>
        </select>
        {hiddenCount > 0 && <button onClick={onUnhide}>Unhide {hiddenCount}</button>}
      </div>
      <div className="messages" tabIndex="0" aria-label={`Messages in ${chat.name}`} role="region">
        {!found.length && <p className="empty">No messages found.</p>}
        {page.map((m, i) => {
          const day = m.date.slice(0, 10)
          return (
            <div key={m.key} className="row">
              {day !== page[i - 1]?.date.slice(0, 10) && (
                <time className="day" dateTime={day}>
                  {new Date(`${day}T00:00`).toLocaleDateString(undefined, { dateStyle: 'long' })}
                </time>
              )}
              <article className={m.mine ? 'mine' : ''}>
                {!m.mine && <strong>{m.from}</strong>}
                {m.video ? <Video file={m.video} /> : m.label && <em>{m.label}</em>}
                {m.text && <p>{m.text}</p>}
                <footer>
                  <button onClick={() => onHide(m.key)}>Hide</button>
                  <time dateTime={m.date}>{m.date.slice(11, 16)}</time>
                </footer>
              </article>
            </div>
          )
        })}
        {found.length > limit && (
          <button className="more" onClick={() => setLimit(limit + PAGE)}>
            Show more ({num(found.length - limit)} left)
          </button>
        )}
      </div>
    </div>
  )
}

function Video({ file }) {
  const [url, setUrl] = useState()
  useEffect(() => () => URL.revokeObjectURL(url), [url])
  return url ? (
    <video src={url} controls autoPlay playsInline />
  ) : (
    <button className="play" onClick={() => setUrl(URL.createObjectURL(file))}>▶ Play video message</button>
  )
}
