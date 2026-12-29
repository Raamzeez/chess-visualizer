import { Chess } from 'chess.js'
import { describe, pieces, reason, side, variation } from './chess.js'

function plan(move, effect, reply) {
  const piece = pieces[move.promotion || move.piece]
  if (move.san.endsWith('#'))
    return [
      'Finish with checkmate',
      'A check wins when the king can’t escape, block the attack or take the attacker.',
    ]
  if (move.promotion)
    return [
      'Turn a pawn into a ' + piece,
      'A pawn on the last row can become a queen, rook, bishop or knight.',
    ]
  switch (effect.idea) {
    case 'preventMate':
      return [
        'Keep the king safe',
        'Before you move, look for checks your opponent could give. Leave the king a way out.',
      ]
    case 'check':
      return [
        'Put the king in check',
        'A check buys time. Your opponent has to deal with it before doing anything else.',
      ]
    case 'draw':
      return ['Spot the stalemate', 'With no legal move and no check, the game ends in a draw.']
    case 'attack':
      return [
        'Attack the ' + pieces[effect.arrow.captured],
        'Look for a move that improves your position and gives your opponent something to defend.',
      ]
    case 'protect':
      return [
        'Protect the ' + pieces[new Chess(move.after).get(effect.arrow.to).type],
        'Look at what your opponent can take. Can you block the attack or remove the attacker?',
      ]
    case 'castle':
      return [
        'Castle the king',
        'Castling moves your king away from the middle and brings your rook into play in one turn.',
      ]
    case 'open': {
      const freed = pieces[effect.arrow.piece]
      return [
        'Make room for the ' + freed,
        'Look for a piece blocked by one of your own. Moving the blocker can bring both pieces into play.',
      ]
    }
    case 'capture':
      return [
        'Take the ' + pieces[move.captured],
        reply?.to === move.to && reply.captured
          ? 'When pieces trade, look past the first capture. What will be left on the board?'
          : 'Before taking a piece, check which of your opponent’s pieces can take yours in return.',
      ]
    case 'escape':
      return [
        'Move the ' + piece + ' to safety',
        'Check which of your pieces are under attack before starting an attack of your own.',
      ]
    case 'center':
      return [
        'Control the center',
        'From the middle, pieces can reach either side faster. Covering those squares makes it harder for your opponent to use them.',
      ]
    case 'develop':
      return [
        'Bring the ' + piece + ' into play',
        'A piece on its starting square often has few choices. Bring it out so it can help the others.',
      ]
    default:
      return [
        'Think one move ahead',
        'Imagine your opponent’s strongest reply. What would you do next?',
      ]
  }
}

function canTakeBack(move) {
  return new Chess(move.after).moves({ verbose: true }).some((m) => m.captured && m.to === move.to)
}

function explainReply(reply, preview = true) {
  if (/[+#]$/.test(reply.san)) return describe(reply, preview)
  if (reply.captured) {
    const loss = describe(reply, preview)
    return canTakeBack(reply)
      ? loss
      : loss + ' The ' + pieces[reply.promotion || reply.piece] + ' can’t be taken in return.'
  }
  const effect = reason(reply)
  return describe(reply, preview) + (effect.idea ? ' ' + effect.text : '')
}

// Each chapter owns its position. Scrubbing never depends on which branch was just on screen.
export function lesson(move, { best, played, grade }, following = []) {
  const line = variation(move.before, best.pv.slice(0, 3))
  const [first, reply, next] = line
  const same = first.lan === move.lan
  const close = ['Good', 'Excellent'].includes(grade)
  const [, danger] = same ? [] : variation(move.before, played.pv.slice(0, 2))
  const effect = reason(first, reply, next, danger)
  const [title, tip] = plan(first, effect, reply)
  const steps = []
  function add(label, text, moves, arrow, tone = 'good') {
    const moveShown = moves.length > (steps.at(-1)?.moves.length ?? 0) ? moves.at(-1) : null
    steps.push({
      label,
      text,
      moves,
      arrow,
      tone,
      moveShown,
      fen: moves.at(-1)?.after ?? move.before,
    })
  }
  let consequence = danger ? explainReply(danger) : describe(move)
  if (same) {
    add(
      'Before the move',
      side(move.color) +
        ' found the best move. Watch the ' +
        pieces[move.piece] +
        ' on ' +
        move.from +
        '.',
      [],
      { from: move.from, to: move.from },
    )
  } else {
    add(
      'Played',
      describe(move) +
        (danger?.captured && danger.to === move.to
          ? ' But look at the ' + pieces[danger.piece] + ' on ' + danger.from + '.'
          : ''),
      [move],
      move,
      'move',
    )
    if (danger) {
      const actual = following[0]?.lan === danger.lan
      add(
        actual ? 'Game reply' : 'Possible reply',
        actual ? explainReply(danger, false) : consequence,
        [move, danger],
        danger,
        'danger',
      )
      if (/[+#]$/.test(danger.san)) {
        const check = reason(danger)
        add(
          danger.san.endsWith('#') ? 'Checkmate' : 'Check',
          check.text,
          [move, danger],
          check.arrow,
          'danger',
        )
      }
      // Show the cost of a recapture when the game itself illustrates a forcing follow-up.
      const [, takeBack, followUp] = following
      if (
        actual &&
        danger.captured &&
        takeBack?.captured &&
        takeBack.to === danger.to &&
        followUp &&
        /[+#]$/.test(followUp.san)
      ) {
        add('Recapture', describe(takeBack), [move, danger, takeBack], takeBack, 'move')
        const check = reason(followUp)
        add('The threat', describe(followUp), [move, ...following.slice(0, 3)], followUp, 'danger')
        add('Check', check.text, [move, ...following.slice(0, 3)], check.arrow, 'danger')
        consequence =
          side(danger.color) +
          ' can take the ' +
          pieces[danger.captured] +
          '. Taking back lets ' +
          side(danger.color) +
          ' give check.'
      }
    }
    add(
      'Rewind',
      close
        ? 'Let’s try another idea from the same position.'
        : 'Back to the same position. Look at the ' +
            pieces[first.piece] +
            ' on ' +
            first.from +
            '.',
      [],
      { from: first.from, to: first.from },
    )
  }
  const label = same ? 'Played · Best move' : close ? 'Another idea' : 'Best move'
  add(label, describe(first), [first], first)
  let why = effect.idea ? effect.text : reply ? explainReply(reply) : describe(first)
  if (effect.idea === 'capture' && !canTakeBack(first)) {
    why =
      'The ' +
      pieces[first.captured] +
      ' can be taken without losing the ' +
      pieces[first.promotion || first.piece] +
      ' in return.'
  }
  if (effect.idea === 'open') {
    why =
      'With the ' +
      pieces[first.piece] +
      ' out of the way, the ' +
      pieces[effect.arrow.piece] +
      ' has a clear path to ' +
      effect.arrow.to +
      '.'
  }
  if (effect.idea === 'preventMate') {
    const board = new Chess(first.after)
    const threat = board.moves({ verbose: true }).find((m) => m.lan === danger.lan)
    if (threat) {
      if (threat.san.endsWith('+')) {
        board.move(threat)
        const defense = board.moves({ verbose: true })[0]
        const action = defense.captured
          ? 'take the attacker'
          : defense.piece === 'k'
            ? 'move the king'
            : 'block the check'
        why =
          side(first.color) +
          ' can now ' +
          action +
          ' by moving the ' +
          pieces[defense.piece] +
          ' to ' +
          defense.to +
          '.'
        add(
          'Same check',
          'What if ' + side(threat.color) + ' tries the same check?',
          [first, threat],
          threat,
          'danger',
        )
        add('The defense', why, [first, threat, defense], defense)
      } else why = 'Now the ' + pieces[danger.piece] + ' can’t give check from ' + danger.to + '.'
    }
  }
  if (effect.idea && why !== describe(first) && steps.at(-1).arrow === first) {
    add('Why it works', why, [first], effect.arrow)
  }
  if (
    reply &&
    (!effect.idea ||
      effect.idea === 'open' ||
      effect.idea === 'capture' ||
      (best.mate && effect.idea !== 'preventMate'))
  ) {
    add('Possible reply', explainReply(reply), line.slice(0, 2), reply, 'danger')
    if (next) add('Follow-up', describe(next), line, next)
  }
  const last = steps.at(-1)
  add('Remember', tip, last.moves, last.arrow, last.tone)
  return { title, tip, steps, consequence, why, label, first, same }
}
