// The optional peers: each loads on the first call, and a missing one gives a clear error.
import { describe, expect, it } from 'vitest'
import { MissingPeerError } from '@spline-ts/layout'
import { elk } from '@spline-ts/layout/elk'
import { loadPeer } from '../src/peer'
import { layoutElk } from '../src/engines/elk'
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

// The d3 engines import their peer statically: the bundler of the app reports a missing peer.
// ELK loads elkjs with `import()` on the main thread, so a missing elkjs throws at run time.
describe('the elk engine on the main thread without elkjs', () => {
  it('throws an error that names elkjs', async () => {
    const { nodes, edges } = chain()
    const missing = { importer: notFound('elkjs'), key: `missing-elkjs-${Math.random()}` }
    await expect(layoutElk(nodes, edges, { engine: elk, worker: false }, missing)).rejects.toThrow(
      /npm install elkjs/,
    )
  })
})
