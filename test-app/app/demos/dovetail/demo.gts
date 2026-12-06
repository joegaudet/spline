// The multiplayer demo (WI-21): two users edit one flow through a Dovetail document. With the
// sync server of the build (`VITE_SPLINE_SYNC_URL`), each pane is a client of that server. With
// no server, or when it does not answer in 3 s, the two panes use a Dovetail server in the page.
// A badge tells which mode is live.
import Component from '@glimmer/component'
import { on } from '@ember/modifier'
import { fn } from '@ember/helper'
import { registerDestructor } from '@ember/destroyable'
import { waitForPromise } from '@ember/test-waiters'
import { htmlSafe } from '@ember/template'
import type Owner from '@ember/owner'
import { Button } from '@ember-joinery/ember'
import { Flow, type FitViewOptions, type FlowApi } from '@spline-ts/ember'
import { SYNC_URL, randomId } from '../backend.ts'
import TaskNode from './task-node.gts'
import { Multiplayer, type FlowPane, type Task } from './model.ts'
import './dovetail.css'

const nodeTypes = { task: TaskNode }

const MODE_TEXT = {
  connecting: 'Connecting…',
  live: 'Live server',
  'in-page': 'In-page server',
} as const

const userStyle = (pane: FlowPane) => htmlSafe(`background: ${pane.user.color}`)
const paneName = (pane: FlowPane) => pane.user.name.toLowerCase()

export interface DovetailDemoSignature {
  Args: {
    /** The WebSocket URL of the sync server. Default: `VITE_SPLINE_SYNC_URL` of the build. */
    syncUrl?: string | null
    /** The time to wait for the sync server, in milliseconds. Default 3000. */
    timeout?: number
  }
}

export default class DovetailDemo extends Component<DovetailDemoSignature> {
  readonly demo: Multiplayer

  constructor(owner: Owner, args: DovetailDemoSignature['Args']) {
    super(owner, args)
    this.demo = new Multiplayer({
      syncUrl: args.syncUrl === undefined ? SYNC_URL : args.syncUrl,
      ...(args.timeout === undefined ? {} : { timeout: args.timeout }),
    })
    void waitForPromise(this.demo.start())
    registerDestructor(this, () => void this.demo.destroy())
  }

  /** Room at the top for the bar of the pane. At most the size of the nodes, and
   * at least 0.7, so the nodes stay legible on a phone: the user pans to the others. */
  fit: FitViewOptions = {
    padding: { top: '48px', left: '16px', right: '16px', bottom: '16px' },
    minZoom: 0.7,
    maxZoom: 1,
  }

  get modeText(): string {
    return MODE_TEXT[this.demo.mode]
  }

  get state(): string {
    return this.demo.panes.length > 0 ? 'ready' : 'connecting'
  }

  /** Adds a task in the middle of the view of a pane: one step of its history. */
  add = (flow: FlowApi<Task>) => {
    const center = flow.viewCenter()
    flow.addNodes([
      {
        id: `task-${randomId(5)}`,
        type: 'task',
        position: { x: Math.round(center.x - 60), y: Math.round(center.y - 18) },
        data: { label: 'New task' },
      },
    ])
  }

  <template>
    <div class="dt-demo" data-test-demo="dovetail" data-state={{this.state}}>
      <div class="dt-bar">
        <p class="dt-hint">Two users edit one flow. Move, add or connect a node in one pane, and the
          other pane shows it. Select a node to show it to the other user.</p>
        <span
          class="demo-mode"
          role="status"
          data-test-demo-mode
          data-mode={{this.demo.mode}}
        >{{this.modeText}}</span>
      </div>
      <div class="dt-panes">
        {{#each this.demo.panes as |pane|}}
          <section
            class="dt-pane"
            aria-label="The view of {{pane.user.name}}"
            data-test-demo-pane
            data-pane={{paneName pane}}
          >
            <Flow
              @nodes={{pane.nodes}}
              @edges={{pane.edges}}
              @nodeTypes={{nodeTypes}}
              @onNodesChange={{pane.onNodesChange}}
              @onEdgesChange={{pane.onEdgesChange}}
              @onConnect={{pane.onConnect}}
              @fitView={{true}}
              @fitViewOptions={{this.fit}}
              @maxZoom={{1.5}}
              @ariaLabel="The flow of {{pane.user.name}}"
              as |flow|
            >
              <div class="dt-pane-bar">
                <span class="dt-user" style={{userStyle pane}}>{{pane.user.name}}</span>
                <Button @size="sm" @variant="outline" {{on "click" (fn this.add flow)}}>Add a task</Button>
              </div>
              <flow.Background @variant="dots" />
              <flow.Controls @position="bottom-left" />
            </Flow>
          </section>
        {{else}}
          <p class="demo-loading">Connecting the two users…</p>
        {{/each}}
      </div>
    </div>
  </template>
}
