/**
 * @spline-ts/charts: the relational charts (WI-15) and the large-data charts (WI-16).
 *
 * The relational charts are Glimmer SVG, not nodes of a Flow: a sankey link, a treemap cell and
 * a chord ribbon are not shapes of a node with handles. Scatter and Line load @spline-ts/webgl
 * with a dynamic import.
 */
export { default as Sankey } from './components/sankey.gts'
export type { SankeySignature } from './components/sankey.gts'
export { default as Treemap } from './components/treemap.gts'
export type { TreemapSignature } from './components/treemap.gts'
export { default as Sunburst } from './components/sunburst.gts'
export type { SunburstSignature } from './components/sunburst.gts'
export { default as Chord } from './components/chord.gts'
export type { ChordSignature } from './components/chord.gts'
export { default as Gantt } from './components/gantt.gts'
export type { GanttSignature } from './components/gantt.gts'
export { default as Scatter } from './components/scatter.gts'
export type { ScatterSignature } from './components/scatter.gts'
export { default as Line } from './components/line.gts'
export type { LineSignature } from './components/line.gts'
export type { PlotChartArgs } from './-private/plot-chart.gts'
export { chartColor } from './colors.ts'
export { formatNumber } from './format.ts'
export type { Formatter } from './format.ts'
export { nextIndex } from './roving.ts'
export { sankeyLayout } from './layout/sankey.ts'
export type {
  SankeyLayoutOptions,
  SankeyLinkInput,
  SankeyLinkLayout,
  SankeyNodeInput,
  SankeyNodeLayout,
} from './layout/sankey.ts'
export { sunburstLayout, treemapLayout } from './layout/hierarchy.ts'
export type { HierarchyDatum, SunburstArc, TreemapCell } from './layout/hierarchy.ts'
export { chordLayout } from './layout/chord.ts'
export type { ChordGroupLayout, ChordRibbonLayout } from './layout/chord.ts'
export { ganttLayout } from './layout/gantt.ts'
export type {
  GanttBar,
  GanttDependency,
  GanttLayoutOptions,
  GanttTask,
  GanttTick,
} from './layout/gantt.ts'
export {
  baseScales,
  extentOf,
  panBy,
  pinchTo,
  projectPoints,
  visibleDomain,
  zoomAround,
} from './layout/plot.ts'
export type { PlotViewport, Values, XY } from './layout/plot.ts'
