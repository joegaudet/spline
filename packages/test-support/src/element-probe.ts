/**
 * The parts of a node of the Ember render tree (`captureRenderTree` of `@ember/debug`) that
 * `ElementProbe.modifiers` reads. A modifier node has the type `modifier`, and its bounds start
 * at the element of the modifier.
 */
export interface RenderTreeNode {
  type: string
  /** The probe counts a node only when `firstNode` is an element (Glimmer types it `SimpleNode`). */
  bounds: { firstNode: unknown } | null
  children: RenderTreeNode[]
}

interface Listener {
  type: string
  listener: EventListenerOrEventListenerObject
  capture: boolean
}

const captureOf = (options?: boolean | EventListenerOptions) =>
  typeof options === 'boolean' ? options : (options?.capture ?? false)

/**
 * Counts the event listeners and the modifiers on elements, for the tests of FR-2: a static node
 * has no listener and no modifier.
 *
 * `install()` wraps `addEventListener` and `removeEventListener` of `EventTarget.prototype`, so
 * install the probe before the render. `uninstall()` puts them back. A test reads the counts
 * through a harness: `flow.nodeListeners(probe)`.
 */
export class ElementProbe {
  #listeners = new Map<EventTarget, Listener[]>()
  #restore: (() => void) | null = null

  install(): this {
    if (this.#restore) return this
    const prototype = EventTarget.prototype
    const { addEventListener: add, removeEventListener: remove } = prototype
    const listeners = this.#listeners
    prototype.addEventListener = function (this: EventTarget, type, listener, options) {
      if (listener) {
        const capture = captureOf(options)
        const list = listeners.get(this) ?? []
        if (!list.some(l => l.type === type && l.listener === listener && l.capture === capture)) {
          list.push({ type, listener, capture })
          listeners.set(this, list)
        }
      }
      return add.call(this, type, listener, options)
    }
    prototype.removeEventListener = function (this: EventTarget, type, listener, options) {
      const capture = captureOf(options)
      const list = listeners.get(this)
      const index =
        list?.findIndex(l => l.type === type && l.listener === listener && l.capture === capture) ??
        -1
      if (index >= 0) list!.splice(index, 1)
      return remove.call(this, type, listener, options)
    }
    this.#restore = () => {
      prototype.addEventListener = add
      prototype.removeEventListener = remove
    }
    return this
  }

  uninstall(): void {
    this.#restore?.()
    this.#restore = null
    this.#listeners.clear()
  }

  /** The listeners on the elements that match `selector`, and on the elements in them. */
  listeners(selector: string): number {
    let count = 0
    for (const [target, list] of this.#listeners) {
      if (target instanceof Element && target.isConnected && target.closest(selector))
        count += list.length
    }
    return count
  }

  /** The listeners on the elements that match `selector` (not the elements in them), by type. */
  listenerTypes(selector: string): Record<string, number> {
    const types: Record<string, number> = {}
    for (const [target, list] of this.#listeners) {
      if (!(target instanceof Element) || !target.isConnected || !target.matches(selector)) continue
      for (const { type } of list) types[type] = (types[type] ?? 0) + 1
    }
    return types
  }

  /** The modifiers in `tree` on the elements that match `selector`, and on the elements in them. */
  modifiers(tree: readonly RenderTreeNode[], selector: string): number {
    let count = 0
    const stack = [...tree]
    while (stack.length > 0) {
      const node = stack.pop()!
      const element = node.bounds?.firstNode
      if (node.type === 'modifier' && element instanceof Element && element.closest(selector))
        count++
      stack.push(...node.children)
    }
    return count
  }
}
