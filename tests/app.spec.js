import { test, expect } from '@playwright/test'
test('review a game, compare a forced mate, and return to the played move', async ({ page }) => {
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const button = (name) => page.getByRole('button', { name, exact: true })
  await page.goto('/')
  await expect(button('3D')).toHaveAttribute('aria-pressed', 'true')
  await button('Import PGN').click()
  await page.getByLabel('PGN', { exact: true }).fill('1. e4 e9')
  await button('Analyze game').click()
  await expect(page.getByRole('alert')).toBeVisible()
  await page
    .getByLabel('PGN', { exact: true })
    .fill('[White "Alice"]\n[Black "Bob"]\n\n1. f3 e5 2. g4 Qh4# 0-1')
  await button('Analyze game').click()
  await button('Analysis').click()
  await button('Jump to 2. g4').click()
  await expect(page.getByText(/Black’s queen can end the game in one move/)).toBeVisible({
    timeout: 15000,
  })
  await page.getByRole('button', { name: /Played.*Pawn to g4/ }).click()
  await button('See reply').click()
  await button('Show checkmate').click()
  await expect(page.getByText(/queen moves to h4. Checkmate/)).toBeVisible()
  await button('Back to game').click()
  await button('Play best line').click()
  await button('Pause').click()
  await button('Go to end').click()
  await expect(button('Next move')).toBeDisabled()
  await button('Back to game').click()
  await expect(page.getByRole('heading', { name: '2. g4' })).toBeVisible()
  await button('2D').click()
  await button('Flip board').click()
  await button('Key moments').click()
  await page.getByLabel('Filter side').selectOption('w')
  await page.getByRole('button', { name: /Pawn to g4.*Blunder/ }).click()
  await expect(button('Coach')).toHaveAttribute('aria-pressed', 'true')
  await expect(button('Play lesson')).toBeVisible()
  await page.setViewportSize({ width: 375, height: 812 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375)
  expect(errors).toEqual([])
})

test('open a file, use full Stockfish and review a checkmate on mobile', async ({ page }) => {
  test.slow() // The optional engine downloads 95 MiB on first use.
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Import PGN' }).click()
  await page.getByLabel('Open PGN file').setInputFiles({
    name: 'mate.pgn',
    mimeType: 'text/plain',
    buffer: Buffer.from('1. e4 e5 2. Bc4 Nc6 3. Qh5 Nf6 4. Qxf7# 1-0'),
  })
  await page.getByRole('button', { name: 'Analyze game' }).click()
  await page.getByRole('button', { name: 'Go to end' }).click()
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByLabel('Search depth').selectOption('10')
  await expect(page.getByRole('dialog').getByText('Stockfish 19', { exact: true })).toBeVisible()
  const download = page.waitForResponse((r) => r.url().endsWith('/stockfish-19-single.wasm'))
  await page.getByLabel('Stockfish 19').selectOption('1')
  await page.getByRole('button', { name: 'Close', exact: true }).click()
  const response = await download
  expect(response.ok()).toBeTruthy()
  expect(await response.finished()).toBeNull()
  await page.getByRole('button', { name: 'Analysis', exact: true }).click()
  await expect(page.getByText(/king has no escape/)).toBeVisible()
  await expect(page.getByRole('heading', { name: '4. Qxf7#' })).toBeVisible()
})

test('the lesson shows one threat at a time and restores the board after the capture', async ({
  page,
}) => {
  const button = (name) => page.getByRole('button', { name, exact: true })
  await page.goto('/')
  await button('Analysis').click()
  const board = page.getByRole('img', { name: /Highlight|Played b7/ })
  const played = page.getByRole('button', { name: /Played.*Pawn to b5/ })
  await played.click()
  await expect(board).toHaveAccessibleName(/Highlight b7 to b5.*Black pawn on b5/)
  await button('See reply').click()
  await expect(board).toHaveAccessibleName(/Highlight c3 to b5.*Black pawn on b5/)
  await expect(page.getByText('White’s knight can take Black’s pawn.')).toBeVisible()
  await button('Show capture').click()
  await expect(board).toHaveAccessibleName(/White knight on b5/)
  await button('Back to game').click()
  await expect(board).toHaveAccessibleName(/Black pawn on b7/)
  await page.getByRole('button', { name: /Best move.*Queen to c7/ }).click()
  await expect(board).toHaveAccessibleName(/Highlight e7 to c7.*Black queen on c7/)
  await button('Show why').click()
  await expect(board).toHaveAccessibleName(/Highlight f8 to c5.*Black queen on c7/)
  await button('2D').click()
  await button('Flip board').click()
  await button('Compare').click()
  await expect(board).toHaveAccessibleName(/Played b7 to b5.*Best e7 to c7/)
  await played.click()
  await button('See reply').click()
  await expect(board).toHaveAccessibleName(/Highlight c3 to b5.*Black pawn on b5/)
  await button('Next move').click()
  await expect(page.getByRole('heading', { name: '10. Nxb5' })).toBeVisible()
})

test('refresh restores the last game, move and edited name across imports', async ({ page }) => {
  const button = (name) => page.getByRole('button', { name, exact: true })
  await page.goto('/')
  await button('Import PGN').click()
  await page
    .getByLabel('PGN', { exact: true })
    .fill('[White "Alice"]\n[Black "Bob"]\n\n1. e4 e5 2. Nf3 *')
  await button('Analyze game').click()
  await button('Go to end').click()
  await expect(button('Stockfish 19')).toBeVisible()
  await page.reload()
  await expect(page.getByText('Move 2 · White', { exact: true })).toBeVisible()
  await button('My games').click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByRole('button', { name: /\d+:\d+.*Alice vs Bob/ })).toBeVisible()
  await dialog.getByRole('button', { name: /Rename/ }).click()
  await page.getByLabel('Game name').fill('Friday blitz')
  await button('Save').click()
  await button('Close').click()
  await button('Import PGN').click()
  await page.getByLabel('Game name').fill('Rematch')
  await page.getByLabel('PGN', { exact: true }).fill('1. d4 d5 *')
  await button('Analyze game').click()
  await page.reload()
  await expect(page.getByText('Move 1 · White', { exact: true })).toBeVisible()
  await expect(button('Stockfish 19')).toBeVisible()
  await page.setViewportSize({ width: 375, height: 812 })
  await button('My games').click()
  await expect(dialog.getByRole('button', { name: /^Rematch/ })).toBeVisible()
  const workers = []
  page.on('worker', (worker) => workers.push(worker.url()))
  await dialog.getByRole('button', { name: /^Friday blitz/ }).click()
  await expect(button('Play lesson')).toBeVisible()
  expect(workers).toEqual([])
  await page.reload()
  await expect(page.getByText('Move 2 · White', { exact: true })).toBeVisible()
  await expect(page.getByText('Friday blitz', { exact: false })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375)
})

test('reimport preserves the name and starting position without duplicating the game', async ({
  page,
}) => {
  const button = (name) => page.getByRole('button', { name, exact: true })
  await page.goto('/')
  for (const name of ['Morning game', '']) {
    await button('Import PGN').click()
    await page.getByLabel('Game name').fill(name)
    await page.getByLabel('PGN', { exact: true }).fill('1. d4 Nf6 *')
    await button('Analyze game').click()
    if (name) await button('Go to start').click()
  }
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Starting position' })).toBeVisible()
  await button('My games').click()
  await expect(page.getByRole('button', { name: /^Rename/ })).toHaveCount(1)
  await expect(button('Rename Morning game')).toBeVisible()
})

test('storage failures leave the imported game available for this session', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('Storage full', 'QuotaExceededError')
    }
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'Import PGN' }).click()
  await page.getByLabel('PGN', { exact: true }).fill('1. c4 e5 *')
  await page.getByRole('button', { name: 'Analyze game' }).click()
  await expect(page.getByRole('alert')).toContainText('Changes may be lost')
  await expect(page.getByText('Move 1 · White', { exact: true })).toBeVisible()
})

test('compares the two moves from the original position and previews every alternative', async ({
  page,
}) => {
  const button = (name) => page.getByRole('button', { name, exact: true })
  await page.goto('/')
  await button('Analysis').click()
  const board = page.getByRole('img', { name: /Played b7 to b5.*Best e7 to c7/ })
  await expect(board).toHaveAccessibleName(/Black pawn on b7.*Black queen on e7/, {
    timeout: 15000,
  })
  await expect(page.getByRole('button', { name: /Best move.*Queen to c7/ })).toBeVisible()
  await expect(page.getByText('That opens a path for Black’s bishop.')).toBeVisible()
  const alternatives = page.getByRole('button', { name: /^Option [23]/ })
  await expect(alternatives).toHaveCount(2)
  for (const alternative of await alternatives.all()) {
    await alternative.click()
    await expect(alternative).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByRole('img', { name: /Highlight/ })).toBeVisible()
    await button('Play this line').click()
    await button('Pause').click()
    await button('Back to game').click()
    await expect(board).toBeVisible()
  }
})

test('Coach rewinds both branches, narrates the visible step and stops when dismissed', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const voice = { localService: true, lang: 'en-US', name: 'Test voice' }
    window.SpeechSynthesisUtterance = class {
      constructor(text) {
        this.text = text
      }
    }
    speechSynthesis.getVoices = () => [voice]
    speechSynthesis.speak = (u) => {
      window.sentence = u.text
    }
    speechSynthesis.cancel = () => {
      window.sentence = null
    }
  })
  const button = (name) => page.getByRole('button', { name, exact: true })
  const sentence = () => page.evaluate(() => window.sentence)
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Make room for the bishop' })).toBeVisible()
  await expect(button('Play best line')).toHaveCount(0)
  await button('Play lesson').click()
  await expect.poll(sentence).toMatch(/pawn moves to B 5/)
  await button('Pause lesson').click()
  await expect.poll(sentence).toBeNull()
  await button('Next move').click()
  await expect(page.getByRole('img', { name: /White knight on b5/ })).toBeVisible()
  await page.getByText('Lesson steps').click()
  await page.getByRole('button', { name: /Rewind/ }).click()
  await expect(page.getByRole('img', { name: /Black pawn on b7.*Black queen on e7/ })).toBeVisible()
  await button('Next move').click()
  await button('Rotate').click()
  await expect(page.getByRole('img', { name: /Black queen on c7/ })).toBeVisible()
  await button('Reset view').click()
  await button('Resume lesson').click()
  await expect.poll(sentence).toMatch(/queen moves to C 7/)
  await button('Narration').click()
  await expect.poll(sentence).toBeNull()
  await button('Narration').click()
  await expect.poll(sentence).toMatch(/queen moves to C 7/)
  await page.keyboard.press('Escape')
  await expect.poll(sentence).toBeNull()
  await expect(page.getByRole('img', { name: /Played b7 to b5.*Best e7 to c7/ })).toBeVisible()
})

test('a phone can play a captioned lesson, scrub and replay in 2D', async ({ page }) => {
  const button = (name) => page.getByRole('button', { name, exact: true })
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/')
  await button('2D').click()
  await button('Narration').click()
  await button('Play lesson').click()
  await expect(page.getByRole('img', { name: /Black pawn on b5/ })).toBeInViewport({ ratio: 0.95 })
  await expect(button('Pause lesson')).toBeInViewport()
  await expect(page.getByRole('img', { name: /White knight on b5/ })).toBeVisible({
    timeout: 10000,
  })
  await button('Go to end').click()
  await button('Replay lesson').click()
  await expect(page.getByRole('img', { name: /Black pawn on b5/ })).toBeVisible()
  await button('End lesson').click()
  await expect(button('Play lesson')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375)
})

test('refresh resumes unfinished analysis and a completed review needs no worker', async ({
  page,
}) => {
  const button = (name) => page.getByRole('button', { name, exact: true })
  await page.goto('/')
  await button('Import PGN').click()
  await page.getByLabel('PGN', { exact: true }).fill('1. f3 e5 *')
  // Interrupt Stockfish when it starts the second position.
  await page.evaluate(() => {
    const send = Worker.prototype.postMessage
    Worker.prototype.postMessage = function (cmd) {
      if (cmd.startsWith('position fen') && cmd.includes(' moves ')) return this.terminate()
      send.call(this, cmd)
    }
  })
  await button('Analyze game').click()
  await expect(page.getByRole('progressbar')).toHaveAttribute('value', '1')

  await page.addInitScript(() => {
    window.positions = []
    const send = Worker.prototype.postMessage
    Worker.prototype.postMessage = function (cmd) {
      if (cmd.startsWith('position fen')) window.positions.push(cmd)
      send.call(this, cmd)
    }
  })
  await page.reload()
  await expect(button('Stockfish 19')).toBeVisible()
  const positions = await page.evaluate(() => window.positions)
  expect(positions.length).toBeGreaterThan(0)
  for (const position of positions) expect(position).toMatch(/ moves f2f3$/)

  const workers = []
  page.on('worker', (worker) => workers.push(worker.url()))
  await page.reload()
  await expect(button('Stockfish 19')).toBeVisible()
  expect(workers).toEqual([])
  expect(await page.evaluate(() => window.positions)).toEqual([])
  await button('Analysis').click()
  await expect(button('Play best line')).toBeVisible()
})

test('saved analysis matches the search depth across refreshes and settings changes', async ({
  page,
}) => {
  const button = (name) => page.getByRole('button', { name, exact: true })
  await page.goto('/')
  await button('Import PGN').click()
  await page.getByLabel('PGN', { exact: true }).fill('1. d4 *')
  await button('Analyze game').click()
  await expect(button('Stockfish 19')).toBeVisible()
  await button('Settings').click()
  await page.getByLabel('Search depth').selectOption('10')
  await button('Close').click()
  await expect(button('Stockfish 19')).toBeVisible()
  const workers = []
  page.on('worker', (worker) => workers.push(worker.url()))
  await page.reload()
  await expect(button('Stockfish 19')).toBeVisible()
  await button('Settings').click()
  await expect(page.getByLabel('Search depth')).toHaveValue('10')
  await page.getByText('Engine details').click()
  await expect(page.getByText(/Depth 10 ·/)).toBeVisible()
  await page.getByLabel('Search depth').selectOption('14')
  await page.getByText('Engine details').click()
  await expect(page.getByText(/Depth 14 ·/)).toBeVisible()
  expect(workers).toEqual([])
})

test('analysis still works when the browser blocks the cache', async ({ page }) => {
  await page.addInitScript(() => {
    IDBFactory.prototype.open = () => {
      throw new DOMException('Storage blocked', 'SecurityError')
    }
  })
  const button = (name) => page.getByRole('button', { name, exact: true })
  await page.goto('/')
  await button('Import PGN').click()
  await page.getByLabel('PGN', { exact: true }).fill('1. e4 *')
  await button('Analyze game').click()
  await expect(button('Stockfish 19')).toBeVisible()
  await expect(button('Play lesson')).toBeVisible()
})
