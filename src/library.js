import { parseGame, sample } from './chess'

const prefix = 'knightline.game.'
const last = 'knightline.last'
const cursor = (id) => 'knightline.position.' + id

export function title(entry) {
  return entry.name || timestamp(entry)
}
export function timestamp(entry) {
  return new Date(entry.id).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
}

export function positionFor(entry, game) {
  if (!entry) return 18
  try {
    const position = Number(localStorage.getItem(cursor(entry.id)) ?? 1)
    if (Number.isInteger(position) && position >= 0 && position <= game.moves.length)
      return position
  } catch {
    // The browser can block storage while still allowing a review.
  }
  return 1
}

export function restore() {
  const games = []
  try {
    for (const key of Object.keys(localStorage)
      .filter((k) => k.startsWith(prefix))
      .sort()
      .reverse()) {
      try {
        const entry = JSON.parse(localStorage.getItem(key))
        if (
          entry &&
          typeof entry.pgn === 'string' &&
          Number.isSafeInteger(entry.id) &&
          typeof entry.name === 'string' &&
          typeof entry.w === 'string' &&
          typeof entry.b === 'string'
        )
          games.push(entry)
      } catch {
        // A damaged entry should not hide the rest of the library.
      }
    }
    const active = games.find((g) => g.id === Number(localStorage.getItem(last)))
    const game = parseGame(active?.pgn ?? sample)
    return { games, active, game, position: positionFor(active, game) }
  } catch {
    return { games, game: parseGame(sample), position: 18, warning: true }
  }
}

export function save(entry) {
  localStorage.setItem(prefix + entry.id, JSON.stringify(entry))
}

export function remember(id, position) {
  if (id) {
    localStorage.setItem(cursor(id), String(position))
    localStorage.setItem(last, String(id))
  } else {
    localStorage.removeItem(last)
  }
}
