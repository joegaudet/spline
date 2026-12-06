import { scaleLinear } from 'd3-scale'
import type { ScaleLinear } from 'd3-scale'

/** The viewport of a plot: `screen = plot * zoom + (x, y)`, as the Spline flow viewport. */
export interface PlotViewport {
  x: number
  y: number
  zoom: number
}

export interface XY {
  x: number
  y: number
}

/** The values of a large-data chart: a typed array or any array of numbers. */
export type Values = ArrayLike<number>

/** The smallest and the largest finite value. [0, 1] for no value. */
export function extentOf(values: Values): [number, number] {
  let min = Infinity
  let max = -Infinity
  for (let i = 0; i < values.length; i++) {
    const v = values[i]!
    if (!Number.isFinite(v)) continue
    if (v < min) min = v
    if (v > max) max = v
  }
  if (min === Infinity) return [0, 1]
  if (min === max) return [min - 0.5, max + 0.5]
  return [min, max]
}

/**
 * The scales from the data to the plot at zoom 1: x from 0 to `width`, y from `height` to 0
 * (y up). The domains are not made nice, so the data fills the plot.
 */
export function baseScales(
  xDomain: readonly [number, number],
  yDomain: readonly [number, number],
  width: number,
  height: number,
): { x: ScaleLinear<number, number>; y: ScaleLinear<number, number> } {
  return {
    x: scaleLinear().domain(xDomain).range([0, width]),
    y: scaleLinear().domain(yDomain).range([height, 0]),
  }
}

/** The points as plot pixels at zoom 1, `x, y` for each point, for the renderer and the index. */
export function projectPoints(
  x: Values,
  y: Values,
  xScale: ScaleLinear<number, number>,
  yScale: ScaleLinear<number, number>,
): Float32Array {
  if (x.length !== y.length) {
    throw new Error(`the x and y arrays have ${x.length} and ${y.length} values`)
  }
  // The scales are linear: a * v + b is faster than a call for each of 200,000 points.
  const [x0, x1] = xScale.domain() as [number, number]
  const [rx0, rx1] = xScale.range() as [number, number]
  const [y0, y1] = yScale.domain() as [number, number]
  const [ry0, ry1] = yScale.range() as [number, number]
  const ax = (rx1 - rx0) / (x1 - x0)
  const ay = (ry1 - ry0) / (y1 - y0)
  const out = new Float32Array(x.length * 2)
  for (let i = 0; i < x.length; i++) {
    out[i * 2] = rx0 + (x[i]! - x0) * ax
    out[i * 2 + 1] = ry0 + (y[i]! - y0) * ay
  }
  return out
}

/** The domain that shows on the axis `axis` of a plot of `size` pixels, in increasing order. */
export function visibleDomain(
  scale: ScaleLinear<number, number>,
  viewport: PlotViewport,
  axis: 'x' | 'y',
  size: number,
): [number, number] {
  const offset = viewport[axis]
  const a = scale.invert((0 - offset) / viewport.zoom)
  const b = scale.invert((size - offset) / viewport.zoom)
  return a <= b ? [a, b] : [b, a]
}

/** The least and the largest zoom of a plot. */
export const ZOOM_LIMITS = { min: 1, max: 1000 } as const

const clampZoom = (zoom: number) => Math.min(ZOOM_LIMITS.max, Math.max(ZOOM_LIMITS.min, zoom))

/** The viewport after a zoom by `factor` around the screen point `at`, which stays in place. */
export function zoomAround(viewport: PlotViewport, at: XY, factor: number): PlotViewport {
  const zoom = clampZoom(viewport.zoom * factor)
  const k = zoom / viewport.zoom
  return { x: at.x - (at.x - viewport.x) * k, y: at.y - (at.y - viewport.y) * k, zoom }
}

/** The viewport after a pan of `dx`, `dy` screen pixels. */
export function panBy(viewport: PlotViewport, dx: number, dy: number): PlotViewport {
  return { x: viewport.x + dx, y: viewport.y + dy, zoom: viewport.zoom }
}

/**
 * The viewport after two fingers move from `before` to `after`: the zoom follows the distance
 * between the fingers, and the point between them stays under them.
 */
export function pinchTo(
  viewport: PlotViewport,
  before: readonly [XY, XY],
  after: readonly [XY, XY],
): PlotViewport {
  const distance = (pair: readonly [XY, XY]) =>
    Math.hypot(pair[0].x - pair[1].x, pair[0].y - pair[1].y)
  const middle = (pair: readonly [XY, XY]) => ({
    x: (pair[0].x + pair[1].x) / 2,
    y: (pair[0].y + pair[1].y) / 2,
  })
  const d0 = distance(before)
  const factor = d0 > 0 ? distance(after) / d0 : 1
  const m0 = middle(before)
  const m1 = middle(after)
  const zoomed = zoomAround(viewport, m0, factor)
  return panBy(zoomed, m1.x - m0.x, m1.y - m0.y)
}
