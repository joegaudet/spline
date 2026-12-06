// The math of the minimap, from MiniMap.tsx of @xyflow/react (MIT, Copyright (c) 2019-2025
// webkid GmbH) @ 13.0.3: the box of the nodes and the view, scaled into the box of the minimap.
import { getBoundsOfRects, type Rect, type Viewport } from '@spline-ts/core'

export interface MinimapView {
  /** The view of the pane in flow units. */
  viewRect: Rect
  /** The `viewBox` of the minimap SVG, in flow units. */
  viewBox: Rect
  /** Flow units for each CSS pixel of the minimap. */
  viewScale: number
  /** The mask: the box of the minimap, with a hole for the view (fill rule `evenodd`). */
  maskPath: string
}

/**
 * The view of a minimap of `size` CSS pixels, for the nodes in `nodeBounds` (null: no nodes),
 * the viewport and the pane size in pixels.
 */
export function minimapView(
  nodeBounds: Rect | null,
  viewport: Viewport,
  pane: { width: number; height: number },
  size: { width: number; height: number },
): MinimapView {
  const viewRect: Rect = {
    // `0 -` gives 0, not -0, at a pan of 0.
    x: 0 - viewport.x / viewport.zoom,
    y: 0 - viewport.y / viewport.zoom,
    width: pane.width / viewport.zoom,
    height: pane.height / viewport.zoom,
  }
  const bounds = nodeBounds ? getBoundsOfRects(nodeBounds, viewRect) : viewRect
  const viewScale = Math.max(bounds.width / size.width, bounds.height / size.height)
  const viewWidth = viewScale * size.width
  const viewHeight = viewScale * size.height
  const offset = 5 * viewScale
  const viewBox: Rect = {
    x: bounds.x - (viewWidth - bounds.width) / 2 - offset,
    y: bounds.y - (viewHeight - bounds.height) / 2 - offset,
    width: viewWidth + offset * 2,
    height: viewHeight + offset * 2,
  }
  const { x, y, width, height } = viewBox
  const maskPath =
    `M${x - offset},${y - offset}h${width + offset * 2}v${height + offset * 2}h${-width - offset * 2}z ` +
    `M${viewRect.x},${viewRect.y}h${viewRect.width}v${viewRect.height}h${-viewRect.width}z`
  return { viewRect, viewBox, viewScale, maskPath }
}
