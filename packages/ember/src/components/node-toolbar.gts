import type { TOC } from '@ember/component/template-only'

export interface NodeToolbarSignature {
  Element: HTMLDivElement
  Args: {
    /** The side of the node: `top` (default), `right`, `bottom` or `left`. */
    position?: 'top' | 'right' | 'bottom' | 'left'
    /** The accessible name of the toolbar. */
    label?: string
  }
  Blocks: { default: [] }
}

/**
 * A toolbar on a side of a node (WI-10). Mount it in a node component only when `@engaged` is
 * true: its buttons can have their own listeners, because only the engaged node has them. A
 * press in the toolbar does not start a drag (`nodrag`).
 */
const NodeToolbar: TOC<NodeToolbarSignature> = <template>
  <div
    class='spline-node-toolbar nodrag spline-node-toolbar-{{if @position @position "top"}}'
    role='toolbar'
    aria-label={{@label}}
    data-test-spline-node-toolbar
    ...attributes
  >{{yield}}</div>
</template>

export default NodeToolbar
