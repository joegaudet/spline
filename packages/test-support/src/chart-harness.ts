import {
  ByTestId,
  ChildHarness,
  Harness,
  getConfig,
  testId,
  testIdPresenceSelector,
} from '@harnessed-ts/core'
import type { Query } from '@harnessed-ts/core'
import { SplineHarness } from './spline-harness'
import type { Point } from './flow-harness'

/** The CSS selector of a test id, with the test id attribute of the config. */
function testIdSelector(id: string): string {
  const attribute = getConfig().testIdAttribute
  return testIdPresenceSelector(attribute, id) ?? `[${attribute}="${id}"]`
}

/** The numbers of an SVG path (`M0,0 L75,0`), in order. */
function pathNumbers(d: string): number[] {
  return (d.match(/-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi) ?? []).map(Number)
}

/** A number to 3 decimals, so a test compares it exactly. */
const round3 = (value: number) => Math.round(value * 1000) / 1000

const numberOr = (text: string | null, fallback: number) =>
  text === null || text === '' ? fallback : Number(text)

/** Waits for the next animation frame of the browser. */
const nextFrame = () => new Promise<void>(resolve => requestAnimationFrame(() => resolve()))

/**
 * The element of `query` in a browser page, from its box: the element at the middle of the box,
 * or its nearest ancestor that matches `selector`. The pointer actions of the plot harnesses
 * use it to send events at a point, as a user does.
 */
async function elementOf(query: Query, selector: string): Promise<HTMLElement> {
  const box = await query.boundingBox()
  const stack = document.elementsFromPoint(box.x + box.width / 2, box.y + box.height / 2)
  for (const element of stack) {
    const found = element.closest(selector)
    if (found instanceof HTMLElement) return found
  }
  throw new Error(`no element of ${selector} at the middle of its box`)
}

/** A mark of a chart: a node, a link, a cell, an arc, a group, a ribbon or a task. */
@Harness({ host: testId('spline-mark') })
export class MarkHarness extends SplineHarness {
  /** The accessible name of the mark (`aria-label`). */
  async name(): Promise<string | null> {
    return this.self.attribute('aria-label')
  }

  /** The kind of the mark: `node`, `link`, `cell`, `arc`, `group`, `ribbon` or `task`. */
  async kind(): Promise<string | null> {
    return this.self.attribute('data-kind')
  }

  /** The value of the mark (`data-value`), or NaN. */
  async value(): Promise<number> {
    return numberOr(await this.self.attribute('data-value'), Number.NaN)
  }

  /** True when the mark is the tab stop of the chart (`tabindex="0"`). */
  async isTabStop(): Promise<boolean> {
    return (await this.self.attribute('tabindex')) === '0'
  }
}

/**
 * The base of the relational chart harnesses: a figure with `role="img"` and an accessible
 * name, and marks in one roving tab stop.
 */
export class RelationalChartHarness extends SplineHarness {
  @ChildHarness(MarkHarness) accessor mark!: MarkHarness

  /** The accessible name of the chart. */
  async label(): Promise<string | null> {
    return this.self.attribute('aria-label')
  }

  /** The role of the chart: `img`. */
  async role(): Promise<string | null> {
    return this.self.attribute('role')
  }

  /** The marks of the kind `kind`, or all the marks, in the order of the tab stop. */
  async marks(kind?: string): Promise<MarkHarness[]> {
    const all = await this.mark.all()
    if (kind === undefined) return all
    const kinds = await Promise.all(all.map(mark => mark.kind()))
    return all.filter((_, i) => kinds[i] === kind)
  }

  /** The accessible names of the marks of `kind`, or of all the marks. */
  async markNames(kind?: string): Promise<(string | null)[]> {
    return Promise.all((await this.marks(kind)).map(mark => mark.name()))
  }

  /** The values of the marks of `kind`, or of all the marks. */
  async markValues(kind?: string): Promise<number[]> {
    return Promise.all((await this.marks(kind)).map(mark => mark.value()))
  }

  /** How many marks are a tab stop. A roving tab stop has 1. */
  async tabStops(): Promise<number> {
    const stops = await Promise.all((await this.mark.all()).map(mark => mark.isTabStop()))
    return stops.filter(Boolean).length
  }

  /** The mark that is the tab stop. */
  async activeMark(): Promise<MarkHarness> {
    for (const mark of await this.mark.all()) if (await mark.isTabStop()) return mark
    throw new Error('the chart has no tab stop')
  }

  /** The accessible name of the mark that is the tab stop. */
  async activeName(): Promise<string | null> {
    return (await this.activeMark()).name()
  }

  /** Focuses the tab stop, then presses `key` on it (`ArrowRight`, `End`, …). */
  async press(key: string): Promise<void> {
    const mark = await this.activeMark()
    await mark.self.focus()
    await mark.self.press(key)
  }
}

/** A Sankey of @spline-ts/charts. */
@Harness({ host: testId('spline-sankey') })
export class SankeyHarness extends RelationalChartHarness {
  /** The accessible name of each node: its name and its total. */
  async nodeNames(): Promise<(string | null)[]> {
    return this.markNames('node')
  }

  /** The accessible name of each link. */
  async linkNames(): Promise<(string | null)[]> {
    return this.markNames('link')
  }

  /** The value of each link. */
  async linkValues(): Promise<number[]> {
    return this.markValues('link')
  }

  /** The stroke width of each link, in SVG units. */
  async linkWidths(): Promise<number[]> {
    return Promise.all(
      (await this.marks('link')).map(async link =>
        numberOr(await link.self.attribute('stroke-width'), Number.NaN),
      ),
    )
  }

  /**
   * The largest width per value of a link over the smallest one. It is 1 when the width of each
   * link is in proportion to its value. To 6 decimals.
   */
  async linkWidthSpread(): Promise<number> {
    const [widths, values] = await Promise.all([this.linkWidths(), this.linkValues()])
    const ratios = widths.map((width, i) => width / values[i]!)
    return Math.round((Math.max(...ratios) / Math.min(...ratios)) * 1e6) / 1e6
  }
}

/** A Treemap of @spline-ts/charts. */
@Harness({ host: testId('spline-treemap') })
export class TreemapHarness extends RelationalChartHarness {
  /** The accessible name of each cell: its path and its value. */
  async cellNames(): Promise<(string | null)[]> {
    return this.markNames('cell')
  }

  /** The area of each cell, in square SVG units, to 3 decimals. */
  async cellAreas(): Promise<number[]> {
    return Promise.all(
      (await this.marks('cell')).map(async cell => {
        const width = numberOr(await cell.self.attribute('width'), 0)
        const height = numberOr(await cell.self.attribute('height'), 0)
        return round3(width * height)
      }),
    )
  }
}

/** A Sunburst of @spline-ts/charts. */
@Harness({ host: testId('spline-sunburst') })
export class SunburstHarness extends RelationalChartHarness {
  /** The accessible name of each arc: its path and its value. */
  async arcNames(): Promise<(string | null)[]> {
    return this.markNames('arc')
  }
}

/** A Chord diagram of @spline-ts/charts. */
@Harness({ host: testId('spline-chord') })
export class ChordHarness extends RelationalChartHarness {
  /** The accessible name of each group: its name and its total. */
  async groupNames(): Promise<(string | null)[]> {
    return this.markNames('group')
  }

  /** The accessible name of each ribbon: the flows in the two directions. */
  async ribbonNames(): Promise<(string | null)[]> {
    return this.markNames('ribbon')
  }
}

/** A Gantt chart of @spline-ts/charts. */
@Harness({ host: testId('spline-gantt') })
export class GanttHarness extends RelationalChartHarness {
  @ByTestId('spline-dependency') private accessor dependency!: Query

  /** The accessible name of each task bar. */
  async taskNames(): Promise<(string | null)[]> {
    return this.markNames('task')
  }

  /** The dependencies, as `<from id>-><to id>`. */
  async dependencies(): Promise<string[]> {
    return this.dependency.map(
      async dep => `${await dep.attribute('data-source')}->${await dep.attribute('data-target')}`,
    )
  }

  /**
   * The dependencies whose path starts at the end of the bar of the task before (the middle of
   * its right side) and ends at the start of the bar of the task after (the middle of its left
   * side), to 0.5 units.
   */
  async connectedDependencies(): Promise<string[]> {
    const bars = new Map<string, { x: number; y: number; width: number; height: number }>()
    for (const task of await this.marks('task')) {
      const id = await task.self.attribute('data-id')
      if (id === null) continue
      bars.set(id, {
        x: numberOr(await task.self.attribute('x'), 0),
        y: numberOr(await task.self.attribute('y'), 0),
        width: numberOr(await task.self.attribute('width'), 0),
        height: numberOr(await task.self.attribute('height'), 0),
      })
    }
    const near = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y) <= 0.5
    const connected: string[] = []
    await this.dependency.each(async dep => {
      const from = bars.get((await dep.attribute('data-source')) ?? '')
      const to = bars.get((await dep.attribute('data-target')) ?? '')
      const numbers = pathNumbers((await dep.attribute('d')) ?? '')
      if (!from || !to || numbers.length < 4) return
      const start = { x: numbers[0]!, y: numbers[1]! }
      const end = { x: numbers[numbers.length - 2]!, y: numbers[numbers.length - 1]! }
      if (
        near(start, { x: from.x + from.width, y: from.y + from.height / 2 }) &&
        near(end, { x: to.x, y: to.y + to.height / 2 })
      ) {
        connected.push(
          `${await dep.attribute('data-source')}->${await dep.attribute('data-target')}`,
        )
      }
    })
    return connected
  }
}

/** The options of a pointer action on a plot. */
export interface PointerOptions {
  /** `mouse` (default), `touch` or `pen`. */
  pointerType?: string
}

/**
 * The base of the large-data chart harnesses (Scatter and Line): the plot, its axes and its
 * tooltip. The pointer actions take points in the CSS pixels of the plot (the area in the
 * axes), and send Pointer Events at the element under each point, as a user does. They need a
 * browser (`elementsFromPoint`).
 */
export class PlotChartHarness extends SplineHarness {
  @ByTestId('spline-plot') private accessor plot!: Query
  @ByTestId('spline-plot-canvas') private accessor canvas!: Query
  @ByTestId('spline-tooltip') private accessor tooltip!: Query
  @ByTestId('spline-tick') private accessor tick!: Query

  /** The accessible name of the chart: `<label>: <count> points`. */
  async label(): Promise<string | null> {
    return this.self.attribute('aria-label')
  }

  /** The role of the chart: `img`. */
  async role(): Promise<string | null> {
    return this.self.attribute('role')
  }

  /** The number of points. */
  async pointCount(): Promise<number> {
    return numberOr(await this.self.attribute('data-count'), 0)
  }

  /** `webgl2` or `canvas2d` (the fallback), or null until the WebGL layer loads. */
  async renderer(): Promise<string | null> {
    return this.canvas.attribute('data-renderer')
  }

  /** The viewport of the plot, `{ x, y, zoom }`, to 3 decimals: at first `{ x: 0, y: 0, zoom: 1 }`. */
  async viewport(): Promise<{ x: number; y: number; zoom: number }> {
    const [x = Number.NaN, y = Number.NaN, zoom = Number.NaN] = (
      (await this.plot.attribute('data-viewport')) ?? ''
    )
      .split(',')
      .map(value => round3(Number(value)))
    return { x, y, zoom }
  }

  /** The zoom of the plot, to 3 decimals. */
  async zoom(): Promise<number> {
    return (await this.viewport()).zoom
  }

  /** The x domain that shows, `[min, max]`, to 3 decimals. */
  async xDomain(): Promise<[number, number]> {
    return this.domain('data-x-domain')
  }

  /** The y domain that shows, `[min, max]`, to 3 decimals. */
  async yDomain(): Promise<[number, number]> {
    return this.domain('data-y-domain')
  }

  private async domain(attribute: string): Promise<[number, number]> {
    const [a = Number.NaN, b = Number.NaN] = ((await this.plot.attribute(attribute)) ?? '')
      .split(',')
      .map(value => round3(Number(value)))
    return [a, b]
  }

  /** The values of the ticks of the axis `axis`. */
  async tickValues(axis: 'x' | 'y'): Promise<number[]> {
    return (await this.ticks(axis)).map(tick => tick.value)
  }

  private async ticks(axis: 'x' | 'y'): Promise<{ value: number; position: number }[]> {
    const ticks = await this.tick.map(async tick => ({
      axis: await tick.attribute('data-axis'),
      value: numberOr(await tick.attribute('data-value'), Number.NaN),
      position: numberOr(await tick.attribute('data-position'), Number.NaN),
    }))
    return ticks
      .filter(tick => tick.axis === axis)
      .map(({ value, position }) => ({ value, position }))
  }

  /** The position on the plot (CSS pixels) of the value `value` of the axis `axis`, from two ticks. */
  async valueToPlot(axis: 'x' | 'y', value: number): Promise<number> {
    const [a, b] = await this.ticks(axis)
    if (!a || !b) throw new Error(`the ${axis} axis has less than 2 ticks`)
    return a.position + ((value - a.value) * (b.position - a.position)) / (b.value - a.value)
  }

  /** The text of the tooltip, or null when no tooltip shows. */
  async tooltipText(): Promise<string | null> {
    if ((await this.tooltip.count()) === 0) return null
    return (await this.tooltip.text()).trim()
  }

  /** Sends a pointer event of `type` at the plot point `at`. */
  private async send(
    type: string,
    at: Point,
    init: PointerEventInit = {},
    options: PointerOptions = {},
  ): Promise<void> {
    const plot = await elementOf(this.plot, testIdSelector('spline-plot'))
    const rect = plot.getBoundingClientRect()
    const sx = plot.clientWidth > 0 ? rect.width / plot.clientWidth : 1
    const sy = plot.clientHeight > 0 ? rect.height / plot.clientHeight : 1
    const clientX = rect.left + at.x * sx
    const clientY = rect.top + at.y * sy
    const target = document.elementFromPoint(clientX, clientY) ?? plot
    const common = { bubbles: true, cancelable: true, composed: true, clientX, clientY }
    if (type === 'wheel') {
      target.dispatchEvent(new WheelEvent('wheel', { ...common, ...(init as WheelEventInit) }))
      return
    }
    target.dispatchEvent(
      new PointerEvent(type, {
        pointerId: 1,
        pointerType: options.pointerType ?? 'mouse',
        isPrimary: true,
        ...common,
        ...init,
      }),
    )
  }

  /** The middle of the plot, in its CSS pixels. */
  async middle(): Promise<Point> {
    const plot = await elementOf(this.plot, testIdSelector('spline-plot'))
    return { x: plot.clientWidth / 2, y: plot.clientHeight / 2 }
  }

  /** Moves the pointer to the plot point `at`, then waits one animation frame. */
  async hover(at: Point): Promise<void> {
    await this.send('pointermove', at)
    await nextFrame()
  }

  /**
   * The text of the tooltip one animation frame after the pointer comes to the point of the
   * values `x`, `y`, or null. The pointer leaves the plot first, so each call starts with no
   * tooltip.
   */
  async tooltipAt(x: number, y: number): Promise<string | null> {
    await this.leave()
    await this.hoverValue(x, y)
    return this.tooltipText()
  }

  /** Moves the pointer to the point of the values `x`, `y`, then waits one animation frame. */
  async hoverValue(x: number, y: number): Promise<void> {
    await this.hover({ x: await this.valueToPlot('x', x), y: await this.valueToPlot('y', y) })
  }

  /** Moves the pointer out of the plot, then waits one animation frame. */
  async leave(): Promise<void> {
    await this.send('pointerleave', { x: -1, y: -1 })
    await nextFrame()
  }

  /** Drags from `from` by `dx`, `dy` pixels with one pointer, then waits one frame. */
  async drag(from: Point, dx: number, dy: number, options: PointerOptions = {}): Promise<void> {
    const to = { x: from.x + dx, y: from.y + dy }
    await this.send('pointerdown', from, { buttons: 1 }, options)
    await this.send(
      'pointermove',
      { x: from.x + dx / 2, y: from.y + dy / 2 },
      { buttons: 1 },
      options,
    )
    await this.send('pointermove', to, { buttons: 1 }, options)
    await this.send('pointerup', to, { buttons: 0 }, options)
    await nextFrame()
  }

  /** Turns the wheel by `deltaY` at `at` (a negative delta zooms in), then waits one frame. */
  async wheel(at: Point, deltaY: number): Promise<void> {
    await this.send('wheel', at, { deltaY } as PointerEventInit)
    await nextFrame()
  }

  /**
   * Pinches with two touch pointers on a horizontal line through `at`: from `from` pixels apart
   * to `to` pixels apart. Then waits one frame.
   */
  async pinch(at: Point, from: number, to: number): Promise<void> {
    const touch = { pointerType: 'touch' }
    const left = (gap: number) => ({ x: at.x - gap / 2, y: at.y })
    const right = (gap: number) => ({ x: at.x + gap / 2, y: at.y })
    await this.send('pointerdown', left(from), { pointerId: 11, buttons: 1 }, touch)
    await this.send('pointerdown', right(from), { pointerId: 12, buttons: 1 }, touch)
    await this.send('pointermove', left(to), { pointerId: 11, buttons: 1 }, touch)
    await this.send('pointermove', right(to), { pointerId: 12, buttons: 1 }, touch)
    await this.send('pointerup', left(to), { pointerId: 11 }, touch)
    await this.send('pointerup', right(to), { pointerId: 12 }, touch)
    await nextFrame()
  }

  /**
   * The color of the canvas at the plot point `at`, as `[r, g, b, a]` from 0 to 255. A WebGL
   * canvas must keep its drawing (`preserveDrawingBuffer`) for this read.
   */
  async pixel(at: Point): Promise<[number, number, number, number]> {
    return readPixel(await elementOf(this.canvas, testIdSelector('spline-plot-canvas')), at)
  }
}

/** Reads the pixel of `canvas` at the point `at` in its CSS pixels. */
function readPixel(element: HTMLElement, at: Point): [number, number, number, number] {
  if (!(element instanceof HTMLCanvasElement)) throw new Error('the element is not a canvas')
  const copy = document.createElement('canvas')
  copy.width = element.width
  copy.height = element.height
  const context = copy.getContext('2d')
  if (!context) throw new Error('no 2D context to read the pixels')
  context.drawImage(element, 0, 0)
  const x = Math.floor((at.x * element.width) / Math.max(1, element.clientWidth))
  const y = Math.floor((at.y * element.height) / Math.max(1, element.clientHeight))
  const [r = 0, g = 0, b = 0, a = 0] = context.getImageData(x, y, 1, 1).data
  return [r, g, b, a]
}

/** A Scatter of @spline-ts/charts. */
@Harness({ host: testId('spline-scatter') })
export class ScatterHarness extends PlotChartHarness {}

/** A Line of @spline-ts/charts. */
@Harness({ host: testId('spline-line') })
export class LineHarness extends PlotChartHarness {}

/**
 * A canvas that a renderer of @spline-ts/webgl draws on (`data-test-spline-canvas`). Its
 * `data-renderer` attribute names the renderer.
 */
@Harness({ host: testId('spline-canvas') })
export class CanvasHarness extends SplineHarness {
  /** The `data-renderer` attribute: `webgl2` or `canvas2d`. */
  async renderer(): Promise<string | null> {
    return this.self.attribute('data-renderer')
  }

  /** The color of the canvas at `at` in its CSS pixels, as `[r, g, b, a]` from 0 to 255. */
  async pixel(at: Point): Promise<[number, number, number, number]> {
    return readPixel(await elementOf(this.self, testIdSelector('spline-canvas')), at)
  }
}
