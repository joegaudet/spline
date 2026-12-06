import { describe, expect, it } from 'vitest'
import { collapsedAncestors, groupNodes, type NodeBase } from '@spline-ts/core'

const node = (id: string, x: number, y: number, extra: Partial<NodeBase> = {}): NodeBase => ({
  id,
  position: { x, y },
  data: {},
  width: 100,
  height: 40,
  ...extra,
})

describe('groupNodes (FR-7)', () => {
  it('makes a group around the nodes, and makes them children with relative positions', () => {
    const nodes = [node('a', 100, 100), node('b', 300, 200), node('c', 900, 900)]
    const result = groupNodes(nodes, ['a', 'b'], 'group-1', 20)
    const group = result.find(n => n.id === 'group-1')!
    expect(group.position).toEqual({ x: 80, y: 80 })
    expect([group.width, group.height]).toEqual([340, 180])
    expect(result.findIndex(n => n.id === 'group-1')).toBeLessThan(
      result.findIndex(n => n.id === 'a'),
    )
    expect(result.find(n => n.id === 'a')).toMatchObject({
      parentId: 'group-1',
      position: { x: 20, y: 20 },
    })
    expect(result.find(n => n.id === 'c')).toBe(nodes[2])
  })
})

describe('collapsedAncestors (FR-7)', () => {
  it('maps each node in a collapsed group to the outermost collapsed group', () => {
    const nodes = [
      node('g', 0, 0, { type: 'group', data: { collapsed: true } }),
      node('a', 0, 0, { parentId: 'g' }),
      node('h', 0, 0, { parentId: 'g', type: 'group' }),
      node('b', 0, 0, { parentId: 'h' }),
      node('free', 0, 0),
    ]
    expect([...collapsedAncestors(nodes)]).toEqual([
      ['a', 'g'],
      ['h', 'g'],
      ['b', 'g'],
    ])
  })
})
