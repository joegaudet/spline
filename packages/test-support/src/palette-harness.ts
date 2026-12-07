import { ByTestId, Harness, testId, type BoundingBox, type Query } from '@harnessed-ts/core'
import { drag, tap, type GestureOptions, type PagePoint } from './pointer'
import { SplineHarness } from './spline-harness'

const centerOf = (box: BoundingBox): PagePoint => ({
  x: box.x + box.width / 2,
  y: box.y + box.height / 2,
})

/** The palette of a flow: items that a drag drops on the pane as new nodes. */
@Harness({ host: testId('spline-palette') })
export class PaletteHarness extends SplineHarness {
  @ByTestId('spline-palette-item') private accessor items!: Query
  @ByTestId('spline-palette-label') private accessor itemLabels!: Query

  /** The accessible name of the list. */
  async label(): Promise<string | null> {
    return this.self.attribute('aria-label')
  }

  /** The label of each item, in order. */
  async labels(): Promise<string[]> {
    return this.itemLabels.map(async label => (await label.text()).trim())
  }

  async #item(label: string): Promise<Query> {
    const labels = await this.labels()
    const index = labels.indexOf(label)
    const item = index >= 0 ? this.items.nth(index) : undefined
    if (!item) throw new Error(`the palette has no item ${label}`)
    return item
  }

  /** Drags the item `label` to a page point (`FlowHarness.panePoint` gives one). */
  async dragItemTo(label: string, to: PagePoint, options?: GestureOptions): Promise<void> {
    await drag(centerOf(await (await this.#item(label)).boundingBox()), to, options)
  }

  /** Activates the item `label` with the keyboard: Enter on the item adds a node in the view. */
  async activate(label: string): Promise<void> {
    const item = await this.#item(label)
    await item.focus()
    await item.press('Enter')
  }

  /** A tap on the item `label`. */
  async tap(label: string): Promise<void> {
    await tap(centerOf(await (await this.#item(label)).boundingBox()))
  }
}
