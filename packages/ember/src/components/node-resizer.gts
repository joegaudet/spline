import type { TOC } from '@ember/component/template-only'

export interface NodeResizerSignature {
  Element: HTMLDivElement
  Args: {
    /** The smallest width, in flow units. Default 10. */
    minWidth?: number
    /** The smallest height, in flow units. Default 10. */
    minHeight?: number
    /** The largest width, in flow units. */
    maxWidth?: number
    /** The largest height, in flow units. */
    maxHeight?: number
  }
}

/**
 * The resize controls of a node (WI-10): four corners and four sides. Mount it in a node
 * component only when `@engaged` is true. It has no listener: the pane controller finds a
 * control from the event target (`data-spline-resize`), moves the node element in each frame, and
 * commits the new size at the end.
 */
const NodeResizer: TOC<NodeResizerSignature> = <template>
  <div
    class='spline-resizer nodrag-pan'
    data-min-width={{@minWidth}}
    data-min-height={{@minHeight}}
    data-max-width={{@maxWidth}}
    data-max-height={{@maxHeight}}
    data-test-spline-resizer
    ...attributes
  >
    {{#each CONTROLS as |control|}}
      <div
        class='spline-resize-control {{control}}'
        data-spline-resize={{control}}
        data-control={{control}}
        data-test-spline-resize-control
      ></div>
    {{/each}}
  </div>
</template>

const CONTROLS = [
  'top-left',
  'top',
  'top-right',
  'right',
  'bottom-right',
  'bottom',
  'bottom-left',
  'left',
] as const

export default NodeResizer
