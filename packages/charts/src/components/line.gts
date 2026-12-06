import type { TOC } from '@ember/component/template-only'
import PlotChart, { type PlotChartArgs } from '../-private/plot-chart.gts'

export interface LineSignature {
  Element: HTMLDivElement
  Args: PlotChartArgs & {
    /** The width of the line, in CSS pixels. Default 1.5. */
    lineWidth?: number
  }
}

/**
 * A line chart of 100,000 points or more: `@x` and `@y` are typed arrays, and the line joins
 * the points in their order. A value that is not finite leaves a gap. The line draws on the
 * WebGL layer (a 2D canvas when the browser has no WebGL2), with the pan, the zoom and the
 * tooltip of `Scatter`.
 */
const Line: TOC<LineSignature> = <template>
  <PlotChart
    @mode='line'
    @x={{@x}}
    @y={{@y}}
    @label={{@label}}
    @height={{@height}}
    @xDomain={{@xDomain}}
    @yDomain={{@yDomain}}
    @color={{@color}}
    @xLabel={{@xLabel}}
    @yLabel={{@yLabel}}
    @format={{@format}}
    @lineWidth={{@lineWidth}}
    data-test-spline-line
    ...attributes
  />
</template>

export default Line
