import type { TOC } from '@ember/component/template-only'
import PlotChart, { type PlotChartArgs } from '../-private/plot-chart.gts'

export interface ScatterSignature {
  Element: HTMLDivElement
  Args: PlotChartArgs & {
    /** The diameter of a point, in CSS pixels. Default 3. */
    pointSize?: number
  }
}

/**
 * A scatter chart of 100,000 points or more: `@x` and `@y` are typed arrays. The points draw
 * on the WebGL layer (a 2D canvas when the browser has no WebGL2). Drag or use one finger to
 * pan, and use the wheel or two fingers to zoom. The tooltip shows the nearest point.
 */
const Scatter: TOC<ScatterSignature> = <template>
  <PlotChart
    @mode='scatter'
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
    @pointSize={{@pointSize}}
    data-test-spline-scatter
    ...attributes
  />
</template>

export default Scatter
