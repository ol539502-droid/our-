import { useRef, useState } from 'react'
import { PAIR, winners } from './awards.js'
import { Burst, Echo, Remove, Slide, Spoiler, Title, WhenNear } from './bits.jsx'
import { num } from './now.js'
import Stack from './reactbits/Stack.jsx'

const COLORS = ['#ffdf3a', '#ff9ccf', '#a8d8ff', '#ffffff', '#ff5b1f', '#0c5a3e']
const BACK = {
  swears: '#ff5b1f', fights: '#ff9ccf', records: '#ffdf3a', run: '#ff5b1f', friends: '#ff9ccf', talk: '#ffdf3a',
  words: '#0c5a3e', plans: '#ff9ccf', sends: '#a8d8ff', habits: '#ff5b1f', hobbies: '#0c5a3e', style: '#ffdf3a',
}

// A pile of cards: tap to see who won, tap again or swipe for the next one.
export function Awards({ group, won, first, total, rows, onSkip }) {
  const [open, setOpen] = useState(new Set())
  const [all, setAll] = useState(false)
  const [at, setAt] = useState(0)
  const next = useRef()
  const down = useRef([0, 0])
  const top = Math.min(at, won.length - 1)
  const back = BACK[group.look]
  const colors = COLORS.filter((c) => c !== back)

  const inside = ({ emoji, title, what, pair }, shown) => {
    const [winner, count, of] = rows[title]
    const name = winner.split(PAIR).join(pair)
    return (
      <>
        <i className="sticker" aria-hidden="true">{emoji}</i>
        <span className="title">{title}</span>
        <b style={{ '--chars': Math.max([...name].length, 6) }}><Spoiler open={shown}>{name}</Spoiler></b>
        <small>{num(count)} {what}{of && `, 1 in ${Math.round(of / count)} messages`}</small>
      </>
    )
  }

  return (
    <Slide className={`awards${all ? ' all-open' : ''}${back === '#0c5a3e' ? ' dark' : ''}`} style={{ background: back }}>
      <Echo>{group.title}</Echo>
      <div className="about">
        <Title>{group.title}</Title>
        <p className="count">{all ? `Awards ${first}–${first + won.length - 1} of ${total}` : `Award ${first + top} of ${total}`}</p>
        <div className="pickers">
          {!all && <button className="button ink" onClick={() => next.current()}>Next card</button>}
          <button className="button plain" onClick={() => setAll(!all)}>{all ? 'Back to the cards' : 'Show everyone'}</button>
        </div>
      </div>
      {all ? (
        <ul>
          {won.map((a, i) => (
            <li key={a.title} style={{ '--i': i }}>
              <div className="tile">{inside(a, true)}</div>
              {onSkip && <Remove what={a.title} onClick={() => onSkip(a.title)} />}
            </li>
          ))}
        </ul>
      ) : (
        <div className="deck" onPointerDownCapture={(e) => { down.current = [e.clientX, e.clientY] }}>
          <WhenNear>
          <Stack
            nextRef={next}
            onChange={setAt}
            spread={0.75}
            depth={0.35}
            radius={34}
            shadow={false}
            tilt={18}
            cards={won.map((a, i) => {
              const shown = open.has(a.title)
              const color = colors[i % colors.length]
              return (
                <button
                  key={a.title}
                  className={`card${shown ? ' open' : ''}${color === '#0c5a3e' ? ' dark' : ''}`}
                  style={{ '--card': color }}
                  tabIndex={i === top ? 0 : -1}
                  aria-expanded={shown}
                  onClick={(e) => {
                    const dragged = e.detail && Math.hypot(e.clientX - down.current[0], e.clientY - down.current[1]) > 6
                    if (dragged) return
                    if (shown) next.current()
                    else setOpen(new Set([...open, a.title]))
                  }}
                >
                  {shown && <Burst items={[a.emoji]} />}
                  {inside(a, shown)}
                  <em>{shown ? 'Tap for the next one' : 'Tap to see who'}</em>
                </button>
              )
            })}
          />
          </WhenNear>
          {onSkip && <Remove what={won[top].title} onClick={() => onSkip(won[top].title)} />}
        </div>
      )}
    </Slide>
  )
}

export function Trophies({ won, rows }) {
  const [who, setWho] = useState()
  const byName = new Map()
  for (const a of won) for (const name of winners(a, rows[a.title][0])) byName.set(name, [...(byName.get(name) ?? []), a])
  const names = [...byName].sort((a, b) => b[1].length - a[1].length)
  return (
    <Slide className="trophies">
      <Title>What did you win?</Title>
      <div className="names">
        {names.map(([name, list], i) => (
          <button key={name} style={{ '--i': i }} aria-pressed={name === who} onClick={() => setWho(name)}>{name} <small>{list.length}</small></button>
        ))}
      </div>
      <div className="won" aria-live="polite">
        {who ? (
          <ul key={who} aria-label={`Awards for ${who}`}>
            {byName.get(who)?.map(({ emoji, title }, i) => <li key={title} style={{ '--i': i }}><i aria-hidden="true">{emoji}</i> {title}</li>)}
          </ul>
        ) : (
          <p>{won.length} awards for {names.length} people. Tap a name.</p>
        )}
      </div>
    </Slide>
  )
}
