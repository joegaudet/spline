import type { TOC } from '@ember/component/template-only'

export interface BaseEdgeSignature {
  Element: Element
  Args: {
    /** The SVG path data. */
    path: string
  }
}

/** The path of an edge. A custom edge component computes its path and renders this. */
const BaseEdge: TOC<BaseEdgeSignature> = <template>
  <path
    class='spline-edge-path'
    d={{@path}}
    fill='none'
    data-test-spline-edge-path
    ...attributes
  /><path class='spline-edge-interaction' d={{@path}} />
</template>

export default BaseEdge
