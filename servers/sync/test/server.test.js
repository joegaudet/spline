// The sync server on localhost, port 0. Two Dovetail clients join one flow room over the
// WebSocket transport, and a change of one client gets to the other. No other network.
//
//   cd servers/sync && npm install && npm test
import { setTimeout } from 'node:timers'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import WebSocket from 'ws'
import { Connection, DocSession } from '@dovetail-ts/core'
import { MemoryDocStorage } from '@dovetail-ts/crdt'
import { yjsEngine } from '@dovetail-ts/crdt-yjs'
import { WebSocketTransport } from '@dovetail-ts/transport-ws'
import { CappedDocPersistence, startSyncServer } from '../src/server.js'

const ORIGIN = 'https://joegaudet.com'

/** A WebSocket of `ws` with an Origin header, as a browser sends it. */
const withOrigin = origin =>
  class extends WebSocket {
    constructor(url, protocols) {
      super(url, protocols, { origin })
    }
  }

/** Waits until `check()` is true, 5 s at most. */
async function until(check, what) {
  const end = Date.now() + 5000
  while (!check()) {
    if (Date.now() > end) throw new Error(`timed out: ${what}`)
    await new Promise(resolve => setTimeout(resolve, 10))
  }
}

/** A Dovetail client with a Yjs document in the room `room`. */
async function client(url, room, token, origin = ORIGIN) {
  const connection = new Connection({
    transport: () => new WebSocketTransport({ url, WebSocket: withOrigin(origin) }),
    getToken: () => token,
    backoff: { base: 50, max: 200 },
  })
  const handle = yjsEngine().create()
  const session = new DocSession({
    connection,
    room,
    doc: 'flow',
    handle,
    storage: new MemoryDocStorage(),
  })
  await session.start()
  connection.connect()
  return {
    connection,
    session,
    nodes: session.handle.map('nodes'),
    async close() {
      await session.destroy()
      connection.close()
      // The awareness of y-protocols has an interval timer.
      handle.yAwareness.destroy()
    },
  }
}

test('syncs a change of one client to the other client of the room', async () => {
  const server = await startSyncServer({ port: 0, hostname: '127.0.0.1', allowedOrigins: [ORIGIN] })
  const url = `ws://127.0.0.1:${server.port}/ws`
  const ana = await client(url, 'flow:demo-1', 'ana')
  const ben = await client(url, 'flow:demo-1', 'ben')
  try {
    await until(() => ana.session.synced && ben.session.synced, 'both clients synced')
    ana.nodes.set('a', { label: 'Start', position: { x: 40, y: 80 } })
    await until(() => ben.nodes.get('a') !== undefined, 'the node of Ana at Ben')
    assert.deepEqual(ben.nodes.get('a'), { label: 'Start', position: { x: 40, y: 80 } })
    ben.nodes.set('a', { label: 'Start', position: { x: 200, y: 80 } })
    await until(() => JSON.stringify(ana.nodes.get('a')).includes('200'), 'the move of Ben at Ana')
  } finally {
    await ana.close()
    await ben.close()
    await server.close()
  }
})

test('gives a late client the document of the room', async () => {
  const server = await startSyncServer({ port: 0, hostname: '127.0.0.1', allowedOrigins: [ORIGIN] })
  const url = `ws://127.0.0.1:${server.port}/ws`
  const ana = await client(url, 'flow:demo-2', 'ana')
  try {
    await until(() => ana.session.synced, 'Ana synced')
    ana.nodes.set('b', { label: 'Late' })
    await until(() => ana.session.synced, 'the server has the change')
    const ben = await client(url, 'flow:demo-2', 'ben')
    try {
      await until(() => ben.nodes.get('b') !== undefined, 'the node at the late client')
    } finally {
      await ben.close()
    }
  } finally {
    await ana.close()
    await server.close()
  }
})

test('answers the health route, and refuses an origin that is not allowed', async () => {
  const server = await startSyncServer({ port: 0, hostname: '127.0.0.1', allowedOrigins: [ORIGIN] })
  try {
    const health = await globalThis.fetch(`http://127.0.0.1:${server.port}/health`)
    assert.equal(health.status, 200)
    assert.deepEqual(await health.json(), { ok: true })
    const refused = await new Promise(resolve => {
      const socket = new (withOrigin('https://evil.example'))(`ws://127.0.0.1:${server.port}/ws`)
      socket.on('unexpected-response', (_request, response) => resolve(response.statusCode))
      socket.on('open', () => resolve('open'))
      socket.on('error', () => resolve('error'))
    })
    assert.equal(refused, 403)
  } finally {
    await server.close()
  }
})

test('refuses a room that is not a flow room', async () => {
  const server = await startSyncServer({ port: 0, hostname: '127.0.0.1', allowedOrigins: [ORIGIN] })
  const url = `ws://127.0.0.1:${server.port}/ws`
  const errors = []
  const connection = new Connection({
    transport: () => new WebSocketTransport({ url, WebSocket: withOrigin(ORIGIN) }),
    getToken: () => 'eve',
    onError: error => errors.push(error),
  })
  const handle = yjsEngine().create()
  const session = new DocSession({
    connection,
    room: 'note:secret',
    doc: 'flow',
    handle,
    storage: new MemoryDocStorage(),
  })
  try {
    await session.start()
    connection.connect()
    await new Promise(resolve => setTimeout(resolve, 300))
    assert.equal(session.synced, false)
  } finally {
    await session.destroy()
    connection.close()
    handle.yAwareness.destroy()
    await server.close()
  }
})

test('CappedDocPersistence forgets the least recently used room', () => {
  const store = new CappedDocPersistence({ maxDocs: 2, maxDocBytes: 100 })
  store.append('flow:a', 'flow', 'AA')
  store.append('flow:b', 'flow', 'BB')
  store.load('flow:a', 'flow')
  store.append('flow:c', 'flow', 'CC')
  assert.deepEqual(store.load('flow:a', 'flow'), ['AA'])
  assert.deepEqual(store.load('flow:b', 'flow'), [])
  assert.deepEqual(store.load('flow:c', 'flow'), ['CC'])
  assert.throws(() => store.append('flow:c', 'flow', 'x'.repeat(100)))
})
