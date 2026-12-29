import React, { useRef, useState, useEffect, useMemo } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Upload,
  Play,
  Pause,
  Settings2,
  X,
  RotateCcw,
  ChevronDown,
  ChartNoAxesCombined,
  GraduationCap,
  Orbit,
  Flag,
  FlipVertical2,
  Box,
  Grid2X2,
  ArrowUpRight,
  Library,
  Pencil,
} from 'lucide-react'
import {
  sample,
  parseGame,
  variation,
  side,
  notation,
  number,
  score,
  coach,
  moveName,
  describe,
  value,
  outlook,
  outcome,
} from './chess'
import { restore, save, remember, title, timestamp, positionFor, depths } from './library'
import { analysisCache } from './analysisCache'
import { analyze } from './engine'
import Coach from './Coach'
import { lesson } from './lesson'
import { useVoices, useNarration } from './narration'
import Board, { glyph } from './Board'
import '@fontsource-variable/inter'
import '@fontsource-variable/manrope'
import '@fontsource/noto-sans-symbols-2/symbols.css'
import './styles.css'

const grades = {
  Best: ['green', '★'],
  Excellent: ['green', '✓'],
  Good: ['blue', '✓'],
  Inaccuracy: ['yellow', '?!'],
  Mistake: ['orange', '?'],
  Blunder: ['red', '??'],
  'Missed mate': ['red', '!'],
}
function Badge({ grade, small }) {
  const [color, mark] = grades[grade]
  return (
    <span title={grade} className={'badge ' + color + (small ? ' small' : '')}>
      <b>{mark}</b>
      {!small && grade}
    </span>
  )
}
function IconButton({ name, children, ...props }) {
  return (
    <button title={name} aria-label={name} {...props}>
      {children}
    </button>
  )
}
function Modal({ title, close, children }) {
  const ref = useRef()
  useEffect(() => {
    ref.current.showModal()
  }, [])
  return (
    <dialog
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="modal">
        <div className="row">
          <h2>{title}</h2>
          <IconButton name="Close" onClick={close}>
            <X />
          </IconButton>
        </div>
        {children}
      </div>
    </dialog>
  )
}
function Games({ entries, active, open, rename, close }) {
  const [editing, setEditing] = useState(null)
  const [error, fail] = useState(false)
  return (
    <Modal title="My games" close={close}>
      <p>
        {entries.length
          ? 'Saved in this browser, newest first.'
          : 'Import a PGN to save your first game in this browser.'}
      </p>
      {error && <p role="alert">This game couldn’t be read. Try importing the PGN again.</p>}
      {entries.map((entry) =>
        editing === entry.id ? (
          <form
            className="row savedGame"
            key={entry.id}
            onSubmit={(e) => {
              e.preventDefault()
              rename(entry, e.currentTarget.elements.title.value.trim())
              setEditing(null)
            }}
          >
            <input
              className="gameName"
              aria-label="Game name"
              name="title"
              autoFocus
              defaultValue={entry.name}
              placeholder={timestamp(entry)}
            />
            <button className="primary">Save</button>
            <IconButton type="button" name="Cancel" onClick={() => setEditing(null)}>
              <X />
            </IconButton>
          </form>
        ) : (
          <div className="row savedGame" key={entry.id}>
            <button
              className="openGame"
              aria-current={entry.id === active?.id}
              onClick={() => {
                try {
                  open(entry)
                } catch {
                  fail(true)
                }
              }}
            >
              <strong>{title(entry)}</strong>
              <small>
                {entry.w} vs {entry.b}
              </small>
              {entry.name && <small>{timestamp(entry)}</small>}
            </button>
            <IconButton name={'Rename ' + title(entry)} onClick={() => setEditing(entry.id)}>
              <Pencil />
            </IconButton>
          </div>
        ),
      )}
    </Modal>
  )
}

function Import({ close, load }) {
  const [name, setName] = useState('')
  const [text, set] = useState(''),
    [error, fail] = useState('')
  function submit() {
    try {
      load(parseGame(text), text.trim(), name.trim())
    } catch {
      fail(
        'Couldn’t read this game. Paste one standard chess PGN, including the move numbers. Check for missing or illegal moves.',
      )
    }
  }
  return (
    <Modal title="Import game" close={close}>
      <p>Paste your PGN from Chess.com or Lichess. Games are saved and analyzed in this browser.</p>
      <label className="nameLabel">
        Game name <small>Optional</small>
        <input
          className="gameName"
          placeholder="Use the current date and time"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      <textarea
        aria-label="PGN"
        placeholder={'[White "Player 1"]\n[Black "Player 2"]\n\n1. e4 e5 2. Nf3 Nc6 …'}
        value={text}
        onChange={(e) => {
          set(e.target.value)
          fail('')
        }}
      />
      {error && <p role="alert">{error}</p>}
      <div className="row">
        <label className="file">
          <Upload size={17} />
          Open PGN file
          <input
            type="file"
            accept=".pgn,.txt"
            onChange={async (e) => {
              const f = e.target.files[0]
              if (f) set(await f.text())
            }}
          />
        </label>
        <button className="primary" disabled={!text.trim()} onClick={submit}>
          Analyze game <ArrowRight />
        </button>
      </div>
      <button className="example" onClick={() => load(parseGame(sample))}>
        Review the sample game
      </button>
    </Modal>
  )
}

function Player({ game, color, history, children, simple }) {
  const taken = history
    .filter((m) => m.color === color && m.captured)
    .map((m) => m.captured)
    .sort((a, b) => value[a] - value[b])
  const lead = history.reduce(
    (sum, m) =>
      sum +
      ((value[m.captured] || 0) + (m.promotion ? value[m.promotion] - 1 : 0)) *
        (m.color === color ? 1 : -1),
    0,
  )
  return (
    <div className="player row">
      <div className="row name">
        <span className={'king ' + color}>♚</span>
        <strong>{game[color]}</strong>
        <span className="captured">{taken.map((type) => glyph({ type })).join('')}</span>
        {!simple && lead > 0 && <small>+{lead}</small>}
      </div>
      {children}
    </div>
  )
}
function Graph({ reviews, index, go, moves }) {
  const n = moves.length
  const points = moves.map((_, i) => [
    (1000 * (i + 0.5)) / n,
    50 - 47 * Math.tanh((reviews[i]?.played.cp ?? 0) / 380),
  ])
  const [x, y] = points[index]
  return (
    <div className="graph">
      <svg viewBox="0 0 1000 100" preserveAspectRatio="none">
        <path
          fill="#dae9e1"
          d={
            'M0,' +
            points[0][1] +
            ' L' +
            points.join(' ') +
            ' L1000,' +
            points.at(-1)[1] +
            ' V100 H0Z'
          }
        />
        <path stroke="#c2cdc7" strokeDasharray="9 6" strokeWidth="2" d="M0 50H1000" />
        <polyline
          fill="none"
          stroke="#48866c"
          strokeWidth="2"
          vectorEffect="non-scaling-stroke"
          points={points.join(' ')}
        />
        <path stroke="#1b5144" strokeWidth="3" d={`M${x},0 V100`} />
      </svg>
      <i style={{ left: x / 10 + '%', top: y + '%' }} />
      {moves.map((m, i) => (
        <button
          key={i}
          aria-label={'Jump to ' + notation(m)}
          title={notation(m) + ' · ' + score(reviews[i]?.played)}
          onClick={() => go(i)}
        />
      ))}
    </div>
  )
}
function Moves({ moves, reviews, index, go }) {
  const list = useRef()
  useEffect(() => {
    const el = list.current.querySelector('[aria-current=true]')
    if (el) list.current.scrollTop = el.offsetTop - list.current.clientHeight / 2 + 18
  }, [index, moves])
  const pairs = []
  for (const [i, m] of moves.entries()) {
    if (!pairs.length || m.color === 'w') pairs.push({ num: number(m) })
    pairs.at(-1)[m.color] = i
  }
  return (
    <section className="record">
      <div className="row">
        <h3>Game moves</h3>
        <small>
          {index + 1} / {moves.length}
        </small>
      </div>
      <Graph {...{ moves, reviews, index, go }} />
      <div className="moveList" ref={list}>
        {pairs.map((pair) => (
          <div className="pair" key={pair.num}>
            <small>{pair.num}.</small>
            {['w', 'b'].map((c) => {
              const i = pair[c],
                m = moves[i],
                r = reviews[i]
              return m ? (
                <button key={c} aria-current={index === i} onClick={() => go(i)}>
                  <span>{m.san}</span>
                  {r && <Badge small grade={r.grade} />}
                  <small>{score(r?.played)}</small>
                </button>
              ) : (
                <span key={c} />
              )
            })}
          </div>
        ))}
      </div>
    </section>
  )
}
function Details({ line, color }) {
  return (
    <details>
      <summary>
        Engine details <ChevronDown />
      </summary>
      <p>
        Depth {line.depth} · Selective depth {line.seldepth} · {line.nodes.toLocaleString()} nodes ·{' '}
        {line.nps.toLocaleString()} nodes/s · {line.time} ms
      </p>
      {line.wdl && (
        <p>
          {side(color)} win / draw / loss estimate
          <br />
          {line.wdl.map((x) => (x / 10).toFixed(1) + '%').join(' / ')}
        </p>
      )}
      <p>
        Scores favor White when positive and Black when negative. One point is roughly a pawn. M
        means forced mate. Estimates assume engine-level play.
      </p>
    </details>
  )
}
function Review({ review: r, move, start, status, ready, options, selected, why, choose }) {
  if (!r)
    return (
      <div className="review">
        <h2>{notation(move)}</h2>
        <p>{ready ? 'Looking for the strongest continuation…' : status}</p>
      </div>
    )
  const { best, played, grade } = r
  const bestOption = options.find((o) => o.line === best)
  const pick = selected ?? bestOption
  const { line, effect } = pick
  const lineTitle =
    line === best ? 'Best line' : line === played ? 'Played line' : 'Alternative line'
  const alternatives = options.filter((o) => o.tone === 'option')
  const showingReply = why && effect.reply
  const compared = pick.tone === 'option' ? pick : bestOption
  const difference = (compared.line.cp - played.cp) * (move.color === 'w' ? 1 : -1)
  return (
    <div className="review">
      <div className="row verdict">
        <h2>{notation(move)}</h2>
        <Badge grade={grade} />
        {selected && (
          <button className="compare" onClick={() => choose(null)}>
            <RotateCcw /> Compare
          </button>
        )}
      </div>
      <div className="choices">
        {options
          .filter((o) => o.tone !== 'option')
          .map((o) => (
            <button
              className={'choice ' + o.tone}
              key={o.label}
              aria-pressed={selected === o}
              onClick={() => choose(o)}
            >
              <span className="row">
                <span className="key">{o.label}</span>
                <strong>{moveName(o.move)}</strong>
                <b>{score(o.line)}</b>
              </span>
              <span className="reason">{o.effect.text}</span>
            </button>
          ))}
      </div>
      {alternatives.length > 0 && (
        <div className="otherMoves">
          {alternatives.map((o) => (
            <button key={o.label} aria-pressed={selected === o} onClick={() => choose(o)}>
              <small>
                {o.label} · {score(o.line)}
              </small>
              {moveName(o.move)}
            </button>
          ))}
        </div>
      )}
      {pick.tone === 'option' && (
        <p className="optionReason" aria-live="polite">
          {effect.text}
        </p>
      )}
      {showingReply &&
        effect.text !== describe(effect.arrow, true) &&
        !effect.arrow.san.endsWith('#') && (
          <p className="optionReason">{describe(effect.arrow, true)}</p>
        )}
      <div className="row actions">
        {showingReply ? (
          <button className="showEffect" onClick={() => start(line, lineTitle, false, 2)}>
            {effect.arrow.san.endsWith('#')
              ? 'Show checkmate'
              : effect.arrow.captured
                ? 'Show capture'
                : 'Show reply'}{' '}
            <ArrowRight />
          </button>
        ) : (
          effect.arrow && (
            <button className="showEffect" onClick={() => choose(pick, !why)}>
              {why ? 'Show move' : effect.reply ? 'See reply' : 'Show why'} <ArrowRight />
            </button>
          )
        )}
        <button className="primary" onClick={() => start(line, lineTitle, true)}>
          <Play fill="currentColor" />{' '}
          {line === best ? 'Play best line' : line === played ? 'Replay move' : 'Play this line'}
        </button>
      </div>
      <div className="edge">
        {compared.line === played
          ? 'You played Stockfish’s first choice.'
          : compared.line.mate != null || played.mate != null
            ? 'Played · ' +
              outlook(played) +
              ' / ' +
              compared.label +
              ' · ' +
              outlook(compared.line)
            : difference === 0
              ? 'Both moves score the same.'
              : moveName(compared.move) +
                ' is ' +
                (Math.abs(difference) / 100).toFixed(2) +
                ' points ' +
                (difference > 0 ? 'better' : 'worse') +
                ' for ' +
                side(move.color) +
                '.'}
      </div>
    </div>
  )
}
function Line({ path, step, go, exit, move }) {
  const last = path.moves[step - 1]
  const sequence = useRef()
  useEffect(() => {
    const list = sequence.current
    const el = list.querySelector('[aria-current=true]')
    list.scrollTop = el ? el.offsetTop - list.clientHeight / 2 : 0
  }, [step])
  return (
    <div className="review">
      <div className="row">
        <h2>{path.title}</h2>
        <strong>{score(path.line)}</strong>
      </div>
      <p>
        {last
          ? describe(last)
          : side(move.color) + ' to move. Step forward to see the continuation.'}
      </p>
      <strong className="outcome">{outcome(path.line, path.moves)}</strong>
      <div className="sequence" ref={sequence}>
        {path.moves.map((m, i) => (
          <button aria-current={step === i + 1} key={i} onClick={() => go(i + 1)}>
            {m.color === 'w' || !i ? notation(m) : m.san}
          </button>
        ))}
      </div>
      <div className="row">
        <button className="back" onClick={exit}>
          <RotateCcw />
          Back to game
        </button>
        <small>
          {step} / {path.moves.length}
        </small>
      </div>
      <Details line={path.line} color={move.color} />
    </div>
  )
}
function Moments({ moves, reviews, go }) {
  const [filter, setFilter] = useState('both')
  const items = moves
    .map((m, i) => ({ m, i, r: reviews[i] }))
    .filter(
      ({ m, r }) =>
        r &&
        (filter === 'both' || m.color === filter) &&
        (r.swing >= 0.045 ||
          r.grade === 'Missed mate' ||
          r.grade === 'Blunder' ||
          m.san.endsWith('#')),
    )
    .sort((a, b) => b.r.swing - a.r.swing)
  return (
    <div className="moments">
      <div className="row">
        <h3>Turning points</h3>
        <select aria-label="Filter side" value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="both">Both sides</option>
          <option value="w">White</option>
          <option value="b">Black</option>
        </select>
      </div>
      {!items.length && <p>No turning points found so far.</p>}
      {items.map(({ i, m, r }) => (
        <button className="moment" key={i} onClick={() => go(i)}>
          <div className="row">
            <strong>{moveName(m)}</strong>
            <Badge grade={r.grade} />
          </div>
          <small>
            Move {number(m)} · {side(m.color)}
          </small>
        </button>
      ))}
    </div>
  )
}
function App() {
  const [initial] = useState(restore)
  const [entries, setEntries] = useState(initial.games)
  const [activeId, setActiveId] = useState(initial.active?.id)
  const active = entries.find((entry) => entry.id === activeId)
  const [warning, setWarning] = useState(initial.warning)
  const [game, setGame] = useState(initial.game),
    [index, setIndex] = useState(Math.max(0, initial.position - 1)),
    [reviews, setReviews] = useState({})
  const [three, setThree] = useState(true),
    [available, setAvailable] = useState(true),
    [flipped, flip] = useState(false),
    [tilt, setTilt] = useState(32)
  const [dialog, show] = useState(''),
    [depth, setDepth] = useState(initial.depth ?? 14),
    [full, setFull] = useState(initial.full ?? false),
    [error, fail] = useState(false)
  const [mode, setMode] = useState('coach')
  const analysis = mode === 'analysis'
  const moments = mode === 'moments'
  const [chapter, setChapter] = useState(null)
  const [yaw, rotate] = useState(0)
  const [sound, setSound] = useState(true)
  const [voiceName, setVoiceName] = useState('')
  const voices = useVoices()
  const voice = voices.find((v) => v.name === voiceName) ?? voices[0]
  const [path, setPath] = useState(null),
    [step, setStep] = useState(0),
    [playing, play] = useState(false),
    [begin, setBegin] = useState(initial.position === 0)
  const [ready, setReady] = useState(false)
  const [selection, setSelection] = useState(null)
  const stage = useRef()
  const current = useRef(index)
  current.current = index
  const { moves } = game,
    move = moves[index],
    review = reviews[index]
  const count = Object.keys(reviews).length,
    complete = count === moves.length
  function reset() {
    setChapter(null)
    setSelection(null)
    setReady(false)
    setReviews({})
    fail(false)
    setPath(null)
    play(false)
  }
  function go(i) {
    setChapter(null)
    setSelection(null)
    setIndex(i)
    setPath(null)
    setBegin(false)
    play(false)
    if (moments) setMode('coach')
  }
  function openGame(g, entry) {
    const position = positionFor(entry, g)
    reset()
    setGame(g)
    setActiveId(entry?.id)
    go(Math.max(0, position - 1))
    setBegin(position === 0)
    flip(false)
    rotate(0)
    show('')
  }
  function storeEntry(entry) {
    try {
      save(entry)
    } catch {
      setWarning(true)
    }
    setEntries((list) =>
      list.some((e) => e.id === entry.id)
        ? list.map((e) => (e.id === entry.id ? entry : e))
        : [entry, ...list],
    )
  }
  function load(g, pgn, name) {
    if (!pgn) return openGame(g)
    const existing = entries.find((e) => e.pgn === pgn)
    const entry = existing
      ? { ...existing, name: name || existing.name }
      : { id: Date.now(), pgn, name, w: g.w, b: g.b }
    storeEntry(entry)
    openGame(g, entry)
  }
  useEffect(() => {
    try {
      remember(activeId, begin ? 0 : index + 1, depth, full)
    } catch {
      setWarning(true)
    }
  }, [activeId, index, begin, depth, full])
  useEffect(() => {
    let cancelled = false
    let stop
    async function run() {
      const cache = activeId ? await analysisCache(activeId, depth, full) : null
      if (cancelled) return
      const saved = cache?.reviews ?? {}
      setReviews(saved)
      stop = analyze(
        moves,
        depth,
        full,
        current,
        saved,
        (i, r) => {
          cache?.save(i, r)
          setReviews((prev) => ({ ...prev, [i]: r }))
        },
        () => setReady(true),
        () => fail(true),
      )
    }
    run()
    return () => {
      cancelled = true
      stop?.()
    }
  }, [activeId, moves, depth, full])
  function start(line, title, auto = false, initial = 1) {
    setPath({ title, line, moves: variation(move.before, line.pv) })
    setStep(auto ? 0 : initial)
    play(auto)
  }
  const simple = mode === 'coach'
  const guide = useMemo(
    () => (simple && review ? lesson(move, review, moves.slice(index + 1, index + 4)) : null),
    [simple, review, move, moves, index],
  )
  const cue = guide?.steps[chapter]
  useEffect(() => {
    if (cue && matchMedia('(max-width:900px)').matches) stage.current.scrollIntoView()
  }, [!!cue])
  const pos = cue ? chapter : path ? step : begin ? 0 : index + 1,
    max = cue ? guide.steps.length - 1 : path ? path.moves.length : moves.length
  const failed = useNarration(playing && cue, sound ? voice : null, () => {
    if (pos === max) play(false)
    else setChapter(pos + 1)
  })
  function watch() {
    if (!cue || (!playing && pos === max)) {
      setSelection(null)
      setChapter(0)
      play(true)
    } else play(!playing)
  }
  function tab(mode) {
    setSelection(null)
    setPath(null)
    setChapter(null)
    play(false)
    setMode(mode)
  }
  function choose(option, why = false) {
    play(false)
    setSelection(option ? { option, why } : null)
  }
  function seek(n, auto = false) {
    if (n < 0 || n > max) return
    if (cue) setChapter(n)
    else if (path) setStep(n)
    else {
      setSelection(null)
      setIndex(Math.max(0, n - 1))
      setBegin(!n)
      if (moments) setMode('coach')
    }
    play(auto && n < max)
  }
  useEffect(() => {
    if (playing && !cue) {
      const timer = setTimeout(() => seek(pos + 1, true), pos === 0 ? 650 : 1550)
      return () => clearTimeout(timer)
    }
  }, [playing, pos, !!cue])
  useEffect(() => {
    function onKey(e) {
      if (dialog || e.target.matches('input,select,textarea')) return
      if (e.key === 'ArrowLeft') seek(pos - 1)
      if (e.key === 'ArrowRight') seek(pos + 1)
      if (e.key === 'Escape' && (path || cue)) go(index)
      if (e.code === 'Space' && cue && !e.target.closest('button')) {
        e.preventDefault()
        watch()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })
  const played = path ? path.moves[step - 1] : begin ? null : move
  const options = useMemo(
    () => (analysis && review ? coach(move, review) : []),
    [analysis, move, review],
  )
  const selected = selection?.option
  const why = selection?.why
  const preview = !cue && !path && !begin && !moments && !playing && review
  const compare = preview && !selected && review.best.pv[0] !== move.lan
  const displayed = compare ? null : preview && selected ? selected.move : played
  const fen = cue?.fen ?? displayed?.after ?? move.before
  const arrow = cue
    ? cue.arrow
    : compare
      ? move
      : preview && why
        ? selected.effect.arrow
        : displayed
  const recommended = compare
    ? (guide?.first ?? options.find((o) => o.line === review.best).move)
    : null
  const tone = cue
    ? cue.tone
    : preview && !compare
      ? why && selected?.effect.reply
        ? 'danger'
        : (selected?.tone ?? 'good')
      : 'move'
  const history = cue
    ? moves.slice(0, index).concat(cue.moves)
    : path
      ? moves.slice(0, index).concat(path.moves.slice(0, step))
      : moves.slice(0, index).concat(displayed ?? [])
  const status = error
    ? 'Engine unavailable'
    : complete
      ? 'Stockfish 19'
      : ready
        ? 'Analyzing ' + Math.round((count / moves.length) * 100) + '%'
        : full
          ? 'Loading 95 MB engine…'
          : 'Loading Stockfish…'
  const toggle = () => {
    if (cue) return watch()
    if (pos === max) seek(0, true)
    else {
      setSelection(null)
      play(!playing)
    }
  }
  return (
    <>
      <header>
        <div className="row shell">
          <div className="brand">
            <img src="/knight.svg" />
            Knightline
          </div>
          <div className="row tools">
            <button
              className="engine"
              title="Engine settings"
              onClick={() => {
                play(false)
                show('settings')
              }}
            >
              <span className={'dot ' + (error ? 'red' : 'green')} />
              {status}
            </button>
            <button
              className="gamesButton"
              aria-label="My games"
              title="My games"
              onClick={() => {
                play(false)
                show('games')
              }}
            >
              <Library />
              <span>My games</span>
            </button>
            <IconButton
              name="Settings"
              onClick={() => {
                play(false)
                show('settings')
              }}
            >
              <Settings2 />
            </IconButton>
            <button
              className="primary"
              onClick={() => {
                play(false)
                show('import')
              }}
            >
              <Upload />
              Import PGN
            </button>
          </div>
        </div>
      </header>
      {!complete && !error && (
        <progress aria-label="Analysis progress" value={count} max={moves.length} />
      )}
      {warning && (
        <div role="alert" className="shell">
          Browser storage is unavailable or full. Changes may be lost on refresh.
        </div>
      )}
      <main className={cue ? 'shell lesson' : 'shell'}>
        <div className="stage" ref={stage}>
          <Player {...{ game, history, simple }} color={flipped ? 'w' : 'b'}>
            <div className="segmented">
              <button aria-pressed={!three} onClick={() => setThree(false)}>
                <Grid2X2 />
                2D
              </button>
              <button
                disabled={!available}
                title={available ? '3D chessboard' : 'WebGL is unavailable'}
                aria-pressed={three}
                onClick={() => setThree(true)}
              >
                <Box />
                3D
              </button>
            </div>
          </Player>
          <Board
            {...{ fen, flipped, three, tilt, arrow, tone, recommended, yaw, rotate, cue }}
            disable3d={() => {
              setThree(false)
              setAvailable(false)
            }}
          />
          <Player {...{ game, history, simple }} color={flipped ? 'b' : 'w'}>
            <div className="row boardTools">
              {three && (
                <button onClick={() => rotate(yaw ? 0 : 45)} title="Drag the board to rotate">
                  <Orbit />
                  {yaw ? 'Reset view' : 'Rotate'}
                </button>
              )}
              <IconButton
                name="Flip board"
                onClick={() => {
                  rotate(0)
                  flip(!flipped)
                }}
              >
                <FlipVertical2 />
              </IconButton>
            </div>
          </Player>
          <div className="media">
            <input
              type="range"
              aria-label={cue ? 'Lesson progress' : path ? 'Line progress' : 'Game progress'}
              min="0"
              max={max}
              value={pos}
              onChange={(e) => seek(+e.target.value)}
              style={{ '--percent': (pos / max) * 100 + '%' }}
            />
            <div className="transport">
              <IconButton name="Go to start" disabled={!pos} onClick={() => seek(0)}>
                <ChevronsLeft />
              </IconButton>
              <IconButton name="Previous move" disabled={!pos} onClick={() => seek(pos - 1)}>
                <ChevronLeft />
              </IconButton>
              <IconButton name={playing ? 'Pause' : 'Play'} className="play" onClick={toggle}>
                {playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
              </IconButton>
              <IconButton name="Next move" disabled={pos === max} onClick={() => seek(pos + 1)}>
                <ChevronRight />
              </IconButton>
              <IconButton name="Go to end" disabled={pos === max} onClick={() => seek(max)}>
                <ChevronsRight />
              </IconButton>
            </div>
          </div>
        </div>
        <aside>
          <div className="tabs">
            <button aria-pressed={simple} onClick={() => tab('coach')}>
              <GraduationCap /> Coach
            </button>
            <button aria-pressed={moments} onClick={() => tab('moments')}>
              <Flag /> Key moments
            </button>
            <button aria-pressed={analysis} onClick={() => tab('analysis')}>
              <ChartNoAxesCombined /> Analysis
            </button>
          </div>
          {error && (
            <p role="alert">
              Analysis stopped. Check your connection and reload, or change engines in Settings.
            </p>
          )}
          {moments ? (
            <Moments {...{ reviews, go, moves }} />
          ) : path ? (
            <Line {...{ path, move, step }} go={seek} exit={() => go(index)} />
          ) : begin ? (
            <div className="review">
              <h2>Starting position</h2>
              <p>{side(move.color)} to move.</p>
              <button className="primary" onClick={() => go(0)}>
                Review first move <ArrowRight />
              </button>
            </div>
          ) : simple && guide ? (
            <Coach
              lesson={guide}
              {...{
                move,
                selected,
                choose,
                cue,
                playing,
                watch,
                seek,
                sound,
                setSound,
                voice,
                failed,
              }}
              close={() => go(index)}
            />
          ) : simple ? (
            <div className="review">
              <h2>
                Move {number(move)} · {side(move.color)}
              </h2>
              <p>{ready && !error ? 'Finding the idea behind this move…' : status}</p>
            </div>
          ) : (
            <Review {...{ move, review, start, status, ready, options, selected, why, choose }} />
          )}
          {analysis && <Moves {...{ moves, reviews, index, go }} />}
        </aside>
      </main>
      <footer className="shell row">
        <span>
          {active ? title(active) : 'Sample game · Opera Game, 1858'}
          {active && game.result && game.result !== '*' && ' · ' + game.result}
        </span>
        <a href="https://github.com/Raamzeez/chess-visualizer">
          View source <ArrowUpRight />
        </a>
      </footer>
      {dialog === 'games' && (
        <Games
          {...{ entries, active }}
          rename={(entry, name) => storeEntry({ ...entry, name })}
          close={() => show('')}
          open={(entry) => {
            if (active?.id === entry.id) show('')
            else openGame(parseGame(entry.pgn), entry)
          }}
        />
      )}
      {dialog === 'import' && <Import close={() => show('')} load={load} />}
      {dialog === 'settings' && (
        <Modal title="Settings" close={() => show('')}>
          <label className="row">
            Lesson voice
            <select
              disabled={!voices.length}
              value={voice?.name ?? ''}
              onChange={(e) => setVoiceName(e.target.value)}
            >
              {!voices.length && <option>Captions only</option>}
              {voices.map((v) => (
                <option key={v.voiceURI} value={v.name}>
                  {v.name}
                </option>
              ))}
            </select>
          </label>
          <label className="row">
            3D board tilt{' '}
            <input
              type="range"
              min="27"
              max="46"
              value={tilt}
              onChange={(e) => setTilt(+e.target.value)}
            />
          </label>
          <label className="row">
            Search depth
            <select
              value={depth}
              onChange={(e) => {
                reset()
                setDepth(+e.target.value)
              }}
            >
              {depths.map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>
          </label>
          <label className="row">
            Stockfish 19
            <select
              value={+full}
              onChange={(e) => {
                reset()
                setFull(!!+e.target.value)
              }}
            >
              <option value="0">Lite · 1.8 MB</option>
              <option value="1">Full · 95 MB</option>
            </select>
          </label>
          <p>{status}</p>
          <p>
            Saved games reuse analysis for the selected engine and depth. Higher depths can take
            several minutes per move. Select a move to analyze it next.
          </p>
          {review && <Details line={review.best} color={move.color} />}
          <div className="row links">
            <a href="/engine/licenses.txt">Licenses</a>
            <a href="https://github.com/nmrugg/stockfish.js/tree/v19.0.2">Stockfish source</a>
          </div>
        </Modal>
      )}
    </>
  )
}
createRoot(document.getElementById('root')).render(<App />)
