import {
  ByTestId,
  ChildHarness,
  Harness,
  getConfig,
  testId,
  testIdPresenceSelector,
} from '@harnessed-ts/core'
import type { BoundingBox, Query } from '@harnessed-ts/core'
import type { ElementProbe, RenderTreeNode } from './element-probe'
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
}

/** A Flow: the pane, the viewport, the node layer and the edge layer. */
@Harness({ host: testId('spline-flow') })
export class FlowHarness extends SplineHarness {
  @ChildHarness(NodeHarness) accessor node!: NodeHarness
  @ChildHarness(EdgeHarness) accessor edge!: EdgeHarness
  @ByTestId('spline-viewport') private accessor viewport!: Query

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
    const origin = await this.viewport.boundingBox()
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
}
