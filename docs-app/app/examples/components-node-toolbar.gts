import Component from '@glimmer/component'
import { tracked } from '@glimmer/tracking'
import { on } from '@ember/modifier'
import { fn } from '@ember/helper'
import type { TOC } from '@ember/component/template-only'
import { Button } from '@ember-joinery/ember'
import { Flow, Handle, NodeToolbar, type Node, type NodeProps } from '@spline-ts/ember'
import { updateNodes, type NodeChange } from '@spline-ts/core'

type Status = 'draft' | 'approved' | 'rejected'
type ReviewNode = Node<
  { label: string; status: Status; setStatus: (id: string, status: Status) => void },
  'review'
>

const LABEL = 'padding: 6px 10px; border: 1px solid #1a192b; background: #fff; color: #1a192b'

// #region toolbar
const ReviewNodeComponent: TOC<{ Args: NodeProps<ReviewNode> }> = <template>
  <Handle @type='target' @position='left' />
  <div style={{LABEL}}>{{@data.label}}: {{@data.status}}</div>
  {{#if @engaged}}
    <NodeToolbar @position='top' @label='Review {{@data.label}}'>
      <Button
        @variant='outline'
        @size='sm'
        type='button'
        {{on 'click' (fn @data.setStatus @id 'approved')}}
      >Approve</Button>
      <Button
        @variant='outline'
        @size='sm'
        type='button'
        {{on 'click' (fn @data.setStatus @id 'rejected')}}
      >Reject</Button>
    </NodeToolbar>
  {{/if}}
  <Handle @type='source' @position='right' />
</template>
// #endregion

const nodeTypes = { review: ReviewNodeComponent }
const VIEWPORT = { x: 40, y: 90, zoom: 1 }

export default class NodeToolbarExample extends Component {
  setStatus = (id: string, status: Status) => {
    this.nodes = this.nodes.map(node =>
      node.id === id ? { ...node, data: { ...node.data, status } } : node,
    )
  }

  @tracked nodes: ReviewNode[] = ['Design', 'Budget'].map((label, i) => ({
    id: label.toLowerCase(),
    type: 'review',
    position: { x: i * 240, y: 0 },
    data: { label, status: 'draft', setStatus: this.setStatus },
  }))

  onNodesChange = (changes: NodeChange<ReviewNode>[]) => {
    this.nodes = updateNodes(this.nodes, changes)
  }

  <template>
    <div class='example-flow'>
      <Flow
        @nodes={{this.nodes}}
        @nodeTypes={{nodeTypes}}
        @onNodesChange={{this.onNodesChange}}
        @defaultViewport={{VIEWPORT}}
        @ariaLabel='Node toolbar'
      />
    </div>
  </template>
}
