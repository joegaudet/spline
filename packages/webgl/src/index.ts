/**
 * @spline-ts/webgl: the WebGL2 layer (WI-7, DEC-6). A small renderer of instanced boxes, lines,
 * curves and points, with the viewport of the DOM layer. Load it on demand
 * (`await import('@spline-ts/webgl')`): the package has no side effect (NFR-6).
 */
export { parseCssColor } from './color'
export type { RGBA } from './color'
export { flowToScreen, projectionMatrix, screenToFlow } from './viewport'
export type { Viewport, XYPoint } from './viewport'
export {
  countOf,
  polylineSegments,
  resolveColors,
  resolveSizes,
  tessellateCurves,
  toBoxArray,
  toLineArray,
} from './buffers'
export type { ColorInput, Rect, ResolvedColors, ResolvedSizes, Segment } from './buffers'
export { PointIndex } from './point-index'
export { createRenderer, isWebGL2Supported } from './renderer'
export type {
  BoxOptions,
  CanvasLike,
  LineOptions,
  PointOptions,
  Renderer,
  RendererCounts,
  RendererOptions,
} from './renderer'
export { createCanvas2DRenderer } from './canvas2d'
export type { Canvas2DLike } from './canvas2d'
