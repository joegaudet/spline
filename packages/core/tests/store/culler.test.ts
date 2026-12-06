// Spline tests for the culler: the nodes and the edges that meet the view of the pane. A node
// that the store did not measure gets the shape of a measured node of the same type, so the
// culler and the edges can place it before it renders.
import { describe, expect, it } from 'vitest'
import {
  NodeStore,
  Position,
  ShapeCache,
  cullEdges,
  cullNodes,
  viewRect,
  type EdgeBase,
  type NodeBase,
} from '@spline-ts/core'

type Extra = Partial<NodeBase>

const node = (id: string, x: number, y: number, extra: Extra = {}): NodeBase => ({
  id,
  data: {},
  position: { x, y },
  ...extra,
})

/** A node that the store has measured: 100 by 40, a target on the left, a source on the right. */
const measured = (id: string, x: number, y: number, extra: Extra = {}): NodeBase =>
  node(id, x, y, {
    type: 'task',
    measured: { width: 100, height: 40 },
    handles: [
      { type: 'target', position: Position.Left, x: -3, y: 17, width: 6, height: 6 },
      { type: 'source', position: Position.Right, x: 97, y: 17, width: 6, height: 6 },
    ],
    ...extra,
  })

const edge = (id: string, source: string, target: string): EdgeBase => ({ id, source, target })

const lookup = (nodes: NodeBase[]) => {
  const store = new NodeStore()
  store.setNodes(nodes)
  return store.nodeLookup
}

describe('viewRect', () => {
  it('gives the view of the pane in flow units', () => {
    expect(viewRect({ x: -100, y: -50, zoom: 2 }, 800, 600)).toEqual({
      x: 50,
      y: 25,
      width: 400,
      height: 300,
    })
  })
})

describe('cullNodes', () => {
  const view = { x: 0, y: 0, width: 500, height: 300 }

  it('keeps the nodes whose box meets the view, in the order of the lookup', () => {
    const nodes = lookup([
      measured('in', 100, 100),
      measured('left', -150, 0),
      measured('edge', 450, 280),
      measured('below', 0, 301),
      measured('across', -50, 10),
    ])
    expect(cullNodes(nodes, view, new ShapeCache())).toEqual(['in', 'edge', 'across'])
  })

  it('leaves out hidden nodes, and keeps selected and dragged nodes out of the view', () => {
    const nodes = lookup([
      measured('hidden', 10, 10, { hidden: true }),
      measured('selected', 900, 900, { selected: true }),
      measured('dragging', -900, 0, { dragging: true }),
      measured('far', 900, 0),
    ])
    expect(cullNodes(nodes, view, new ShapeCache())).toEqual(['selected', 'dragging'])
  })

  it('keeps the pinned nodes out of the view: the focused node and the dragged nodes (WI-6)', () => {
    const nodes = lookup([measured('focused', 900, 900), measured('far', 900, 0)])
    expect(cullNodes(nodes, view, new ShapeCache(), new Set(['focused']))).toEqual(['focused'])
  })

  it('takes a node with no size as a point', () => {
    const nodes = lookup([node('in', 500, 300), node('out', -1, 10)])
    expect(cullNodes(nodes, view, new ShapeCache())).toEqual(['in'])
  })

  it('uses the width and the initial width of a node that is not measured', () => {
    const nodes = lookup([
      node('width', -80, 0, { width: 100, height: 40 }),
      node('initial', -80, 50, { initialWidth: 100, initialHeight: 40 }),
    ])
    expect(cullNodes(nodes, view, new ShapeCache())).toEqual(['width', 'initial'])
  })

  it('gives a node that is not measured the size of a measured node of its type', () => {
    const nodes = lookup([measured('model', 0, 0), node('task', -80, 100, { type: 'task' })])
    const shapes = new ShapeCache()
    expect(cullNodes(nodes, view, shapes)).toEqual(['model'])
    expect(shapes.learn(nodes.get('model')!)).toBe(true)
    expect(cullNodes(nodes, view, shapes)).toEqual(['model', 'task'])
  })
})

describe('ShapeCache', () => {
  it('tells when a node has handles: measured, given, or of its shape', () => {
    const nodes = lookup([
      measured('a', 0, 0),
      node('b', 0, 0, { type: 'task' }),
      node('c', 0, 0, { type: 'other' }),
    ])
    const shapes = new ShapeCache()
    expect([...nodes.values()].map(n => shapes.placeable(n))).toEqual([true, false, false])
    shapes.learn(nodes.get('a')!)
    expect([...nodes.values()].map(n => shapes.placeable(n))).toEqual([true, true, false])
  })

  it('learns a shape once, from a node with a size and handle bounds', () => {
    const nodes = lookup([
      measured('a', 0, 0),
      measured('b', 0, 0, { measured: { width: 300, height: 90 } }),
      node('c', 0, 0, { type: 'task' }),
    ])
    const shapes = new ShapeCache()
    expect(shapes.learn(nodes.get('c')!)).toBe(false)
    expect(shapes.learn(nodes.get('a')!)).toBe(true)
    expect(shapes.learn(nodes.get('b')!)).toBe(false)
    expect(shapes.sizeOf(nodes.get('c')!)).toEqual({ width: 100, height: 40 })
  })

  it('keeps a shape for each type and each side of the source and the target', () => {
    const nodes = lookup([
      measured('right', 0, 0, { sourcePosition: Position.Right }),
      node('down', 0, 0, { type: 'task', sourcePosition: Position.Bottom }),
      node('other', 0, 0, { type: 'other' }),
    ])
    const shapes = new ShapeCache()
    shapes.learn(nodes.get('right')!)
    expect(shapes.sizeOf(nodes.get('down')!)).toBeUndefined()
    expect(shapes.sizeOf(nodes.get('other')!)).toBeUndefined()
  })

  it('gives a node that is not measured the handle bounds of its shape, with its own id', () => {
    const nodes = lookup([measured('a', 0, 0), node('b', 500, 200, { type: 'task' })])
    const shapes = new ShapeCache()
    shapes.learn(nodes.get('a')!)
    const b = shapes.resolve(nodes.get('b')!)
    expect(b.measured).toEqual({ width: 100, height: 40 })
    expect(b.internals.positionAbsolute).toEqual({ x: 500, y: 200 })
    expect(b.internals.handleBounds?.target).toEqual([
      {
        nodeId: 'b',
        type: 'target',
        position: Position.Left,
        x: -3,
        y: 17,
        width: 6,
        height: 6,
      },
    ])
  })

  it('gives a measured node, and a node with no shape, as they are', () => {
    const nodes = lookup([measured('a', 0, 0), node('b', 0, 0, { type: 'other' })])
    const shapes = new ShapeCache()
    shapes.learn(nodes.get('a')!)
    expect(shapes.resolve(nodes.get('a')!)).toBe(nodes.get('a'))
    expect(shapes.resolve(nodes.get('b')!)).toBe(nodes.get('b'))
  })
})

describe('cullEdges', () => {
  const view = { x: 0, y: 0, width: 500, height: 300 }

  it('keeps the edges whose box meets the view, in the order of the edges', () => {
    const nodes = lookup([
      measured('a', 0, 0),
      measured('b', 200, 0),
      measured('west', -900, 100),
      measured('east', 900, 100),
      measured('far', 900, 900),
      measured('farther', 1200, 900),
    ])
    const edges = [
      edge('far', 'far', 'farther'),
      edge('ab', 'a', 'b'),
      edge('across', 'west', 'east'),
      edge('out', 'b', 'east'),
    ]
    expect(cullEdges(edges, nodes, view, new ShapeCache())).toEqual(['ab', 'across', 'out'])
  })

  it('leaves out an edge until both its nodes have handles, measured or of their shape', () => {
    const nodes = lookup([
      measured('a', 0, 0),
      node('b', 200, 0, { type: 'task' }),
      node('c', 200, 100, { type: 'other' }),
      node('given', 300, 0, {
        width: 100,
        height: 40,
        handles: [{ type: 'target', position: Position.Left, x: 0, y: 20 }],
      }),
    ])
    const edges = [edge('ab', 'a', 'b'), edge('ac', 'a', 'c'), edge('ag', 'a', 'given')]
    const shapes = new ShapeCache()
    expect(cullEdges(edges, nodes, view, shapes)).toEqual(['ag'])
    shapes.learn(nodes.get('a')!)
    expect(cullEdges(edges, nodes, view, shapes)).toEqual(['ab', 'ag'])
  })

  it('leaves out an edge with a missing or hidden node', () => {
    const nodes = lookup([measured('a', 0, 0), measured('hidden', 10, 10, { hidden: true })])
    const edges = [edge('missing', 'a', 'nobody'), edge('hidden', 'a', 'hidden')]
    expect(cullEdges(edges, nodes, view, new ShapeCache())).toEqual([])
  })
})
