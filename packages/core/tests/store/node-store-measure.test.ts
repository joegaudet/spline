// @vitest-environment jsdom
// Spline tests for the NodeStore measurement: `measure()` reads the size and the handles of the
// node elements, and `keepMeasured` keeps them when the app gives a node again with no size.
import { describe, expect, it } from 'vitest'
import { NodeStore, Position, type NodeBase } from '@spline-ts/core'

const node = (id: string, x = 0, y = 0, extra: Partial<NodeBase> = {}): NodeBase => ({
  id,
  data: {},
  position: { x, y },
  ...extra,
})

/** A node element of the given size, with a source handle at its bottom centre. */
const element = (width: number, height: number) => {
  const el = document.createElement('div')
  Object.defineProperty(el, 'offsetWidth', { value: width })
  Object.defineProperty(el, 'offsetHeight', { value: height })
  el.getBoundingClientRect = () => new DOMRect(0, 0, width, height)
  const handle = document.createElement('div')
  handle.className = 'source'
  handle.setAttribute('data-handleid', 'out')
  handle.setAttribute('data-handlepos', Position.Bottom)
  handle.getBoundingClientRect = () => new DOMRect(width / 2 - 4, height - 4, 8, 8)
  Object.defineProperty(handle, 'offsetWidth', { value: 8 })
  Object.defineProperty(handle, 'offsetHeight', { value: 8 })
  el.append(handle)
  return el
}

describe('NodeStore.measure', () => {
  it('writes the size and the handle bounds, and gives a dimension change', () => {
    const store = new NodeStore()
    store.setNodes([node('a', 10, 20)])
    expect(store.nodesInitialized).toBe(false)
    const { changes, updated } = store.measure([{ id: 'a', element: element(100, 40) }], 1)
    expect(changes).toEqual([
      { id: 'a', type: 'dimensions', dimensions: { width: 100, height: 40 } },
    ])
    expect(updated).toEqual(new Set(['a']))
    const a = store.nodeLookup.get('a')!
    expect(a.measured).toEqual({ width: 100, height: 40 })
    expect(a.internals.handleBounds?.source).toEqual([
      {
        id: 'out',
        type: 'source',
        nodeId: 'a',
        position: Position.Bottom,
        x: 46,
        y: 36,
        width: 8,
        height: 8,
      },
    ])
    expect(store.nodesInitialized).toBe(true)
  })

  it('divides the handle offsets by the zoom', () => {
    const store = new NodeStore()
    store.setNodes([node('a')])
    store.measure([{ id: 'a', element: element(200, 80) }], 2)
    expect(store.nodeLookup.get('a')!.internals.handleBounds?.source?.[0]).toMatchObject({
      x: 48,
      y: 38,
    })
  })

  it('does nothing when the size is the same and the handles are known', () => {
    const store = new NodeStore()
    store.setNodes([node('a')])
    store.measure([{ id: 'a', element: element(100, 40) }], 1)
    const before = store.nodeLookup.get('a')
    expect(store.measure([{ id: 'a', element: element(100, 40) }], 1).updated.size).toBe(0)
    expect(store.nodeLookup.get('a')).toBe(before)
    expect(store.measure([{ id: 'a', element: element(100, 40), force: true }], 1).updated).toEqual(
      new Set(['a']),
    )
  })

  it('places the children again when the size of a parent changes', () => {
    const store = new NodeStore()
    store.setNodes([
      node('p', 100, 100, { measured: { width: 100, height: 100 } }),
      node('c', 90, 90, { parentId: 'p', extent: 'parent', measured: { width: 20, height: 20 } }),
    ])
    expect(store.nodeLookup.get('c')!.internals.positionAbsolute).toEqual({ x: 180, y: 180 })
    const { moved } = store.measure([{ id: 'p', element: element(200, 200) }], 1)
    expect(store.nodeLookup.get('c')!.internals.positionAbsolute).toEqual({ x: 190, y: 190 })
    expect(store.parentLookup.get('p')!.get('c')).toBe(store.nodeLookup.get('c'))
    expect(moved).toEqual(new Set(['c']))
  })

  it('moves a node with a centre origin when its size is known', () => {
    const store = new NodeStore({ nodeOrigin: [0.5, 0.5] })
    store.setNodes([node('a', 100, 100)])
    const { moved } = store.measure([{ id: 'a', element: element(100, 40) }], 1)
    expect(store.nodeLookup.get('a')!.internals.positionAbsolute).toEqual({ x: 50, y: 80 })
    expect(moved).toEqual(new Set(['a']))
  })

  it('does not tell a node as moved when only its size and handles change', () => {
    const store = new NodeStore()
    store.setNodes([node('a', 100, 100)])
    const { updated, moved } = store.measure([{ id: 'a', element: element(100, 40) }], 1)
    expect(updated).toEqual(new Set(['a']))
    expect(moved).toEqual(new Set())
  })

  it('clears the handle bounds of a hidden node', () => {
    const store = new NodeStore()
    store.setNodes([node('a')])
    store.measure([{ id: 'a', element: element(100, 40) }], 1)
    store.setNodes([node('a', 0, 0, { hidden: true, measured: { width: 100, height: 40 } })])
    store.measure([{ id: 'a', element: element(100, 40) }], 1)
    expect(store.nodeLookup.get('a')!.internals.handleBounds).toBeUndefined()
  })
})

describe('NodeStore keepMeasured', () => {
  it('keeps the measured size and the handles of a node that the app gives again', () => {
    const store = new NodeStore({ keepMeasured: true })
    store.setNodes([node('a', 0, 0, { data: { label: 'A' } })])
    store.measure([{ id: 'a', element: element(100, 40) }], 1)
    const handles = store.nodeLookup.get('a')!.internals.handleBounds
    store.setNodes([node('a', 5, 5, { data: { label: 'B' } })])
    const a = store.nodeLookup.get('a')!
    expect(a.measured).toEqual({ width: 100, height: 40 })
    expect(a.internals.handleBounds).toBe(handles)
    expect(store.nodesInitialized).toBe(true)
  })

  it('uses the kept size for the origin', () => {
    const store = new NodeStore({ keepMeasured: true, nodeOrigin: [0.5, 0.5] })
    store.setNodes([node('a', 100, 100)])
    store.measure([{ id: 'a', element: element(100, 40) }], 1)
    store.setNodes([node('a', 200, 200)])
    expect(store.nodeLookup.get('a')!.internals.positionAbsolute).toEqual({ x: 150, y: 180 })
  })

  it('is off by default, as in adoptUserNodes', () => {
    const store = new NodeStore()
    store.setNodes([node('a')])
    store.measure([{ id: 'a', element: element(100, 40) }], 1)
    store.setNodes([node('a', 5, 5)])
    expect(store.nodeLookup.get('a')!.measured).toEqual({ width: undefined, height: undefined })
    expect(store.nodesInitialized).toBe(false)
  })
})
