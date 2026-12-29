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
  move: ['#bd7a13', '#f1d383'],
}
function Focus({ arrow, center, tone }) {
  const [color] = tones[tone]
  const [x, y] = center(arrow.from),
    [a, b] = center(arrow.to)
  const distance = Math.hypot(x - a, y - b)
  const inset = Math.min(40, distance * 0.28)
  const length = distance - 2 * inset
  const head = Math.min(32, length * 0.63)
  const target = arrow.isEnPassant?.() ? arrow.to[0] + arrow.from[1] : arrow.to
  return (
    <g className="arrow" aria-label={arrow.from + ' to ' + arrow.to}>
      {[...new Set([arrow.from, target])].map((square) => {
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
          transform={`translate(${x} ${y}) rotate(${(Math.atan2(b - y, a - x) * 180) / Math.PI}) translate(${inset} 0)`}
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
function Board({ fen, flipped, three, tilt, arrow, tone, disable3d }) {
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
      return { square, piece: board[j], paint }
    })
  }, [fen, flipped, arrow, tone])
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
    if (scene.current) setProjection({ project: scene.current.update(cells, tilt) })
  }, [cells, tilt, three])
  const xy = three && projection ? projection.project : flat
  function center(square, dx = 0, dy = 0) {
    const i = cells.findIndex((c) => c.square === square)
    return xy((i % 8) - 3.5 + dx, Math.floor(i / 8) - 3.5 + dy)
  }
  return (
    <div className={'board ' + (three ? 'solid' : 'flat')}>
      {three && <canvas ref={canvas} />}
      <svg
        viewBox={three ? '0 0 1000 850' : '0 0 1000 1000'}
        role="img"
        aria-label={
          (arrow ? 'Highlight ' + arrow.from + ' to ' + arrow.to + '. ' : '') +
          cells
            .filter((c) => c.piece)
            .map(({ piece: p, square }) => side(p.color) + ' ' + pieces[p.type] + ' on ' + square)
            .join(', ')
        }
      >
        {!three &&
          cells.map(({ piece, paint, square }, i) => (
            <g key={square} transform={`translate(${(i % 8) * 125} ${Math.floor(i / 8) * 125})`}>
              <rect width="125" height="125" fill={paint} />
              {piece && (
                <text className={'symbol ' + piece.color} x="62.5" y="96">
                  {glyph(piece)}
                </text>
              )}
            </g>
          ))}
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
        {arrow && <Focus {...{ arrow, center, tone }} />}
      </svg>
    </div>
  )
}
export default React.memo(Board)
