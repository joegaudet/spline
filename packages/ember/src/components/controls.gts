// The Controls of Flow, from Controls.tsx of @xyflow/react (MIT, Copyright (c) 2019-2025 webkid
// GmbH) @ 13.0.3: zoom in, zoom out, fit the view, and lock the flow.
import Component from '@glimmer/component'
import { on } from '@ember/modifier'
import { t } from '../i18n.ts'
import { messages } from '../messages.ts'
import type { FitViewOptions, FlowInstance } from './flow.gts'

export type PanelPosition = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'

export interface ControlsSignature {
  Element: HTMLDivElement
  Args: {
    /** The flow. `flow.Controls` binds it. */
    flow: FlowInstance
    /** The corner of the flow. Default `bottom-left`. */
    position?: PanelPosition
    /** Show the zoom in and zoom out buttons. Default true. */
    showZoom?: boolean
    /** Show the fit view button. Default true. */
    showFitView?: boolean
    /** Show the lock button. Default true. */
    showInteractive?: boolean
    /** The options of the fit view button. */
    fitViewOptions?: FitViewOptions
    /** The accessible name of the group. Default "Flow controls". */
    ariaLabel?: string
    /**
     * Called after the lock button changes the flow, with true when the user can edit the flow
     * again (as `onInteractiveChange` of React Flow), and false when the flow is locked.
     */
    onInteractiveChange?: (interactive: boolean) => void
  }
  /** More buttons, after the built-in buttons. */
  Blocks: { default: [] }
}

/** The time in which a click after a tap with a finger is the click of that tap. */
const TAP_CLICK_MS = 800

/**
 * The buttons that zoom, fit the view and lock the flow. Each one is a `<button>` with an
 * accessible name. The group has two listeners, `click` and `pointerup`, for all its buttons.
 * A tap with a finger acts on `pointerup`, so a tap works when the browser sends no click.
 */
export default class Controls extends Component<ControlsSignature> {
  #tap: { button: Element; at: number } | null = null

  get position(): PanelPosition {
    return this.args.position ?? 'bottom-left'
  }

  get showZoom(): boolean {
    return this.args.showZoom ?? true
  }

  get showFitView(): boolean {
    return this.args.showFitView ?? true
  }

  get showInteractive(): boolean {
    return this.args.showInteractive ?? true
  }

  get atMaxZoom(): boolean {
    const flow = this.args.flow
    return flow.state.viewport.zoom >= flow.maxZoom
  }

  get atMinZoom(): boolean {
    const flow = this.args.flow
    return flow.state.viewport.zoom <= flow.minZoom
  }

  get locked(): boolean {
    return this.args.flow.state.locked
  }

  get lockedText(): 'true' | 'false' {
    return this.locked ? 'true' : 'false'
  }

  /** The enabled control button of the event, or null. */
  #button(event: Event): HTMLButtonElement | null {
    const target = event.target
    if (!(target instanceof Element)) return null
    const button = target.closest('button[data-spline-control]')
    if (!(button instanceof HTMLButtonElement) || button.disabled) return null
    return button
  }

  #run(button: HTMLButtonElement): void {
    const flow = this.args.flow
    switch (button.dataset['splineControl']) {
      case 'zoom-in':
        void flow.zoomIn()
        break
      case 'zoom-out':
        void flow.zoomOut()
        break
      case 'fit-view':
        void flow.fitView(this.args.fitViewOptions)
        break
      case 'lock': {
        const locked = !flow.state.locked
        flow.state.setLocked(locked)
        this.args.onInteractiveChange?.(!locked)
        break
      }
    }
  }

  onClick = (event: MouseEvent): void => {
    const button = this.#button(event)
    if (!button) return
    const tap = this.#tap
    this.#tap = null
    // The click that a browser sends after a tap: the tap acted already.
    if (tap && tap.button === button && event.timeStamp - tap.at < TAP_CLICK_MS) return
    this.#run(button)
  }

  onPointerUp = (event: PointerEvent): void => {
    if (event.pointerType !== 'touch') return
    const button = this.#button(event)
    if (!button) return
    this.#tap = { button, at: event.timeStamp }
    this.#run(button)
  }

  <template>
    <div
      class='spline-panel spline-panel-{{this.position}} spline-controls spline-nopan nowheel'
      role='group'
      aria-label={{if @ariaLabel @ariaLabel (t messages.controlsLabel)}}
      data-position={{this.position}}
      data-test-spline-controls
      {{on 'click' this.onClick}}
      {{on 'pointerup' this.onPointerUp}}
      ...attributes
    >
      {{#if this.showZoom}}
        <button
          type='button'
          class='spline-control'
          aria-label={{t messages.controlsZoomIn}}
          title={{t messages.controlsZoomIn}}
          disabled={{this.atMaxZoom}}
          data-spline-control='zoom-in'
          data-test-spline-controls-zoom-in
        >
          <svg viewBox='0 0 24 24' aria-hidden='true' focusable='false'>
            <path d='M12 5v14M5 12h14' />
          </svg>
        </button>
        <button
          type='button'
          class='spline-control'
          aria-label={{t messages.controlsZoomOut}}
          title={{t messages.controlsZoomOut}}
          disabled={{this.atMinZoom}}
          data-spline-control='zoom-out'
          data-test-spline-controls-zoom-out
        >
          <svg viewBox='0 0 24 24' aria-hidden='true' focusable='false'>
            <path d='M5 12h14' />
          </svg>
        </button>
      {{/if}}
      {{#if this.showFitView}}
        <button
          type='button'
          class='spline-control'
          aria-label={{t messages.controlsFitView}}
          title={{t messages.controlsFitView}}
          data-spline-control='fit-view'
          data-test-spline-controls-fit-view
        >
          <svg viewBox='0 0 24 24' aria-hidden='true' focusable='false'>
            <path d='M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5' />
          </svg>
        </button>
      {{/if}}
      {{#if this.showInteractive}}
        <button
          type='button'
          class='spline-control'
          aria-label={{t messages.controlsLock}}
          aria-pressed={{this.lockedText}}
          title={{t messages.controlsLock}}
          data-spline-control='lock'
          data-test-spline-controls-lock
        >
          <svg viewBox='0 0 24 24' aria-hidden='true' focusable='false'>
            <rect x='5' y='11' width='14' height='10' rx='2' />
            {{#if this.locked}}
              <path d='M8 11V7a4 4 0 0 1 8 0v4' />
            {{else}}
              <path d='M8 11V7a4 4 0 0 1 7.75-1.4' />
            {{/if}}
          </svg>
        </button>
      {{/if}}
      {{yield}}
    </div>
  </template>
}
