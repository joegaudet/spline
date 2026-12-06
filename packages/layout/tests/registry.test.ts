// The registry of the engines: a name in `layout()` resolves to the engine of a subpath.
// This file imports no subpath statically, so no engine is registered at the start.
import { describe, expect, it } from 'vitest'
import { layout, registerEngine, type LayoutEngine } from '@spline-ts/layout'
import { chain } from './graphs'

const SUBPATHS = [
  ['elk', () => import('@spline-ts/layout/elk')],
  ['dag', () => import('@spline-ts/layout/dag')],
  ['tree', () => import('@spline-ts/layout/tree')],
  ['force', () => import('@spline-ts/layout/force')],
] as const

describe.each(SUBPATHS)('the name %s', (name, load) => {
  it('throws an error that names the subpath to import, then works after the import', async () => {
    const { nodes, edges } = chain()
    const error = await layout(nodes, edges, { engine: name }).catch((e: unknown) => e)
    expect(error).toBeInstanceOf(Error)
    expect((error as Error).message).toContain(`import '@spline-ts/layout/${name}'`)

    const module: Record<string, unknown> = await load()
    const engine = module[name] as LayoutEngine
    expect(engine.name).toBe(name)
    const result = await layout(nodes, edges, { engine: name, worker: false })
    expect(result.positions.size).toBe(3)
  })
})

describe('registerEngine()', () => {
  it('refuses an unknown name, and names registerEngine() in the error', async () => {
    await expect(layout([], [], { engine: 'dagre' })).rejects.toThrow(
      /unknown layout engine "dagre".*registerEngine\(\)/,
    )
  })

  it('adds an engine for a name', async () => {
    const calls: unknown[][] = []
    const mine: LayoutEngine = {
      name: 'mine',
      layout: (...args) => {
        calls.push(args)
        return Promise.resolve({ positions: new Map(), edges: new Map(), sizes: new Map() })
      },
    }
    registerEngine('grid', mine)
    const { nodes, edges } = chain()
    await layout(nodes, edges, { engine: 'grid', direction: 'RIGHT' })
    expect(calls).toEqual([[nodes, edges, { engine: 'grid', direction: 'RIGHT' }]])
  })

  it('is not necessary for an engine object', async () => {
    let called = 0
    const mine: LayoutEngine = {
      name: 'unregistered',
      layout: () => {
        called++
        return Promise.resolve({ positions: new Map(), edges: new Map(), sizes: new Map() })
      },
    }
    await layout([], [], { engine: mine })
    expect(called).toBe(1)
  })
})
