import { compare } from './chess.js'

export function parseInfo(text, color) {
  const score = text.match(/score (cp|mate) (-?\d+)/)
  const pv = text.split(' pv ')[1]
  if (!score || !pv || text.includes('bound')) return
  const sign = color === 'w' ? 1 : -1
  const n = Number(score[2]) * sign
  const mate = score[1] === 'mate' ? n : null
  const stats = Object.fromEntries(
    [...text.matchAll(/(depth|seldepth|multipv|nodes|nps|time|hashfull) (\d+)/g)].map((m) => [
      m[1],
      Number(m[2]),
    ]),
  )
  const wdl = text
    .match(/wdl (\d+) (\d+) (\d+)/)
    ?.slice(1)
    .map(Number)
  return {
    ...stats,
    wdl,
    mate,
    cp: mate == null ? n : Math.sign(n) * (100000 - Math.abs(n)),
    pv: pv.trim().split(' '),
  }
}

export function analyze(moves, depth, full, current, reviews, onResult, onReady, onError) {
  const pending = new Set(moves.keys())
  for (const index of Object.keys(reviews)) pending.delete(Number(index))
  if (!pending.size) return

  const worker = new Worker('/engine/stockfish-19-' + (full ? '' : 'lite-') + 'single.js')
  let receive
  worker.onerror = onError
  worker.onmessage = ({ data }) => receive(data)
  const send = (cmd) => worker.postMessage(cmd)
  function search(index, limit) {
    const move = moves[index]
    return new Promise((resolve) => {
      const lines = []
      receive = (text) => {
        if (text.startsWith('bestmove')) resolve(lines.filter(Boolean))
        else if (text.startsWith('info depth')) {
          const line = parseInfo(text, move.color)
          if (line) lines[line.multipv - 1] = line
        }
      }
      send('setoption name MultiPV value ' + (limit ? 1 : 3))
      send(
        'position fen ' +
          moves[0].before +
          (index
            ? ' moves ' +
              moves
                .slice(0, index)
                .map((m) => m.lan)
                .join(' ')
            : ''),
      )
      send('go depth ' + depth + (limit ? ' searchmoves ' + move.lan : ''))
    })
  }
  async function run() {
    onReady()
    while (pending.size) {
      const index = pending.has(current.current) ? current.current : pending.values().next().value
      pending.delete(index)
      const lines = await search(index, false)
      const move = moves[index]
      const played = lines.find((l) => l.pv[0] === move.lan) || (await search(index, true))[0]
      // A restricted search sometimes finds a stronger continuation than MultiPV.
      if (!lines.includes(played)) lines.push(played)
      lines.sort((a, b) => (b.cp - a.cp) * (move.color === 'w' ? 1 : -1))
      const best = lines[0]
      onResult(index, { best, played, lines, ...compare(best, played, move) })
    }
    worker.terminate()
  }
  receive = (text) => {
    if (text === 'uciok') {
      send('setoption name UCI_ShowWDL value true')
      send('isready')
    } else if (text === 'readyok') run().catch(onError)
  }
  send('uci')
  return () => worker.terminate()
}
