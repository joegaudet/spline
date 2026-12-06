// The measure of the node layer: one ResizeObserver for all node elements, and one
// MutationObserver on the layer that tells it which elements came and went. A node element has no
// listener and no modifier of its own (FR-2): the layer does this work for all of them.
import { buildWaiter } from '@ember/test-waiters'
import type { NodeMeasurement } from '@spline-ts/core'

const waiter = buildWaiter('@spline-ts/ember:node-measurer')

const nextFrame = () => new Promise(resolve => requestAnimationFrame(resolve))

/**
 * The page pixels of one flow unit: the zoom, times the scale of the page around the flow. The
 * layer has the size of the pane, so its box over its CSS size gives it, with little rounding.
 */
function scaleOf(layer: HTMLElement): number | undefined {
  const width = layer.offsetWidth
  return width > 0 ? layer.getBoundingClientRect().width / width : undefined
}

/** The node elements of a layer: its children with a `data-id`. */
function nodeElement(node: Node): HTMLDivElement | null {
  return node instanceof HTMLDivElement && node.hasAttribute('data-id') ? node : null
}

export class NodeMeasurer {
  readonly #layer: HTMLElement
  readonly #onMeasure: (entries: NodeMeasurement[], scale: number | undefined) => void
  readonly #resize: ResizeObserver
  readonly #mutation: MutationObserver
  /** The elements that are not measured yet. */
  readonly #pending = new Set<HTMLDivElement>()
  /** The test waiter token while elements are pending. Production builds strip the waiter. */
  #token: unknown = null

  /**
   * Measures the node elements in `layer`, now and on each change of size. `onMeasure` gets the
   * elements and the page scale of the layer.
   */
  constructor(
    layer: HTMLElement,
    onMeasure: (entries: NodeMeasurement[], scale: number | undefined) => void,
  ) {
    this.#layer = layer
    this.#onMeasure = onMeasure
    this.#resize = new ResizeObserver(entries => this.#resized(entries))
    this.#mutation = new MutationObserver(records => this.#mutated(records))
    this.#mutation.observe(layer, { childList: true })
    for (const child of layer.children) this.#observe(child)
  }

  disconnect(): void {
    this.#resize.disconnect()
    this.#mutation.disconnect()
    this.#pending.clear()
    this.#settle()
  }

  #observe(node: Node): void {
    const element = nodeElement(node)
    if (!element) return
    this.#resize.observe(element)
    this.#pending.add(element)
    if (this.#token === null) {
      this.#token = waiter.beginAsync()
      void this.#fallback(this.#token)
    }
  }

  #mutated(records: MutationRecord[]): void {
    for (const record of records) {
      for (const node of record.removedNodes) {
        const element = nodeElement(node)
        if (!element) continue
        this.#resize.unobserve(element)
        this.#pending.delete(element)
      }
      for (const node of record.addedNodes) this.#observe(node)
    }
    if (this.#pending.size === 0) this.#settle()
  }

  #resized(entries: ResizeObserverEntry[]): void {
    const measured: NodeMeasurement[] = []
    for (const { target } of entries) {
      const element = target as HTMLDivElement
      const id = element.getAttribute('data-id')
      this.#pending.delete(element)
      if (id !== null && element.isConnected) measured.push({ id, element })
    }
    if (measured.length > 0) this.#onMeasure(measured, scaleOf(this.#layer))
    if (this.#pending.size === 0) this.#settle()
  }

  /**
   * A ResizeObserver reports a new element in the next frame, but not an element with no box
   * (`display: none`). After two frames, measure the elements that it did not report.
   */
  async #fallback(token: unknown): Promise<void> {
    await nextFrame()
    await nextFrame()
    // The observer reported each element, and a later batch has its own fallback.
    if (this.#token !== token) return
    if (this.#pending.size > 0) {
      const rest = [...this.#pending].filter(element => element.isConnected)
      this.#pending.clear()
      const measured: NodeMeasurement[] = []
      for (const element of rest) {
        const id = element.getAttribute('data-id')
        if (id !== null) measured.push({ id, element })
      }
      if (measured.length > 0) this.#onMeasure(measured, scaleOf(this.#layer))
    }
    this.#settle()
  }

  #settle(): void {
    if (this.#token === null) return
    waiter.endAsync(this.#token)
    this.#token = null
  }
}
