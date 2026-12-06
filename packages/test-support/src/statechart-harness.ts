import { ByTestId, ChildHarness, Harness, testId } from '@harnessed-ts/core'
import type { BoundingBox, Query } from '@harnessed-ts/core'
import { FlowHarness } from './flow-harness'
import { SplineHarness } from './spline-harness'

/** True when the class attribute has `name`. */
const hasClass = (classes: string | null, name: string) =>
  (classes ?? '').split(/\s+/).includes(name)

/**
 * The statechart viewer of `@spline-ts/ember/switchyard` (FR-14). Its state is `layout`, `ready`
 * or `error`. `flow` is the Flow in it, for pan, zoom and select.
 */
@Harness({ host: testId('spline-statechart') })
export class StatechartHarness extends SplineHarness {
  @ChildHarness(FlowHarness) accessor flow!: FlowHarness
  @ByTestId('spline-node') private accessor nodes!: Query
  @ByTestId('spline-edge') private accessor edges!: Query
  @ByTestId('spline-statechart-live') private accessor live!: Query

  /** The ids (the paths) of the active states, in the order of the node layer. */
  async activeStateIds(): Promise<string[]> {
    const ids = await this.nodes.map(async node =>
      hasClass(await node.attribute('class'), 'spline-sc-active')
        ? node.attribute('data-id')
        : null,
    )
    return ids.filter((id): id is string => id !== null)
  }

  /** The ids of the edges that flash now: the transitions that the machine took. */
  async flashedEdgeIds(): Promise<string[]> {
    const ids = await this.edges.map(async edge =>
      hasClass(await edge.attribute('class'), 'spline-sc-taken') ? edge.attribute('data-id') : null,
    )
    return ids.filter((id): id is string => id !== null)
  }

  /** The accessible name of the state `id`: its key, its kind, and `active` when it is active. */
  async stateLabel(id: string): Promise<string | null> {
    const [found] = await this.nodes.filter(async node => (await node.attribute('data-id')) === id)
    if (!found) throw new Error(`the statechart has no state ${id}`)
    return found.attribute('aria-label')
  }

  /** The label of the edge `id`: the event, and the guard in brackets. */
  async edgeLabel(id: string): Promise<string> {
    const [found] = await this.edges.filter(async edge => (await edge.attribute('data-id')) === id)
    if (!found) throw new Error(`the statechart has no edge ${id}`)
    return (await found.text()).trim()
  }

  /** True when the box of the state `parent` holds the box of the state `child`. */
  async contains(parent: string, child: string): Promise<boolean> {
    const [outer, inner] = await Promise.all([this.#box(parent), this.#box(child)])
    const slack = 0.5
    return (
      inner.x >= outer.x - slack &&
      inner.y >= outer.y - slack &&
      inner.x + inner.width <= outer.x + outer.width + slack &&
      inner.y + inner.height <= outer.y + outer.height + slack
    )
  }

  async #box(id: string): Promise<BoundingBox> {
    const [found] = await this.nodes.filter(async node => (await node.attribute('data-id')) === id)
    if (!found) throw new Error(`the statechart has no state ${id}`)
    return found.boundingBox()
  }

  /** The text of the live region: the active states. */
  async liveText(): Promise<string> {
    return (await this.live.text()).trim()
  }
}
