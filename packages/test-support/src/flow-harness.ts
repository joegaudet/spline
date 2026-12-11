import {
  ByRole,
  ByTestId,
  ChildHarness,
  Harness,
  getConfig,
  label,
  testId,
  testIdPresenceSelector,
} from '@harnessed-ts/core'
import type { BoundingBox, Query } from '@harnessed-ts/core'
import type { ElementProbe, RenderTreeNode } from './element-probe'
import {
  drag,
  settle,
  focusedNodeId,
  hover,
  moveTo,
  pageScaleAt,
  pinch,
  pressKey,
  releasePointer,
  tap,
  unhover,
  wheel,
  type GestureOptions,
  type PagePoint,
} from './pointer'
import { SplineHarness } from './spline-harness'

/** The CSS selector of a test id, with the test id attribute of the config. */
function testIdSelector(id: string): string {
  const attribute = getConfig().testIdAttribute
  return testIdPresenceSelector(attribute, id) ?? `[${attribute}="${id}"]`
}

/** A point, in page pixels or in flow units. */
export interface Point {
  x: number
  y: number
}

/** The two ends of an edge: the handle that each end touches, as `<node id>:<handle type>`. */
export interface EdgeEnds {
  source: string | null
  target: string | null
}

/** Where an edge meets a handle: the middle of the side of the handle that faces out. */
function anchorOf(box: BoundingBox, position: string | null): Point {
  switch (position) {
    case 'top':
      return { x: box.x + box.width / 2, y: box.y }
    case 'right':
      return { x: box.x + box.width, y: box.y + box.height / 2 }
    case 'bottom':
      return { x: box.x + box.width / 2, y: box.y + box.height }
    default:
      return { x: box.x, y: box.y + box.height / 2 }
  }
}

/** The numbers of an SVG path (`M0,0 C75,0 75,100 150,100`), in order. */
function pathNumbers(d: string): number[] {
  return (d.match(/-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi) ?? []).map(Number)
}

/** The position of a node element in flow units, from its `translate(<x>px, <y>px)`. */
function translateOf(style: string): Point | null {
  const found = /translate\(\s*(-?[\d.e+-]+)px\s*,\s*(-?[\d.e+-]+)px\s*\)/i.exec(style)
  return found ? { x: Number(found[1]), y: Number(found[2]) } : null
}

/** The distance between two points, in pixels. */
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)

/** The center of a box. */
const centerOf = (box: BoundingBox): PagePoint => ({
  x: box.x + box.width / 2,
  y: box.y + box.height / 2,
})

/** True when the class attribute has `name`. */
const hasClass = (classes: string | null, name: string) =>
  (classes ?? '').split(/\s+/).includes(name)

/** The viewport of a flow from the style of its viewport element. */
function viewportOf(style: string): { x: number; y: number; zoom: number } {
  const translate = translateOf(style) ?? { x: 0, y: 0 }
  const scale = /scale\(\s*(-?[\d.e+-]+)\s*\)/i.exec(style)
  return { ...translate, zoom: scale ? Number(scale[1]) : 1 }
}

/** Drags from the center of `box` by `dx` and `dy` CSS pixels of the flow. */
async function dragFrom(box: BoundingBox, dx: number, dy: number, options?: GestureOptions) {
  const from = centerOf(box)
  const scale = pageScaleAt(from)
  await drag(from, { x: from.x + dx * scale, y: from.y + dy * scale }, options)
}

/** A handle of a node: a source or a target of edges. */
@Harness({ host: testId('spline-handle') })
export class HandleHarness extends SplineHarness {
  /** `source` or `target`, from the class of the handle. */
  async type(): Promise<'source' | 'target' | null> {
    const classes = ((await this.self.attribute('class')) ?? '').split(/\s+/)
    if (classes.includes('source')) return 'source'
    return classes.includes('target') ? 'target' : null
  }

  /** The side of the node: `top`, `right`, `bottom` or `left`. */
  async position(): Promise<string | null> {
    return this.self.attribute('data-handlepos')
  }

  /** The `@id` of the handle, or null. */
  async handleId(): Promise<string | null> {
    return this.self.attribute('data-handleid')
  }

  /** The point where an edge meets the handle, in page pixels. */
  async anchor(): Promise<Point> {
    const [box, position] = await Promise.all([this.self.boundingBox(), this.position()])
    return anchorOf(box, position)
  }

  /**
   * The state of the handle while a connection line is over it: `valid`, `invalid`, or null
   * when no connection line is over it.
   */
  async validity(): Promise<'valid' | 'invalid' | null> {
    const classes = await this.self.attribute('class')
    if (hasClass(classes, 'spline-handle-valid')) return 'valid'
    return hasClass(classes, 'spline-handle-invalid') ? 'invalid' : null
  }

  /** Drags a connection line from this handle and drops it on `other`. */
  async dragTo(other: HandleHarness, options?: GestureOptions): Promise<void> {
    const [from, to] = await Promise.all([this.self.boundingBox(), other.self.boundingBox()])
    await drag(centerOf(from), centerOf(to), options)
  }

  /** Drags a connection line from this handle by `dx` and `dy` CSS pixels, to empty space. */
  async dragBy(dx: number, dy: number, options?: GestureOptions): Promise<void> {
    await dragFrom(await this.self.boundingBox(), dx, dy, options)
  }
}

/** A node of a flow. Its text is the text of its node component. */
@Harness({ host: testId('spline-node') })
export class NodeHarness extends SplineHarness {
  @ChildHarness(HandleHarness) accessor handle!: HandleHarness

  /** The id of the node. */
  async id(): Promise<string | null> {
    return this.self.attribute('data-id')
  }

  /** The position of the node in flow units: the top left corner, with the node origin. */
  async position(): Promise<Point | null> {
    return translateOf((await this.self.attribute('style')) ?? '')
  }

  /** True when the node element is visible. */
  async isVisible(): Promise<boolean> {
    return this.self.isVisible()
  }

  /** The handles of the node. */
  async handles(): Promise<HandleHarness[]> {
    return this.handle.all()
  }

  /** The side of each handle of the node, in order: `top`, `right`, `bottom` or `left`. */
  async handleSides(): Promise<(string | null)[]> {
    return this.handle.map(handle => handle.position())
  }

  /** The handle of the type `source` or `target` (and of the id `handleId`, when given). */
  async handleOf(type: 'source' | 'target', handleId?: string): Promise<HandleHarness> {
    const [found] = await this.handle.filter(
      async handle =>
        (await handle.type()) === type &&
        (handleId === undefined || (await handle.handleId()) === handleId),
    )
    if (!found) throw new Error(`the node has no ${type} handle ${handleId ?? ''}`)
    return found
  }

  /** True when the node is selected. */
  async isSelected(): Promise<boolean> {
    return hasClass(await this.self.attribute('class'), 'selected')
  }

  /** True when the node is engaged: under the pointer, with focus, or selected. */
  async isEngaged(): Promise<boolean> {
    return hasClass(await this.self.attribute('class'), 'engaged')
  }

  /** Drags the node by `dx` and `dy` CSS pixels of the flow. */
  async dragBy(dx: number, dy: number, options?: GestureOptions): Promise<void> {
    await dragFrom(await this.self.boundingBox(), dx, dy, options)
  }

  /** A click (or a tap) on the node. */
  async click(options?: GestureOptions): Promise<void> {
    await tap(centerOf(await this.self.boundingBox()), options)
  }

  /** Moves a mouse over the node. */
  async hover(): Promise<void> {
    await hover(centerOf(await this.self.boundingBox()))
  }

  /** Moves the mouse out of the node, out of the flow. */
  async unhover(): Promise<void> {
    await unhover(centerOf(await this.self.boundingBox()))
  }

  @ByTestId('spline-resizer') private accessor resizer!: Query
  @ByTestId('spline-resize-control') private accessor resizeControls!: Query
  @ByTestId('spline-node-toolbar') private accessor toolbar!: Query
  @ByRole('button') private accessor buttons!: Query
  @ByTestId('spline-collapse') private accessor collapseButton!: Query

  /** True when the resizer of the node is mounted. */
  async hasResizer(): Promise<boolean> {
    return !(await this.resizer.isAbsent())
  }

  /** True when the toolbar of the node is mounted. */
  async hasToolbar(): Promise<boolean> {
    return !(await this.toolbar.isAbsent())
  }

  /**
   * Drags a control of the resizer (`top-left`, `top`, `top-right`, `right`, `bottom-right`,
   * `bottom`, `bottom-left` or `left`) by `dx` and `dy` CSS pixels.
   */
  async resizeBy(control: string, dx: number, dy: number, options?: GestureOptions): Promise<void> {
    const [handle] = await this.resizeControls.filter(
      async query => (await query.attribute('data-control')) === control,
    )
    if (!handle) throw new Error(`the node has no resize control ${control}: select it first`)
    await dragFrom(await handle.boundingBox(), dx, dy, options)
  }

  /** A click (or a tap) on the button of the node with the text `label`, as in its toolbar. */
  async clickToolbarButton(label: string, options?: GestureOptions): Promise<void> {
    const [button] = await this.buttons.filter(async query => (await query.text()).trim() === label)
    if (!button) throw new Error(`the node has no button ${label}`)
    await tap(centerOf(await button.boundingBox()), options)
  }

  /** The accessible name of the collapse button of a group node. */
  async collapseLabel(): Promise<string | null> {
    return this.collapseButton.attribute('aria-label')
  }

  /** A click on the collapse button of a group node. */
  async toggleCollapse(): Promise<void> {
    await tap(centerOf(await this.collapseButton.boundingBox()))
  }

  /** Puts the focus on the node. */
  async focus(): Promise<void> {
    await this.self.focus()
  }

  /** The value of the field of the node with the label `text` (a form in a node). */
  async fieldValue(text: string): Promise<string> {
    return this.elementBy(label(text)).inputValue()
  }

  /** Types `value` in the field of the node with the label `text`, in place of its value. */
  async fillField(text: string, value: string): Promise<void> {
    await this.elementBy(label(text)).fill(value)
  }

  /** Selects the option `value` of the select of the node with the label `text`. */
  async selectField(text: string, value: string): Promise<void> {
    await this.elementBy(label(text)).selectOption(value)
  }
}

/** An edge of a flow: an SVG path between two handles. */
@Harness({ host: testId('spline-edge') })
export class EdgeHarness extends SplineHarness {
  @ByTestId('spline-edge-path') private accessor path!: Query

  /** The id of the edge. */
  async id(): Promise<string | null> {
    return this.self.attribute('data-id')
  }

  /** The id of the source node. */
  async source(): Promise<string | null> {
    return this.self.attribute('data-source')
  }

  /** The id of the target node. */
  async target(): Promise<string | null> {
    return this.self.attribute('data-target')
  }

  /** The first and the last point of the path, in flow units. */
  async ends(): Promise<[Point, Point]> {
    const numbers = pathNumbers((await this.path.attribute('d')) ?? '')
    if (numbers.length < 4) throw new Error(`the path of the edge has no ends: ${numbers}`)
    const [x1, y1] = numbers
    const [x2, y2] = numbers.slice(-2)
    return [
      { x: x1!, y: y1! },
      { x: x2!, y: y2! },
    ]
  }

  /** The first point of the path, in flow units: the end at the source. */
  async sourcePoint(): Promise<Point> {
    const [start] = await this.ends()
    return start
  }

  /** The last point of the path, in flow units: the end at the target. */
  async targetPoint(): Promise<Point> {
    const [, end] = await this.ends()
    return end
  }

  /** True when the edge is selected. */
  async isSelected(): Promise<boolean> {
    return hasClass(await this.self.attribute('class'), 'selected')
  }
}

/** A Flow: the pane, the viewport, the node layer and the edge layer. */
@Harness({ host: testId('spline-flow') })
export class FlowHarness extends SplineHarness {
  @ChildHarness(NodeHarness) accessor node!: NodeHarness
  @ChildHarness(EdgeHarness) accessor edge!: EdgeHarness
  @ByTestId('spline-viewport') private accessor viewportElement!: Query
  @ByTestId('spline-pane') private accessor pane!: Query
  @ByTestId('spline-connection-line') private accessor connectionLine!: Query
  @ByTestId('spline-helper-lines') private accessor helperLineLayer!: Query
  @ByTestId('spline-selection') private accessor selectionBox!: Query

  /** The accessible name of the pane. */
  async label(): Promise<string | null> {
    return this.pane.attribute('aria-label')
  }

  /** How many nodes the node layer shows. */
  async nodeCount(): Promise<number> {
    return this.node.count()
  }

  /** The ids of the nodes, in the order of the node layer. */
  async nodeIds(): Promise<(string | null)[]> {
    return this.node.map(node => node.id())
  }

  /** The text of each node, in the order of the node layer. */
  async nodeTexts(): Promise<string[]> {
    return this.node.map(node => node.text())
  }

  /** The ids of the edges, in the order of the edge layer. */
  async edgeIds(): Promise<(string | null)[]> {
    return this.edge.map(edge => edge.id())
  }

  /** The event listeners on the node elements and in them, as `probe` counted them. */
  async nodeListeners(probe: ElementProbe): Promise<number> {
    return probe.listeners(testIdSelector('spline-node'))
  }

  /**
   * The modifiers on the node elements and in them, in a render tree (`captureRenderTree` of
   * `@ember/debug`).
   */
  async nodeModifiers(probe: ElementProbe, tree: readonly RenderTreeNode[]): Promise<number> {
    return probe.modifiers(tree, testIdSelector('spline-node'))
  }

  /** The node of `id`. */
  async nodeWithId(id: string): Promise<NodeHarness> {
    const [found] = await this.node.filter(async node => (await node.id()) === id)
    if (!found) throw new Error(`the flow has no node ${id}`)
    return found
  }

  /** The edge of `id`. */
  async edgeWithId(id: string): Promise<EdgeHarness> {
    const [found] = await this.edge.filter(async edge => (await edge.id()) === id)
    if (!found) throw new Error(`the flow has no edge ${id}`)
    return found
  }

  /**
   * A point of the flow, in page pixels. The top left corner of the viewport element is the
   * point (0, 0) of the flow. The scale (the zoom, and the transforms of the page around the
   * flow) comes from a node that is not at (0, 0): its box starts at its position.
   */
  async toPage(point: Point): Promise<Point> {
    const origin = await this.viewportElement.boundingBox()
    let scale = 1
    for (const node of await this.node.all()) {
      const position = await node.position()
      if (!position || (position.x === 0 && position.y === 0)) continue
      const box = await node.self.boundingBox()
      scale =
        Math.abs(position.x) >= Math.abs(position.y)
          ? (box.x - origin.x) / position.x
          : (box.y - origin.y) / position.y
      break
    }
    return { x: origin.x + point.x * scale, y: origin.y + point.y * scale }
  }

  /**
   * The handles that the two ends of the edge `id` touch, as `<node id>:<handle type>`. An end
   * touches a handle when it is less than 1 pixel from the anchor of the handle.
   */
  async edgeEnds(id: string): Promise<EdgeEnds> {
    const edge = await this.edgeWithId(id)
    const [start, end] = await Promise.all((await edge.ends()).map(point => this.toPage(point)))
    const handles = (
      await this.node.map(async node => {
        const nodeId = await node.id()
        return Promise.all(
          (await node.handles()).map(async handle => ({
            name: `${nodeId}:${await handle.type()}`,
            anchor: await handle.anchor(),
          })),
        )
      })
    ).flat()
    const touching = (point: Point) =>
      handles.find(handle => distance(handle.anchor, point!) < 1)?.name ?? null
    return { source: touching(start!), target: touching(end!) }
  }

  /**
   * The smallest distance from a node to a side of the pane, in CSS pixels of the pane. It is
   * negative when a node is out of the pane. Only the nodes that render count.
   */
  async nodeInset(): Promise<number> {
    const pane = await this.pane.boundingBox()
    const scale = pageScaleAt(centerOf(pane))
    const boxes = await this.node.map(node => node.self.boundingBox())
    let inset = Number.POSITIVE_INFINITY
    for (const box of boxes) {
      inset = Math.min(
        inset,
        box.x - pane.x,
        box.y - pane.y,
        pane.x + pane.width - (box.x + box.width),
        pane.y + pane.height - (box.y + box.height),
      )
    }
    return inset / scale
  }

  /** The viewport: the pan in CSS pixels and the zoom. */
  async viewport(): Promise<{ x: number; y: number; zoom: number }> {
    return viewportOf((await this.viewportElement.attribute('style')) ?? '')
  }

  /** A point of the pane in page pixels, from CSS pixels of the pane (top left is 0, 0). */
  async panePoint(point: Point): Promise<PagePoint> {
    const box = await this.pane.boundingBox()
    const scale = pageScaleAt(centerOf(box))
    return { x: box.x + point.x * scale, y: box.y + point.y * scale }
  }

  /** Drags the pane by `dx` and `dy` CSS pixels, from `from` (a pane point; default 8, 8). */
  async panBy(dx: number, dy: number, options: GestureOptions & { from?: Point } = {}) {
    const from = await this.panePoint(options.from ?? { x: 8, y: 8 })
    const scale = pageScaleAt(from)
    await drag(from, { x: from.x + dx * scale, y: from.y + dy * scale }, options)
  }

  /** A wheel turn at a pane point (default: the center). A negative `deltaY` zooms in. */
  async wheel(deltaY: number, at?: Point): Promise<void> {
    const point = at ? await this.panePoint(at) : centerOf(await this.pane.boundingBox())
    await wheel(point, deltaY)
  }

  /** A pinch with two fingers at the center of the pane, from `startGap` to `endGap` pixels. */
  async pinch(startGap: number, endGap: number): Promise<void> {
    await pinch(centerOf(await this.pane.boundingBox()), startGap, endGap)
  }

  /**
   * Draws a selection box from one pane point to another. A mouse holds Shift. A finger presses
   * for 600 ms first (a long press).
   */
  async boxSelect(from: Point, to: Point, options: GestureOptions = {}): Promise<void> {
    const touch = options.pointerType === 'touch'
    await drag(await this.panePoint(from), await this.panePoint(to), {
      ...options,
      shiftKey: !touch,
      holdMs: touch ? 600 : 0,
    })
  }

  /** A click (or a tap) on the pane, at a pane point (default 8, 8). */
  async clickPane(at: Point = { x: 8, y: 8 }, options?: GestureOptions): Promise<void> {
    await tap(await this.panePoint(at), options)
  }

  /** A key press on the element with focus, as `Escape` or `Delete`. */
  async press(key: string, init?: KeyboardEventInit): Promise<void> {
    await pressKey(key, init)
  }

  /** Releases the pointer of a gesture with `release: false`. */
  async releasePointer(): Promise<void> {
    await releasePointer()
  }

  /** The ids of the selected nodes, in the order of the node layer. */
  async selectedNodeIds(): Promise<(string | null)[]> {
    const ids = await this.node.map(async node => ((await node.isSelected()) ? node.id() : null))
    return ids.filter(id => id !== null)
  }

  /** The ids of the engaged nodes, in the order of the node layer. */
  async engagedNodeIds(): Promise<(string | null)[]> {
    const ids = await this.node.map(async node => ((await node.isEngaged()) ? node.id() : null))
    return ids.filter(id => id !== null)
  }

  /** The ids of the selected edges, in the order of the edge layer. */
  async selectedEdgeIds(): Promise<(string | null)[]> {
    const ids = await this.edge.map(async edge => ((await edge.isSelected()) ? edge.id() : null))
    return ids.filter(id => id !== null)
  }

  /** True when a connection line shows. */
  async hasConnectionLine(): Promise<boolean> {
    return !(await this.connectionLine.isAbsent())
  }

  /** True when a selection box shows. */
  async hasSelectionBox(): Promise<boolean> {
    return !(await this.selectionBox.isAbsent())
  }

  /** The helper lines of a drag, in flow units: the x of a vertical line, the y of a horizontal one. */
  async helperLines(): Promise<{ vertical: number | null; horizontal: number | null }> {
    if (await this.helperLineLayer.isAbsent()) return { vertical: null, horizontal: null }
    const read = async (name: string) => {
      const value = await this.helperLineLayer.attribute(name)
      return value === null || value === '' ? null : Number(value)
    }
    return { vertical: await read('data-vertical'), horizontal: await read('data-horizontal') }
  }

  /** The listeners on the pane element, by event type, as `probe` counted them. */
  async paneListeners(probe: ElementProbe): Promise<Record<string, number>> {
    return probe.listenerTypes(testIdSelector('spline-pane'))
  }

  /** The x of the pan, in CSS pixels. */
  async viewportX(): Promise<number> {
    return (await this.viewport()).x
  }

  /** The y of the pan, in CSS pixels. */
  async viewportY(): Promise<number> {
    return (await this.viewport()).y
  }

  /** The zoom. */
  async zoom(): Promise<number> {
    return (await this.viewport()).zoom
  }

  /** The event types with a listener on the pane element, as `probe` counted them. */
  async paneListenerTypes(probe: ElementProbe): Promise<string[]> {
    return Object.keys(await this.paneListeners(probe)).sort()
  }

  /** The event types with more than one listener on the pane element. */
  async paneListenerDuplicates(probe: ElementProbe): Promise<string[]> {
    const types = await this.paneListeners(probe)
    return Object.keys(types).filter(type => (types[type] ?? 0) > 1)
  }

  /** The middle of the edge `id`, in page pixels: the point between its two ends. */
  async edgeMiddle(id: string): Promise<PagePoint> {
    const [start, end] = await (await this.edgeWithId(id)).ends()
    return this.toPage({ x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 })
  }

  /** A click (or a tap) on the edge `id`, at its middle. */
  async clickEdge(id: string, options?: GestureOptions): Promise<void> {
    await tap(await this.edgeMiddle(id), options)
  }

  /** Drags the `source` or the `target` end of the selected edge `id` and drops it on `handle`. */
  async dragEdgeEnd(
    id: string,
    end: 'source' | 'target',
    handle: HandleHarness,
    options?: GestureOptions,
  ): Promise<void> {
    const [start, finish] = await (await this.edgeWithId(id)).ends()
    const from = await this.toPage(end === 'source' ? start : finish)
    await drag(from, centerOf(await handle.self.boundingBox()), options)
  }

  @ByTestId('spline-live') private accessor live!: Query

  /** The text of the live region. */
  async liveText(): Promise<string> {
    return (await this.live.text()).trim()
  }

  /** Moves the mouse over a pane point, with no button down. */
  async pointerTo(point: Point): Promise<void> {
    await moveTo(await this.panePoint(point))
  }

  /** The ids of the nodes with a mounted resizer. */
  async resizerNodeIds(): Promise<(string | null)[]> {
    const ids = await this.node.map(async node => ((await node.hasResizer()) ? node.id() : null))
    return ids.filter(id => id !== null)
  }

  /** The ids of the nodes with a mounted toolbar. */
  async toolbarNodeIds(): Promise<(string | null)[]> {
    const ids = await this.node.map(async node => ((await node.hasToolbar()) ? node.id() : null))
    return ids.filter(id => id !== null)
  }

  /** The ids of the nodes in the tab order (`tabindex="0"`): one for a flow. */
  async tabStops(): Promise<(string | null)[]> {
    const ids = await this.node.map(async node =>
      (await node.self.attribute('tabindex')) === '0' ? node.id() : null,
    )
    return ids.filter(id => id !== null)
  }

  /** Puts the focus on the node `id`. */
  async focusNode(id: string): Promise<void> {
    await (await this.nodeWithId(id)).focus()
  }

  /** The id of the node with focus, or null. */
  async focusedNodeId(): Promise<string | null> {
    return focusedNodeId()
  }

  @ByTestId('spline-lod') private accessor lod!: Query

  /**
   * The state of the level of detail layer: `off` or `on`. The layer loads its renderer with
   * `import()`, which no test waiter tracks: the harness waits while it is `loading` (5 s at
   * most).
   */
  async lodState(): Promise<string> {
    const started = Date.now()
    while (
      !(await this.lod.isAbsent()) &&
      (await this.lod.attribute('data-state')) === 'loading' &&
      Date.now() - started < 5000
    )
      await settle()
    if (await this.lod.isAbsent()) return 'off'
    const state = (await this.lod.attribute('data-state')) ?? 'off'
    if (state === 'error')
      throw new Error(`the level of detail layer failed: ${await this.lod.attribute('data-error')}`)
    return state
  }

  /** The boxes that the level of detail layer draws. */
  async lodBoxes(): Promise<number> {
    return Number((await this.lod.attribute('data-boxes')) ?? 0)
  }

  /** The edges that the level of detail layer draws (a curve of line segments for each). */
  async lodEdges(): Promise<number> {
    return Number((await this.lod.attribute('data-edges')) ?? 0)
  }

  /** The renderer of the level of detail layer: `webgl2` or `canvas2d`. */
  async lodRenderer(): Promise<string | null> {
    return this.lod.attribute('data-renderer')
  }
}
