import { lazy, Suspense, useContext, useEffect, useRef, useState } from 'react'
import { Avatar, Burst, Confetti, CountUp, Remove, Slide, Title, Typing, WhenNear } from './bits.jsx'
import { num, Points } from './now.js'

// If this file can't load (bad Wi-Fi, or the site was updated meanwhile), the jar just shows the words instead of breaking the page.
const FallingText = lazy(() => import('./reactbits/FallingText.jsx').catch(() => ({ default: ({ text }) => <p className="words">{text}</p> })))
const shuffle = (list) => list.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1])

// `items` are [text, who wrote it]. Four names to choose from, and every answer counts for the score.
export function Quiz({ className, title, intro, items, names, onSkip }) {
  const answer = useContext(Points)
  const [at, setAt] = useState(0)
  const [choice, setChoice] = useState()
  const [options] = useState(() => items.map(([, name]) => shuffle([name, ...shuffle(names.filter((n) => n !== name)).slice(0, 3)])))
  const [text, name] = items[at]

  function choose(n) {
    if (choice) return
    setChoice(n)
    answer(n === name)
  }

  return (
    <Slide className={`quiz ${className}`}>
      <Title>{title}</Title>
      <p>{intro}</p>
      <figure key={text}>
        <blockquote style={{ '--chars': Math.max(text.length, 8) }}>{text}</blockquote>
        {onSkip && <Remove what="this one" onClick={() => onSkip(text)} />}
      </figure>
      <div className="guesses" key={at}>
        {options[at].map((n, i) => (
          <button
            key={n}
            style={{ '--i': i }}
            className={choice && (n === name ? 'right' : n === choice ? 'wrong' : 'dim')}
            aria-disabled={Boolean(choice)}
            onClick={() => choose(n)}
          >
            {choice === name && n === name && <Burst items={['🎉', '⭐']} />}
            <Avatar name={n} /><span>{n}</span>
          </button>
        ))}
      </div>
      <div className="foot">
        {choice && at + 1 < items.length && <button className="button ink" onClick={() => { setAt(at + 1); setChoice() }}>Next one</button>}
        <p role="status">{choice ? (choice === name ? 'Yes!' : `Nope, it was ${name}.`) : `${at + 1} of ${items.length}`}{choice && at + 1 === items.length && ' That was the last one.'}</p>
      </div>
    </Slide>
  )
}

export function SwearTop({ swears, onSkip }) {
  const answer = useContext(Points)
  const [options] = useState(() => shuffle(swears.slice(0, 4).map(([word]) => word)))
  const [choice, setChoice] = useState()
  const [at, setAt] = useState()
  const [best, most] = swears[0]
  const reveal = (word) => {
    setChoice(word)
    if (word) answer(word === best)
  }
  return (
    <Slide className="swear-top">
      <Title>Swear word of the year</Title>
      {choice === undefined ? (
        <>
          <p>Which one did you all use the most?</p>
          <div className="guesses">
            {options.map((word, i) => <button key={word} style={{ '--i': i }} onClick={() => reveal(word)}>{word}</button>)}
          </div>
          <button className="button plain" onClick={() => reveal(null)}>Just show me</button>
        </>
      ) : (
        <>
          <p role="status">{choice ? (choice === best ? `Of course it’s ${best}.` : `Nope, ${best} wins.`) : `${best} wins.`} Tap a word to see who loves it.</p>
          <ol className="bars">
            {swears.map(([word, count, name, times], i) => (
              <li key={word} style={{ '--i': swears.length - i, '--share': count / most }}>
                <button aria-expanded={at === word} onClick={() => setAt(at === word ? undefined : word)}>
                  <b>{word}</b>
                  <span>{at === word ? `${name} ${num(times)}×` : <CountUp value={count} />}</span>
                </button>
                {onSkip && <Remove what={word} onClick={() => onSkip(word)} />}
              </li>
            ))}
          </ol>
        </>
      )}
    </Slide>
  )
}

export function SwearJar({ count, words }) {
  const [shakes, setShakes] = useState(0)
  const money = Math.round(count / 4)
  return (
    <Slide className="jar">
      <div className="about">
        <Title>If the chat had a swear jar</Title>
        <p className="bubble big" style={{ '--chars': num(money).length + 1 }}>$<CountUp value={money} /></p>
        <p>25¢ for each of the {num(count)} swear words. Grab them and throw them around.</p>
        <button className="button ink" onClick={() => setShakes(shakes + 1)}>Shake the jar</button>
      </div>
      <div className="glass" aria-hidden="true">
        <WhenNear>
          <Suspense fallback={null}>
            <FallingText key={shakes} text={words.join(' ')} trigger="scroll" variant="tiles" bounciness={0.45} scatter={1} fontSize="inherit" />
          </Suspense>
        </WhenNear>
      </div>
    </Slide>
  )
}

export function Fights({ fights, onSkip }) {
  const [at, setAt] = useState(0)
  const fight = fights[at] ?? fights[0]
  return (
    <Slide className="fight">
      <Title>Pointless arguments</Title>
      <div className="names">
        {fights.map(({ title }, i) => <button key={title} style={{ '--i': i }} aria-pressed={fight.title === title} onClick={() => setAt(i)}>{title}</button>)}
      </div>
      <Fight key={fight.title} fight={fight} />
      {onSkip && <button className="button plain" onClick={() => onSkip(fight.title)}>Remove this argument</button>}
    </Slide>
  )
}

const LIMIT = 9

// Tap a side to pull the rope, and the real argument plays underneath.
function Fight({ fight: { sides, count, minutes, lines } }) {
  const [pull, setPull] = useState(0)
  const [shown, setShown] = useState(0)
  const thread = useRef()
  const playing = shown > 0 && shown < lines.length

  useEffect(() => {
    if (shown) thread.current.scrollTo({ top: thread.current.scrollHeight, behavior: 'smooth' })
    if (!playing) return
    const timer = setTimeout(() => setShown(shown + 1), 900 + lines[shown][0].length * 22)
    return () => clearTimeout(timer)
  }, [shown, playing, lines])

  function tug(side) {
    setPull(Math.max(-LIMIT, Math.min(LIMIT, pull + (side ? 1 : -1))))
    if (!shown) setShown(1)
  }

  return (
    <>
      <div className="rope">
        {sides.map((side, i) => (
          <button key={side} style={{ flexGrow: LIMIT + 3 + (i ? pull : -pull) }} onClick={() => tug(i)}>
            {pull === (i ? LIMIT : -LIMIT) && <Burst items={['🏆', '💥']} />}
            {side}
          </button>
        ))}
      </div>
      <div className="replay" ref={thread} tabIndex={0} role="log" aria-label="The argument">
        {lines.slice(0, shown).map(([text, name], i) => (
          <figure key={i} className={name === lines[0][1] ? '' : 'other'}>
            <figcaption>{name}</figcaption>
            <blockquote>{text}</blockquote>
          </figure>
        ))}
        {playing && <Typing />}
        {!shown && <p>Whose side are you on? Tap it, and keep tapping to pull harder.</p>}
      </div>
      <div className="foot">
        {playing && <button className="button ink" onClick={() => setShown(shown + 1)}>Faster</button>}
        {shown === lines.length && <button className="button ink" onClick={() => setShown(1)}>Again</button>}
        <p><strong>{num(count)}</strong> messages in <strong>{num(minutes)}</strong> minutes. Nobody changed their mind.</p>
      </div>
    </>
  )
}

const RANKS = [
  [0.85, 'You basically live in this chat.'],
  [0.6, 'You read everything. Even the essays.'],
  [0.35, 'You scroll past most of it, don’t you?'],
  [0, 'Are you sure you’re in this group?'],
]

export function Score({ score: { right, asked } }) {
  const share = asked ? right / asked : 0
  return (
    <Slide className="score">
      {share >= 0.6 && <Confetti key={right} />}
      <Title>How well do you know this chat?</Title>
      <p className="bubble big" style={{ '--chars': 5 }}>{right}/{asked}</p>
      <p>{asked ? RANKS.find(([from]) => share >= from)[1] : 'You skipped every guessing game. Scroll back up and play!'}</p>
    </Slide>
  )
}
