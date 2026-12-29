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
  await button('Jump to 2. g4').click()
  await expect(page.getByText(/Black’s queen can end the game in one move/)).toBeVisible({
    timeout: 15000,
  })
  await page.getByRole('button', { name: /Played g4/ }).click()
  await button('Next move').click()
  await expect(page.getByText(/queen moves here. Checkmate/)).toBeVisible()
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
  await expect(page.getByRole('button', { name: /2. g4.*Blunder/ })).toBeVisible()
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
  const download = page.waitForResponse((r) => r.url().endsWith('/stockfish-19-single.wasm'))
  await page.getByLabel('Stockfish 19').selectOption('1')
  await page.getByRole('button', { name: 'Close', exact: true }).click()
  const response = await download
  expect(response.ok()).toBeTruthy()
  expect(await response.finished()).toBeNull()
  await expect(page.getByText(/king has no escape/)).toBeVisible()
  await expect(page.getByRole('heading', { name: '4. Qxf7#' })).toBeVisible()
})

test('the lesson shows one threat at a time and restores the board after the capture', async ({
  page,
}) => {
  const button = (name) => page.getByRole('button', { name, exact: true })
  await page.goto('/')
  const board = page.getByRole('img', { name: /Highlight/ })
  await expect(button('Reply')).toHaveAttribute('aria-pressed', 'true', { timeout: 15000 })
  await expect(board).toHaveAccessibleName(/Highlight c3 to b5.*Black pawn on b5/)
  await expect(page.getByText('White’s knight can take Black’s pawn.')).toBeVisible()
  await button('Show capture').click()
  await expect(board).toHaveAccessibleName(/White knight on b5/)
  await button('Back to game').click()
  await button('Played').click()
  await expect(board).toHaveAccessibleName(/Highlight b7 to b5/)
  await button('Instead').click()
  await expect(board).toHaveAccessibleName(/Black pawn on b7/)
  await button('Show what changes').click()
  await expect(button('Why')).toHaveAttribute('aria-pressed', 'true')
  await expect(board).toHaveAccessibleName(/Highlight f8 to c5.*Black queen on c7/)
  await button('2D').click()
  await button('Flip board').click()
  await button('Reply').click()
  await expect(board).toHaveAccessibleName(/Highlight c3 to b5.*Black pawn on b5/)
  await button('Next move').click()
  await expect(page.getByRole('heading', { name: '10. Nxb5' })).toBeVisible()
})
