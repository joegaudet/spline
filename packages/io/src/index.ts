/**
 * `@spline-ts/io`: the importers and the exporters of Spline (WI-14, FR-9).
 *
 * - Import: Mermaid flowcharts and state diagrams, Graphviz DOT, JSON Canvas 1.0, ELK JSON.
 * - Export: SVG, PNG, JSON Canvas 1.0, ELK JSON.
 *
 * The importers never run code from a file. They limit the input size and the node count, and
 * they keep labels as plain text.
 *
 * @packageDocumentation
 */
export { ImportLimitError, ParseError } from './errors'
export { DEFAULT_MAX_BYTES, DEFAULT_MAX_NODES } from './shared'
export type {
  Direction,
  ImportOptions,
  ImportResult,
  ImportedEdge,
  ImportedEdgeData,
  ImportedNode,
  ImportedNodeData,
} from './types'
export { importMermaid } from './mermaid'
export { importDot } from './dot'
export {
  exportJsonCanvas,
  importJsonCanvas,
  type JsonCanvas,
  type JsonCanvasEdge,
  type JsonCanvasNode,
  type JsonCanvasSide,
} from './json-canvas'
export {
  exportElkJson,
  importElkJson,
  type ElkEdge,
  type ElkExportOptions,
  type ElkLabel,
  type ElkNode,
  type ElkPort,
} from './elk-json'
export { exportSvg, type SvgEdgePath, type SvgExportOptions } from './svg'
export { exportPng, svgSize, type PngExportOptions } from './png'
