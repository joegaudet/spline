import {
  countOf,
  resolveColors,
  resolveSizes,
  tessellateCurves,
  type ResolvedColors,
  type ResolvedSizes,
} from './buffers'
import type { RGBA } from './color'
import type { Renderer, RendererOptions } from './renderer'
import type { Viewport } from './viewport'

/** What the fallback renderer needs of a canvas. */
export interface Canvas2DLike {
  width: number
  height: number
  getContext(kind: '2d'): CanvasRenderingContext2D | null
}

const GREY: RGBA = [0.55, 0.55, 0.55, 1]

const css = (r: number, g: number, b: number, a: number) =>
  `rgba(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)}, ${a})`

const colorAt = (colors: ResolvedColors, i: number) =>
  'constant' in colors
    ? css(...colors.constant)
    : css(
        colors.perItem[i * 4]!,
        colors.perItem[i * 4 + 1]!,
        colors.perItem[i * 4 + 2]!,
        colors.perItem[i * 4 + 3]!,
      )

/**
 * The same renderer on a 2D canvas, for a browser with no WebGL2. It is slower: use it for a
 * chart of some 10,000 points, or as a last fallback. It gives null when the canvas has no 2D
 * context (for example, when it already has a WebGL context).
 */
export function createCanvas2DRenderer(
  canvas: Canvas2DLike,
  options: RendererOptions = {},
): Renderer | null {
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  let boxes: Float32Array = new Float32Array(0)
  let boxColors: ResolvedColors = { constant: options.boxColor ?? GREY }
  let lines: Float32Array = new Float32Array(0)
  let lineColors: ResolvedColors = { constant: options.lineColor ?? GREY }
  let lineWidth = 1
  let points: Float32Array = new Float32Array(0)
  let pointColors: ResolvedColors = { constant: options.pointColor ?? GREY }
  let pointSizes: ResolvedSizes = { constant: 4 }
  let viewport: Viewport = { x: 0, y: 0, zoom: 1 }
  let cssWidth = canvas.width || 1
  let cssHeight = canvas.height || 1
  let destroyed = false

  return {
    kind: 'canvas2d',
    get counts() {
      return { boxes: boxes.length / 4, lines: lines.length / 4, points: points.length / 2 }
    },

    setBoxes(data, boxOptions = {}) {
      const count = countOf(data, 4, 'boxes')
      boxes = data
      boxColors = resolveColors(boxOptions.colors, count, options.boxColor ?? GREY)
    },

    setLines(data, lineOptions = {}) {
      const count = countOf(data, 4, 'lines')
      let colors = resolveColors(lineOptions.colors, count, options.lineColor ?? GREY)
      lines = data
      if (lineOptions.curve) {
        const curved = tessellateCurves(
          data,
          lineOptions.segments ?? 16,
          'perItem' in colors ? colors.perItem : undefined,
        )
        lines = curved.segments
        if (curved.colors) colors = { perItem: curved.colors }
      }
      lineColors = colors
      lineWidth = lineOptions.width ?? 1
    },

    setPoints(data, pointOptions = {}) {
      const count = countOf(data, 2, 'points')
      points = data
      pointColors = resolveColors(pointOptions.colors, count, options.pointColor ?? GREY)
      pointSizes = resolveSizes(pointOptions.sizes, count, 4)
    },

    setViewport(next) {
      viewport = { x: next.x, y: next.y, zoom: next.zoom }
    },

    resize(width, height, devicePixelRatio = 1) {
      cssWidth = Math.max(1, width)
      cssHeight = Math.max(1, height)
      canvas.width = Math.max(1, Math.round(width * devicePixelRatio))
      canvas.height = Math.max(1, Math.round(height * devicePixelRatio))
    },

    draw() {
      if (destroyed) return
      const ratio = canvas.width / cssWidth
      const { x: vx, y: vy, zoom } = viewport
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      if (options.background) {
        ctx.fillStyle = css(...options.background)
        ctx.fillRect(0, 0, canvas.width, canvas.height)
      }
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      const sx = (x: number) => x * zoom + vx
      const sy = (y: number) => y * zoom + vy

      ctx.lineWidth = lineWidth
      const lineCount = lines.length / 4
      if ('constant' in lineColors) ctx.beginPath()
      for (let i = 0; i < lineCount; i++) {
        if ('perItem' in lineColors) ctx.beginPath()
        ctx.moveTo(sx(lines[i * 4]!), sy(lines[i * 4 + 1]!))
        ctx.lineTo(sx(lines[i * 4 + 2]!), sy(lines[i * 4 + 3]!))
        if ('perItem' in lineColors) {
          ctx.strokeStyle = colorAt(lineColors, i)
          ctx.stroke()
        }
      }
      if ('constant' in lineColors && lineCount > 0) {
        ctx.strokeStyle = colorAt(lineColors, 0)
        ctx.stroke()
      }

      for (let i = 0; i < boxes.length / 4; i++) {
        ctx.fillStyle = colorAt(boxColors, i)
        ctx.fillRect(
          sx(boxes[i * 4]!),
          sy(boxes[i * 4 + 1]!),
          boxes[i * 4 + 2]! * zoom,
          boxes[i * 4 + 3]! * zoom,
        )
      }

      const pointCount = points.length / 2
      const sizeAt = (i: number) =>
        'constant' in pointSizes ? pointSizes.constant : pointSizes.perItem[i]!
      const shared = 'constant' in pointColors
      if (shared) {
        ctx.fillStyle = colorAt(pointColors, 0)
        ctx.beginPath()
      }
      for (let i = 0; i < pointCount; i++) {
        const x = sx(points[i * 2]!)
        const y = sy(points[i * 2 + 1]!)
        const r = sizeAt(i) / 2
        if (x < -r || y < -r || x > cssWidth + r || y > cssHeight + r) continue
        if (!shared) {
          ctx.fillStyle = colorAt(pointColors, i)
          ctx.beginPath()
        }
        ctx.moveTo(x + r, y)
        ctx.arc(x, y, r, 0, Math.PI * 2)
        if (!shared) ctx.fill()
      }
      if (shared && pointCount > 0) ctx.fill()
    },

    destroy() {
      destroyed = true
    },
  }
}
