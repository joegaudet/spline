import Component from '@glimmer/component'
import { tracked } from '@glimmer/tracking'
import type { TOC } from '@ember/component/template-only'
import { Flow, Handle, NodeResizer, type Node, type NodeProps } from '@spline-ts/ember'
import { updateNodes, type NodeChange } from '@spline-ts/core'

type NoteNode = Node<{ label: string }, 'note'>

const NOTE_STYLE =
  'box-sizing: border-box; width: 100%; height: 100%; padding: 8px; border: 1px solid #1a192b; border-radius: 6px; background: #fff; color: #1a192b'

// #region resizer
const NoteNodeComponent: TOC<{ Args: NodeProps<NoteNode> }> = <template>
  <Handle @type='target' @position='left' />
  <div class='note' style={{NOTE_STYLE}}>{{@data.label}}</div>
  {{#if @engaged}}
    <NodeResizer @minWidth={{80}} @minHeight={{40}} @maxWidth={{320}} />
  {{/if}}
  <Handle @type='source' @position='right' />
</template>
// #endregion

const nodeTypes = { note: NoteNodeComponent }
const VIEWPORT = { x: 40, y: 40, zoom: 1 }

export default class NodeResizerExample extends Component {
  @tracked nodes: NoteNode[] = [
    {
      id: 'note',
      type: 'note',
      position: { x: 40, y: 40 },
      data: { label: 'Select me, then drag a corner' },
      width: 200,
      height: 80,
    },
  ]

  onNodesChange = (changes: NodeChange<NoteNode>[]) => {
    this.nodes = updateNodes(this.nodes, changes)
  }

  get size(): string {
    const [note] = this.nodes
    return `${note?.width} × ${note?.height}`
  }

  <template>
    <div class='example-flow'>
      <Flow
        @nodes={{this.nodes}}
        @nodeTypes={{nodeTypes}}
        @onNodesChange={{this.onNodesChange}}
        @defaultViewport={{VIEWPORT}}
        @ariaLabel='Node resizer'
      />
    </div>
    <output data-test-size>Size: {{this.size}}</output>
  </template>
}
