import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import {
  ImportLimitError,
  ParseError,
  exportElkJson,
  importElkJson,
  type ImportedEdge,
  type ImportedNode,
} from '@spline-ts/io'

describe('importElkJson', () => {
  it('reads the children, the nested children and the edges', () => {
    const result = importElkJson({
      id: 'root',
      children: [
        { id: 'a', x: 10, y: 20, width: 100, height: 40, labels: [{ text: 'A' }] },
        {
          id: 'g',
          x: 200,
          y: 0,
          width: 300,
          height: 200,
          children: [{ id: 'b', x: 20, y: 30, width: 80, height: 40 }],
          edges: [{ id: 'inner', sources: ['b'], targets: ['b'] }],
        },
        { id: 'c' },
      ],
      edges: [{ id: 'e1', sources: ['a'], targets: ['b'], labels: [{ text: 'go' }] }],
    })
    expect(result.nodes).toEqual([
      {
        id: 'a',
        position: { x: 10, y: 20 },
        width: 100,
        height: 40,
        data: { label: 'A' },
      },
      { id: 'g', position: { x: 200, y: 0 }, width: 300, height: 200, data: { label: '' } },
      {
        id: 'b',
        position: { x: 20, y: 30 },
        width: 80,
        height: 40,
        parentId: 'g',
        data: { label: '' },
      },
      { id: 'c', position: { x: 0, y: 0 }, unplaced: true, data: { label: '' } },
    ])
    expect(result.edges).toEqual([
      { id: 'e1', source: 'a', target: 'b', data: { label: 'go' } },
      { id: 'inner', source: 'b', target: 'b' },
    ])
    expect(result.needsLayout).toBe(true)
  })

  it('maps a port to its node and a handle', () => {
    const result = importElkJson({
      id: 'root',
      children: [
        { id: 'a', ports: [{ id: 'a:out' }] },
        { id: 'b', ports: [{ id: 'p2' }] },
      ],
      edges: [{ id: 'e', sources: ['a:out'], targets: ['p2'] }],
    })
    expect(result.edges).toEqual([
      { id: 'e', source: 'a', target: 'b', sourceHandle: 'out', targetHandle: 'p2' },
    ])
  })

  it('splits a hyperedge into one edge for each pair', () => {
    const result = importElkJson({
      id: 'root',
      children: [{ id: 'a' }, { id: 'b' }, { id: 'c' }],
      edges: [{ id: 'h', sources: ['a'], targets: ['b', 'c'] }],
    })
    expect(result.edges.map(edge => [edge.id, edge.source, edge.target])).toEqual([
      ['h-0', 'a', 'b'],
      ['h-1', 'a', 'c'],
    ])
  })

  it('reads the elk.direction option', () => {
    const result = importElkJson({ id: 'root', layoutOptions: { 'elk.direction': 'RIGHT' } })
    expect(result.direction).toBe('LR')
  })

  it('throws a ParseError for bad JSON or a bad shape', () => {
    expect(() => importElkJson('{\n "id": }')).toThrow(ParseError)
    expect(() => importElkJson(JSON.stringify({ id: 'root', children: [{ x: 1 }] }))).toThrow(
      /children\[0\]/,
    )
    expect(() =>
      importElkJson(JSON.stringify({ id: 'root', edges: [{ id: 'e', sources: 'a' }] })),
    ).toThrow(ParseError)
  })

  it('refuses more nodes than maxNodes', () => {
    expect(() =>
      importElkJson(
        { id: 'root', children: [{ id: 'a', children: [{ id: 'b' }] }] },
        {
          maxNodes: 1,
        },
      ),
    ).toThrow(ImportLimitError)
  })
})

describe('exportElkJson', () => {
  it('nests the children, and puts each edge in the common parent', () => {
    const nodes: ImportedNode[] = [
      { id: 'g', position: { x: 0, y: 0 }, width: 300, height: 200, data: { label: 'G' } },
      { id: 'a', position: { x: 10, y: 10 }, parentId: 'g', width: 50, height: 20, data: {} },
      { id: 'b', position: { x: 90, y: 10 }, parentId: 'g', width: 50, height: 20, data: {} },
      { id: 'c', position: { x: 400, y: 0 }, width: 50, height: 20, data: {} },
    ]
    const edges: ImportedEdge[] = [
      { id: 'ab', source: 'a', target: 'b', sourceHandle: 'r' },
      { id: 'ac', source: 'a', target: 'c' },
    ]
    const graph = exportElkJson(nodes, edges, { layoutOptions: { 'elk.direction': 'RIGHT' } })
    expect(graph).toEqual({
      id: 'root',
      layoutOptions: { 'elk.direction': 'RIGHT' },
      children: [
        {
          id: 'g',
          x: 0,
          y: 0,
          width: 300,
          height: 200,
          labels: [{ text: 'G' }],
          children: [
            { id: 'a', x: 10, y: 10, width: 50, height: 20, ports: [{ id: 'a:r' }] },
            { id: 'b', x: 90, y: 10, width: 50, height: 20 },
          ],
          edges: [{ id: 'ab', sources: ['a:r'], targets: ['b'] }],
        },
        { id: 'c', x: 400, y: 0, width: 50, height: 20 },
      ],
      edges: [{ id: 'ac', sources: ['a'], targets: ['c'] }],
    })
  })
})

const id = fc.stringMatching(/^[a-z][a-z0-9]{0,6}$/)
const num = fc.integer({ min: -5000, max: 5000 })
const size = fc.integer({ min: 1, max: 800 })

const graph = fc
  .uniqueArray(
    fc.record({
      id,
      parent: fc.nat(),
      hasParent: fc.boolean(),
      x: num,
      y: num,
      width: size,
      height: size,
      label: fc.string(),
    }),
    { selector: node => node.id, minLength: 1, maxLength: 12 },
  )
  .chain(specs =>
    fc
      .uniqueArray(
        fc.record({
          id: id.map(value => `e${value}`),
          source: fc.constantFrom(...specs.map(spec => spec.id)),
          target: fc.constantFrom(...specs.map(spec => spec.id)),
          sourceHandle: fc.option(id, { nil: undefined }),
          label: fc.option(fc.string({ minLength: 1 }), { nil: undefined }),
        }),
        { selector: edge => edge.id, maxLength: 12 },
      )
      .map(edgeSpecs => ({ specs, edgeSpecs })),
  )

describe('ELK JSON round trip', () => {
  it('keeps the nodes, the parents, the edges, the positions and the sizes', () => {
    fc.assert(
      fc.property(graph, ({ specs, edgeSpecs }) => {
        // A node can only have a parent that comes before it, so the graph has no cycle.
        const nodes: ImportedNode[] = specs.map((spec, index) => ({
          id: spec.id,
          position: { x: spec.x, y: spec.y },
          width: spec.width,
          height: spec.height,
          data: { label: spec.label },
          ...(spec.hasParent && index > 0 ? { parentId: specs[spec.parent % index]?.id } : {}),
        }))
        const edges: ImportedEdge[] = edgeSpecs.map(spec => ({
          id: spec.id,
          source: spec.source,
          target: spec.target,
          ...(spec.sourceHandle ? { sourceHandle: spec.sourceHandle } : {}),
          ...(spec.label === undefined ? {} : { data: { label: spec.label } }),
        }))
        const back = importElkJson(JSON.stringify(exportElkJson(nodes, edges)))
        const key = (node: ImportedNode) => ({
          id: node.id,
          parentId: node.parentId,
          position: node.position,
          width: node.width,
          height: node.height,
          label: node.data.label,
        })
        const sortById = <T extends { id: string }>(list: T[]) =>
          [...list].sort((a, b) => (a.id < b.id ? -1 : 1))
        expect(sortById(back.nodes.map(key))).toEqual(sortById(nodes.map(key)))
        expect(sortById(back.edges)).toEqual(sortById(edges))
      }),
    )
  })
})
