// @ts-check
// The sync server of the Spline multiplayer demo (WI-21, ADR-0003). It runs @dovetail-ts/server
// with the WebSocket transport. Each flow has one room, `flow:<id>`, and one Yjs document in it.
// The server keeps the documents in memory: a machine that stops forgets them, and the demo
// starts a new flow.
//
// Plain ESM JavaScript with JSDoc types: Node runs it with no build step.
import { randomUUID } from 'node:crypto'
import { serve } from '@hono/node-server'
import { Hono } from 'hono'
import { WebSocketServer } from 'ws'
import { TooLargeError, createDovetailServer, dovetailRoutes } from '@dovetail-ts/server'

/** @typedef {import('@dovetail-ts/server').DocPersistence} DocPersistence */

/** A flow room: `flow:` and an id of letters, digits and hyphens. */
export const FLOW_ROOM = /^flow:[A-Za-z0-9-]{1,64}$/
/** A token is the id of an anonymous user of the demo. */
const TOKEN = /^[A-Za-z0-9-]{1,64}$/

/**
 * A DocPersistence in memory that keeps at most `maxDocs` documents. It forgets the document
 * that was used last the longest time ago. `maxDocBytes` limits each document.
 *
 * @implements {DocPersistence}
 */
export class CappedDocPersistence {
  /** @type {Map<string, { list: string[], bytes: number }>} */
  #docs = new Map()

  /** @param {{ maxDocs?: number, maxDocBytes?: number }} [options] */
  constructor(options = {}) {
    this.maxDocs = options.maxDocs ?? 500
    this.maxDocBytes = options.maxDocBytes ?? 512 * 1024
  }

  /** The entry of a document, made the most recent. @param {string} key */
  #touch(key) {
    const entry = this.#docs.get(key)
    if (entry) {
      this.#docs.delete(key)
      this.#docs.set(key, entry)
    }
    return entry
  }

  /** @param {string} room @param {string} doc @param {string} update */
  append(room, doc, update) {
    const key = JSON.stringify([room, doc])
    let entry = this.#touch(key)
    if (!entry) {
      entry = { list: [], bytes: 0 }
      this.#docs.set(key, entry)
      while (this.#docs.size > this.maxDocs) {
        const oldest = this.#docs.keys().next().value
        if (oldest === undefined) break
        this.#docs.delete(oldest)
      }
    }
    if (entry.bytes + update.length > this.maxDocBytes)
      throw new TooLargeError(`The document is larger than ${this.maxDocBytes} bytes.`)
    entry.list.push(update)
    entry.bytes += update.length
  }

  /** @param {string} room @param {string} doc */
  load(room, doc) {
    return [...(this.#touch(JSON.stringify([room, doc]))?.list ?? [])]
  }

  get size() {
    return this.#docs.size
  }
}

/**
 * @typedef {object} SyncServerOptions
 * @property {number} [port] Default 8080. 0 takes a free port.
 * @property {string} [hostname] Default all the interfaces.
 * @property {readonly string[]} allowedOrigins The origins of the pages that can connect. `*`
 *   allows each origin, and a request with no Origin header.
 * @property {number} [maxDocs] The documents that the server keeps. Default 500.
 * @property {(message: string) => void} [onWarning]
 */

/**
 * Makes the Dovetail server and the HTTP app: `GET /health`, and the routes of Dovetail
 * (`GET /ws` and the others) behind the origin check.
 *
 * @param {SyncServerOptions} options
 */
export function createSyncApp(options) {
  const allowed = new Set(options.allowedOrigins)
  const docs = new CappedDocPersistence({ maxDocs: options.maxDocs ?? 500 })
  const dovetail = createDovetailServer({
    // Each visitor is anonymous. The token is a random id that the page makes.
    allowAnonymous: true,
    authenticate: (/** @type {string | undefined} */ token) => ({
      id: token && TOKEN.test(token) ? token : randomUUID(),
    }),
    // Only the flow rooms (the server also allows the own room of each user).
    authorize: (/** @type {{ id: string } | null} */ user, /** @type {string} */ room) =>
      user !== null && FLOW_ROOM.test(room),
    docs,
    limits: {
      maxMessageBytes: 256 * 1024,
      maxRooms: 4,
      maxConnections: 500,
      maxMessagesPerSecond: 60,
      roomIdleMs: 10 * 60_000,
    },
    ...(options.onWarning ? { onWarning: options.onWarning } : {}),
  })
  const app = new Hono()
  app.get('/health', c => c.json({ ok: true }))
  app.use('*', async (c, next) => {
    const origin = c.req.header('origin')
    if (!allowed.has('*') && (!origin || !allowed.has(origin)))
      return c.text('Origin not allowed.', 403)
    await next()
  })
  app.route('/', dovetailRoutes(dovetail))
  return { app, dovetail, docs }
}

/**
 * Starts the server on Node.
 *
 * @param {SyncServerOptions} options
 * @returns {Promise<{ port: number, close: () => Promise<void> }>}
 */
export function startSyncServer(options) {
  const { app, dovetail } = createSyncApp(options)
  const wss = new WebSocketServer({ noServer: true, maxPayload: dovetail.limits.maxMessageBytes })
  return new Promise(resolve => {
    const http = serve(
      {
        fetch: app.fetch,
        port: options.port ?? 8080,
        ...(options.hostname ? { hostname: options.hostname } : {}),
        websocket: { server: wss },
      },
      info =>
        resolve({
          port: info.port,
          close: () =>
            new Promise(done => {
              dovetail.close()
              wss.close()
              http.close(() => done())
              if ('closeAllConnections' in http) http.closeAllConnections()
            }),
        }),
    )
  })
}
