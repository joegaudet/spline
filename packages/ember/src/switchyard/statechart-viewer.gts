import Component from '@glimmer/component'
import { tracked } from '@glimmer/tracking'
import { waitForPromise } from '@ember/test-waiters'
import { modifier } from 'ember-modifier'
import { updateNodes, type NodeChange } from '@spline-ts/core'
import type { LayoutEngine } from '@spline-ts/layout'
import type { InspectionEvent, MachineConfig } from '@switchyard-ts/core'
import Flow, { type FlowApi } from '../components/flow.gts'
import type { EdgeTypes, NodeTypes } from '../types.ts'
import { translate } from '../i18n.ts'
import { messages } from '../messages.ts'
import {
  activeStateIds,
  machineGraph,
  markActive,
  markFlashed,
  takenEdgeIds,
  type FlashPhase,
  type StatechartDirection,
  type StatechartEdge,
  type StatechartNode,
} from './convert.ts'
import { layoutStatechart } from './layout.ts'
import { MarkerNode, StateGroupNode, StateNode } from './state-nodes.gts'
import TransitionEdge from './transition-edge.gts'
import './statechart.css'

/**
 * A running machine: a Switchyard `Machine` instance, or an `Interpreter` of
 * `createInterpreter()`. The viewer reads its snapshot, and listens to its changes and to its
 * microsteps.
 */
export interface SwitchyardActor {
  snapshot(): { configuration: readonly string[] }
  subscribe(listener: () => void): () => void
  inspect(listener: (event: InspectionEvent) => void): () => void
}

/** A Machine class (it has the static `toConfig()`), or a plain machine config. */
export type MachineDefinition = MachineConfig | { toConfig(): MachineConfig }

export interface StatechartViewerSignature {
  Element: HTMLDivElement
  Args: {
    /**
     * The machine: a Machine instance (the viewer then follows it, as with `@actor`), a Machine
     * class, or a plain machine config.
     */
    machine: MachineDefinition | SwitchyardActor
    /** The running machine to follow. Default: `@machine`, when it is an instance. */
    actor?: SwitchyardActor
    /** The active states, when the viewer follows no machine: a snapshot of the machine. */
    snapshot?: { configuration: readonly string[] }
    /** The direction of the layout. Default `RIGHT`. */
    direction?: StatechartDirection
    /** The user can drag the states. Default false: the viewer is read-only. */
    editable?: boolean
    /**
     * How long the edge of a taken transition keeps its flash class (`spline-sc-taken`), in ms.
     * Default 600. The CSS animation takes `--spline-sc-flash` (default 600ms).
     */
    flashDuration?: number
    /** The layout engine. Default: ELK in a worker (`@spline-ts/layout/elk`). */
    engine?: LayoutEngine
    /** The accessible name of the flow. Default "Statechart". */
    ariaLabel?: string
  }
  Blocks: { default: [FlowApi<StatechartNode, StatechartEdge>] }
}

const NODE_TYPES: NodeTypes<StatechartNode> = {
  'statechart-state': StateNode,
  'statechart-group': StateGroupNode,
  'statechart-marker': MarkerNode,
}

const EDGE_TYPES: EdgeTypes<StatechartEdge> = { 'statechart-transition': TransitionEdge }

const isFunction = (value: unknown): value is (...args: never[]) => unknown =>
  typeof value === 'function'

/** True for a running machine: it has `snapshot`, `subscribe` and `inspect`. */
function isActor(value: unknown): value is SwitchyardActor {
  if (value === null || typeof value !== 'object') return false
  const actor = value as Partial<Record<keyof SwitchyardActor, unknown>>
  return isFunction(actor.snapshot) && isFunction(actor.subscribe) && isFunction(actor.inspect)
}

/** The object that defines the states: the class of an instance, a class, or a config. */
function sourceOf(machine: MachineDefinition | SwitchyardActor): MachineDefinition {
  if (!isActor(machine)) return machine
  const definition = machine.constructor as Partial<{ toConfig: unknown }>
  if (!isFunction(definition.toConfig))
    throw new Error('StatechartViewer: give @machine a Machine, a Machine class or a config')
  return definition as { toConfig(): MachineConfig }
}

const hasToConfig = (source: MachineDefinition): source is { toConfig(): MachineConfig } =>
  isFunction((source as Partial<{ toConfig: unknown }>).toConfig)

const configOf = (source: MachineDefinition): MachineConfig =>
  hasToConfig(source) ? source.toConfig() : source

/**
 * `<StatechartViewer @machine={{this.player}} />`: a Switchyard machine as a flow (FR-14). Each
 * state is a node, each compound state a group, each transition an edge with its event. ELK lays
 * it out in a worker. The active states have the accent color and `active` in their accessible
 * name, and the edge of each transition that the machine takes flashes. Pan, zoom and select
 * work as in each Flow. The viewer is read-only unless `@editable` is true.
 */
export default class StatechartViewer extends Component<StatechartViewerSignature> {
  /** The nodes at their places, without the active states. Null until the first layout. */
  @tracked placed: StatechartNode[] | null = null
  @tracked layoutError: string | null = null
  /** The edges that flash now, with the phase of each flash. */
  @tracked flashes: ReadonlyMap<string, FlashPhase> = new Map()
  /** Changes when the followed machine changes state. */
  @tracked version = 0

  /** The edges, with the sizes of their ends after the layout. */
  #edges: StatechartEdge[] = []
  #laidOut: { source: MachineDefinition; direction: StatechartDirection } | null = null
  #abort: AbortController | null = null
  #flow: FlowApi<StatechartNode, StatechartEdge> | null = null
  #activeCache = new WeakMap<StatechartNode, StatechartNode>()
  #flashCache = new WeakMap<StatechartEdge, StatechartEdge>()
  #timers = new Map<string, ReturnType<typeof setTimeout>>()
  #destroyed = false

  get direction(): StatechartDirection {
    return this.args.direction ?? 'RIGHT'
  }

  get source(): MachineDefinition {
    return sourceOf(this.args.machine)
  }

  /** The machine that the viewer follows, or null. */
  get actor(): SwitchyardActor | null {
    if (this.args.actor) return this.args.actor
    return isActor(this.args.machine) ? this.args.machine : null
  }

  /** The active state configuration: the leaves. */
  get configuration(): readonly string[] {
    void this.version
    return this.actor?.snapshot().configuration ?? this.args.snapshot?.configuration ?? []
  }

  get nodes(): StatechartNode[] {
    if (!this.placed) return []
    return markActive(this.placed, activeStateIds(this.configuration), this.#activeCache)
  }

  get edges(): StatechartEdge[] {
    void this.placed
    return markFlashed(this.#edges, this.flashes, this.#flashCache)
  }

  get status(): 'layout' | 'ready' | 'error' {
    if (this.layoutError) return 'error'
    return this.placed ? 'ready' : 'layout'
  }

  get label(): string {
    return this.args.ariaLabel ?? translate(this, messages.statechartLabel)
  }

  /** The text of the live region: the active states. */
  get liveText(): string {
    const configuration = this.configuration
    return configuration.length
      ? translate(this, messages.statechartActive, { states: configuration.join(', ') })
      : ''
  }

  /**
   * Lays the machine out again when its definition or the direction changes. A helper that the
   * template calls first: it starts the layout, and the layout sets the tracked state later.
   */
  sync = (source: MachineDefinition, direction: StatechartDirection): void => {
    const last = this.#laidOut
    if (last && last.source === source && last.direction === direction) return
    this.#laidOut = { source, direction }
    void waitForPromise(this.#layout(source, direction))
  }

  async #layout(source: MachineDefinition, direction: StatechartDirection): Promise<void> {
    this.#abort?.abort()
    const abort = new AbortController()
    this.#abort = abort
    try {
      const graph = machineGraph(configOf(source), { direction })
      const laidOut = await layoutStatechart(graph, {
        direction,
        signal: abort.signal,
        ...(this.args.engine ? { engine: this.args.engine } : {}),
      })
      if (abort.signal.aborted || this.#destroyed) return
      const again = this.placed !== null
      this.#edges = laidOut.edges
      this.layoutError = null
      this.placed = laidOut.nodes
      if (again) await this.#flow?.fitView({ duration: 200 })
    } catch (error) {
      if (abort.signal.aborted || this.#destroyed) return
      this.layoutError = translate(this, messages.statechartLayoutError, {
        error: error instanceof Error ? error.message : String(error),
      })
    }
  }

  onNodesChange = (changes: NodeChange<StatechartNode>[]): void => {
    if (this.placed) this.placed = updateNodes(this.placed, changes)
  }

  keep = (flow: FlowApi<StatechartNode, StatechartEdge>): void => {
    this.#flow = flow
  }

  /** Flashes the edges of a microstep. Each new flash takes the other phase. */
  #flash(ids: readonly string[]): void {
    if (!ids.length || this.#destroyed) return
    const flashes = new Map(this.flashes)
    const duration = this.args.flashDuration ?? 600
    for (const id of ids) {
      flashes.set(id, flashes.get(id) === 'a' ? 'b' : 'a')
      clearTimeout(this.#timers.get(id))
      // No test waiter: a test reads the flash before it ends.
      this.#timers.set(
        id,
        setTimeout(() => {
          this.#timers.delete(id)
          if (this.#destroyed) return
          const next = new Map(this.flashes)
          next.delete(id)
          this.flashes = next
        }, duration),
      )
    }
    this.flashes = flashes
  }

  /**
   * Follows the actor: its state changes and the transitions that it takes. A machine can call
   * back in a render (a read of its snapshot starts it), so each change waits for a microtask.
   */
  follow = modifier((_element: HTMLElement, [actor]: [SwitchyardActor | null]) => {
    if (!actor) return
    let live = true
    const later = (change: () => void) =>
      void waitForPromise(
        Promise.resolve().then(() => {
          if (live && !this.#destroyed) change()
        }),
      )
    const offState = actor.subscribe(() => later(() => this.version++))
    const offSteps = actor.inspect(event => {
      if (event.type !== '@xstate.microstep') return
      const ids = takenEdgeIds(this.#edges, event)
      later(() => this.#flash(ids))
    })
    // The machine can change between the render and the subscription.
    later(() => this.version++)
    return () => {
      live = false
      offState()
      offSteps()
    }
  })

  willDestroy(): void {
    super.willDestroy()
    this.#destroyed = true
    this.#abort?.abort()
    for (const timer of this.#timers.values()) clearTimeout(timer)
  }

  <template>
    {{this.sync this.source this.direction}}
    <div
      class='spline-statechart'
      data-state={{this.status}}
      data-test-spline-statechart
      {{this.follow this.actor}}
      ...attributes
    >
      {{#if this.placed}}
        <Flow
          @nodes={{this.nodes}}
          @edges={{this.edges}}
          @nodeTypes={{NODE_TYPES}}
          @edgeTypes={{EDGE_TYPES}}
          @onNodesChange={{this.onNodesChange}}
          @nodesDraggable={{if @editable true false}}
          @nodesConnectable={{false}}
          @fitView={{true}}
          @ariaLabel={{this.label}}
          as |flow|
        >
          {{this.keep flow}}
          {{yield flow}}
        </Flow>
      {{else if this.layoutError}}
        <p class='spline-sc-message' role='alert'>{{this.layoutError}}</p>
      {{/if}}
      <div class='spline-sc-live' role='status' data-test-spline-statechart-live>
        {{this.liveText}}
      </div>
    </div>
  </template>
}
