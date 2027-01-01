import { Children, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { Awards, Trophies } from './Awards.jsx'
import { GROUPS, winners } from './awards.js'
import { Avatar, Burst, CountUp, Echo, Remove, Slide, Title, Typing, Wall, WhenNear } from './bits.jsx'
import { Fights, Quiz, Score, SwearJar, SwearTop } from './Games.jsx'
import { num, Points } from './now.js'
import Stack from './reactbits/Stack.jsx'

// Every folder in src/photos is a slide with its own pile of pictures. Everything in there gets published.
// The names are the captions: "01. Food/02. Funniest photo - Jul 22.jpg". Numbers at the start are only for the order,
// and names a camera or Telegram made up, like photo_2026-05-22.jpg, aren't shown.
const ALBUMS = {}
const ALBUM_BACKS = ['#ff9ccf', '#ffb454', '#ffdf3a', '#ff5b1f', '#ffb454', '#ffdf3a', '#7fe3c0', '#ffdf3a', '#ff9ccf', '#7fe3c0', '#b6f03c', '#ffdf3a']
const unnumbered = (name) => name.replace(/^\d+\. /, '')
for (const [path, src] of Object.entries(import.meta.glob('./photos/*/*.{jpg,jpeg,png,webp,JPG,JPEG,PNG}', { eager: true, query: '?url', import: 'default' }))) {
  const [folder, file] = path.split('/').slice(2)
  const name = unnumbered(file.replace(/\.\w+$/, ''))
  ;(ALBUMS[unnumbered(folder)] ??= []).push({ src, caption: /_|\d{5}|\d-\d/.test(name) ? [] : name.split(' - ') })
}

const longDate = (date) => new Date(date).toLocaleDateString(undefined, { dateStyle: 'long' })

function duration(seconds) {
  const minutes = Math.round(seconds / 60)
  if (minutes < 1) return `${seconds} seconds`
  const hours = Math.floor(minutes / 60)
  return `${hours ? `${hours} h ` : ''}${minutes % 60} min`
}

// `s` comes from stats() or from the shared file, which has no messages to play or list.
export default function Story({ s, chats, onSkip }) {
  const [score, setScore] = useState({ right: 0, asked: 0 })
  if (!s.total) return null
  const years = Object.keys(s.years).filter((y) => s.years[y])
  const addPoint = (right) => setScore((old) => ({ right: old.right + right, asked: old.asked + 1 }))
  const won = s.people.length > 1 ? GROUPS.flatMap((g) => g.awards).filter((a) => s.awards[a.title]) : []
  const names = [...new Set([...s.people.map(([name]) => name), ...won.flatMap((a) => winners(a, s.awards[a.title][0]))])]
  const awards = (look) => {
    const group = GROUPS.find((g) => g.look === look)
    const here = group.awards.filter((a) => won.includes(a))
    return here.length > 0 && <Awards group={group} won={here} first={won.indexOf(here[0]) + 1} total={won.length} rows={s.awards} onSkip={onSkip} />
  }
  const albums = Object.entries(ALBUMS).map(([title, pictures], i) => <Photos key={title} title={title} pictures={pictures} back={ALBUM_BACKS[i % ALBUM_BACKS.length]} />)
  const slides = (
    <>
      <Slide className="total">
        <Wall />
        <Title>Your chats added up to</Title>
        <p className="bubble big" style={{ '--chars': num(s.total).length }}><CountUp value={s.total} /></p>
        <p>messages in {years.length > 1 ? 'two years' : years[0]}</p>
      </Slide>
      {years.length > 1 && (
        <Slide className="years">
          {years.map((y) => (
            <div key={y} style={{ '--share': s.years[y] / s.total }}>
              <h2>{y}</h2>
              <p><CountUp value={s.years[y]} /> messages</p>
            </div>
          ))}
        </Slide>
      )}
      {s.chats.length > 1 && <Ranking className="chats" title="Your loudest chats" rows={s.chats} />}
      {s.swears.length > 3 && <SwearTop swears={s.swears} onSkip={onSkip} />}
      {s.rare.length > 0 && (
        <Quiz
          key={`rare${s.rare.length}`}
          className="rare"
          title="Who invented this word?"
          intro={`${num(s.once)} swear words were used only once all year. These are the least popular ones.`}
          items={s.rare}
          names={names}
          onSkip={onSkip}
        />
      )}
      {s.facts.swears > 3 && <SwearJar count={s.facts.swears} words={[...s.swears, ...s.rare, ...s.swears.slice(0, 5)].map(([word]) => word)} />}
      {awards('swears')}
      {s.fights.length > 0 && <Fights fights={s.fights} onSkip={onSkip} />}
      {awards('fights')}
      {s.people.length > 2 && <Guess rows={s.people} />}
      {s.people.length === 2 && <Ranking className="people" title="Who sent the most messages" rows={s.people} />}
      {albums[0]}
      {awards('records')}
      {s.quotes.length > 0 && (
        <Quiz key={`quotes${s.quotes.length}`} className="said" title="Who said it?" intro="All real. Nobody was hacked." items={s.quotes} names={names} onSkip={onSkip} />
      )}
      {awards('run')}
      {s.phrases.length > 0 && <Phrases phrases={s.phrases} onSkip={onSkip} />}
      {s.jokes.length > 0 && <Jokes jokes={s.jokes} onSkip={onSkip} />}
      {albums[1]}
      {awards('friends')}
      {s.videos.count > 0 && <Videos videos={s.videos} chats={chats} />}
      {albums[2]}
      {awards('talk')}
      <BusiestDay day={s.day} />
      {awards('words')}
      {albums[3]}
      <Hour hour={s.hour} />
      {awards('plans')}
      {albums[4]}
      {awards('sends')}
      <Facts facts={s.facts} />
      {albums[5]}
      {awards('habits')}
      {s.emoji.length > 0 && <Emoji emoji={s.emoji} />}
      {awards('hobbies')}
      {albums[6]}
      {awards('style')}
      {awards('album')}
      {albums[7]}
      {awards('life')}
      {albums[8]}
      {s.moments.length > 0 && <Moments moments={s.moments} onSkip={onSkip} />}
      {awards('lines')}
      {albums[9]}
      {awards('nice')}
      {albums.slice(10)}
      {won.length > 0 && <Trophies won={won} rows={s.awards} />}
      {s.people.length > 2 && <Score score={score} />}
      {s.first && s.first !== s.latest && (
        <Slide className="ends">
          <Title>It started with</Title>
          <Quote message={s.first} wait="0.5s" />
          <Title>and the latest is</Title>
          <Quote message={s.latest} wait="2s" />
        </Slide>
      )}
    </>
  )
  return (
    <div id="story">
      <Progress key={Children.toArray(slides.props.children).length} />
      <Points.Provider value={addPoint}>{slides}</Points.Provider>
    </div>
  )
}

function Progress() {
  const ref = useRef()
  const [at, setAt] = useState({ slide: 0, of: 0 })
  useEffect(() => {
    const slides = [...ref.current.parentElement.querySelectorAll('.slide')]
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setAt({ slide: slides.indexOf(e.target), of: slides.length })
      },
      { threshold: 0.5 },
    )
    slides.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])
  return (
    <nav className="progress" ref={ref} aria-label="Slides">
      <div>
        {Array.from({ length: at.of }, (_, i) => (
          <button
            key={i}
            className={i <= at.slide ? 'on' : ''}
            aria-label={`Slide ${i + 1} of ${at.of}`}
            aria-current={i === at.slide ? 'step' : undefined}
            onClick={() => ref.current.parentElement.querySelectorAll('.slide')[i].scrollIntoView()}
          />
        ))}
      </div>
    </nav>
  )
}

const Rows = ({ rows }) => (
  <ol>
    {rows.map(([name, count], i) => (
      <li key={i} style={{ '--i': rows.length - 1 - i, '--chars': Math.max(name.length, 8) }}>
        <Avatar name={name} /><span>{name}</span><small><CountUp value={count} /></small>
      </li>
    ))}
  </ol>
)

const Ranking = ({ className, title, rows }) => (
  <Slide className={`ranking ${className}`}>
    <Title>{title}</Title>
    <Rows rows={rows} />
  </Slide>
)

// Names come in a random order until someone guesses or asks for the answer.
function Guess({ rows }) {
  const title = useRef()
  const addPoint = useContext(Points)
  const [guess, setGuess] = useState()
  const [order] = useState(() => rows.map(() => Math.random()))
  const answer = rows[0][0]
  const names = rows.map(([name], i) => [name, order[i]]).sort((a, b) => a[1] - b[1])

  function reveal(name) {
    setGuess(name)
    if (name) addPoint(name === answer)
    title.current.focus({ preventScroll: true })
  }

  return (
    <Slide className="ranking people">
      <h2 ref={title} tabIndex={-1}>Who sent the most messages{guess === undefined && '?'}</h2>
      {guess === undefined ? (
        <>
          <p>Take a guess.</p>
          <div className="guesses">
            {names.map(([name], i) => (
              <button key={i} style={{ '--i': i }} onClick={() => reveal(name)}><Avatar name={name} /><span>{name}</span></button>
            ))}
          </div>
          <button className="button plain" onClick={() => reveal(null)}>Just show me</button>
        </>
      ) : (
        <>
          <Rows rows={rows} />
          {guess !== null && (
            <p className="verdict" role="status" style={{ '--i': rows.length }}>
              {guess === answer ? 'You guessed it!' : `You guessed ${guess}. It was ${answer}.`}
            </p>
          )}
        </>
      )}
    </Slide>
  )
}

function Phrases({ phrases, onSkip }) {
  const [[top, count], ...rest] = phrases
  return (
    <Slide className="phrases">
      <Echo>{top}</Echo>
      <Title>The message sent the most</Title>
      <p key={top} className="bubble big" style={{ '--chars': Math.max(top.length, 5) }}>{top}</p>
      <p className="times"><CountUp value={count} /> times</p>
      {rest.length > 0 && (
        <ul>{rest.map(([phrase, n]) => <li key={phrase}>{phrase} <strong>{num(n)}</strong></li>)}</ul>
      )}
      {onSkip && <button className="button plain" onClick={() => onSkip(top)}>Not this one</button>}
    </Slide>
  )
}

function Photos({ title, pictures, back }) {
  const next = useRef()
  const [at, setAt] = useState(0)
  return (
    <Slide className="awards photos" style={{ background: back }}>
      <div className="about">
        <Title>{title}</Title>
        <p className="count">{at + 1} of {pictures.length}. Swipe them away.</p>
        {pictures.length > 1 && <div className="pickers"><button className="button ink" onClick={() => next.current?.()}>Next picture</button></div>}
      </div>
      <div className="deck">
        <WhenNear>
          <Stack nextRef={next} onChange={setAt} layout="pile" spread={0.6} frame={12} radius={22} shadow={false} tilt={18} cards={pictures.map(({ src, caption: [name, detail] }) => (
            <figure key={src}>
              <img src={src} alt="" draggable={false} />
              {name && <figcaption>{name}{detail && <small>{detail}</small>}</figcaption>}
            </figure>
          ))} />
        </WhenNear>
      </div>
    </Slide>
  )
}

function Videos({ videos, chats }) {
  const playable = useMemo(() => chats.flatMap((c) => c.messages.filter((m) => m.video)), [chats])
  const [playing, setPlaying] = useState()
  const [progress, setProgress] = useState(0)
  useEffect(() => () => URL.revokeObjectURL(playing?.url), [playing])

  function playRandom() {
    const others = playable.length > 1 ? playable.filter((m) => m !== playing?.message) : playable
    const message = others[Math.floor(Math.random() * others.length)]
    setProgress(0)
    setPlaying({ message, url: URL.createObjectURL(message.video) })
  }

  return (
    <Slide className="videos">
      <div className={`round${playing ? ' playing' : ''}`} style={{ '--chars': Math.max(num(videos.count).length, 2), '--progress': progress }}>
        {playing ? (
          <video
            src={playing.url}
            autoPlay
            playsInline
            onTimeUpdate={(e) => setProgress(e.target.currentTime / e.target.duration || 0)}
            onEnded={() => setPlaying()}
          />
        ) : (
          <b><CountUp value={videos.count} /></b>
        )}
        <svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="48.5" pathLength="1" /></svg>
      </div>
      <div className="about">
        <Title>video messages</Title>
        <p>
          {playing
            ? `${playing.message.from}, ${longDate(playing.message.date)}`
            : videos.seconds > 0 && `${duration(videos.seconds)} if you watched them all`}
        </p>
        {playable.length > 0 && (
          <div className="pickers">
            <button className="button plain" onClick={playRandom}>{playing ? 'Another one' : 'Play a random one'}</button>
            {playing && <button className="button plain" onClick={() => setPlaying()}>Stop</button>}
          </div>
        )}
        <ol>
          {videos.people.map(([name, n], i) => (
            <li key={i} style={{ '--i': i }}><Avatar name={name} /><span>{name}</span><small>{num(n)}</small></li>
          ))}
        </ol>
      </div>
    </Slide>
  )
}

function Jokes({ jokes, onSkip }) {
  return (
    <Slide className="jokes">
      <Title>You had to be there</Title>
      <ul>
        {jokes.map(([joke, count], i) => (
          <li key={joke} style={{ '--i': i, '--size': Math.sqrt(count / jokes[0][1]) }}>
            <span>{joke}</span> <small>{num(count)}</small>
            {onSkip && <Remove what={joke} onClick={() => onSkip(joke)} />}
          </li>
        ))}
      </ul>
    </Slide>
  )
}

function Moments({ moments, onSkip }) {
  return (
    <Slide className="moments">
      <Title>Remember this?</Title>
      <ol>
        {moments.map(([date, emoji, title, line], i) => (
          <li key={title} style={{ '--i': i }}>
            <time dateTime={date}>{new Date(`${date}T00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</time>
            <i aria-hidden="true">{emoji}</i>
            <div><b>{title}</b><p>{line}</p></div>
            {onSkip && <Remove what={title} onClick={() => onSkip(title)} />}
          </li>
        ))}
      </ol>
    </Slide>
  )
}

function Facts({ facts: { silence, minute, letters, quiet, photos } }) {
  const [hours, since] = silence
  const [sent, photoDay, most] = photos
  const rows = [
    ['Busiest minute', `${num(minute[1])} messages`, new Date(minute[0]).toLocaleString(undefined, { dateStyle: 'long', timeStyle: 'short' })],
    sent > 0 && ['Photos sent', num(sent), `${num(most)} of them on ${longDate(`${photoDay}T00:00`)}`],
    hours >= 2 && ['Longest silence', `${num(Math.floor(hours))} hours`, `starting ${longDate(since)}`],
    quiet > 0 && ['Days of peace', num(quiet), 'without a single message'],
    letters > 1800 && ['Typed altogether', `${num(Math.round(letters / 1800))} pages`, `if all ${num(letters)} characters were a book`],
  ].filter(Boolean)
  return (
    <Slide className="facts">
      <Title>Meanwhile, the whole chat</Title>
      <dl>
        {rows.map(([title, big, detail], i) => (
          <div key={title} style={{ '--i': i }}>
            <dt>{title}</dt>
            <dd><b>{big}</b> <span>{detail}</span></dd>
          </div>
        ))}
      </dl>
    </Slide>
  )
}

function BusiestDay({ day: [day, count] }) {
  const date = new Date(`${day}T00:00`)
  const part = (options) => date.toLocaleDateString(undefined, options)
  return (
    <Slide className="busiest">
      <div className="calendar">
        <div className="sheet">
          <span>{part({ month: 'long' })} {day.slice(0, 4)}</span>
          <b>{date.getDate()}</b>
          <span>{part({ weekday: 'long' })}</span>
        </div>
        {[2, 1, 0].map((i) => <i key={i} className="sheet" style={{ '--i': i }} aria-hidden="true" />)}
      </div>
      <div className="about">
        <Title>The day nobody put the phone down</Title>
        <p><strong><CountUp value={count} /></strong> messages in one day</p>
      </div>
    </Slide>
  )
}

function Hour({ hour: [hour, count] }) {
  const time = new Date(2026, 0, 1, hour).toLocaleTimeString(undefined, { hour: 'numeric' })
  return (
    <Slide className="hour">
      <div className="about">
        <Title>The chats were loudest around</Title>
        <p className="big">{time}</p>
        <p><CountUp value={count} /> messages were sent in that hour of the day</p>
      </div>
      <svg className="dial" viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r="49" />
        {Array.from({ length: 12 }, (_, i) => (
          <rect key={i} x="48.5" y="5" width="3" height={i % 3 ? 5 : 10} rx="1.5" transform={`rotate(${i * 30} 50 50)`} />
        ))}
        <rect className="hand" x="47" y="24" width="6" height="30" rx="3" style={{ '--to': `${720 + (hour % 12) * 30}deg` }} />
        <rect className="hand long" x="48.2" y="12" width="3.6" height="42" rx="1.8" style={{ '--to': '1800deg' }} />
        <circle className="pin" cx="50" cy="50" r="4" />
      </svg>
    </Slide>
  )
}

function Emoji({ emoji: [[top, count], ...rest] }) {
  const all = [top, ...rest.map(([e]) => e)]
  const [taps, setTaps] = useState(0)
  return (
    <Slide className="emoji">
      <div className="rain" aria-hidden="true">
        {Array.from({ length: 18 }, (_, i) => (
          <i key={i} style={{ left: `${i % 2 ? 76 + ((i * 7) % 21) : (i * 5) % 21}%`, '--i': (i * 7) % 18, '--size': 1 + ((i * 3) % 4) * 0.5 }}>
            {`${all[i % all.length]}\uFE0F`}
          </i>
        ))}
      </div>
      <Title>The emoji sent the most</Title>
      <button className="face" aria-label="Throw some more" onClick={() => setTaps(taps + 1)}>
        {taps > 0 && <Burst key={taps} items={all} />}
        <span>{`${top}\uFE0F`}</span>
      </button>
      <p>sent <CountUp value={count} /> times</p>
      {rest.length > 0 && <ul>{rest.map(([e, n]) => <li key={e}>{`${e}\uFE0F ${num(n)}`}</li>)}</ul>}
    </Slide>
  )
}

function Quote({ message, wait }) {
  return (
    <figure style={{ '--wait': wait }}>
      <Typing />
      <blockquote>{message.text}</blockquote>
      <figcaption>{message.from}, {longDate(message.date)}</figcaption>
    </figure>
  )
}
