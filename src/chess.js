import { Chess } from 'chess.js'

export const sample = `[Event "Opera Game"]
[White "Paul Morphy"]
[Black "Duke Karl & Count Isouard"]
[Result "1-0"]

1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6
7. Qb3 Qe7 8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7
12. O-O-O Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8# 1-0`

export function parseGame(pgn) {
  const game = new Chess()
  game.loadPgn(pgn.trim())
  const moves = game.history({ verbose: true })
  if (!moves.length) throw new Error('No moves found')
  const tags = game.getHeaders()
  const name = (key) => (tags[key] && tags[key] !== '?' ? tags[key] : key)
  return { w: name('White'), b: name('Black'), result: tags.Result, moves }
}

export const pieces = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' }
export const value = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }
export const side = (color) => (color === 'w' ? 'White' : 'Black')
export const number = (m) => Number(m.before.split(' ')[5])
export const notation = (m) => number(m) + (m.color === 'w' ? '. ' : '... ') + m.san
export function score(line) {
  if (!line) return '…'
  if (line.mate != null) return (line.mate < 0 ? '−' : '') + 'M' + Math.abs(line.mate)
  return (line.cp > 0 ? '+' : '') + (line.cp / 100).toFixed(2)
}
export function compare(best, played, move) {
  const exact = best.pv[0] === move.lan
  const loss = exact ? 0 : Math.max(0, (best.cp - played.cp) * (move.color === 'w' ? 1 : -1))
  const chance = (cp) => 1 / (1 + Math.exp(-cp / 350))
  const swing = exact || !loss ? 0 : Math.abs(chance(best.cp) - chance(played.cp))
  let grade = exact
    ? 'Best'
    : swing >= 0.22
      ? 'Blunder'
      : swing >= 0.11
        ? 'Mistake'
        : swing >= 0.045
          ? 'Inaccuracy'
          : loss <= 20
            ? 'Excellent'
            : 'Good'
  if (
    played.mate * (move.color === 'w' ? 1 : -1) < 0 &&
    !(best.mate * (move.color === 'w' ? 1 : -1) < 0)
  )
    grade = 'Blunder'
  if (!exact && loss && best.mate * (move.color === 'w' ? 1 : -1) > 0 && played.mate == null)
    grade = 'Missed mate'
  return { grade, loss, swing }
}

export function variation(fen, pv) {
  const chess = new Chess(fen),
    moves = []
  for (const lan of pv) {
    if (chess.isCheckmate() || chess.isStalemate()) break
    moves.push(chess.move(lan))
  }
  return moves
}

const other = (color) => (color === 'w' ? 'b' : 'w')
const name = (color, type) => side(color) + '’s ' + pieces[type]

export function describe(m, preview = false) {
  const actor = name(m.color, m.piece)
  const can = preview ? ' can ' : ' '
  if (m.isKingsideCastle() || m.isQueensideCastle())
    return side(m.color) + can + (preview ? 'move' : 'moves') + ' the king and rook together.'
  let text = actor + can
  if (m.captured) text += (preview ? 'take ' : 'takes ') + name(other(m.color), m.captured)
  else text += preview ? 'move to ' + m.to : 'moves to ' + m.to
  if (m.promotion) text += ' and ' + (preview ? 'become' : 'becomes') + ' a ' + pieces[m.promotion]
  if (m.san.endsWith('#')) return text + '. Checkmate! The king has no escape.'
  if (m.san.endsWith('+')) return text + '. The other side must protect its king.'
  return text + '.'
}

function kingAttack(board, color) {
  const to = board.findPiece({ type: 'k', color: other(color) })[0]
  return { from: board.attackers(to, color)[0], to }
}

export function reason(first, reply, next, danger) {
  const board = new Chess(first.after)
  const actor = name(first.color, first.promotion || first.piece)
  if (board.inCheck()) {
    const arrow = kingAttack(board, first.color)
    const text =
      name(first.color, board.get(arrow.from).type) +
      ' attacks ' +
      name(other(first.color), 'k') +
      '.'
    return {
      idea: 'check',
      arrow,
      text:
        text + (board.isCheckmate() ? ' The king has no escape.' : ' The king must be protected.'),
    }
  }
  if (board.isStalemate())
    return { idea: 'draw', text: 'The other side has no legal moves. The game is a draw.' }
  const responses = board.moves({ verbose: true })
  if (danger?.san.endsWith('#') && !responses.some((m) => m.san.endsWith('#'))) {
    const king = board.findPiece({ type: 'k', color: first.color })[0]
    return {
      idea: 'preventMate',
      arrow: { from: king, to: king },
      text: 'This stops ' + side(danger.color) + ' from winning on the next move.',
    }
  }
  const stillAtRisk =
    danger?.captured && responses.some((m) => m.to === danger.to && m.captured === danger.captured)
  // Check what the mover could legally take if given another turn, including pins.
  const turn = new Chess(first.after.replace(/ (w|b) (\S+) \S+ /, ' ' + first.color + ' $2 - '))
  const moves = turn.moves({ square: first.to, verbose: true })
  const attack = moves
    .filter(
      (m) =>
        m.captured &&
        (value[m.captured] >= value[m.piece] || !board.isAttacked(m.to, other(first.color))),
    )
    .sort((a, b) => value[b.captured] - value[a.captured])[0]
  if (attack) {
    let text = actor + ' attacks ' + name(other(first.color), attack.captured) + '.'
    if (stillAtRisk && danger.to !== first.to)
      text += ' The ' + pieces[danger.captured] + ' is still at risk.'
    else if (responses.some((m) => m.from === attack.to && m.to === first.to))
      text += ' Each can take the other.'
    return { idea: 'attack', arrow: attack, text }
  }
  if (
    danger?.captured &&
    !danger.isEnPassant() &&
    !stillAtRisk &&
    board.get(danger.to)?.type === danger.captured &&
    board.get(danger.to)?.color === first.color
  ) {
    return {
      idea: 'protect',
      arrow: { from: danger.to, to: danger.to },
      text: name(first.color, danger.captured) + ' can no longer be taken right away.',
    }
  }
  if (first.isKingsideCastle() || first.isQueensideCastle())
    return {
      idea: 'castle',
      arrow: first,
      text: 'The king moves away from the center and the rook comes out.',
    }
  if (
    next &&
    ['b', 'r', 'q'].includes(next.piece) &&
    next.from !== first.to &&
    !new Chess(first.before).attackers(next.to, first.color).includes(next.from) &&
    turn.moves({ square: next.from, verbose: true }).some((m) => m.to === next.to)
  ) {
    return {
      idea: 'open',
      arrow: next,
      text: 'That opens a path for ' + name(first.color, next.piece) + '.',
    }
  }
  if (first.captured) return { idea: 'capture', arrow: first, text: describe(first) }
  if (
    !responses.some((m) => m.to === first.to && m.captured) &&
    new Chess(first.before).isAttacked(first.from, other(first.color))
  )
    return { idea: 'escape', arrow: first, text: actor + ' moves out of danger.' }
  const center = ['e4', 'd4', 'e5', 'd5'].find(
    (square) => !board.get(square) && board.attackers(square, first.color).includes(first.to),
  )
  if (center && (first.piece === 'p' || moves.some((m) => m.to === center)))
    return {
      idea: 'center',
      arrow: { from: first.to, to: center },
      text: actor + ' covers the center square ' + center + '.',
    }
  if (['b', 'n'].includes(first.piece) && '18'.includes(first.from[1]))
    return { idea: 'develop', arrow: first, text: actor + ' comes off the back row and into play.' }
  if (reply) return { reply: true, arrow: reply, text: describe(reply, true) }
  return { arrow: first, text: describe(first) }
}

export function moveName(move) {
  if (move.isKingsideCastle()) return 'Castle kingside'
  if (move.isQueensideCastle()) return 'Castle queenside'
  const piece = pieces[move.piece]
  const action = move.captured ? ' takes ' + pieces[move.captured] + ' on ' : ' to '
  return (
    piece[0].toUpperCase() +
    piece.slice(1) +
    action +
    move.to +
    (move.promotion ? ' → ' + pieces[move.promotion] : '')
  )
}

export function coach(move, { best, played, lines = [best] }) {
  const [, danger] = variation(move.before, played.pv.slice(0, 2))
  const same = move.lan === best.pv[0]
  const choices = []
  if (!same) {
    const effect = danger
      ? {
          arrow: danger,
          reply: true,
          text: danger.san.endsWith('#')
            ? name(danger.color, danger.piece) + ' can end the game in one move.'
            : describe(danger, true),
        }
      : { arrow: move, text: describe(move) }
    choices.push({ label: 'Played', tone: 'move', move, line: played, effect })
  }
  for (const [i, line] of lines.entries()) {
    if (i && line.pv[0] === move.lan) continue
    const [first, reply, next] = variation(move.before, line.pv.slice(0, 3))
    const effect = reason(first, reply, next, same ? null : danger)
    if (effect.arrow === first && reply) {
      effect.arrow = reply
      effect.reply = true
    }
    const mate = line.mate * (move.color === 'w' ? 1 : -1)
    if (mate > 0 && !first.san.endsWith('#'))
      effect.text += ' ' + side(first.color) + ' can force checkmate in ' + mate + '.'
    choices.push({
      label: i ? 'Option ' + (i + 1) : same ? 'Played · Best move' : 'Best move',
      tone: i ? 'option' : 'good',
      move: first,
      line,
      effect,
    })
  }
  return choices
}

export function outcome(line, moves) {
  if (line.mate) return outlook(line) + ' with best play.'
  const balance = moves.reduce(
    (sum, m) =>
      sum +
      ((value[m.captured] || 0) + (m.promotion ? value[m.promotion] - 1 : 0)) *
        (m.color === 'w' ? 1 : -1),
    0,
  )
  if (!balance) return 'No net material change in this line.'
  return (
    (balance > 0 ? 'White' : 'Black') +
    ' gains ' +
    Math.abs(balance) +
    ' point' +
    (Math.abs(balance) === 1 ? '' : 's') +
    ' of material over this line.'
  )
}

export function outlook(line) {
  if (line.mate) return (line.mate > 0 ? 'White' : 'Black') + ' mates in ' + Math.abs(line.mate)
  if (Math.abs(line.cp) < 40) return 'Roughly equal'
  return (line.cp > 0 ? 'White' : 'Black') + ' has the edge'
}
