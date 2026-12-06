// Spline tests for the NodeStore. Upstream adoptUserNodes rebuilds the lookups on each update.
// The NodeStore changes only the nodes that changed and their descendants. These tests check
// that it gives the same lookups as adoptUserNodes after each step of random update sequences.
import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import {
  NodeStore,
  adoptUserNodes,
  infiniteExtent,
  type CoordinateExtent,
  type InternalNodeBase,
  type NodeBase,
  type NodeOrigin,
  type ParentLookup,
  type ZIndexMode,
} from '@spline-ts/core'

type Options = {
  nodeOrigin: NodeOrigin
  nodeExtent: CoordinateExtent
  elevateNodesOnSelect: boolean
  zIndexMode: ZIndexMode
}

const node = (id: string, x = 0, y = 0, extra: Partial<NodeBase> = {}): NodeBase => ({
  id,
  data: {},
  position: { x, y },
  ...extra,
})

/** The parent lookup as plain data: parent id to the sorted child ids. */
const parents = (lookup: ParentLookup<InternalNodeBase>) =>
  Object.fromEntries(
    [...lookup]
      .filter(([, children]) => children.size > 0)
      .map(([id, c]) => [id, [...c.keys()].sort()]),
  )

/** Upstream: one lookup that adoptUserNodes updates at each step. */
const upstream = (options: Options) => {
  const nodeLookup = new Map<string, InternalNodeBase>()
  const parentLookup: ParentLookup<InternalNodeBase> = new Map()
  return {
    nodeLookup,
    parentLookup,
    set: (nodes: NodeBase[]) => adoptUserNodes(nodes, nodeLookup, parentLookup, options),
  }
}

const expectSameLookups = (store: NodeStore, reference: ReturnType<typeof upstream>) => {
  expect([...store.nodeLookup.entries()]).toEqual([...reference.nodeLookup.entries()])
  expect(parents(store.parentLookup)).toEqual(parents(reference.parentLookup))
}

// --- Random flows -------------------------------------------------------------------------

const extents: (NodeBase['extent'] | undefined)[] = [
  undefined,
  'parent',
  [
    [-50, -50],
    [400, 400],
  ],
]

/** The fields of a node that a step can change. */
const fields = fc.record({
  x: fc.integer({ min: -300, max: 300 }),
  y: fc.integer({ min: -300, max: 300 }),
  measured: fc.option(
    fc.record({
      width: fc.integer({ min: 1, max: 200 }),
      height: fc.integer({ min: 1, max: 100 }),
    }),
    { nil: undefined },
  ),
  selected: fc.boolean(),
  zIndex: fc.option(fc.integer({ min: -5, max: 5 }), { nil: undefined }),
  extent: fc.constantFrom(...extents),
  hidden: fc.boolean(),
  origin: fc.option(fc.constantFrom<NodeOrigin>([0, 0], [0.5, 0.5], [1, 1]), { nil: undefined }),
})

type Fields = typeof fields extends fc.Arbitrary<infer T> ? T : never

const build = (id: string, parentId: string | undefined, f: Fields): NodeBase => {
  const result = node(id, f.x, f.y, { selected: f.selected, hidden: f.hidden })
  if (parentId) result.parentId = parentId
  if (f.measured) result.measured = f.measured
  if (f.zIndex !== undefined) result.zIndex = f.zIndex
  if (f.extent !== undefined && (f.extent !== 'parent' || parentId)) result.extent = f.extent
  if (f.origin) result.origin = f.origin
  return result
}

/**
 * A forest: node i can have a parent j < i. The array order is shuffled, so a child can come
 * before its parent, as in an app.
 */
const forest = (count: number) =>
  fc
    .tuple(
      fc.array(fc.option(fc.nat(), { nil: undefined }), { minLength: count, maxLength: count }),
      fc.array(fields, { minLength: count, maxLength: count }),
      fc.shuffledSubarray([...Array(count).keys()], { minLength: count, maxLength: count }),
    )
    .map(([parentPicks, nodeFields, order]) => {
      const parentOf = parentPicks.map((pick, i) =>
        i > 0 && pick !== undefined && pick % 3 !== 0 ? `n${pick % i}` : undefined,
      )
      return order.map(i => build(`n${i}`, parentOf[i], nodeFields[i]!))
    })

type Step =
  | { kind: 'change'; picks: number[]; fields: Fields[] }
  | { kind: 'reparent'; pick: number; parent: number | undefined }
  | { kind: 'remove'; pick: number }
  | { kind: 'add'; fields: Fields; parent: number | undefined }
  | { kind: 'reorder'; seed: number }
  | { kind: 'same' }

const step: fc.Arbitrary<Step> = fc.oneof(
  fc.record({
    kind: fc.constant('change' as const),
    picks: fc.array(fc.nat(), { minLength: 1, maxLength: 4 }),
    fields: fc.array(fields, { minLength: 4, maxLength: 4 }),
  }),
  fc.record({
    kind: fc.constant('reparent' as const),
    pick: fc.nat(),
    parent: fc.option(fc.nat(), { nil: undefined }),
  }),
  fc.record({ kind: fc.constant('remove' as const), pick: fc.nat() }),
  fc.record({
    kind: fc.constant('add' as const),
    fields,
    parent: fc.option(fc.nat(), { nil: undefined }),
  }),
  fc.record({ kind: fc.constant('reorder' as const), seed: fc.nat() }),
  fc.record({ kind: fc.constant('same' as const) }),
)

const descendants = (nodes: NodeBase[], id: string): Set<string> => {
  const found = new Set([id])
  let grew = true
  while (grew) {
    grew = false
    for (const n of nodes)
      if (n.parentId && found.has(n.parentId) && !found.has(n.id)) {
        found.add(n.id)
        grew = true
      }
  }
  return found
}

let added = 0

/** The next node list. Each list is a valid forest: each parent is in the list. */
const apply = (nodes: NodeBase[], s: Step): NodeBase[] => {
  if (nodes.length === 0 && s.kind !== 'add') return nodes
  switch (s.kind) {
    case 'change': {
      const next = [...nodes]
      s.picks.forEach((pick, i) => {
        const index = pick % next.length
        const old = next[index]!
        next[index] = build(old.id, old.parentId, s.fields[i]!)
      })
      return next
    }
    case 'reparent': {
      const index = s.pick % nodes.length
      const child = nodes[index]!
      const blocked = descendants(nodes, child.id)
      const candidates = nodes.filter(n => !blocked.has(n.id))
      const parent =
        s.parent === undefined || !candidates.length
          ? undefined
          : candidates[s.parent % candidates.length]!
      const next = [...nodes]
      const moved: NodeBase = { ...child, position: { ...child.position } }
      if (parent) moved.parentId = parent.id
      else {
        delete moved.parentId
        if (moved.extent === 'parent') delete moved.extent
      }
      next[index] = moved
      return next
    }
    case 'remove': {
      const gone = descendants(nodes, nodes[s.pick % nodes.length]!.id)
      return nodes.filter(n => !gone.has(n.id))
    }
    case 'add': {
      const parent =
        s.parent === undefined || !nodes.length ? undefined : nodes[s.parent % nodes.length]!.id
      return [...nodes, build(`a${added++}`, parent, s.fields)]
    }
    case 'reorder': {
      const next = [...nodes]
      let seed = s.seed
      for (let i = next.length - 1; i > 0; i--) {
        seed = (seed * 1103515245 + 12345) % 2147483648
        const j = seed % (i + 1)
        ;[next[i], next[j]] = [next[j]!, next[i]!]
      }
      return next
    }
    case 'same':
      return nodes
  }
}

const options: fc.Arbitrary<Options> = fc.record({
  nodeOrigin: fc.constantFrom<NodeOrigin>([0, 0], [0.5, 0.5]),
  nodeExtent: fc.constantFrom<CoordinateExtent>(infiniteExtent, [
    [-200, -200],
    [600, 600],
  ]),
  elevateNodesOnSelect: fc.boolean(),
  // 'auto' numbers the root parents in a different order: see the test below.
  zIndexMode: fc.constantFrom<ZIndexMode>('basic', 'manual'),
})

// --- Tests ---------------------------------------------------------------------------------

describe('NodeStore', () => {
  it('gives the same lookups as adoptUserNodes after each setNodes', () => {
    fc.assert(
      fc.property(
        options,
        fc.integer({ min: 0, max: 25 }).chain(forest),
        fc.array(step, { maxLength: 8 }),
        (opts, first, steps) => {
          const store = new NodeStore(opts)
          const reference = upstream(opts)
          let nodes = first
          for (const s of [{ kind: 'same' } as Step, ...steps]) {
            nodes = apply(nodes, s)
            const expected = reference.set(nodes)
            const updated = store.setNodes(nodes)
            expectSameLookups(store, reference)
            expect(updated).toEqual(expected.updatedNodes)
            expect(store.nodesInitialized).toBe(expected.nodesInitialized)
            expect(store.hasSelectedNodes).toBe(expected.hasSelectedNodes)
          }
        },
      ),
      { numRuns: 300 },
    )
  })

  it('gives the same lookups when it updates or removes only some nodes', () => {
    fc.assert(
      fc.property(
        options,
        fc.integer({ min: 1, max: 25 }).chain(forest),
        fc.array(step, { maxLength: 8 }),
        (opts, first, steps) => {
          const store = new NodeStore(opts)
          const reference = upstream(opts)
          store.setNodes(first)
          reference.set(first)
          let nodes = first
          for (const s of steps) {
            if (s.kind === 'reorder') continue
            const next = apply(nodes, s)
            const before = new Map(nodes.map(n => [n.id, n]))
            const after = new Set(next.map(n => n.id))
            const removed = nodes.filter(n => !after.has(n.id)).map(n => n.id)
            const changed = next.filter(n => before.get(n.id) !== n)
            nodes = next
            reference.set(nodes)
            if (removed.length) store.removeNodes(removed)
            if (changed.length) store.updateNodes(changed)
            expectSameLookups(store, reference)
          }
        },
      ),
      { numRuns: 300 },
    )
  })

  it('keeps the node objects that did not change', () => {
    const nodes = [node('a'), node('b', 10, 10), node('c', 5, 5, { parentId: 'a' })]
    const store = new NodeStore()
    store.setNodes(nodes)
    const [a, b, c] = ['a', 'b', 'c'].map(id => store.nodeLookup.get(id))
    const updated = store.setNodes([nodes[0]!, node('b', 20, 20), nodes[2]!])
    expect(updated).toEqual(new Set(['b']))
    expect(store.nodeLookup.get('a')).toBe(a)
    expect(store.nodeLookup.get('c')).toBe(c)
    expect(store.nodeLookup.get('b')).not.toBe(b)
  })

  it('moves the descendants of a moved parent, and only them', () => {
    const store = new NodeStore()
    store.setNodes([
      node('root', 100, 100),
      node('child', 10, 10, { parentId: 'root' }),
      node('grandchild', 1, 1, { parentId: 'child' }),
      node('other', 0, 0),
    ])
    const other = store.nodeLookup.get('other')
    const updated = store.updateNodes([node('root', 200, 300)])
    expect(updated).toEqual(new Set(['root', 'child', 'grandchild']))
    expect(store.nodeLookup.get('grandchild')!.internals.positionAbsolute).toEqual({
      x: 211,
      y: 311,
    })
    expect(store.nodeLookup.get('other')).toBe(other)
  })

  it('keeps the same object in the node lookup and in the parent lookup', () => {
    const store = new NodeStore()
    store.setNodes([
      node('p'),
      node('c', 1, 1, { parentId: 'p' }),
      node('g', 1, 1, { parentId: 'c' }),
    ])
    store.updateNodes([node('p', 50, 50)])
    for (const [, children] of store.parentLookup)
      for (const [id, child] of children) expect(child).toBe(store.nodeLookup.get(id))
  })

  it("numbers the root parents in 'auto' mode, and puts each child above its parent", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 25 }).chain(forest),
        fc.array(step, { maxLength: 6 }),
        (first, steps) => {
          const store = new NodeStore({ zIndexMode: 'auto' })
          let nodes = first
          for (const s of [{ kind: 'same' } as Step, ...steps]) {
            nodes = apply(nodes, s)
            store.setNodes(nodes)
            const indexes = new Set<number>()
            for (const n of store.nodeLookup.values()) {
              const parent = n.parentId ? store.nodeLookup.get(n.parentId) : undefined
              if (parent) expect(n.internals.z).toBeGreaterThan(parent.internals.z)
              const index = n.internals.rootParentIndex
              if (index !== undefined && n.internals.isParent) {
                expect(indexes.has(index)).toBe(false)
                indexes.add(index)
              }
            }
          }
        },
      ),
      { numRuns: 200 },
    )
  })
})
