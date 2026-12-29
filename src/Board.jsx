import React, { useRef, useMemo, useState, useLayoutEffect } from 'react'
import { Chess } from 'chess.js'
import { createScene } from './scene'
import { side, pieces } from './chess'

const files = 'abcdefgh'
const flat = (x, z) => [(x + 4) * 125, (z + 4) * 125]
export const glyph = (p) => '♚♛♜♝♞♟'['kqrbnp'.indexOf(p.type)]
const tones = {
  danger: ['#d24439', '#f7b4a4'],
  good: ['#00815b', '#a9de9b'],
  move: ['#ca5725', '#f8bc83'],
  option: ['#376ab0', '#a6cbf9'],
}
function Focus({ arrow, center, tone, shared, offset = 0, comparing }) {
  const [color] = tones[tone]
  const [x, y] = center(arrow.from),
    [a, b] = center(arrow.to)
  const distance = Math.hypot(x - a, y - b)
  const inset = Math.min(40, distance * 0.28)
  const length = distance - inset - (comparing && !arrow.captured ? 6 : inset)
  const head = Math.min(32, length * 0.63)
  const target = arrow.isEnPassant?.() ? arrow.to[0] + arrow.from[1] : arrow.to
  return (
    <g className="arrow" aria-label={arrow.from + ' to ' + arrow.to}>
      {[...new Set(shared ? [target] : [arrow.from, target])].map((square) => {
        const corners = [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ]
          .map(
            ([dx, dy]) =>
              'M' +
              center(square, dx * 0.21, dy * 0.46) +
              ' L' +
              center(square, dx * 0.46, dy * 0.46) +
              ' L' +
              center(square, dx * 0.46, dy * 0.21),
          )
          .join(' ')
        return (
          <g key={square} fill="none" strokeLinejoin="round" strokeLinecap="round">
            <path d={corners} stroke="white" strokeWidth="12" />
            <path d={corners} stroke={color} strokeWidth="8" />
          </g>
        )
      })}
      {distance > 0 && (
        <g
          transform={`translate(${x} ${y}) rotate(${(Math.atan2(b - y, a - x) * 180) / Math.PI}) translate(${inset} ${offset})`}
        >
          <path
            fill={color}
            stroke="white"
            strokeWidth="3"
            strokeLinejoin="round"
            d={`M0 -9 H${length - head} V-23 L${length} 0 l${-head} 23 V9 H0 a9 9 0 0 1 0 -18`}
          />
        </g>
      )}
    </g>
  )
}
function Tag({ move, center, tone, label, above }) {
  const up = above ?? center(move.from)[1] > center(move.to)[1]
  const [x, y] = center(move.to, 0, up ? -0.36 : 0.36)
  const width = label === 'Played' ? 100 : 80
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect
        x={-width / 2}
        y="-18"
        height="36"
        width={width}
        rx="10"
        fill={tones[tone][0]}
        stroke="white"
        strokeWidth="2"
      />
      <text y="8" fill="white" fontSize="24" fontWeight="700">
        {label}
      </text>
    </g>
  )
}
function Board({
  fen,
  flipped,
  three,
  tilt,
  arrow,
  tone,
  recommended,
  disable3d,
  yaw,
  rotate,
  cue,
}) {
  const drag = useRef()
  const canvas = useRef(),
    scene = useRef()
  const [projection, setProjection] = useState(null)
  const cells = useMemo(() => {
    const board = new Chess(fen).board().flat()
    return board.map((_, i) => {
      const j = flipped ? 63 - i : i,
        square = files[j % 8] + (8 - Math.floor(j / 8))
      const dark = ((i % 8) + Math.floor(i / 8)) % 2
      let paint = dark ? '#709081' : '#efdfbf'
      if (arrow && [arrow.from, arrow.to].includes(square)) paint = tones[tone][1]
      if (recommended && [recommended.from, recommended.to].includes(square)) paint = tones.good[1]
      return { square, piece: board[j], paint }
    })
  }, [fen, flipped, arrow, tone, recommended])
  useLayoutEffect(() => {
    if (!three) return
    try {
      scene.current = createScene(canvas.current)
    } catch {
      disable3d()
      return
    }
    return () => {
      scene.current.dispose()
      scene.current = null
    }
  }, [three])
  useLayoutEffect(() => {
    scene.current?.update(cells, tilt, yaw, cue, !!drag.current, setProjection)
  }, [cells, tilt, yaw, three, cue])
  const xy = three && projection ? projection.project : flat
  function center(square, dx = 0, dy = 0) {
    const i = cells.findIndex((c) => c.square === square)
    return xy((i % 8) - 3.5 + dx, Math.floor(i / 8) - 3.5 + dy)
  }
  const shared = recommended && arrow.from === recommended.from
  const sameTarget = recommended && arrow.to === recommended.to
  // Compare directions on the board so two moves along the same ray stay visible.
  function direction(m) {
    return Math.atan2(m.to[1] - m.from[1], files.indexOf(m.to[0]) - files.indexOf(m.from[0]))
  }
  const offset = shared && direction(arrow) === direction(recommended) ? 21 : 0
  return (
    <div
      className={'board ' + (three ? 'solid' : 'flat')}
      onPointerDown={(e) => {
        if (!three || e.button !== 0 || !e.isPrimary) return
        drag.current = { x: e.clientX, yaw }
        e.currentTarget.setPointerCapture(e.pointerId)
      }}
      onPointerMove={(e) => {
        if (!drag.current || !e.isPrimary) return
        rotate(
          drag.current.yaw - ((e.clientX - drag.current.x) * 300) / e.currentTarget.clientWidth,
        )
      }}
      onLostPointerCapture={() => {
        drag.current = null
      }}
    >
      {three && <canvas ref={canvas} />}
      <svg
        viewBox={three ? '0 0 1000 850' : '0 0 1000 1000'}
        role="img"
        aria-label={
          (recommended
            ? 'Played ' +
              arrow.from +
              ' to ' +
              arrow.to +
              '. Best ' +
              recommended.from +
              ' to ' +
              recommended.to +
              '. '
            : arrow
              ? 'Highlight ' + arrow.from + ' to ' + arrow.to + '. '
              : '') +
          cells
            .filter((c) => c.piece)
            .map(({ piece: p, square }) => side(p.color) + ' ' + pieces[p.type] + ' on ' + square)
            .join(', ')
        }
      >
        {!three &&
          cells.map(({ paint, square }, i) => (
            <rect
              key={square}
              x={(i % 8) * 125}
              y={Math.floor(i / 8) * 125}
              width="125"
              height="125"
              fill={paint}
            />
          ))}
        {!three &&
          cells.map(({ piece, square }) => {
            if (!piece) return null
            const [x, y] = center(square)
            const moving = cue?.moveShown?.to === square
            const [fromX, fromY] = moving ? center(arrow.from) : [x, y]
            return (
              <text
                key={square + (moving ? arrow.lan : '')}
                className={'symbol ' + piece.color + (moving ? ' moving' : '')}
                x={x}
                y={y + 33.5}
                style={{ '--dx': fromX - x + 'px', '--dy': fromY - y + 'px' }}
              >
                {glyph(piece)}
              </text>
            )
          })}
        {Array.from({ length: 8 }, (_, i) => {
          const [x, y] = xy(i - 3.5, three ? 4.108 : 3.87)
          const [a, b] = xy(three ? -4.106 : -3.88, i - 3.5)
          return (
            <g key={i} className="coords" fill={three ? '#f8e6cb' : '#3a483f'}>
              <text x={x} y={y + 7}>
                {files[flipped ? 7 - i : i]}
              </text>
              <text x={a} y={b + 7}>
                {flipped ? i + 1 : 8 - i}
              </text>
            </g>
          )
        })}
        {arrow && <Focus {...{ arrow, center, tone }} comparing={!!recommended} offset={-offset} />}
        {recommended && (
          <>
            <Focus
              arrow={recommended}
              center={center}
              tone="good"
              shared={shared}
              comparing
              offset={offset}
            />
            <Tag
              move={arrow}
              center={center}
              label="Played"
              tone="move"
              above={sameTarget ? true : undefined}
            />
            <Tag
              move={recommended}
              center={center}
              label="Best"
              tone="good"
              above={sameTarget ? false : undefined}
            />
          </>
        )}
      </svg>
    </div>
  )
}
export default React.memo(Board)
