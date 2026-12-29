import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
mkdirSync('public/engine', { recursive: true })
for (const variant of ['lite-single', 'single'])
  for (const ext of ['js', 'wasm']) {
    const file = 'stockfish-19-' + variant + '.' + ext
    copyFileSync('node_modules/stockfish/bin/' + file, 'public/engine/' + file)
  }
const licenses = [
  'stockfish/Copying.txt',
  'chess.js/LICENSE',
  'three/LICENSE',
  'react/LICENSE',
  'react-dom/LICENSE',
  'lucide-react/LICENSE',
  '@fontsource-variable/inter/LICENSE',
  '@fontsource-variable/manrope/LICENSE',
  '@fontsource/noto-sans-symbols-2/LICENSE',
]
writeFileSync(
  'public/engine/licenses.txt',
  licenses.map((name) => name + '\n\n' + readFileSync('node_modules/' + name, 'utf8')).join('\n\n'),
)
