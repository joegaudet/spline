// Spline file (not ported). d3-zoom 3 takes the source event as the last argument of
// `transform`, `translateBy` and `scaleTo` (d3-zoom/src/zoom.js), and gives it to the listeners
// as `event.sourceEvent`. The ported code uses that argument to mark its own updates.
// @types/d3-zoom 3.0.8 does not declare it, so this augmentation adds the overloads. Upstream
// uses `@ts-ignore` at each call.
import type { Selection } from 'd3-selection'

declare module 'd3-zoom' {
  interface ZoomBehavior<ZoomRefElement extends ZoomedElementBaseType, Datum> {
    transform(
      selection: Selection<ZoomRefElement, Datum, null, undefined>,
      transform: ZoomTransform,
      point: [number, number] | null,
      event: unknown,
    ): void
    translateBy(
      selection: Selection<ZoomRefElement, Datum, null, undefined>,
      x: number,
      y: number,
      event: unknown,
    ): void
    scaleTo(
      selection: Selection<ZoomRefElement, Datum, null, undefined>,
      k: number,
      p: [number, number] | undefined,
      event: unknown,
    ): void
  }
}
