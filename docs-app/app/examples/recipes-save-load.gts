import Component from '@glimmer/component'
import { tracked } from '@glimmer/tracking'
import { on } from '@ember/modifier'
import { fn } from '@ember/helper'
import { Button, Textarea } from '@ember-joinery/ember'
import { Flow, type Edge, type FlowApi, type Node } from '@spline-ts/ember'
import { updateEdges, updateNodes, type EdgeChange, type NodeChange } from '@spline-ts/core'

const VIEWPORT = { x: 24, y: 24, zoom: 1 }

export default class SaveLoad extends Component {
  @tracked nodes: Node[] = [
    { id: 'draft', type: 'input', position: { x: 0, y: 0 }, data: { label: 'Draft' } },
    { id: 'review', position: { x: 0, y: 100 }, data: { label: 'Review' } },
    { id: 'publish', type: 'output', position: { x: 0, y: 200 }, data: { label: 'Publish' } },
  ]
  @tracked edges: Edge[] = [
    { id: 'draft-review', source: 'draft', target: 'review' },
    { id: 'review-publish', source: 'review', target: 'publish' },
  ]
  @tracked json = ''
  @tracked error = ''

  onNodesChange = (changes: NodeChange<Node>[]) => {
    this.nodes = updateNodes(this.nodes, changes)
  }

  onEdgesChange = (changes: EdgeChange<Edge>[]) => {
    this.edges = updateEdges(this.edges, changes)
  }

  // #region save-load
  save = (flow: FlowApi) => {
    const { nodes, edges, viewport } = flow.toObject()
    // Keep only what the app needs: not the measured sizes or the selection.
    const plain = nodes.map(({ id, type, position, data }) => ({ id, type, position, data }))
    this.json = JSON.stringify({ nodes: plain, edges, viewport }, null, 2)
  }

  load = (flow: FlowApi) => {
    try {
      const saved = JSON.parse(this.json) as { nodes: Node[]; edges: Edge[] }
      flow.recordHistory()
      this.nodes = saved.nodes
      this.edges = saved.edges
      this.error = ''
    } catch (error) {
      this.error = `The JSON is not valid: ${(error as Error).message}`
    }
  }
  // #endregion

  edit = (value: string) => {
    this.json = value
  }

  <template>
    <div class='example-flow'>
      <Flow
        @nodes={{this.nodes}}
        @edges={{this.edges}}
        @onNodesChange={{this.onNodesChange}}
        @onEdgesChange={{this.onEdgesChange}}
        @defaultViewport={{VIEWPORT}}
        @ariaLabel='Publishing'
        as |flow|
      >
        <div class='spline-panel spline-panel-top-right example-toolbar'>
          <Button
            @variant='outline'
            @size='sm'
            type='button'
            {{on 'click' (fn this.save flow)}}
          >Save</Button>
          <Button
            @variant='outline'
            @size='sm'
            type='button'
            {{on 'click' (fn this.load flow)}}
          >Load</Button>
        </div>
      </Flow>
    </div>
    <label class='example-json'>
      <span>Saved JSON (edit it, then click Load)</span>
      <Textarea rows='6' @value={{this.json}} @onValueChange={{this.edit}} />
    </label>
    {{#if this.error}}<p class='example-log'>{{this.error}}</p>{{/if}}
  </template>
}
