import { describe, expect, it } from 'vitest'
import { minimapView } from '../src/minimap-view.ts'

describe('minimapView', () => {
  it('puts the nodes and the view in the box of the minimap, with a margin', () => {
    const view = minimapView(
      { x: 0, y: 0, width: 400, height: 150 },
      { x: 0, y: 0, zoom: 1 },
      { width: 400, height: 300 },
      { width: 200, height: 150 },
    )
    // The view (400 by 300) holds the nodes. 2 flow units for each pixel of the minimap.
    expect(view.viewScale).toBe(2)
    expect(view.viewRect).toEqual({ x: 0, y: 0, width: 400, height: 300 })
    expect(view.viewBox).toEqual({ x: -10, y: -10, width: 420, height: 320 })
  })

  it('gives the view rect in flow units from the pan and the zoom', () => {
    const view = minimapView(
      { x: 0, y: 0, width: 100, height: 100 },
      { x: -200, y: 100, zoom: 2 },
      { width: 800, height: 400 },
      { width: 200, height: 150 },
    )
    expect(view.viewRect).toEqual({ x: 100, y: -50, width: 400, height: 200 })
  })

  it('shows only the view when there are no nodes', () => {
    const view = minimapView(
      null,
      { x: 0, y: 0, zoom: 1 },
      { width: 200, height: 150 },
      { width: 200, height: 150 },
    )
    expect(view.viewScale).toBe(1)
    expect(view.viewBox).toEqual({ x: -5, y: -5, width: 210, height: 160 })
  })

  it('gives the mask path: the box, and a hole for the view', () => {
    const view = minimapView(
      null,
      { x: 0, y: 0, zoom: 1 },
      { width: 200, height: 150 },
      { width: 200, height: 150 },
    )
    expect(view.maskPath).toBe('M-10,-10h220v170h-220z M0,0h200v150h-200z')
  })
})
