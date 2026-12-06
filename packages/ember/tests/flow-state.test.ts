// @vitest-environment jsdom
// FlowState keeps one Glimmer tag for each node and each edge (DEC-8, Lattice ADR 0001). A
// reader of a node recomputes only when that node changes. These tests count the runs of
// Glimmer caches, as a template does.
import { describe, expect, it } from 'vitest'
import { createCache, getValue } from '@glimmer/tracking/primitives/cache'
import type { EdgeBase, NodeBase } from '@spline-ts/core'
import { FlowState } from '../src/flow-state.ts'

const node = (id: string, x = 0, y = 0): NodeBase => ({ id, data: {}, position: { x, y } })
const edge = (id: string, source: string, target: string): EdgeBase => ({ id, source, target })

/** A cache over `fn` that counts its runs. */
const counted = <T>(fn: () => T) => {
  let runs = 0
  const cache = createCache(() => {
    runs++
    return fn()
  })
  return {
    read: () => getValue(cache) as T,
    get runs() {
      return runs
    },
  }
}

describe('FlowState nodes', () => {
  it('runs a reader of a node again only when that node changes', () => {
    const state = new FlowState()
    const [a, b] = [node('a'), node('b')]
    state.setNodes([a, b])
    const readA = counted(() => state.node('a')?.internals.positionAbsolute.x)
    expect(readA.read()).toBe(0)
    state.setNodes([a, node('b', 5, 5)])
    readA.read()
    expect(readA.runs).toBe(1)
    state.setNodes([node('a', 9, 9), node('b', 5, 5)])
    expect(readA.read()).toBe(9)
    expect(readA.runs).toBe(2)
  })

  it('runs a reader of the ids again only when the list changes', () => {
    const state = new FlowState()
    const [a, b] = [node('a'), node('b')]
    state.setNodes([a, b])
    const ids = counted(() => state.nodeIds())
    expect(ids.read()).toEqual(['a', 'b'])
    state.setNodes([node('a', 1, 1), b])
    ids.read()
    expect(ids.runs).toBe(1)
    state.setNodes([b, a])
    expect(ids.read()).toEqual(['b', 'a'])
    state.setNodes([b])
    expect(ids.read()).toEqual(['b'])
    expect(ids.runs).toBe(3)
  })

  it('gives the new order when only the order changes', () => {
    const state = new FlowState()
    const [a, b] = [node('a'), node('b')]
    state.setNodes([a, b])
    state.setNodes([b, a])
    expect(state.nodeIds()).toEqual(['b', 'a'])
  })

  it('leaves out hidden nodes from the ids', () => {
    const state = new FlowState()
    state.setNodes([node('a'), { ...node('b'), hidden: true }])
    expect(state.nodeIds()).toEqual(['a'])
  })

  it('runs a reader of a node again when the store measures it', () => {
    const state = new FlowState()
    state.setNodes([node('a')])
    const width = counted(() => state.node('a')?.measured.width)
    expect(width.read()).toBeUndefined()
    const element = document.createElement('div')
    Object.defineProperty(element, 'offsetWidth', { value: 120 })
    Object.defineProperty(element, 'offsetHeight', { value: 30 })
    const changes = state.measure([{ id: 'a', element }])
    expect(changes).toEqual([
      { id: 'a', type: 'dimensions', dimensions: { width: 120, height: 30 } },
    ])
    expect(width.read()).toBe(120)
    expect(width.runs).toBe(2)
  })

  it('measures the handles at the scale that the caller gives, else at the zoom', () => {
    // A node of 100 x 40 CSS pixels at a page scale of 0.5 (a scaled page around the flow): the
    // box is 50 x 20 page pixels, and the handle is 20 page pixels from the left.
    const element = document.createElement('div')
    Object.defineProperty(element, 'offsetWidth', { value: 100 })
    Object.defineProperty(element, 'offsetHeight', { value: 40 })
    element.getBoundingClientRect = () => new DOMRect(0, 0, 50, 20)
    const handle = document.createElement('div')
    handle.className = 'source'
    handle.getBoundingClientRect = () => new DOMRect(20, 10, 4, 4)
    element.append(handle)
    const handleX = (scale?: number) => {
      const state = new FlowState({ viewport: { x: 0, y: 0, zoom: 2 } })
      state.setNodes([node('a')])
      state.measure([{ id: 'a', element }], scale)
      return state.node('a')?.internals.handleBounds?.source?.[0]?.x
    }
    expect(handleX(0.5)).toBe(40)
    expect(handleX()).toBe(10)
  })

  it('tells when each visible node has a size', () => {
    const state = new FlowState()
    const initialized = counted(() => state.nodesInitialized)
    expect(initialized.read()).toBe(false)
    state.setNodes([{ ...node('a'), measured: { width: 10, height: 10 } }])
    expect(initialized.read()).toBe(true)
  })
})

describe('FlowState edges and viewport', () => {
  it('runs a reader of an edge again only when that edge changes', () => {
    const state = new FlowState()
    const [ab, bc] = [edge('ab', 'a', 'b'), edge('bc', 'b', 'c')]
    state.setEdges([ab, bc])
    const readAb = counted(() => state.edge('ab')?.target)
    const ids = counted(() => state.edgeIds())
    expect(readAb.read()).toBe('b')
    expect(ids.read()).toEqual(['ab', 'bc'])
    state.setEdges([ab, edge('bc', 'b', 'd')])
    readAb.read()
    ids.read()
    expect([readAb.runs, ids.runs]).toEqual([1, 1])
    state.setEdges([edge('ab', 'a', 'c')])
    expect(readAb.read()).toBe('c')
    expect(ids.read()).toEqual(['ab'])
  })

  it('starts at the given viewport, and runs a reader again when it changes', () => {
    const state = new FlowState({ viewport: { x: 1, y: 2, zoom: 0.5 } })
    const zoom = counted(() => state.viewport.zoom)
    expect(zoom.read()).toBe(0.5)
    state.setViewport({ x: 1, y: 2, zoom: 2 })
    expect(zoom.read()).toBe(2)
    expect(zoom.runs).toBe(2)
  })
})
