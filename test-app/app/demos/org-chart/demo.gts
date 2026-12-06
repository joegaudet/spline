// An org chart: a tree layout (d3-hierarchy through @spline-ts/layout), and a button on each
// manager that hides or shows the people under them. Each change lays the tree out again, and
// the nodes move there in an animation.
import Component from '@glimmer/component'
import { tracked } from '@glimmer/tracking'
import { Flow, type Edge, type FlowApi } from '@spline-ts/ember'
import { updateNodes, type NodeChange } from '@spline-ts/core'
import PersonNode from './person-node.gts'
import { descendants, people, type Person } from './people.ts'
import './org-chart.css'

const nodeTypes = { person: PersonNode }

export interface OrgChartSignature {
  Args: {
    /** `DOWN` (default) or `RIGHT`. */
    direction?: 'DOWN' | 'RIGHT'
  }
}

export default class OrgChartDemo extends Component<OrgChartSignature> {
  @tracked nodes: Person[]
  @tracked edges: Edge[]
  /** False until the first layout: the flow shows then, with each person in place. */
  @tracked laidOut = false
  #flow: FlowApi<Person> | null = null

  constructor(owner: unknown, args: OrgChartSignature['Args']) {
    super(owner as never, args)
    const start = people()
    this.nodes = start.nodes
    this.edges = start.edges
    void this.#firstLayout()
  }

  async #compute(nodes: readonly Person[], edges: readonly Edge[]) {
    const [{ layout }, { tree }] = await Promise.all([
      import('@spline-ts/layout'),
      import('@spline-ts/layout/tree'),
    ])
    return layout(nodes, edges, {
      engine: tree,
      direction: this.args.direction ?? 'DOWN',
      spacing: { node: 24, layer: 70 },
    })
  }

  async #firstLayout() {
    const { positions } = await this.#compute(this.nodes, this.edges)
    this.nodes = this.nodes.map(node => {
      const position = positions.get(node.id)
      return position ? { ...node, position } : node
    })
    this.laidOut = true
  }

  onNodesChange = (changes: NodeChange<Person>[]) => (this.nodes = updateNodes(this.nodes, changes))

  keep = (flow: FlowApi<Person>) => {
    this.#flow = flow
  }

  async relayout(duration = 350) {
    const flow = this.#flow
    if (!flow) return
    const shown = this.nodes.filter(node => !node.hidden)
    const edges = this.edges.filter(edge => !edge.hidden)
    const result = await this.#compute(shown, edges)
    await flow.applyLayout(result, { duration })
    await flow.fitView({ duration })
  }

  onAction = (action: string, id: string | null) => {
    if (action !== 'toggle-reports' || !id) return
    const person = this.nodes.find(node => node.id === id)
    if (!person) return
    const collapsed = !person.data.collapsed
    const under = descendants(this.edges, id)
    this.nodes = this.nodes.map(node => {
      if (node.id === id) return { ...node, data: { ...node.data, collapsed } }
      if (!under.has(node.id)) return node
      // Showing a manager shows the people under them, but not under a collapsed manager.
      return { ...node, hidden: collapsed, data: { ...node.data, collapsed: false } }
    })
    this.edges = this.edges.map(edge =>
      under.has(edge.target) ? { ...edge, hidden: collapsed } : edge,
    )
    void this.relayout()
  }

  <template>
    <div class="oc-demo" data-test-demo="org-chart">
      {{#if this.laidOut}}
      <Flow
        @nodes={{this.nodes}}
        @edges={{this.edges}}
        @nodeTypes={{nodeTypes}}
        @onNodesChange={{this.onNodesChange}}
        @onAction={{this.onAction}}
        @nodesConnectable={{false}}
        @fitView={{true}}
        @ariaLabel="Org chart"
        as |flow|
      >
        {{this.keep flow}}
        <flow.Controls />
      </Flow>
      {{/if}}
    </div>
  </template>
}
