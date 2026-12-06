import type { Viewport } from '@spline-ts/core'

export type { Viewport }

/** A point in flow units or in screen pixels. */
export interface XYPoint {
  x: number
  y: number
}

/** The screen point of a flow point: `screen = flow * zoom + (x, y)`, as the DOM layer does. */
export function flowToScreen(viewport: Viewport, point: XYPoint): XYPoint {
  return { x: point.x * viewport.zoom + viewport.x, y: point.y * viewport.zoom + viewport.y }
}

/** The flow point of a screen point: the inverse of `flowToScreen`. */
export function screenToFlow(viewport: Viewport, point: XYPoint): XYPoint {
  return { x: (point.x - viewport.x) / viewport.zoom, y: (point.y - viewport.y) / viewport.zoom }
}

/**
 * The 3x3 matrix (column-major, for `uniformMatrix3fv`) from flow units to WebGL clip space,
 * for a screen of `width` by `height` CSS pixels. It applies the viewport as the DOM layer does
 * (`screen = flow * zoom + (x, y)`), then maps the screen to clip space with y up.
 */
export function projectionMatrix(viewport: Viewport, width: number, height: number): Float32Array {
  const sx = 2 / width
  const sy = -2 / height
  return new Float32Array([
    viewport.zoom * sx,
    0,
    0,
    0,
    viewport.zoom * sy,
    0,
    viewport.x * sx - 1,
    viewport.y * sy + 1,
    1,
  ])
}
