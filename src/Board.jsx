import React, { useRef, useMemo, useState, useLayoutEffect } from 'react'
import { Chess } from 'chess.js'
import { createScene } from './scene'
import { side, pieces } from './chess'

const files = 'abcdefgh'
const flat = (x, z) => [(x + 4) * 125, (z + 4) * 125]
export const glyph = (p) => '♚♛♜♝♞♟'['kqrbnp'.indexOf(p.type)]
function Arrow({ move, center, color }) {
  const [x, y] = center(move.from),
    [a, b] = center(move.to)
  const length = Math.hypot(x - a, y - b) - 10
  return (
    <g
      transform={`translate(${x} ${y}) rotate(${(Math.atan2(b - y, a - x) * 180) / Math.PI})`}
      className="arrow"
    >
      <path
        fill={color}
        stroke="#ffffffaa"
        strokeWidth="2.5"
        strokeLinejoin="round"
        d={`M 0 -11 H ${length - 39} V -29 L ${length} 0 l -39 29 V 11 H 0 a 11 11 0 0 1 0 -22`}
      />
    </g>
  )
}
function Board({ fen, flipped, three, tilt, played, best, disable3d, grade }) {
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
      if (played?.from === square || played?.to === square)
        paint = best && grade !== 'Best' ? '#edaa79' : '#d7c865'
      if (best?.to === square) paint = '#96cb75'
      return { square, piece: board[j], paint }
    })
  }, [fen, flipped, played, best, grade])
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
  function center(square) {
    const i = cells.findIndex((c) => c.square === square)
    return xy((i % 8) - 3.5, Math.floor(i / 8) - 3.5)
  }
  return (
    <div className={'board ' + (three ? 'solid' : 'flat')}>
      {three && <canvas ref={canvas} />}
      <svg
        viewBox={three ? '0 0 1000 850' : '0 0 1000 1000'}
        role="img"
        aria-label={cells
          .filter((c) => c.piece)
          .map(({ piece: p, square }) => side(p.color) + ' ' + pieces[p.type] + ' on ' + square)
          .join(', ')}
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
        {played && (
          <Arrow
            move={played}
            center={center}
            color={best && grade !== 'Best' ? '#e46742' : best ? '#13a868' : '#d6a823'}
          />
        )}
        {best && best.lan !== played?.lan && <Arrow move={best} center={center} color="#0fa667" />}
      </svg>
    </div>
  )
}
export default React.memo(Board)
