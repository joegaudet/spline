import { describe, expect, it } from 'vitest'
import {
  FlowHistory,
  diffElements,
  updateEdges,
  updateNodes,
  type EdgeBase,
  type NodeBase,
} from '@spline-ts/core'

const node = (id: string, x = 0, extra: Partial<NodeBase> = {}): NodeBase => ({
  id,
  position: { x, y: 0 },
  data: {},
  ...extra,
})
const edge = (id: string, source: string, target: string): EdgeBase => ({ id, source, target })

describe('diffElements', () => {
  it('gives the changes that turn one list into another: add at the index, remove and replace', () => {
    const a = node('a')
    const before = [a, node('b'), node('c')]
    const after = [a, node('c', 50)]
    const changes = diffElements(after, before)
    expect(updateNodes(after, changes)).toEqual(before)
  })

  it('keeps the selection and the measured size of the current list', () => {
    const before = [node('a', 0)]
    const after = [node('a', 40, { selected: true, measured: { width: 10, height: 5 } })]
    const [restored] = updateNodes(after, diffElements(after, before, ['selected', 'measured']))
    expect(restored).toEqual(node('a', 0, { selected: true, measured: { width: 10, height: 5 } }))
  })
})

describe('FlowHistory (FR-6)', () => {
  it('undoes a delete of a node with 3 edges: the node and the edges come back with their ids', () => {
    const nodes = [node('a'), node('b'), node('c'), node('d')]
    const edges = [
      edge('ab', 'a', 'b'),
      edge('ac', 'a', 'c'),
      edge('da', 'd', 'a'),
      edge('bc', 'b', 'c'),
    ]
    const history = new FlowHistory<NodeBase, EdgeBase>()
    history.record(nodes, edges)
    const afterNodes = nodes.filter(n => n.id !== 'a')
    const afterEdges = edges.filter(e => e.id === 'bc')
    expect(history.canUndo).toBe(true)
    const undo = history.undo(afterNodes, afterEdges)!
    expect(updateNodes(afterNodes, undo.nodeChanges)).toEqual(nodes)
    expect(updateEdges(afterEdges, undo.edgeChanges)).toEqual(edges)
    expect(history.canRedo).toBe(true)
    const redo = history.redo(nodes, edges)!
    expect(updateNodes(nodes, redo.nodeChanges)).toEqual(afterNodes)
    expect(updateEdges(edges, redo.edgeChanges)).toEqual(afterEdges)
  })

  it('clears the redo stack on a new action, and keeps at most `limit` steps', () => {
    const history = new FlowHistory<NodeBase, EdgeBase>({ limit: 2 })
    history.record([node('a', 0)], [])
    history.record([node('a', 1)], [])
    history.record([node('a', 2)], [])
    expect(history.undo([node('a', 3)], [])).not.toBeNull()
    expect(history.undo([node('a', 2)], [])).not.toBeNull()
    expect(history.undo([node('a', 1)], [])).toBeNull()
    history.record([node('a', 1)], [])
    expect(history.canRedo).toBe(false)
  })
})
