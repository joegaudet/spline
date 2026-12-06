// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import userEvent from '@testing-library/user-event'
import { dom as domEnv } from '@harnessed-ts/dom'
import '@harnessed-ts/should/register'
import {
  ChordHarness,
  GanttHarness,
  SankeyHarness,
  ScatterHarness,
  SunburstHarness,
  TreemapHarness,
} from '../src/index.ts'

const dom = () => domEnv({ user: userEvent.setup() })

const show = (html: string) => {
  document.body.innerHTML = html
}

const SANKEY = `
  <figure data-testid="spline-sankey" role="img" aria-label="Energy">
    <svg>
      <rect data-testid="spline-mark" data-kind="node" aria-label="A: 10" data-value="10" tabindex="0"></rect>
      <rect data-testid="spline-mark" data-kind="node" aria-label="B: 10" data-value="10" tabindex="-1"></rect>
      <path data-testid="spline-mark" data-kind="link" aria-label="A to B: 4" data-value="4"
        stroke-width="12.5" tabindex="-1"></path>
      <path data-testid="spline-mark" data-kind="link" aria-label="A to B: 6" data-value="6"
        stroke-width="18.75" tabindex="-1"></path>
    </svg>
  </figure>`

describe('the chart harnesses', () => {
  afterEach(() => show(''))

  it('SankeyHarness reads the label, the nodes, the links and the tab stops', async () => {
    show(SANKEY)
    const sankey = new SankeyHarness(dom())
    await sankey.label.should.equal('Energy')
    await sankey.role.should.equal('img')
    await sankey.nodeNames.should.deep.equal(['A: 10', 'B: 10'])
    await sankey.linkNames.should.deep.equal(['A to B: 4', 'A to B: 6'])
    await sankey.linkValues.should.deep.equal([4, 6])
    await sankey.linkWidths.should.deep.equal([12.5, 18.75])
    await sankey.linkWidthSpread.should.equal(1)
    await sankey.tabStops.should.equal(1)
    await sankey.activeName.should.equal('A: 10')
    expect(await sankey.markNames()).toHaveLength(4)
  })

  it('TreemapHarness, SunburstHarness and ChordHarness read their marks by kind', async () => {
    show(`
      <figure data-testid="spline-treemap" aria-label="Sales">
        <svg><rect data-testid="spline-mark" data-kind="cell" aria-label="Fruit / Apples: 40"
          width="20" height="10"></rect></svg>
      </figure>
      <figure data-testid="spline-sunburst" aria-label="Files">
        <svg><path data-testid="spline-mark" data-kind="arc" aria-label="src: 3"></path></svg>
      </figure>
      <figure data-testid="spline-chord" aria-label="Trade">
        <svg>
          <path data-testid="spline-mark" data-kind="group" aria-label="A: 30"></path>
          <path data-testid="spline-mark" data-kind="ribbon" aria-label="A to B: 1"></path>
        </svg>
      </figure>`)
    await new TreemapHarness(dom()).cellNames.should.deep.equal(['Fruit / Apples: 40'])
    await new TreemapHarness(dom()).cellAreas.should.deep.equal([200])
    await new SunburstHarness(dom()).arcNames.should.deep.equal(['src: 3'])
    await new ChordHarness(dom()).groupNames.should.deep.equal(['A: 30'])
    await new ChordHarness(dom()).ribbonNames.should.deep.equal(['A to B: 1'])
  })

  it('GanttHarness finds the dependencies whose ends touch the bars', async () => {
    show(`
      <figure data-testid="spline-gantt" aria-label="Plan">
        <svg>
          <rect data-testid="spline-mark" data-kind="task" data-id="a" aria-label="A"
            x="0" y="5" width="40" height="20"></rect>
          <rect data-testid="spline-mark" data-kind="task" data-id="b" aria-label="B"
            x="40" y="35" width="40" height="20"></rect>
          <path data-testid="spline-dependency" data-source="a" data-target="b"
            d="M40,15 L48,15 L48,45 L40,45"></path>
          <path data-testid="spline-dependency" data-source="b" data-target="a"
            d="M10,10 L20,20"></path>
        </svg>
      </figure>`)
    const gantt = new GanttHarness(dom())
    await gantt.taskNames.should.deep.equal(['A', 'B'])
    await gantt.dependencies.should.deep.equal(['a->b', 'b->a'])
    await gantt.connectedDependencies.should.deep.equal(['a->b'])
  })

  it('ScatterHarness reads the count, the renderer, the domains and the tooltip', async () => {
    show(`
      <div data-testid="spline-scatter" role="img" aria-label="Runs: 3 points" data-count="3"
        data-state="ready">
        <div data-testid="spline-plot" data-x-domain="0,10" data-y-domain="-5,5"
          data-viewport="10.00004,-5,2">
          <canvas data-testid="spline-plot-canvas" data-renderer="canvas2d"></canvas>
        </div>
        <svg>
          <g data-testid="spline-tick" data-axis="x" data-value="0" data-position="0"></g>
          <g data-testid="spline-tick" data-axis="x" data-value="5" data-position="100"></g>
          <g data-testid="spline-tick" data-axis="y" data-value="0" data-position="80"></g>
        </svg>
        <div data-testid="spline-tooltip">x: 1, y: 2</div>
      </div>`)
    const scatter = new ScatterHarness(dom())
    await scatter.label.should.equal('Runs: 3 points')
    await scatter.pointCount.should.equal(3)
    await scatter.renderer.should.equal('canvas2d')
    await scatter.xDomain.should.deep.equal([0, 10])
    await scatter.yDomain.should.deep.equal([-5, 5])
    await scatter.viewport.should.deep.equal({ x: 10, y: -5, zoom: 2 })
    await scatter.zoom.should.equal(2)
    await scatter.tickValues('x').should.deep.equal([0, 5])
    await scatter.tooltipText.should.equal('x: 1, y: 2')
    await scatter.valueToPlot('x', 2.5).should.equal(50)
  })

  it('ScatterHarness gives null for the tooltip when it does not show', async () => {
    show(`<div data-testid="spline-scatter"><div data-testid="spline-plot"></div></div>`)
    await new ScatterHarness(dom()).tooltipText.should.equal(null)
  })
})
