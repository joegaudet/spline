// The "no listener" model of Spline (FR-2), live. A static node has no event listener. Hover a
// node, or tap it: it is engaged, and its toolbar mounts with the listeners of its buttons. Move
// away: the toolbar unmounts, and the count goes back to 0.
import Component from '@glimmer/component'
import { tracked } from '@glimmer/tracking'
import { on } from '@ember/modifier'
import { modifier } from 'ember-modifier'
import type { TOC } from '@ember/component/template-only'
import { Button } from '@ember-joinery/ember'
import { Flow, Handle, NodeToolbar, type Edge, type Node, type NodeProps } from '@spline-ts/ember'
import { addEdge, updateNodes, type Connection, type NodeChange } from '@spline-ts/core'
import { ListenerCount } from './probe.ts'
import './listeners.css'

type Item = Node<{ label: string }, 'item'>

const noop = () => undefined

const ItemNode: TOC<{ Args: NodeProps<Item> }> = <template>
  <Handle @type="target" @position="left" />
  <span class="ln-label">{{@data.label}}</span>
  {{#if @engaged}}
    <NodeToolbar @label="Actions of {{@data.label}}">
      <Button @variant="outline" @size="xs" type="button" {{on "click" noop}}>Edit</Button>
      <Button @variant="outline" @size="xs" type="button" {{on "click" noop}}>Copy</Button>
    </NodeToolbar>
  {{/if}}
  <Handle @type="source" @position="right" />
</template>

const nodeTypes = { item: ItemNode }

const LABELS = ['Lead', 'Contact', 'Qualify', 'Demo', 'Offer', 'Contract', 'Invoice', 'Pay', 'Ship']

export default class ListenersDemo extends Component {
  @tracked nodes: Item[] = LABELS.map((label, i) => ({
    id: `n${i}`,
    type: 'item',
    position: { x: (i % 3) * 220, y: Math.floor(i / 3) * 110 },
    data: { label },
  }))
  @tracked edges: Edge[] = LABELS.slice(1).map((_, i) => ({
    id: `e${i}`,
    source: `n${i}`,
    target: `n${i + 1}`,
  }))
  @tracked listeners = 0
  @tracked engaged = 0
  @tracked handles = 0

  onNodesChange = (changes: NodeChange<Item>[]) => (this.nodes = updateNodes(this.nodes, changes))
  onConnect = (connection: Connection) => (this.edges = addEdge(connection, this.edges))

  measure = modifier((element: HTMLElement) => {
    const probe = new ListenerCount(() => this.#update(element, probe))
    probe.start()
    this.#update(element, probe)
    return () => probe.stop()
  })

  #update(element: HTMLElement, probe: ListenerCount) {
    this.listeners = probe.count(element, '.spline-node')
    this.engaged = element.querySelectorAll('.spline-node.engaged').length
    this.handles = element.querySelectorAll('.spline-node-toolbar').length
  }

  <template>
    <div class="ln-demo" data-test-demo="listeners" {{this.measure}}>
      <div class="ln-panel" role="status">
        <span><b data-test-ln-listeners>{{this.listeners}}</b>
          listeners on
          {{this.nodes.length}}
          nodes</span>
        <span><b>{{this.engaged}}</b> engaged</span>
        <span><b>{{this.handles}}</b> toolbars mounted</span>
      </div>
      <Flow
        @nodes={{this.nodes}}
        @edges={{this.edges}}
        @nodeTypes={{nodeTypes}}
        @onNodesChange={{this.onNodesChange}}
        @onConnect={{this.onConnect}}
        @fitView={{true}}
        @ariaLabel="Nodes with no listener"
      />
    </div>
  </template>
}
