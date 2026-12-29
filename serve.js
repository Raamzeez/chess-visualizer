import { createServer } from 'node:http'
import { createReadStream, statSync } from 'node:fs'
import { extname } from 'node:path'
import { pipeline } from 'node:stream'

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.woff2': 'font/woff2',
  '.wasm': 'application/wasm',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
}
createServer((req, res) => {
  const path = req.url.split('?')[0]
  const file = path === '/' ? '/index.html' : path
  const type = types[extname(file)]
  const allowed = /^\/(?:assets\/|engine\/)?[\w-]+\.\w+$/.test(file)
  const stat = allowed && type && statSync('dist' + file, { throwIfNoEntry: false })
  if (!stat || !stat.isFile() || !['HEAD', 'GET'].includes(req.method)) {
    res.writeHead(404).end()
    return
  }
  res.writeHead(200, {
    'Content-Type': type,
    'Content-Length': stat.size,
    'Cache-Control': file.startsWith('/assets/')
      ? 'public, max-age=31536000, immutable'
      : file.startsWith('/engine/')
        ? 'public, max-age=86400'
        : 'no-cache',
    'Content-Security-Policy':
      "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; worker-src 'self' blob:; img-src 'self' data:; font-src 'self' data:; frame-ancestors 'none'; base-uri 'none'",
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
  })
  if (req.method === 'HEAD') res.end()
  else pipeline(createReadStream('dist' + file), res, () => {})
}).listen(8765, '127.0.0.1')
