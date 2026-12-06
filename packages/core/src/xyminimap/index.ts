// Ported from @xyflow/system (MIT, Copyright (c) 2019-2025 webkid GmbH), packages/system/src/xyminimap/index.ts @ 1.0.1.
import { zoom } from 'd3-zoom'
import { select, pointer } from 'd3-selection'

import type { CoordinateExtent, PanZoomInstance, Transform } from '../types'
import { getTouchPoint, isPointerEvent, isWheelEvent, type XYFlowZoomEvent } from '../utils/events'
import { isMacOs } from '../utils'

export type XYMinimapInstance = {
  update: (params: XYMinimapUpdate) => void
  destroy: () => void
  pointer: typeof pointer
}

export type XYMinimapParams = {
  panZoom: PanZoomInstance
  domNode: Element
  getTransform: () => Transform
  getViewScale: () => number
}

export type XYMinimapUpdate = {
  translateExtent: CoordinateExtent
  width: number
  height: number
  inversePan?: boolean
  zoomStep?: number
  pannable?: boolean
  zoomable?: boolean
}

export function XYMinimap({ domNode, panZoom, getTransform, getViewScale }: XYMinimapParams) {
  const selection = select(domNode)

  function update({
    translateExtent,
    width,
    height,
    zoomStep = 1,
    pannable = true,
    zoomable = true,
    inversePan = false,
  }: XYMinimapUpdate) {
    const zoomHandler = (event: XYFlowZoomEvent<SVGSVGElement>) => {
      const sourceEvent = event.sourceEvent

      if (!isWheelEvent(sourceEvent) || !panZoom) {
        return
      }

      const transform = getTransform()
      const factor = sourceEvent.ctrlKey && isMacOs() ? 10 : 1
      const pinchDelta =
        -sourceEvent.deltaY *
        (sourceEvent.deltaMode === 1 ? 0.05 : sourceEvent.deltaMode ? 1 : 0.002) *
        zoomStep
      const nextZoom = transform[2] * Math.pow(2, pinchDelta * factor)

      void panZoom.scaleTo(nextZoom)
    }

    let panStart = [0, 0]

    const panStartHandler = (event: XYFlowZoomEvent<HTMLDivElement>) => {
      const sourceEvent = event.sourceEvent

      if (!isPointerEvent(sourceEvent)) {
        return
      }

      if (sourceEvent.type === 'mousedown' || sourceEvent.type === 'touchstart') {
        panStart = getTouchPoint(sourceEvent)
      }
    }

    const panHandler = (event: XYFlowZoomEvent<HTMLDivElement>) => {
      const transform = getTransform()
      const sourceEvent = event.sourceEvent

      if (!isPointerEvent(sourceEvent) || isWheelEvent(sourceEvent) || !panZoom) {
        return
      }

      const panCurrent = getTouchPoint(sourceEvent)
      const panDelta = [panCurrent[0] - panStart[0], panCurrent[1] - panStart[1]]
      panStart = panCurrent

      const moveScale =
        getViewScale() * Math.max(transform[2], Math.log(transform[2])) * (inversePan ? -1 : 1)
      const position = {
        x: transform[0] - panDelta[0] * moveScale,
        y: transform[1] - panDelta[1] * moveScale,
      }
      const extent: CoordinateExtent = [
        [0, 0],
        [width, height],
      ]

      void panZoom.setViewportConstrained(
        {
          x: position.x,
          y: position.y,
          zoom: transform[2],
        },
        extent,
        translateExtent,
      )
    }

    // A new zoom behaviour has no listeners, so a listener that is off is not added.
    const zoomAndPanHandler = zoom().on('start', panStartHandler)
    if (pannable) zoomAndPanHandler.on('zoom', panHandler)
    if (zoomable) zoomAndPanHandler.on('zoom.wheel', zoomHandler)

    selection.call(zoomAndPanHandler, {})
  }

  function destroy() {
    selection.on('zoom', null)
  }

  return {
    update,
    destroy,
    pointer,
  }
}
