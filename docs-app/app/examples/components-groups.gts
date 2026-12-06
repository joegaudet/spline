import Component from '@glimmer/component'
import { tracked } from '@glimmer/tracking'
import { Flow, type Edge, type Node } from '@spline-ts/ember'
import { updateNodes, type NodeChange } from '@spline-ts/core'

const VIEWPORT = { x: 24, y: 24, zoom: 1 }

export default class GroupsExample extends Component {
  // #region group-nodes
  @tracked nodes: Node[] = [
    { id: 'in', type: 'input', position: { x: 0, y: 100 }, data: { label: 'Request' } },
    {
      id: 'checks',
      type: 'group',
      position: { x: 200, y: 0 },
      data: { label: 'Checks' },
      width: 220,
      height: 240,
    },
    {
      id: 'auth',
      parentId: 'checks',
      extent: 'parent',
      position: { x: 40, y: 50 },
      data: { label: 'Auth' },
    },
    {
      id: 'quota',
      parentId: 'checks',
      extent: 'parent',
      position: { x: 40, y: 150 },
      data: { label: 'Quota' },
    },
  ]
  // #endregion

  edges: Edge[] = [
    { id: 'in-auth', source: 'in', target: 'auth' },
    { id: 'auth-quota', source: 'auth', target: 'quota' },
  ]

  onNodesChange = (changes: NodeChange<Node>[]) => {
    this.nodes = updateNodes(this.nodes, changes)
  }

  <template>
    <div class='example-flow'>
      <Flow
        @nodes={{this.nodes}}
        @edges={{this.edges}}
        @onNodesChange={{this.onNodesChange}}
        @defaultViewport={{VIEWPORT}}
        @ariaLabel='Groups'
      />
    </div>
  </template>
}
