import { lesson } from '../src/lesson.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseGame, variation, coach, compare, score, notation, sample } from '../src/chess.js'
import { parseInfo } from '../src/engine.js'

test('PGN comments and side lines do not replace played moves', () => {
  const game = parseGame('1. e4 {[%clk 0:05:00]} e5 (1... c5) 2. Nf3 *')
  assert.deepEqual(
    game.moves.map((m) => m.san),
    ['e4', 'e5', 'Nf3'],
  )
  assert.equal(game.w, 'White')
  assert.throws(() => parseGame('1. e4 e9'))
  assert.throws(() => parseGame(''))
})
test('handles Black to move from a custom position and underpromotion', () => {
  const game = parseGame('[SetUp "1"]\n[FEN "7k/8/8/8/8/8/1p6/7K b - - 0 19"]\n\n19... b1=N *')
  assert.equal(notation(game.moves[0]), '19... b1=N')
  assert.equal(variation(game.moves[0].before, ['b2b1r'])[0].promotion, 'r')
})
test('converts engine scores to White perspective but grades for the mover', () => {
  const move = parseGame(sample).moves[17]
  const line =
    'info depth 14 seldepth 18 multipv 1 score cp -225 wdl 0 4 996 nodes 300 time 15 pv e7c7 a2a4 f8c5'
  const best = parseInfo(line, 'b')
  const played = parseInfo(line.replace('-225', '-428').replace('e7c7 a2a4 f8c5', 'b7b5 c3b5'), 'b')
  assert.equal(score(best), '+2.25')
  assert.equal(compare(best, played, move).loss, 203)
  assert.equal(compare(best, played, move).grade, 'Mistake')
  assert.match(coach(move, { best, played }).at(-1).effect.text, /opens a path for Black’s bishop/)
  assert.equal(parseInfo(line.replace('wdl', 'upperbound wdl'), 'b'), undefined)
})
test('reports a forced mate and the actual reply without an off-by-one', () => {
  const m = parseGame('1. f3 e5 2. g4 Qh4#').moves[2]
  const played = parseInfo('info depth 10 multipv 1 score mate -1 pv g2g4 d8h4', 'w')
  const best = { pv: ['e2e4'], cp: 0 }
  assert.match(coach(m, { best, played })[0].effect.text, /end the game in one move/)
  assert.equal(score(played), '−M1')
  assert.equal(variation(m.before, played.pv)[1].san, 'Qh4#')
  assert.equal(compare(best, played, m).grade, 'Blunder')
})
test('recognizes missed mating sequences', () => {
  const m = parseGame(sample).moves[30]
  const best = { pv: ['b3b8', 'd7b8', 'd1d8'], cp: 99998, mate: 2 }
  assert.equal(compare(best, { cp: 99998 }, m).grade, 'Best')
  assert.equal(compare(best, { cp: 0 }, { color: 'w', lan: 'b3b4' }).grade, 'Missed mate')
  assert.match(coach(m, { grade: 'Best', played: best, best }).at(-1).effect.text, /checkmate in 2/)
})

test('shows the rook capture and the alternative queen attack on separate boards', () => {
  const fen = '2N2rk1/8/8/q7/8/8/4Q3/6K1 w - - 0 19'
  const move = variation(fen, ['e2f1'])[0]
  const lesson = coach(move, { played: { pv: ['e2f1', 'f8c8'] }, best: { pv: ['e2d2', 'a5d2'] } })
  const [played, instead] = lesson
  const reply = played.effect,
    why = instead.effect
  assert.equal(played.move.after, move.after)
  assert.equal(reply.arrow.before, move.after)
  assert.equal(reply.arrow.from, 'f8')
  assert.equal(reply.arrow.to, 'c8')
  assert.equal(reply.text, 'Black’s rook can take White’s knight.')
  assert.equal(instead.move.before, move.before)
  assert.equal(instead.move.to, 'd2')
  assert.equal(why.arrow.from, 'd2')
  assert.equal(why.arrow.to, 'a5')
  assert.match(why.text, /White’s queen attacks Black’s queen/)
  assert.match(why.text, /knight is still at risk/)
  assert.ok(lesson.every((s) => !/[a-h][1-8]/.test(s.effect.text)))
})

test('a pinned piece cannot be presented as able to take a queen', () => {
  const fen = '4r2k/8/8/8/3q4/8/4R3/4K3 w - - 0 1'
  const [move] = variation(fen, ['e2e4'])
  const best = { pv: [move.lan, 'd4e4'] }
  const steps = coach(move, { best, played: best })
  assert.ok(!steps.some((s) => s.effect.text.includes('attacks Black’s queen')))
})

test('checks point to the king and a discovered check names the actual attacker', () => {
  const fen = '4k3/8/8/8/8/8/4B3/4R1K1 w - - 0 1'
  const [move] = variation(fen, ['e2f3'])
  const best = { pv: [move.lan] }
  const why = coach(move, { best, played: best }).at(-1).effect
  assert.deepEqual(why.arrow, { from: 'e1', to: 'e8' })
  assert.match(why.text, /rook attacks Black’s king/)
})

test('a top choice played in the game appears once and other moves retain their own explanation', () => {
  const move = parseGame('1. e4').moves[0]
  const best = { pv: ['e2e4', 'c7c6'] }
  const alternative = { pv: ['g1f3', 'd7d5'] }
  const choices = coach(move, { played: best, best, lines: [best, alternative] })
  assert.equal(choices.length, 2)
  assert.equal(choices[0].label, 'Played · Best move')
  assert.equal(choices[0].effect.arrow.from, 'e4')
  assert.equal(choices[1].move.to, 'f3')
  assert.equal(choices[1].effect.arrow.from, 'f3')
  assert.notEqual(choices[0].effect.text, choices[1].effect.text)
})

test('the lesson shows the played exchange, rewinds and opens the bishop’s path', () => {
  const moves = parseGame(sample).moves
  const move = moves[17]
  const guide = lesson(
    move,
    {
      played: { pv: ['b7b5', 'c3b5'] },
      best: { pv: ['e7c7', 'a2a4', 'f8c5'] },
    },
    moves.slice(18),
  )
  const step = (label) => guide.steps.find((s) => s.label === label)
  assert.equal(step('Rewind').fen, move.before)
  assert.deepEqual(step('Check').arrow, { from: 'b5', to: 'e8' })
  assert.equal(step('Why it works').arrow.lan, 'f8c5')
  assert.equal(step('Why it works').fen, step('Best move').fen)
  assert.match(guide.why, /clear path to c5/)
  for (const s of guide.steps) {
    assert.equal(
      variation(
        move.before,
        s.moves.map((m) => m.lan),
      ).at(-1)?.after ?? move.before,
      s.fen,
    )
  }
})

test('the same check can be blocked after a better move', () => {
  const move = parseGame('1. f3 e5 2. g4').moves[2]
  const guide = lesson(move, { played: { pv: ['g2g4', 'd8h4'] }, best: { pv: ['e2e4'] } })
  assert.equal(guide.steps.find((s) => s.label === 'Possible reply').arrow.san, 'Qh4#')
  assert.equal(guide.steps.find((s) => s.label === 'Same check').arrow.san, 'Qh4+')
  assert.match(guide.why, /block the check.*g3/)
  assert.equal(guide.steps.find((s) => s.label === 'The defense').arrow.lan, 'g2g3')
})

test('a top choice teaches the idea without inventing a mistake', () => {
  const move = parseGame('1. e4').moves[0]
  const best = { pv: ['e2e4', 'c7c6'] }
  const guide = lesson(move, { best, played: best })
  assert.equal(guide.same, true)
  assert.equal(guide.steps[0].fen, move.before)
  assert.ok(!guide.steps.some((s) => s.label === 'Rewind'))
  assert.match(guide.title, /center/)
  assert.equal(guide.steps.at(-1).fen, move.after)
})
