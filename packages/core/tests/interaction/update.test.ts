import { describe, expect, it } from 'vitest'
import { updateEdges, updateNodes, type NodeBase } from '@spline-ts/core'

const nodes: NodeBase[] = [
  { id: 'a', position: { x: 0, y: 0 }, data: {} },
  { id: 'b', position: { x: 10, y: 0 }, data: {} },
]

describe('updateNodes and updateEdges', () => {
  it('applies an array of changes, and keeps the objects of the nodes with no change', () => {
    const next = updateNodes(nodes, [{ type: 'position', id: 'a', position: { x: 96, y: 80 } }])
    expect(next[0]!.position).toEqual({ x: 96, y: 80 })
    expect(next[1]).toBe(nodes[1])
  })

  it('removes and selects edges', () => {
    const edges = [
      { id: 'e1', source: 'a', target: 'b' },
      { id: 'e2', source: 'b', target: 'a' },
    ]
    const next = updateEdges(edges, [
      { type: 'remove', id: 'e1' },
      { type: 'select', id: 'e2', selected: true },
    ])
    expect(next).toEqual([{ id: 'e2', source: 'b', target: 'a', selected: true }])
  })
})
