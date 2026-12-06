// The edge of a transition: a bezier curve (a loop for a transition to its own state, and lines
// at right angles for a transition back against the layout), an arrowhead at the target, and the
// label of the event and the guard.
import type { TOC } from '@ember/component/template-only'
import BaseEdge from '../components/edges/base-edge.gts'
import type { EdgeProps } from '../types.ts'
import type { StatechartEdge } from './convert.ts'
import { transitionGeometry } from './geometry.ts'

const isSelf = (source: string, target: string): boolean => source === target

const spansOf = (data: StatechartEdge['data']) => ({
  source: data?.sourceSpan,
  target: data?.targetSpan,
})

/** The `statechart-transition` edge. */
const TransitionEdge: TOC<{ Element: Element; Args: EdgeProps<StatechartEdge> }> = <template>
  {{#let
    (transitionGeometry
      @sourceX
      @sourceY
      @sourcePosition
      @targetX
      @targetY
      @targetPosition
      (isSelf @source @target)
      (spansOf @data)
    )
    as |g|
  }}<BaseEdge @path={{g.path}} ...attributes /><polygon
      class='spline-sc-arrow'
      points={{g.arrow}}
    />{{#if @data.label}}<text
        class='spline-sc-edge-label'
        x={{g.labelX}}
        y={{g.labelY}}
        text-anchor='middle'
        dominant-baseline='central'
      >{{@data.label}}</text>{{/if}}{{/let}}
</template>

export default TransitionEdge
