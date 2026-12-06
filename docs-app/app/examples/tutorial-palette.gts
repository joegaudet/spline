import Component from '@glimmer/component'
import { tracked } from '@glimmer/tracking'
import { Flow, Palette, type Edge, type PaletteItem } from '@spline-ts/ember'
import { addEdge, updateEdges, updateNodes } from '@spline-ts/core'
import type { Connection, EdgeChange, NodeChange, XYPosition } from '@spline-ts/core'
import {
  KINDS,
  firstEdges,
  firstNodes,
  isTypedConnection,
  type StepNode,
} from './workflow/kinds.ts'
import { nodeTypes } from './workflow/node.gts'

const VIEWPORT = { x: 150, y: 24, zoom: 0.75 }

// #region palette
const items: PaletteItem[] = Object.entries(KINDS).map(([type, kind]) => ({
  type,
  label: kind.label,
}))

const createNode = (item: PaletteItem, position: XYPosition, id: string): StepNode => ({
  id,
  type: item.type,
  position,
  data: { label: item.label },
})
// #endregion

/** Step 3: a palette adds steps. */
export default class TutorialPalette extends Component {
  @tracked nodes: StepNode[] = firstNodes()
  @tracked edges: Edge[] = firstEdges()

  onNodesChange = (changes: NodeChange<StepNode>[]) => {
    this.nodes = updateNodes(this.nodes, changes)
  }

  onEdgesChange = (changes: EdgeChange<Edge>[]) => {
    this.edges = updateEdges(this.edges, changes)
  }

  isValidConnection = (connection: Connection) => isTypedConnection(this.nodes, connection)

  onConnect = (connection: Connection) => {
    this.edges = addEdge(connection, this.edges)
  }

  <template>
    <div class='example-flow'>
      <Flow
        @nodes={{this.nodes}}
        @edges={{this.edges}}
        @nodeTypes={{nodeTypes}}
        @onNodesChange={{this.onNodesChange}}
        @onEdgesChange={{this.onEdgesChange}}
        @onConnect={{this.onConnect}}
        @isValidConnection={{this.isValidConnection}}
        @defaultViewport={{VIEWPORT}}
        @ariaLabel='Workflow'
        as |flow|
      >
        <Palette @flow={{flow}} @items={{items}} @createNode={{createNode}} @label='Steps' />
      </Flow>
    </div>
  </template>
}
