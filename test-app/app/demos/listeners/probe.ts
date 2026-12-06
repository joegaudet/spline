// A small count of the event listeners on the node elements, for the "no listener" demo. While
// the demo is on the page, it wraps addEventListener and removeEventListener, as the FR-2 test
// of Spline does with ElementProbe.
interface Entry {
  type: string
  listener: EventListenerOrEventListenerObject
}

export class ListenerCount {
  #entries = new Map<EventTarget, Entry[]>()
  #restore: (() => void) | null = null
  #onChange: () => void

  constructor(onChange: () => void) {
    this.#onChange = onChange
  }

  start(): void {
    if (this.#restore) return
    const proto = EventTarget.prototype
    const { addEventListener: add, removeEventListener: remove } = proto
    const entries = this.#entries
    const changed = () => queueMicrotask(this.#onChange)
    proto.addEventListener = function (this: EventTarget, type, listener, options) {
      if (listener) {
        const list = entries.get(this) ?? []
        list.push({ type, listener })
        entries.set(this, list)
        changed()
      }
      return add.call(this, type, listener, options)
    }
    proto.removeEventListener = function (this: EventTarget, type, listener, options) {
      const list = entries.get(this)
      const index = list?.findIndex(e => e.type === type && e.listener === listener) ?? -1
      if (index >= 0) {
        list!.splice(index, 1)
        changed()
      }
      return remove.call(this, type, listener, options)
    }
    this.#restore = () => {
      proto.addEventListener = add
      proto.removeEventListener = remove
    }
  }

  stop(): void {
    this.#restore?.()
    this.#restore = null
    this.#entries.clear()
  }

  /** The listeners on the elements in `root` that match `selector`, and in them. */
  count(root: Element, selector: string): number {
    let count = 0
    for (const [target, list] of this.#entries)
      if (
        target instanceof Element &&
        target.isConnected &&
        root.contains(target) &&
        target.closest(selector)
      )
        count += list.length
    return count
  }
}
