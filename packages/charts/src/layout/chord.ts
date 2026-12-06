import { chord, ribbon } from 'd3-chord'
import type { ChordGroup, ChordSubgroup } from 'd3-chord'
import { arc } from 'd3-shape'
import { chartColor } from '../colors.ts'

/** A group of a chord diagram: an arc on the circle. */
export interface ChordGroupLayout {
  index: number
  name: string
  /** The sum of the row of the group: what goes out of it. */
  total: number
  startAngle: number
  endAngle: number
  d: string
  color: string
}

/** A ribbon between two groups. */
export interface ChordRibbonLayout {
  id: string
  source: string
  target: string
  /** The flow from the source to the target. */
  sourceValue: number
  /** The flow from the target to the source. */
  targetValue: number
  d: string
  color: string
}

/** The layout of a chord diagram, with d3-chord, around the point (0, 0). */
export function chordLayout(
  matrix: readonly (readonly number[])[],
  names: readonly string[],
  options: { outerRadius: number; innerRadius?: number; padAngle?: number },
): { groups: ChordGroupLayout[]; ribbons: ChordRibbonLayout[] } {
  matrix.forEach((row, i) => {
    if (row.length !== matrix.length) {
      throw new Error(
        `chord: the matrix must be square: row ${i} has ${row.length} values for ${matrix.length} rows`,
      )
    }
  })
  if (names.length !== matrix.length) {
    throw new Error(`chord: ${names.length} names for ${matrix.length} rows`)
  }
  const inner = options.innerRadius ?? options.outerRadius - 16
  const chords = chord()
    .padAngle(options.padAngle ?? 0.04)
    .sortSubgroups(null)(matrix.map(row => [...row]))
  const groupArc = arc<ChordGroup>().innerRadius(inner).outerRadius(options.outerRadius)
  const ribbonPath = ribbon<
    unknown,
    { source: ChordSubgroup; target: ChordSubgroup },
    unknown
  >().radius(inner - 1)
  const nameOf = (index: number) => names[index] ?? String(index)
  return {
    groups: chords.groups.map(group => ({
      index: group.index,
      name: nameOf(group.index),
      total: group.value,
      startAngle: group.startAngle,
      endAngle: group.endAngle,
      d: groupArc(group) ?? '',
      color: chartColor(group.index),
    })),
    ribbons: Array.from(chords, item => ({
      id: `${nameOf(item.source.index)}<->${nameOf(item.target.index)}`,
      source: nameOf(item.source.index),
      target: nameOf(item.target.index),
      sourceValue: item.source.value,
      targetValue: item.target.value,
      d: String(ribbonPath(item) ?? ''),
      color: chartColor(item.source.index),
    })),
  }
}
