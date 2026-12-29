import React from 'react'
import {
  ChevronRight,
  ChevronDown,
  Lightbulb,
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
  AudioLines,
} from 'lucide-react'
import { moveName, side, number } from './chess'
import { glyph } from './Board'

function Choice({ move, label, text, tone, active, choose }) {
  return (
    <button className={'choice teaching ' + tone} aria-pressed={active} onClick={choose}>
      <span className="figurine" aria-hidden="true">
        {glyph({ type: move.piece })}
      </span>
      <span>
        <span className="key">{label}</span>
        <strong>{moveName(move)}</strong>
        <span className="reason">{text}</span>
      </span>
      <ChevronRight />
    </button>
  )
}

export default function Coach({
  lesson,
  move,
  selected,
  choose,
  cue,
  playing,
  watch,
  close,
  seek,
  sound,
  setSound,
  voice,
  failed,
}) {
  const { title, tip, steps, first, same, label, why, consequence } = lesson
  const end = cue === steps.at(-1) && !playing
  const action = !cue
    ? 'Play lesson'
    : playing
      ? 'Pause lesson'
      : end
        ? 'Replay lesson'
        : 'Resume lesson'
  const Icon = playing && cue ? Pause : end ? RotateCcw : Play
  const unavailable = sound && (!voice || failed)
  return (
    <section className="review coach">
      <div className="row eyebrow">
        <span>
          Move {number(move)} · {side(move.color)}
        </span>
        {cue ? (
          <button onClick={close}>
            <X /> End lesson
          </button>
        ) : (
          selected && (
            <button onClick={() => choose(null)}>
              <RotateCcw /> Compare
            </button>
          )
        )}
      </div>
      <h2>{title}</h2>
      {cue ? (
        <div className={'caption ' + cue.tone} aria-live="polite">
          <div className="row">
            <AudioLines />
            {cue.label}
          </div>
          <p>{cue.text}</p>
        </div>
      ) : (
        <div className="choices">
          {!same && (
            <Choice
              move={move}
              tone="move"
              label="Played"
              text={consequence}
              active={selected?.move === move}
              choose={() => choose({ tone: 'move', move })}
            />
          )}
          <Choice
            move={first}
            tone="good"
            label={label}
            text={why}
            active={selected?.tone === 'good'}
            choose={() => choose({ tone: 'good', move: first })}
          />
        </div>
      )}
      <div className="row watch">
        <button className="primary" onClick={watch}>
          <Icon fill={end ? 'none' : 'currentColor'} />
          {action}
        </button>
        <button
          title={sound ? 'Mute narration' : 'Enable narration'}
          aria-label="Narration"
          aria-pressed={sound}
          onClick={() => setSound(!sound)}
        >
          {sound && !unavailable ? <Volume2 /> : <VolumeX />}
        </button>
      </div>
      {unavailable && cue && <small role="status">Voice unavailable · Playing with captions</small>}
      {cue ? (
        <details className="stepList">
          <summary>
            Lesson steps <ChevronDown />
          </summary>
          {steps.map((s, i) => (
            <button key={i} onClick={() => seek(i)} aria-current={cue === s}>
              <span>{i + 1}</span>
              {s.label}
              {s.moveShown && <small>{moveName(s.moveShown)}</small>}
            </button>
          ))}
        </details>
      ) : (
        <div className="takeaway">
          <Lightbulb />
          <div>
            <h3>Remember</h3>
            <p>{tip}</p>
          </div>
        </div>
      )}
    </section>
  )
}
