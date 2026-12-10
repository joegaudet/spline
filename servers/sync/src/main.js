// @ts-check
// The entry of the sync server: `node src/main.js`. Till reads the config (till.yml) from the
// env vars that the host sets, and stops the start if a key is missing or bad:
//
// - PORT: the port. Default 8080.
// - SPLINE_ALLOWED_ORIGINS: the origins of the pages that can connect, separated by commas, as
//   `https://joegaudet.com`. The server refuses each other origin.
// - SPLINE_MAX_DOCS: the flow documents that the server keeps in memory. Default 500.
import console from 'node:console'
import process from 'node:process'
import { load } from '@till-ts/node'
import { startSyncServer } from './server.js'
import { manifest } from './till.gen.ts'

const env = await load(manifest, { mode: 'env' })

const allowedOrigins = env.SPLINE_ALLOWED_ORIGINS.split(',')
  .map(origin => origin.trim())
  .filter(Boolean)
if (allowedOrigins.length === 0) {
  console.error('sync: set SPLINE_ALLOWED_ORIGINS, as https://joegaudet.com')
  process.exit(1)
}

const server = await startSyncServer({
  port: env.PORT,
  allowedOrigins,
  maxDocs: env.SPLINE_MAX_DOCS,
})
console.log(`sync: listening on port ${server.port}, origins ${allowedOrigins.join(', ')}`)

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    void server.close().then(() => process.exit(0))
  })
}
