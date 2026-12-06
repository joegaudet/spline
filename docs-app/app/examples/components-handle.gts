import Component from '@glimmer/component'
import { tracked } from '@glimmer/tracking'
import type { TOC } from '@ember/component/template-only'
import { Flow, Handle, type Edge, type Node, type NodeProps } from '@spline-ts/ember'
import { addEdge, type Connection } from '@spline-ts/core'

type MergeNode = Node<{ label: string }>

const BOX =
  'box-sizing: border-box; display: grid; place-items: center; width: 100%; height: 100%; border: 1px solid #1a192b; border-radius: 4px; background: #fff; color: #1a192b'

// #region two-targets
const MergeNodeComponent: TOC<{ Args: NodeProps<MergeNode> }> = <template>
  <Handle @type='target' @position='left' @id='first' style='top: 30%' />
  <Handle @type='target' @position='left' @id='second' style='top: 70%' />
  <div style={{BOX}}>{{@data.label}}</div>
  <Handle @type='source' @position='right' />
</template>
// #endregion

const nodeTypes = { merge: MergeNodeComponent }
const VIEWPORT = { x: 32, y: 40, zoom: 1 }

export default class HandleExample extends Component {
  nodes: MergeNode[] = [
    { id: 'x', type: 'input', position: { x: 0, y: 0 }, data: { label: 'X' } },
    { id: 'y', type: 'input', position: { x: 0, y: 140 }, data: { label: 'Y' } },
    {
      id: 'merge',
      type: 'merge',
      position: { x: 240, y: 60 },
      data: { label: 'Merge' },
      width: 120,
      height: 60,
    },
  ]

  @tracked edges: Edge[] = [{ id: 'x-merge', source: 'x', target: 'merge', targetHandle: 'first' }]

  onConnect = (connection: Connection) => {
    this.edges = addEdge(connection, this.edges)
  }

  get handles(): string {
    return this.edges.map(edge => `${edge.source} → ${edge.targetHandle ?? '(none)'}`).join(', ')
  }

  <template>
    <div class='example-flow'>
      <Flow
        @nodes={{this.nodes}}
        @edges={{this.edges}}
        @nodeTypes={{nodeTypes}}
        @onConnect={{this.onConnect}}
        @defaultViewport={{VIEWPORT}}
        @ariaLabel='Handles'
      />
    </div>
    <output data-test-handles>Target handles: {{this.handles}}</output>
  </template>
}
