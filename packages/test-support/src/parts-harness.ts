import { ByTestId, Harness, testId } from '@harnessed-ts/core'
import type { BoundingBox, Query } from '@harnessed-ts/core'
import { drag, pageScaleAt, tap, wheel, type GestureOptions, type PagePoint } from './pointer'
import { SplineHarness } from './spline-harness'

/** The center of a box. */
const centerOf = (box: BoundingBox): PagePoint => ({
  x: box.x + box.width / 2,
  y: box.y + box.height / 2,
})

/** A number attribute, or null. */
const numberOf = (value: string | null): number | null =>
  value === null || value === '' ? null : Number(value)

/** The numbers of an SVG path, in order. */
const pathNumbers = (d: string): number[] =>
  (d.match(/-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi) ?? []).map(Number)

/** The Background of a flow: an SVG pattern that follows the pan and the zoom. */
@Harness({ host: testId('spline-background') })
export class BackgroundHarness extends SplineHarness {
  @ByTestId('spline-background-pattern') private accessor pattern!: Query

  /** `dots`, `lines` or `cross`. */
  async variant(): Promise<string | null> {
    return this.self.attribute('data-variant')
  }

  /** The space between two marks, in CSS pixels of the pane: the gap times the zoom. */
  async gap(): Promise<number | null> {
    return numberOf(await this.pattern.attribute('width'))
  }

  /** The start of the pattern in the pane, in CSS pixels: the pan modulo the gap. */
  async patternOffset(): Promise<{ x: number; y: number }> {
    const [x, y] = await Promise.all([this.pattern.attribute('x'), this.pattern.attribute('y')])
    return { x: numberOf(x) ?? 0, y: numberOf(y) ?? 0 }
  }

  /** The x of `patternOffset`. */
  async patternX(): Promise<number> {
    return (await this.patternOffset()).x
  }

  /** The y of `patternOffset`. */
  async patternY(): Promise<number> {
    return (await this.patternOffset()).y
  }
}

/** The Controls of a flow: zoom in, zoom out, fit the view, and lock. */
@Harness({ host: testId('spline-controls') })
export class ControlsHarness extends SplineHarness {
  @ByTestId('spline-controls-zoom-in') private accessor zoomInButton!: Query
  @ByTestId('spline-controls-zoom-out') private accessor zoomOutButton!: Query
  @ByTestId('spline-controls-fit-view') private accessor fitViewButton!: Query
  @ByTestId('spline-controls-lock') private accessor lockButton!: Query

  /** The corner: `top-left`, `top-right`, `bottom-left` or `bottom-right`. */
  async position(): Promise<string | null> {
    return this.self.attribute('data-position')
  }

  /** The accessible names of the buttons, in order. */
  async labels(): Promise<string[]> {
    const names = await Promise.all(
      [this.zoomInButton, this.zoomOutButton, this.fitViewButton, this.lockButton].map(
        async button => ((await button.isAbsent()) ? null : button.attribute('aria-label')),
      ),
    )
    return names.filter((name): name is string => name !== null)
  }

  async #press(button: Query, options?: GestureOptions): Promise<void> {
    await tap(centerOf(await button.boundingBox()), options)
  }

  /** A click (or a tap) on the zoom in button. */
  async zoomIn(options?: GestureOptions): Promise<void> {
    await this.#press(this.zoomInButton, options)
  }

  /** A click (or a tap) on the zoom out button. */
  async zoomOut(options?: GestureOptions): Promise<void> {
    await this.#press(this.zoomOutButton, options)
  }

  /** A click (or a tap) on the fit view button. */
  async fitView(options?: GestureOptions): Promise<void> {
    await this.#press(this.fitViewButton, options)
  }

  /** A click (or a tap) on the lock button. */
  async toggleLock(options?: GestureOptions): Promise<void> {
    await this.#press(this.lockButton, options)
  }

  /** True when the lock is on: the user cannot drag, connect or select. */
  async isLocked(): Promise<boolean> {
    return (await this.lockButton.attribute('aria-pressed')) === 'true'
  }

  /** True when the zoom in button is disabled: the zoom is at `@maxZoom`. */
  async isZoomInDisabled(): Promise<boolean> {
    return (await this.zoomInButton.attribute('disabled')) !== null
  }

  /** True when the zoom out button is disabled: the zoom is at `@minZoom`. */
  async isZoomOutDisabled(): Promise<boolean> {
    return (await this.zoomOutButton.attribute('disabled')) !== null
  }
}

/** The MiniMap of a flow: all the nodes, and the view of the pane. */
@Harness({ host: testId('spline-minimap') })
export class MiniMapHarness extends SplineHarness {
  @ByTestId('spline-minimap-svg') private accessor svg!: Query
  @ByTestId('spline-minimap-node') private accessor nodes!: Query
  @ByTestId('spline-minimap-mask') private accessor mask!: Query

  /** How many node rects the minimap shows. */
  async nodeCount(): Promise<number> {
    return this.nodes.count()
  }

  /** The accessible name. */
  async label(): Promise<string | null> {
    return this.svg.attribute('aria-label')
  }

  /** The corner: `top-left`, `top-right`, `bottom-left` or `bottom-right`. */
  async position(): Promise<string | null> {
    return this.self.attribute('data-position')
  }

  /** The view of the pane in flow units: the hole in the mask. */
  async viewportRect(): Promise<{ x: number; y: number; width: number; height: number }> {
    const numbers = pathNumbers((await this.mask.attribute('d')) ?? '')
    // The mask is the box (5 numbers), then the view: M x,y h width v height h -width z.
    const [x, y, width, height] = numbers.slice(5)
    if (height === undefined) throw new Error(`the minimap mask has no view: ${numbers}`)
    return { x: x!, y: y!, width: width!, height }
  }

  /** The x of `viewportRect`. */
  async viewportX(): Promise<number> {
    return (await this.viewportRect()).x
  }

  /** The y of `viewportRect`. */
  async viewportY(): Promise<number> {
    return (await this.viewportRect()).y
  }

  /** Drags on the minimap from its center by `dx` and `dy` CSS pixels of the flow. */
  async dragBy(dx: number, dy: number, options?: GestureOptions): Promise<void> {
    const from = centerOf(await this.svg.boundingBox())
    const scale = pageScaleAt(from)
    await drag(from, { x: from.x + dx * scale, y: from.y + dy * scale }, options)
  }

  /** A wheel turn over the center of the minimap. A negative `deltaY` zooms in. */
  async wheel(deltaY: number): Promise<void> {
    await wheel(centerOf(await this.svg.boundingBox()), deltaY)
  }
}
