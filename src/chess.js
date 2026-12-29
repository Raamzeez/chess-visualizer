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
  return { sample: pgn === sample, w: name('White'), b: name('Black'), result: tags.Result, moves }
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

export function describe(m) {
  const verb = m.captured ? 'takes the ' + pieces[m.captured] + ' on ' : 'moves to '
  const action = m.isKingsideCastle()
    ? 'castles kingside'
    : m.isQueensideCastle()
      ? 'castles queenside'
      : pieces[m.piece] +
        ' from ' +
        m.from +
        ' ' +
        verb +
        m.to +
        (m.promotion ? ' and promotes to a ' + pieces[m.promotion] : '')
  return (
    side(m.color) +
    (m.isKingsideCastle() || m.isQueensideCastle() ? ' ' : '’s ') +
    action +
    (m.san.endsWith('#') ? ' for checkmate.' : m.san.endsWith('+') ? ', giving check.' : '.')
  )
}

export function idea(m) {
  const board = new Chess(m.after)
  const targets = board
    .board()
    .flat()
    .filter(
      (p) =>
        p &&
        p.color !== m.color &&
        p.type !== 'k' &&
        board.attackers(p.square, m.color).includes(m.to) &&
        (value[p.type] > value[m.piece] || !board.isAttacked(p.square, p.color)),
    )
  if (targets.length)
    return (
      'It attacks the ' +
      targets
        .sort((a, b) => value[b.type] - value[a.type])
        .slice(0, 2)
        .map((p) => pieces[p.type] + ' on ' + p.square)
        .join(' and the ') +
      '.'
    )
  if (m.isKingsideCastle() || m.isQueensideCastle())
    return 'That brings the rook into play and moves the king away from the center.'
  if (m.piece !== 'p' && worthSaving(m))
    return 'That moves the ' + pieces[m.piece] + ' out of attack.'
  if (!m.captured && ['n', 'b'].includes(m.piece) && '18'.includes(m.from[1]))
    return 'That brings a ' + pieces[m.piece] + ' off the back rank.'
  return ''
}

function worthSaving(m) {
  const opponent = m.color === 'w' ? 'b' : 'w'
  return (
    new Chess(m.before).isAttacked(m.from, opponent) &&
    !new Chess(m.after).isAttacked(m.to, opponent)
  )
}

function plan(first, reply, next) {
  if (!next) return ''
  const before = new Chess(first.before)
  const opened =
    ['b', 'r', 'q'].includes(next.piece) &&
    next.from !== first.to &&
    !before.attackers(next.to, next.color).includes(next.from) &&
    new Chess(first.after).attackers(next.to, next.color).includes(next.from)
  if (opened)
    return (
      'That clears a path for the ' +
      pieces[next.piece] +
      ' on ' +
      next.from +
      ' to reach ' +
      next.to +
      '.'
    )
  if (idea(first)) return idea(first)
  const follow = next.captured
    ? 'take the ' + pieces[next.captured] + ' on ' + next.to
    : 'move the ' + pieces[next.piece] + ' to ' + next.to
  return (
    'If the ' +
    pieces[reply.piece] +
    ' goes to ' +
    reply.to +
    ', ' +
    follow +
    (next.san.endsWith('+') ? ' with check.' : '.')
  )
}

export function coach(move, { best, played, grade }) {
  const [first, reply, next] = variation(move.before, best.pv.slice(0, 3))
  const response = variation(move.before, played.pv.slice(0, 2))[1]
  const same = grade === 'Best'
  if (move.san.endsWith('#')) return describe(move) + ' The king has no escape.'
  const sign = move.color === 'w' ? 1 : -1
  const mate = best.mate * sign
  const danger = played.mate * sign
  const opponent = move.color === 'w' ? 'Black' : 'White'
  const parts = []
  if (!same && danger < 0 && !(mate < 0))
    parts.push('This allows ' + opponent + ' to force checkmate in ' + -danger + '.')
  else if (
    !same &&
    response &&
    (response.captured || response.san.includes('+') || idea(response).startsWith('It attacks'))
  ) {
    parts.push(
      'After ' +
        move.san +
        ', ' +
        describe(response).replace('moves to', 'can move to').replace('takes the', 'can take the'),
    )
  }
  if (same || first.isKingsideCastle() || first.isQueensideCastle()) parts.push(describe(first))
  else
    parts.push(
      (parts.length ? 'Instead, move' : 'Move') +
        ' the ' +
        pieces[first.piece] +
        ' from ' +
        first.from +
        ' to ' +
        first.to +
        (first.captured ? ' to take the ' + pieces[first.captured] : '') +
        (first.promotion ? ' and promote to a ' + pieces[first.promotion] : '') +
        '.',
    )
  if (mate > 0) parts.push('This forces checkmate in ' + mate + ' for ' + side(move.color) + '.')
  else if (mate < 0) parts.push(opponent + ' can still force checkmate in ' + -mate + '.')
  else parts.push(plan(first, reply, next))
  return parts.join(' ').trim()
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
