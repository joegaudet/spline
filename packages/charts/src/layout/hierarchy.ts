import { hierarchy, partition, treemap, treemapSquarify } from 'd3-hierarchy'
import type { HierarchyNode } from 'd3-hierarchy'
import { arc } from 'd3-shape'
import { chartColor } from '../colors.ts'

/** A node of hierarchical data: a leaf has a value, a branch has children. */
export interface HierarchyDatum {
  name: string
  value?: number
  children?: readonly HierarchyDatum[]
}

/** A cell of a treemap: a leaf. */
export interface TreemapCell {
  name: string
  /** The names from the top branch to this leaf. The root is not in it. */
  path: string[]
  value: number
  depth: number
  x: number
  y: number
  width: number
  height: number
  /** The color of the top branch of the leaf. */
  color: string
}

/** An arc of a sunburst: any node but the root. */
export interface SunburstArc {
  name: string
  path: string[]
  value: number
  depth: number
  startAngle: number
  endAngle: number
  innerRadius: number
  outerRadius: number
  /** The SVG path of the arc, around the point (0, 0). */
  d: string
  color: string
}

/** The sum of each branch, from the values of the leaves. A branch with no child is 0. */
function root(data: HierarchyDatum): HierarchyNode<HierarchyDatum> {
  return hierarchy<HierarchyDatum>(data, d => d.children as HierarchyDatum[] | undefined).sum(d =>
    d.children?.length ? 0 : Math.max(0, d.value ?? 0),
  )
}

const pathOf = (node: HierarchyNode<HierarchyDatum>) =>
  node
    .ancestors()
    .reverse()
    .slice(1)
    .map(n => n.data.name)

/** The color of the top branch of a node: the chart colors in turn, in the order of the data. */
function colorOf(node: HierarchyNode<HierarchyDatum>): string {
  const top = node.ancestors().find(n => n.depth === 1)
  const index = top?.parent?.children?.indexOf(top) ?? 0
  return chartColor(index)
}

/** The layout of a treemap, with d3-hierarchy (squarified). */
export function treemapLayout(
  data: HierarchyDatum,
  options: { width: number; height: number; padding?: number },
): TreemapCell[] {
  const tree = root(data)
  const laid = treemap<HierarchyDatum>()
    .tile(treemapSquarify)
    .size([options.width, options.height])
    .paddingInner(options.padding ?? 2)
    .round(false)(tree)
  return laid.leaves().map(leaf => ({
    name: leaf.data.name,
    path: pathOf(leaf),
    value: leaf.value ?? 0,
    depth: leaf.depth,
    x: leaf.x0,
    y: leaf.y0,
    width: leaf.x1 - leaf.x0,
    height: leaf.y1 - leaf.y0,
    color: colorOf(leaf),
  }))
}

/** The layout of a sunburst, with d3-hierarchy (partition): one ring for each depth. */
export function sunburstLayout(data: HierarchyDatum, options: { radius: number }): SunburstArc[] {
  const tree = root(data)
  const laid = partition<HierarchyDatum>().size([Math.PI * 2, tree.height + 1])(tree)
  const ring = options.radius / (tree.height + 1)
  const shape = arc<{
    startAngle: number
    endAngle: number
    innerRadius: number
    outerRadius: number
  }>()
  return laid
    .descendants()
    .slice(1)
    .map(node => {
      const geometry = {
        startAngle: node.x0,
        endAngle: node.x1,
        innerRadius: node.y0 * ring,
        outerRadius: node.y1 * ring,
      }
      return {
        name: node.data.name,
        path: pathOf(node),
        value: node.value ?? 0,
        depth: node.depth,
        ...geometry,
        d: shape(geometry) ?? '',
        color: colorOf(node),
      }
    })
}
