import Component from '@glimmer/component'
import { tracked } from '@glimmer/tracking'
import { on } from '@ember/modifier'
import { fn } from '@ember/helper'
import type { TOC } from '@ember/component/template-only'
import { Button } from '@ember-joinery/ember'
import { Flow, Handle, NodeToolbar, type Node, type NodeProps } from '@spline-ts/ember'
import { updateNodes, type NodeChange } from '@spline-ts/core'

type StepNode = Node<{ label: string; runs: number; run: (id: string) => void }, 'step'>

const LABEL = 'padding: 4px 8px; border: 1px solid #1a192b; background: #fff; color: #1a192b'

// #region engaged-node
const StepNodeComponent: TOC<{ Args: NodeProps<StepNode> }> = <template>
  <Handle @type='target' @position='left' />
  <span style={{LABEL}}>{{@data.label}} ({{@data.runs}})</span>
  {{#if @engaged}}
    <NodeToolbar @label='Actions of {{@data.label}}'>
      <Button
        @variant='outline'
        @size='sm'
        type='button'
        {{on 'click' (fn @data.run @id)}}
      >Run</Button>
    </NodeToolbar>
  {{/if}}
  <Handle @type='source' @position='right' />
</template>
// #endregion

const nodeTypes = { step: StepNodeComponent }
const VIEWPORT = { x: 32, y: 80, zoom: 1 }

export default class StaticNodes extends Component {
  run = (id: string) => {
    this.nodes = this.nodes.map(node =>
      node.id === id ? { ...node, data: { ...node.data, runs: node.data.runs + 1 } } : node,
    )
  }

  @tracked nodes: StepNode[] = ['Fetch', 'Parse', 'Store'].map((label, i) => ({
    id: label.toLowerCase(),
    type: 'step',
    position: { x: i * 180, y: 0 },
    data: { label, runs: 0, run: this.run },
  }))

  edges = [
    { id: 'fetch-parse', source: 'fetch', target: 'parse' },
    { id: 'parse-store', source: 'parse', target: 'store' },
  ]

  onNodesChange = (changes: NodeChange<StepNode>[]) => {
    this.nodes = updateNodes(this.nodes, changes)
  }

  <template>
    <div class='example-flow'>
      <Flow
        @nodes={{this.nodes}}
        @edges={{this.edges}}
        @nodeTypes={{nodeTypes}}
        @onNodesChange={{this.onNodesChange}}
        @defaultViewport={{VIEWPORT}}
        @ariaLabel='Static nodes'
      />
    </div>
  </template>
}
