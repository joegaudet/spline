#!/usr/bin/env node
// A static server for the bench pages, because a module script does not load from file://.
//
//   node bench/serve.mjs [dir] [port]    serves bench/react-flow/dist at http://127.0.0.1:4180/
//
// A path with no file and no extension gets the index.html of `dir`: it is a route of an app
// with a router, as the bench page of test-app (/bench).
import { createReadStream, existsSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { dirname, extname, join, normalize, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))

const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
}

/** Serves `dir` on 127.0.0.1. Resolves to its URL and a `close` function. */
export function serve(dir, port = 0) {
  const root = resolve(dir)
  const server = createServer((request, response) => {
    const path = decodeURIComponent(new URL(request.url, 'http://x').pathname)
    let file = normalize(join(root, path))
    if (!file.startsWith(root)) return response.writeHead(403).end()
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html')
    if (!existsSync(file) && extname(file) === '') file = join(root, 'index.html')
    if (!existsSync(file)) return response.writeHead(404).end()
    response.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' })
    createReadStream(file).pipe(response)
  })
  return new Promise(done =>
    server.listen(port, '127.0.0.1', () =>
      done({
        url: `http://127.0.0.1:${server.address().port}/`,
        close: () => new Promise(closed => server.close(closed)),
      }),
    ),
  )
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dir = process.argv[2] ?? join(HERE, 'react-flow', 'dist')
  const { url } = await serve(dir, Number(process.argv[3] ?? 4180))
  console.log(`bench: serving ${dir} at ${url}`)
}
