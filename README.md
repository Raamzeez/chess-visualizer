# Knightline

[Open Knightline](https://chess.raamzeez.com) to review a chess game in your browser. Paste one standard PGN or open a PGN file. The sample is Paul Morphy’s 1858 Opera Game.

## Review a game

- **My games** lists imports by date, newest first. Enter a name when importing or use the pencil to rename a saved game. Leave it blank for a local timestamp. Reimporting identical PGN text reopens the same entry.
- **Coach** opens by default. Pick a move with the slider or arrows under the board, or choose **Key moments** and filter to your color. Select the orange or green card to see a move on its own.
- **Play lesson** shows the move, a reply, and a different idea from the same position. If the move was already the top choice, the lesson focuses on why it works. Each lesson ends with a tip to try in your next game.
- Pause, jump to a step or use the arrow keys. Resume repeats the current sentence. **End lesson** or Escape restores the game. Drag across the 3D board to rotate it. **Reset view** restores the angle.
- Narration uses local English voices provided by the browser. Pick one in **Settings** or use the speaker button to mute. Captions keep playing when speech is unavailable.
- **Analysis** has the evaluation graph, full move list, scores and engine variations. Select any move on the graph or in the list to review it.
- When your move differs from the engine’s first choice, the board shows the position **before** the move. Orange marks **Played** and green marks **Best**. If the moves match, they share one card.
- Select a move to see where the piece lands. **Show why** highlights a consequence such as an attack or an open path. **See reply** previews the opponent’s answer, with a further step for the actual move. **Compare** returns to the original position.
- Select any additional Stockfish option to see its explanation, compare its score to the played move and play through its continuation. Blue marks an alternative, and red marks a possible reply.
- **Play best line** animates the engine’s continuation. Pause and step with the arrow keys or select a move in the line. Press Escape or choose **Back to game** to return to the original position.
- Flip the board, adjust its tilt in Settings, or switch to 2D. Browsers without WebGL use 2D.
- Scores are from White’s perspective. A positive score favors White. A negative score favors Black. One point is roughly a pawn. M2 means White can force mate in two moves. −M2 means Black can.
- **Settings** lets you change search depth or download the full Stockfish 19 engine (about 95 MiB). Saved games reuse results for the selected engine and depth. The default is Stockfish 19 Lite at depth 14. Higher depths can be slow.

## How it works

Stockfish runs in a single Web Worker on your device. No account, API key, or daily quota is required. The app stores your PGNs, game names, last reviewed moves and active review settings in local storage in this browser. Each finished move’s analysis is cached in IndexedDB. Refreshing a saved game restores the game, move, engine and depth. Stockfish searches only the missing moves and stays off when the review is complete. If the cache is unavailable, analysis runs as usual. Nothing from your games is sent to the host. Clearing site data removes your games and cached analysis. Other devices and browser profiles have separate libraries.

For every position before a move, Knightline requests up to three principal variations from Stockfish. If the played move is missing, a second search considers that move alone. The selected position gets priority after the current search. The graph shows the scores for played moves.

Move labels are Knightline heuristics. For a score in centipawns, the comparison uses `1 / (1 + exp(-score / 350))` to give closer games more weight. Drops of 0.045, 0.11 and 0.22 correspond to inaccuracy, mistake and blunder. The engine’s top move gets Best. Forced mates have separate rules. The win/draw/loss figures in engine details come from Stockfish and assume engine play.

Explanations use legal moves, attacked squares, captures and the engine's projected line. **Game reply** marks the reply played in the PGN. **Possible reply** shows a continuation that could be played. A lesson can also replay a threat against the suggested move to demonstrate a legal defense. An opponent can deviate from a projected line. A material count at the end of a line can include an unfinished exchange. Deeper searches may change scores, choices and labels. PGN annotations and side variations are skipped in favor of the main game.

## Development

Use Node.js 24 and npm.

```sh
npm ci
npm run dev
```

For a production build and tests:

```sh
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

The browser tests start the built site on localhost. Set `BASE_URL` to test an existing deployment or `CHROME_CHANNEL=chrome` to use installed Chrome. The full-engine test downloads the engine.

Serve the generated `dist/` directory at the origin root with the `application/wasm` MIME type. Alternatively, `npm start` serves it at http://127.0.0.1:8765 for a local reverse proxy. The build copies single-threaded engine files from the pinned npm package. No chess engine runs on the server.

## License and credits

Knightline is available under [GPL v3 or later](LICENSE). The distributed Stockfish.js engines are GPL v3. See [Stockfish.js v19.0.2 source and build scripts](https://github.com/nmrugg/stockfish.js/tree/v19.0.2) and [Stockfish](https://github.com/official-stockfish/Stockfish). The project uses chess.js for rules, Three.js for the custom chess set, React, Lucide, Inter, Manrope and Noto Sans Symbols 2. The build includes [third-party licenses](https://chess.raamzeez.com/engine/licenses.txt).
