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
  assert.match(coach(move, { best, played }), /clears a path for the bishop/)
  assert.equal(parseInfo(line.replace('wdl', 'upperbound wdl'), 'b'), undefined)
})
test('reports a forced mate and the actual reply without an off-by-one', () => {
  const m = parseGame('1. f3 e5 2. g4 Qh4#').moves[2]
  const played = parseInfo('info depth 10 multipv 1 score mate -1 pv g2g4 d8h4', 'w')
  const best = { pv: ['e2e4'], cp: 0 }
  assert.match(coach(m, { best, played }), /checkmate in 1/)
  assert.equal(score(played), '−M1')
  assert.equal(variation(m.before, played.pv)[1].san, 'Qh4#')
  assert.equal(compare(best, played, m).grade, 'Blunder')
})
test('recognizes missed mating sequences', () => {
  const m = parseGame(sample).moves[30]
  const best = { pv: ['b3b8', 'd7b8', 'd1d8'], cp: 99998, mate: 2 }
  assert.equal(compare(best, { cp: 99998 }, m).grade, 'Best')
  assert.equal(compare(best, { cp: 0 }, { color: 'w', lan: 'b3b4' }).grade, 'Missed mate')
  assert.match(coach(m, { grade: 'Best', played: best, best }), /checkmate in 2/)
})
