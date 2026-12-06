import { describe, expect, it } from 'vitest'
import { flowToScreen, projectionMatrix, screenToFlow } from '../src/index.ts'

/** Applies a column-major 3x3 matrix to the point (x, y, 1). */
const apply = (m: Float32Array, x: number, y: number) => [
  m[0]! * x + m[3]! * y + m[6]!,
  m[1]! * x + m[4]! * y + m[7]!,
]

describe('projectionMatrix', () => {
  it('maps the corners of the screen to the corners of clip space', () => {
    const m = projectionMatrix({ x: 0, y: 0, zoom: 1 }, 200, 100)
    expect(m).toHaveLength(9)
    const near = ([x, y]: number[], ex: number, ey: number) => {
      expect(x).toBeCloseTo(ex, 6)
      expect(y).toBeCloseTo(ey, 6)
    }
    near(apply(m, 0, 0), -1, 1)
    near(apply(m, 200, 100), 1, -1)
    near(apply(m, 100, 50), 0, 0)
  })

  it('uses the viewport of the DOM layer: screen = flow * zoom + (x, y)', () => {
    const viewport = { x: 40, y: -20, zoom: 2 }
    const m = projectionMatrix(viewport, 400, 300)
    // The flow point (30, 60) is at the screen point (100, 100).
    expect(flowToScreen(viewport, { x: 30, y: 60 })).toEqual({ x: 100, y: 100 })
    const [cx, cy] = apply(m, 30, 60)
    expect(cx).toBeCloseTo((100 / 400) * 2 - 1)
    expect(cy).toBeCloseTo(1 - (100 / 300) * 2)
  })

  it('turns a screen point back into a flow point', () => {
    const viewport = { x: 40, y: -20, zoom: 2 }
    expect(screenToFlow(viewport, { x: 100, y: 100 })).toEqual({ x: 30, y: 60 })
  })
})
