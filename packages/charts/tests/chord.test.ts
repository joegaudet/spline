import { describe, expect, it } from 'vitest'
import { chordLayout } from '../src/layout/chord.ts'

const MATRIX = [
  [0, 10, 20],
  [5, 0, 15],
  [10, 5, 0],
]

describe('chordLayout', () => {
  const layout = chordLayout(MATRIX, ['A', 'B', 'C'], { outerRadius: 200 })

  it('gives each group the sum of its row, and an angle in proportion to it', () => {
    expect(layout.groups.map(g => [g.name, g.total])).toEqual([
      ['A', 30],
      ['B', 20],
      ['C', 15],
    ])
    const a = layout.groups[0]!
    const b = layout.groups[1]!
    expect((a.endAngle - a.startAngle) / (b.endAngle - b.startAngle)).toBeCloseTo(30 / 20, 6)
    for (const group of layout.groups) expect(group.d).toMatch(/^M/)
  })

  it('gives a ribbon to each pair of groups with a flow', () => {
    expect(layout.ribbons.map(r => [r.source, r.target, r.sourceValue, r.targetValue])).toEqual(
      expect.arrayContaining([
        ['A', 'B', 10, 5],
        ['A', 'C', 20, 10],
        ['B', 'C', 15, 5],
      ]),
    )
    expect(layout.ribbons).toHaveLength(3)
    for (const ribbon of layout.ribbons) expect(ribbon.d).toMatch(/^M/)
  })

  it('stops a matrix that is not square, or names of another length', () => {
    expect(() => chordLayout([[1, 2]], ['A'], { outerRadius: 100 })).toThrow(
      'chord: the matrix must be square: row 0 has 2 values for 1 rows',
    )
    expect(() => chordLayout([[1]], ['A', 'B'], { outerRadius: 100 })).toThrow(
      'chord: 2 names for 1 rows',
    )
  })
})
