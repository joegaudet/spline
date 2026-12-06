// The pointer driver of the Spline harnesses: it sends the events of a mouse, a pen or a finger
// at page points, in the order of a browser. The pane controller of Spline listens for Pointer
// Events, and d3-zoom (pan and zoom) listens for the mouse, wheel and touch events, so the driver
// sends both kinds, as a browser does.
//
// The driver runs in the page (the Ember driver of Harnessed). A Playwright test uses the mouse
// and the touch screen of Playwright directly.

/** A point in page pixels (client coordinates). */
export interface PagePoint {
  x: number
  y: number
}

/** The kind of pointer of a gesture. */
export type PointerKind = 'mouse' | 'touch' | 'pen'

export interface GestureOptions {
  /** The pointer: `mouse` (the default), `touch` or `pen`. */
  pointerType?: PointerKind
  /** Hold Shift during the gesture. */
  shiftKey?: boolean
  /** The moves between the start and the end. The default is 5. */
  steps?: number
  /** Milliseconds to wait after the press, before the first move (a long press). */
  holdMs?: number
  /** False: do not release the pointer at the end. `releasePointer()` releases it. */
  release?: boolean
}

const frame = () => new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
const wait = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms))

/** Waits two animation frames and a task: a drag frame, then the render that it causes. */
export async function settle(): Promise<void> {
  await frame()
  await frame()
  await wait(0)
}

let nextPointerId = 100

/** The touches that are on the screen now, for the `touches` list of a TouchEvent. */
const activeTouches = new Map<number, Touch>()

function elementAt({ x, y }: PagePoint): Element {
  return document.elementFromPoint(x, y) ?? document.body
}

/** One pointer: a mouse, a pen or a finger. */
class Pointer {
  readonly id = nextPointerId++
  readonly type: PointerKind
  readonly shiftKey: boolean
  /** A touch sends each event to the element of its start (implicit capture). */
  #target: Element | null = null
  /** A pointerdown with preventDefault stops the mouse events until the pointerup. */
  #mouseBlocked = false

  constructor(type: PointerKind, shiftKey: boolean) {
    this.type = type
    this.shiftKey = shiftKey
  }

  #pointerEvent(type: string, point: PagePoint, buttons: number): PointerEvent {
    return new PointerEvent(type, {
      bubbles: type !== 'pointerenter' && type !== 'pointerleave',
      cancelable: true,
      composed: true,
      view: window,
      clientX: point.x,
      clientY: point.y,
      screenX: point.x,
      screenY: point.y,
      pointerId: this.id,
      pointerType: this.type,
      isPrimary: activeTouches.size === 0 || this.type !== 'touch',
      button: type === 'pointermove' ? -1 : 0,
      buttons,
      shiftKey: this.shiftKey,
      width: this.type === 'touch' ? 20 : 1,
      height: this.type === 'touch' ? 20 : 1,
      pressure: buttons ? 0.5 : 0,
    })
  }

  #mouseEvent(type: string, target: Element, point: PagePoint, buttons: number): void {
    target.dispatchEvent(
      new MouseEvent(type, {
        bubbles: true,
        cancelable: true,
        composed: true,
        view: window,
        clientX: point.x,
        clientY: point.y,
        screenX: point.x,
        screenY: point.y,
        button: 0,
        buttons,
        shiftKey: this.shiftKey,
      }),
    )
  }

  #touchEvent(type: string, target: Element, point: PagePoint): void {
    const touch = new Touch({
      identifier: this.id,
      target,
      clientX: point.x,
      clientY: point.y,
      screenX: point.x,
      screenY: point.y,
      pageX: point.x + window.scrollX,
      pageY: point.y + window.scrollY,
      radiusX: 10,
      radiusY: 10,
      force: 0.5,
    })
    if (type === 'touchend') activeTouches.delete(this.id)
    else activeTouches.set(this.id, touch)
    const touches = [...activeTouches.values()]
    target.dispatchEvent(
      new TouchEvent(type, {
        bubbles: true,
        cancelable: true,
        composed: true,
        view: window,
        touches,
        targetTouches: touches.filter(t => t.target === target),
        changedTouches: [touch],
        shiftKey: this.shiftKey,
      }),
    )
  }

  down(point: PagePoint): void {
    const target = elementAt(point)
    this.#target = target
    const event = this.#pointerEvent('pointerdown', point, 1)
    target.dispatchEvent(event)
    this.#mouseBlocked = event.defaultPrevented
    if (this.type === 'touch') this.#touchEvent('touchstart', target, point)
    else if (!this.#mouseBlocked) this.#mouseEvent('mousedown', target, point, 1)
  }

  move(point: PagePoint): void {
    const target = this.type === 'touch' && this.#target ? this.#target : elementAt(point)
    target.dispatchEvent(this.#pointerEvent('pointermove', point, 1))
    if (this.type === 'touch') this.#touchEvent('touchmove', target, point)
    else if (!this.#mouseBlocked) this.#mouseEvent('mousemove', target, point, 1)
  }

  up(point: PagePoint): void {
    const target = this.type === 'touch' && this.#target ? this.#target : elementAt(point)
    target.dispatchEvent(this.#pointerEvent('pointerup', point, 0))
    if (this.type === 'touch') {
      this.#touchEvent('touchend', target, point)
    } else {
      if (!this.#mouseBlocked) this.#mouseEvent('mouseup', target, point, 0)
      this.#mouseEvent('click', target, point, 0)
    }
    this.#target = null
  }
}

/** The pointer of a gesture that `release: false` left down. */
let pending: { pointer: Pointer; at: PagePoint } | null = null

/**
 * Presses at `from`, moves to `to` in `steps` moves (one frame each), and releases, unless
 * `release` is false.
 */
export async function drag(
  from: PagePoint,
  to: PagePoint,
  {
    pointerType = 'mouse',
    shiftKey = false,
    steps = 5,
    holdMs = 0,
    release = true,
  }: GestureOptions = {},
): Promise<void> {
  const pointer = new Pointer(pointerType, shiftKey)
  pointer.down(from)
  await frame()
  if (holdMs > 0) await wait(holdMs)
  for (let step = 1; step <= steps; step++) {
    pointer.move({
      x: from.x + ((to.x - from.x) * step) / steps,
      y: from.y + ((to.y - from.y) * step) / steps,
    })
    await frame()
  }
  if (release) pointer.up(to)
  else pending = { pointer, at: to }
  await settle()
}

/** Releases the pointer of the last gesture with `release: false`. */
export async function releasePointer(): Promise<void> {
  if (!pending) throw new Error('no pointer is down')
  pending.pointer.up(pending.at)
  pending = null
  await settle()
}

/** A press and a release at one point, with no move. */
export async function tap(point: PagePoint, options: GestureOptions = {}): Promise<void> {
  const pointer = new Pointer(options.pointerType ?? 'mouse', options.shiftKey ?? false)
  pointer.down(point)
  await frame()
  pointer.up(point)
  await settle()
}

/** Moves a mouse over the element at `point`: `pointerover` and `mouseover`, as a browser. */
export async function hover(point: PagePoint, from: Element | null = null): Promise<void> {
  const target = elementAt(point)
  const init = {
    bubbles: true,
    cancelable: true,
    composed: true,
    view: window,
    clientX: point.x,
    clientY: point.y,
    relatedTarget: from,
  }
  target.dispatchEvent(
    new PointerEvent('pointerover', { ...init, pointerType: 'mouse', pointerId: 1 }),
  )
  target.dispatchEvent(new MouseEvent('mouseover', init))
  await settle()
}

/** Moves a mouse out of the element at `point`, to `to` (null: out of the page). */
export async function unhover(point: PagePoint, to: Element | null = null): Promise<void> {
  const target = elementAt(point)
  const init = {
    bubbles: true,
    cancelable: true,
    composed: true,
    view: window,
    clientX: point.x,
    clientY: point.y,
    relatedTarget: to,
  }
  target.dispatchEvent(
    new PointerEvent('pointerout', { ...init, pointerType: 'mouse', pointerId: 1 }),
  )
  target.dispatchEvent(new MouseEvent('mouseout', init))
  await settle()
}

/** A wheel turn over `point`. A negative `deltaY` zooms in. */
export async function wheel(point: PagePoint, deltaY: number, ctrlKey = false): Promise<void> {
  elementAt(point).dispatchEvent(
    new WheelEvent('wheel', {
      bubbles: true,
      cancelable: true,
      composed: true,
      view: window,
      clientX: point.x,
      clientY: point.y,
      deltaY,
      deltaMode: 0,
      ctrlKey,
    }),
  )
  await settle()
}

/** Two fingers around `center` that move from `startGap` to `endGap` pixels apart. */
export async function pinch(
  center: PagePoint,
  startGap: number,
  endGap: number,
  steps = 6,
): Promise<void> {
  const left = new Pointer('touch', false)
  const right = new Pointer('touch', false)
  const at = (gap: number, side: -1 | 1) => ({ x: center.x + (side * gap) / 2, y: center.y })
  left.down(at(startGap, -1))
  right.down(at(startGap, 1))
  await frame()
  for (let step = 1; step <= steps; step++) {
    const gap = startGap + ((endGap - startGap) * step) / steps
    left.move(at(gap, -1))
    right.move(at(gap, 1))
    await frame()
  }
  right.up(at(endGap, 1))
  left.up(at(endGap, -1))
  await settle()
}

/** Sends a key press (keydown, then keyup) to the element with focus. */
export async function pressKey(key: string, init: KeyboardEventInit = {}): Promise<void> {
  const target = document.activeElement ?? document.body
  target.dispatchEvent(
    new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }),
  )
  target.dispatchEvent(
    new KeyboardEvent('keyup', { key, bubbles: true, cancelable: true, ...init }),
  )
  await settle()
}

/**
 * The CSS pixels of the flow for one page pixel at `point`: 1 in a page with no transform. The
 * test container of Ember scales the app, so a harness converts its moves with this.
 */
export function pageScaleAt(point: PagePoint): number {
  const flow = elementAt(point).closest('.spline')
  if (!(flow instanceof HTMLElement) || flow.offsetWidth === 0) return 1
  return flow.getBoundingClientRect().width / flow.offsetWidth
}

/** Moves a mouse to `point` with no button down: `pointermove` and `mousemove`. */
export async function moveTo(point: PagePoint): Promise<void> {
  const target = elementAt(point)
  const init = {
    bubbles: true,
    cancelable: true,
    composed: true,
    view: window,
    clientX: point.x,
    clientY: point.y,
  }
  target.dispatchEvent(
    new PointerEvent('pointermove', { ...init, pointerType: 'mouse', pointerId: 1 }),
  )
  target.dispatchEvent(new MouseEvent('mousemove', init))
  await settle()
}

/** The `data-id` of the node element with focus, or null. */
export function focusedNodeId(): string | null {
  return document.activeElement?.closest('.spline-node[data-id]')?.getAttribute('data-id') ?? null
}
