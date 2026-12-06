import Component from '@glimmer/component'
import { htmlSafe, type SafeString } from '@ember/template'
import { getBezierPath, type EdgeBase, type NodeBase } from '@spline-ts/core'
import { edgeView } from './edge-view.ts'
import type { FlowState } from '../flow-state.ts'

export interface FlowOverlaysSignature {
  Args: {
    flow: FlowState<NodeBase, EdgeBase>
    /** True: the overlays in pixels of the pane (the selection box). False: in flow units. */
    pane?: boolean
  }
}

/** Far enough to cross any view: the helper lines are this long in each direction. */
const FAR = 1e7
const NEAR = -1e7

/**
 * The overlays of a gesture: the connection line and the helper lines (in flow units, in the
 * viewport), and the selection box (in pixels of the pane). Each one reads its own tag, so a
 * frame of a gesture renders only its overlay.
 */
export default class FlowOverlays extends Component<FlowOverlaysSignature> {
  get connectionPath(): string | null {
    const line = this.args.flow.connection
    if (!line) return null
    const [path] = getBezierPath({
      sourceX: line.from.x,
      sourceY: line.from.y,
      sourcePosition: line.fromPosition,
      targetX: line.to.x,
      targetY: line.to.y,
      targetPosition: line.toPosition,
    })
    return path
  }

  get connectionState(): string {
    const valid = this.args.flow.connection?.valid
    return valid === true ? 'valid' : valid === false ? 'invalid' : 'open'
  }

  get helper() {
    const lines = this.args.flow.helperLines
    if (!lines) return null
    return {
      vertical: lines.vertical,
      horizontal: lines.horizontal,
      verticalText: lines.vertical === undefined ? '' : String(lines.vertical),
      horizontalText: lines.horizontal === undefined ? '' : String(lines.horizontal),
    }
  }

  /**
   * The two ends of each selected edge: a drag of one reconnects the edge. They are over the
   * nodes, so a press on an end does not start a connection from the handle under it.
   */
  get edgeEnds() {
    const flow = this.args.flow
    return flow.edgeIds().flatMap(id => {
      if (!flow.edge(id)?.selected) return []
      const view = edgeView(flow, id, undefined)
      return view ? [{ id, ...view }] : []
    })
  }

  get selectionStyle(): SafeString | null {
    const rect = this.args.flow.selectionRect
    if (!rect) return null
    return htmlSafe(
      `transform:translate(${rect.x}px,${rect.y}px);width:${rect.width}px;height:${rect.height}px`,
    )
  }

  <template>
    {{#if @pane}}
      {{#if this.selectionStyle}}
        <div
          class='spline-selection'
          style={{this.selectionStyle}}
          data-test-spline-selection
        ></div>
      {{/if}}
    {{else}}
      {{#if this.connectionPath}}
        <svg class='spline-connection' aria-hidden='true'>
          <path
            class='spline-connection-path {{this.connectionState}}'
            d={{this.connectionPath}}
            data-test-spline-connection-line
          />
        </svg>
      {{/if}}
      {{#if this.edgeEnds.length}}
        <svg class='spline-edge-ends' aria-hidden='true'>
          {{#each this.edgeEnds key='id' as |end|}}
            <circle
              class='spline-edge-end'
              cx={{end.sourceX}}
              cy={{end.sourceY}}
              r='5'
              data-spline-edge-end='source'
              data-edge-id={{end.id}}
            /><circle
              class='spline-edge-end'
              cx={{end.targetX}}
              cy={{end.targetY}}
              r='5'
              data-spline-edge-end='target'
              data-edge-id={{end.id}}
            />
          {{/each}}
        </svg>
      {{/if}}
      {{#if this.helper}}
        <svg
          class='spline-helper-lines'
          aria-hidden='true'
          data-vertical={{this.helper.verticalText}}
          data-horizontal={{this.helper.horizontalText}}
          data-test-spline-helper-lines
        >
          {{#if this.helper.verticalText}}
            <line x1={{this.helper.vertical}} x2={{this.helper.vertical}} y1={{NEAR}} y2={{FAR}} />
          {{/if}}
          {{#if this.helper.horizontalText}}
            <line
              y1={{this.helper.horizontal}}
              y2={{this.helper.horizontal}}
              x1={{NEAR}}
              x2={{FAR}}
            />
          {{/if}}
        </svg>
      {{/if}}
    {{/if}}
  </template>
}
