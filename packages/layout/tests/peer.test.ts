// The optional peers: each loads on the first call, and a missing one gives a clear error.
import { describe, expect, it } from 'vitest'
import { MissingPeerError, type LayoutEngine } from '@spline-ts/layout'
import { loadPeer } from '../src/peer'
import { ENGINES } from '../src/engines'
import { chain } from './graphs'

const notFound = (name: string) => () =>
  Promise.reject(new Error(`Cannot find package '${name}' imported from /app`))

describe('loadPeer()', () => {
  it('loads the module once, on the first call', async () => {
    let calls = 0
    const importer = () => {
      calls++
      return Promise.resolve({ value: 42 })
    }
    const key = 'once-' + Math.random()
    const first = await loadPeer(key, importer)
    const second = await loadPeer(key, importer)
    expect(first).toBe(second)
    expect(calls).toBe(1)
  })

  it('names the npm package to install when the import fails', async () => {
    const error = await loadPeer('d3-force', notFound('d3-force')).catch((e: unknown) => e)
    expect(error).toBeInstanceOf(MissingPeerError)
    expect(error).toMatchObject({
      packageName: 'd3-force',
      message: expect.stringContaining('npm install d3-force'),
    })
    expect((error as MissingPeerError).cause).toBeInstanceOf(Error)
  })

  it('tries the import again after a failure', async () => {
    const key = 'again-' + Math.random()
    await expect(loadPeer(key, notFound(key))).rejects.toThrow(MissingPeerError)
    await expect(loadPeer(key, () => Promise.resolve('ok'))).resolves.toBe('ok')
  })
})

describe.each<[LayoutEngine, string]>([
  ['elk', 'elkjs'],
  ['dag', 'd3-dag'],
  ['tree', 'd3-hierarchy'],
  ['force', 'd3-force'],
])('the %s engine without its peer', (engine, name) => {
  it(`throws an error that names ${name}`, async () => {
    const { nodes, edges } = chain()
    const run = ENGINES[engine]
    const missing = { importer: notFound(name), key: `missing-${name}-${Math.random()}` }
    await expect(run(nodes, edges, { engine }, missing)).rejects.toThrow(
      new RegExp(`npm install ${name}`),
    )
  })
})
