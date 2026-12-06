// Spline tests for the ported change functions.
import { describe, expect, it } from 'vitest'
import {
  EdgeChangeset,
  NodeChangeset,
  applyEdgeChanges,
  applyNodeChanges,
  type EdgeBase,
  type NodeBase,
} from '@spline-ts/core'

const nodes: NodeBase[] = [
  { id: 'a', data: {}, position: { x: 0, y: 0 } },
  { id: 'b', data: {}, position: { x: 10, y: 10 } },
]

describe('applyNodeChanges', () => {
  it('applies a position, a selection, a removal and an addition', () => {
    const next = applyNodeChanges(
      nodes,
      new NodeChangeset([
        { id: 'a', type: 'position', position: { x: 5, y: 6 } },
        { id: 'a', type: 'select', selected: true },
        { id: 'b', type: 'remove' },
        { id: 'c', type: 'add', item: { id: 'c', data: {}, position: { x: 1, y: 1 } } },
      ]),
    )
    expect(next.map(node => node.id)).toEqual(['a', 'c'])
    expect(next[0]).toMatchObject({ position: { x: 5, y: 6 }, selected: true })
  })

  it('keeps a node that does not change', () => {
    const next = applyNodeChanges(
      nodes,
      new NodeChangeset([{ id: 'a', type: 'select', selected: true }]),
    )
    expect(next[1]).toBe(nodes[1])
    expect(next[0]).not.toBe(nodes[0])
  })
})

describe('applyEdgeChanges', () => {
  it('removes and selects edges', () => {
    const edges: EdgeBase[] = [
      { id: 'ab', source: 'a', target: 'b' },
      { id: 'ba', source: 'b', target: 'a' },
    ]
    const next = applyEdgeChanges(
      edges,
      new EdgeChangeset([
        { id: 'ab', type: 'remove' },
        { id: 'ba', type: 'select', selected: true },
      ]),
    )
    expect(next).toEqual([{ id: 'ba', source: 'b', target: 'a', selected: true }])
  })
})
