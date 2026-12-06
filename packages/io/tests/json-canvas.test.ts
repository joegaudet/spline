import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import {
  ImportLimitError,
  ParseError,
  exportJsonCanvas,
  importJsonCanvas,
  type ImportedEdge,
  type ImportedNode,
  type JsonCanvas,
} from '@spline-ts/io'

const canvas = {
  nodes: [
    { id: 'g', type: 'group', x: 0, y: 0, width: 500, height: 300, label: 'Team', color: '4' },
    { id: 't', type: 'text', x: 20, y: 40, width: 200, height: 60, text: '# Hello' },
    { id: 'f', type: 'file', x: 240, y: 40, width: 200, height: 60, file: 'notes/a.md' },
    { id: 'l', type: 'link', x: 20, y: 140, width: 200, height: 60, url: 'https://x.org' },
  ],
  edges: [
    { id: 'e1', fromNode: 't', fromSide: 'right', toNode: 'f', toSide: 'left', label: 'see' },
    { id: 'e2', fromNode: 'f', toNode: 'l', color: '#ff0000', toEnd: 'none' },
  ],
} satisfies JsonCanvas

describe('importJsonCanvas', () => {
  it('reads the four node types', () => {
    const result = importJsonCanvas(canvas)
    expect(result.nodes).toEqual([
      {
        id: 'g',
        type: 'group',
        position: { x: 0, y: 0 },
        width: 500,
        height: 300,
        data: { label: 'Team', color: '4' },
      },
      {
        id: 't',
        type: 'text',
        position: { x: 20, y: 40 },
        width: 200,
        height: 60,
        data: { label: '# Hello', text: '# Hello' },
      },
      {
        id: 'f',
        type: 'file',
        position: { x: 240, y: 40 },
        width: 200,
        height: 60,
        data: { label: 'notes/a.md', file: 'notes/a.md' },
      },
      {
        id: 'l',
        type: 'link',
        position: { x: 20, y: 140 },
        width: 200,
        height: 60,
        data: { label: 'https://x.org', url: 'https://x.org' },
      },
    ])
    expect(result.needsLayout).toBe(false)
  })

  it('maps fromSide and toSide to handles, and keeps the label and the color', () => {
    const result = importJsonCanvas(JSON.stringify(canvas))
    expect(result.edges).toEqual([
      {
        id: 'e1',
        source: 't',
        target: 'f',
        sourceHandle: 'right',
        targetHandle: 'left',
        data: { label: 'see' },
      },
      { id: 'e2', source: 'f', target: 'l', data: { color: '#ff0000', toEnd: 'none' } },
    ])
  })

  it('reads an empty canvas', () => {
    expect(importJsonCanvas('{}')).toMatchObject({ nodes: [], edges: [] })
  })

  it('throws a ParseError with a line and a column for bad JSON', () => {
    let error: unknown
    try {
      importJsonCanvas('{\n  "nodes": [\n    { "id": "a", }\n  ]\n}')
    } catch (caught) {
      error = caught
    }
    expect(error).toBeInstanceOf(ParseError)
    expect(error).toMatchObject({ line: 3 })
  })

  it('throws a ParseError for a node with a bad shape', () => {
    expect(() =>
      importJsonCanvas(JSON.stringify({ nodes: [{ id: 'a', type: 'text', x: 0 }] })),
    ).toThrow(/nodes\[0\]/)
    expect(() =>
      importJsonCanvas(
        JSON.stringify({ nodes: [{ id: 'a', type: 'video', x: 0, y: 0, width: 1, height: 1 }] }),
      ),
    ).toThrow(ParseError)
    expect(() => importJsonCanvas(JSON.stringify({ edges: [{ id: 'e', fromNode: 'a' }] }))).toThrow(
      ParseError,
    )
  })

  it('refuses a text above maxBytes and more nodes than maxNodes', () => {
    expect(() => importJsonCanvas(JSON.stringify(canvas), { maxBytes: 20 })).toThrow(
      ImportLimitError,
    )
    expect(() => importJsonCanvas(canvas, { maxNodes: 3 })).toThrow(ImportLimitError)
  })
})

describe('exportJsonCanvas', () => {
  it('writes absolute positions for the children of a group', () => {
    const nodes: ImportedNode[] = [
      { id: 'g', type: 'group', position: { x: 100, y: 50 }, width: 300, height: 200, data: {} },
      {
        id: 'a',
        position: { x: 10, y: 20 },
        parentId: 'g',
        width: 100,
        height: 40,
        data: { label: 'A' },
      },
    ]
    const out = exportJsonCanvas(nodes, [])
    expect(out.nodes).toEqual([
      { id: 'g', type: 'group', x: 100, y: 50, width: 300, height: 200 },
      { id: 'a', type: 'text', x: 110, y: 70, width: 100, height: 40, text: 'A' },
    ])
  })

  it('uses the measured size, then a default size', () => {
    const out = exportJsonCanvas(
      [
        { id: 'a', position: { x: 0, y: 0 }, measured: { width: 90, height: 30 }, data: {} },
        { id: 'b', position: { x: 0, y: 0 }, data: {} },
      ],
      [],
    )
    expect(out.nodes.map(node => [node.width, node.height])).toEqual([
      [90, 30],
      [150, 40],
    ])
  })
})

const id = fc.stringMatching(/^[a-z][a-z0-9]{0,6}$/)
const int = fc.integer({ min: -5000, max: 5000 })
const size = fc.integer({ min: 1, max: 800 })
const side = fc.constantFrom('top', 'right', 'bottom', 'left')

const graph = fc
  .uniqueArray(
    fc.record({
      id,
      type: fc.constantFrom('text', 'file', 'link', 'group'),
      x: int,
      y: int,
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
          id,
          source: fc.constantFrom(...specs.map(spec => spec.id)),
          target: fc.constantFrom(...specs.map(spec => spec.id)),
          sourceHandle: fc.option(side, { nil: undefined }),
          targetHandle: fc.option(side, { nil: undefined }),
          label: fc.option(fc.string(), { nil: undefined }),
        }),
        { selector: edge => edge.id, maxLength: 12 },
      )
      .map(edgeSpecs => ({ specs, edgeSpecs })),
  )

describe('JSON Canvas round trip (FR-9)', () => {
  it('keeps the nodes, the edges, the positions and the sizes', () => {
    fc.assert(
      fc.property(graph, ({ specs, edgeSpecs }) => {
        const nodes: ImportedNode[] = specs.map(spec => ({
          id: spec.id,
          type: spec.type,
          position: { x: spec.x, y: spec.y },
          width: spec.width,
          height: spec.height,
          data: { label: spec.label },
        }))
        const edges: ImportedEdge[] = edgeSpecs.map(spec => ({
          id: spec.id,
          source: spec.source,
          target: spec.target,
          ...(spec.sourceHandle ? { sourceHandle: spec.sourceHandle } : {}),
          ...(spec.targetHandle ? { targetHandle: spec.targetHandle } : {}),
          ...(spec.label === undefined ? {} : { data: { label: spec.label } }),
        }))
        const text = JSON.stringify(exportJsonCanvas(nodes, edges))
        const back = importJsonCanvas(text)
        expect(
          back.nodes.map(node => ({
            id: node.id,
            type: node.type,
            position: node.position,
            width: node.width,
            height: node.height,
            label: node.data.label,
          })),
        ).toEqual(
          specs.map(spec => ({
            id: spec.id,
            type: spec.type,
            position: { x: spec.x, y: spec.y },
            width: spec.width,
            height: spec.height,
            label: spec.label,
          })),
        )
        expect(back.edges).toEqual(edges)
      }),
    )
  })
})
