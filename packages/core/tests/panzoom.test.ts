// @vitest-environment jsdom
// Spline tests for the ported XYPanZoom and XYMinimap, on one d3-zoom in jsdom.
import { describe, expect, it, vi } from 'vitest'
import {
  XYMinimap,
  XYPanZoom,
  infiniteExtent,
  type PanZoomInstance,
  type Transform,
} from '@spline-ts/core'

const pane = () => {
  const element = document.createElement('div')
  document.body.append(element)
  return element
}

describe('XYPanZoom', () => {
  const create = () =>
    XYPanZoom({
      domNode: pane(),
      minZoom: 0.5,
      maxZoom: 2,
      viewport: { x: 10, y: 20, zoom: 1 },
      translateExtent: infiniteExtent,
      onDraggingChange: () => {},
    })

  it('starts at the given viewport', () => {
    expect(create().getViewport()).toEqual({ x: 10, y: 20, zoom: 1 })
  })

  it('sets the viewport, and clamps the zoom to the scale extent', async () => {
    const panZoom = create()
    await panZoom.setViewport({ x: -40, y: 15, zoom: 1.5 })
    expect(panZoom.getViewport()).toEqual({ x: -40, y: 15, zoom: 1.5 })
    await panZoom.scaleTo(8)
    expect(panZoom.getViewport().zoom).toBe(2)
  })

  it('syncs a viewport from the store with no animation', () => {
    const panZoom = create()
    panZoom.syncViewport({ x: 1, y: 2, zoom: 0.75 })
    expect(panZoom.getViewport()).toEqual({ x: 1, y: 2, zoom: 0.75 })
  })
})

describe('XYMinimap', () => {
  it('zooms the flow by 2 ^ (-deltaY * 0.002 * zoomStep) on a wheel event', () => {
    const domNode = pane()
    const scaleTo = vi.fn().mockResolvedValue(true)
    const transform: Transform = [0, 0, 1]
    const minimap = XYMinimap({
      domNode,
      panZoom: { scaleTo } as unknown as PanZoomInstance,
      getTransform: () => transform,
      getViewScale: () => 1,
    })
    minimap.update({ translateExtent: infiniteExtent, width: 200, height: 150, zoomStep: 2 })
    domNode.dispatchEvent(new WheelEvent('wheel', { deltaY: -100, deltaMode: 0, bubbles: true }))
    expect(scaleTo).toHaveBeenCalledTimes(1)
    expect(scaleTo.mock.calls[0]![0]).toBeCloseTo(2 ** (100 * 0.002 * 2), 10)
  })
})
