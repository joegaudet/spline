// `@spline-ts/layout/all` registers the four engines.
import { describe, expect, it } from 'vitest'
import { layout } from '@spline-ts/layout'
import { chain } from './graphs'

describe('@spline-ts/layout/all', () => {
  it('registers each engine, and exports the four engine objects', async () => {
    const { nodes, edges } = chain()
    await expect(layout(nodes, edges, { engine: 'tree' })).rejects.toThrow(/layout\/tree/)
    const all = await import('@spline-ts/layout/all')
    expect([all.elk, all.dag, all.tree, all.force].map(engine => engine.name)).toEqual([
      'elk',
      'dag',
      'tree',
      'force',
    ])
    for (const engine of ['elk', 'dag', 'tree', 'force']) {
      const result = await layout(nodes, edges, { engine, worker: false })
      expect(result.positions.size).toBe(3)
    }
  })
})
