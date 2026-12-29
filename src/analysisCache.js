let database

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('knightline.analysis', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('moves')
    request.onsuccess = () => resolve(request.result)
    request.onerror = request.onblocked = () => reject()
  })
}

export async function analysisCache(id, depth, full) {
  try {
    const db = await (database ??= openDatabase())
    const key = ['stockfish-19.0.2-v1', id, depth, Number(full)]
    const range = IDBKeyRange.bound([...key, 0], [...key, Infinity])
    const rows = await new Promise((resolve, reject) => {
      const request = db.transaction('moves').objectStore('moves').getAll(range)
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject()
    })
    return {
      reviews: Object.fromEntries(rows),
      save(index, review) {
        try {
          const tx = db.transaction('moves', 'readwrite')
          tx.objectStore('moves').put([index, review], [...key, index])
        } catch {
          // A closed database must not interrupt the engine.
        }
      },
    }
  } catch {
    // Reviews still work when the browser blocks IndexedDB.
    return null
  }
}
