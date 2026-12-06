// FR-12 of the plan (WI-16): a line chart of 100,000 points on the WebGL layer.
import { module, test } from 'qunit'
import { setupRenderingTest } from 'ember-qunit'
import { render } from '@ember/test-helpers'
import { ember } from '@harnessed-ts/ember'
import { Line } from '@spline-ts/charts'
import { isWebGL2Supported } from '@spline-ts/webgl'
import { LineHarness } from '@spline-ts/test-support'
import Surface from './surface.gts'
import { auditLightAndDark } from './audit.ts'

const COUNT = 100_000

/** A slow wave: y = 50 + 40 sin(x / 5000), for x from 0 to 99,999. */
function wave() {
  const x = new Float64Array(COUNT)
  const y = new Float64Array(COUNT)
  for (let i = 0; i < COUNT; i++) {
    x[i] = i
    y[i] = 50 + 40 * Math.sin(i / 5000)
  }
  return { x, y }
}

const X_DOMAIN: [number, number] = [0, COUNT - 1]
const Y_DOMAIN: [number, number] = [0, 100]

module('Charts | Line', function (hooks) {
  setupRenderingTest(hooks)

  test('draws 100,000 points as a line, with the nearest point in the tooltip', async function () {
    const { x, y } = wave()
    await render(
      <template>
        <Surface>
          <h2>Signal</h2>
          <div style="width: 600px">
            <Line
              @x={{x}}
              @y={{y}}
              @label="Signal"
              @xLabel="time"
              @yLabel="level"
              @xDomain={{X_DOMAIN}}
              @yDomain={{Y_DOMAIN}}
            />
          </div>
        </Surface>
      </template>,
    )
    const line = new LineHarness(ember())
    await line.role.should.equal('img')
    await line.label.should.equal('Signal: 100,000 points')
    await line.state.should.equal('ready')
    await line.renderer.should.equal(isWebGL2Supported() ? 'webgl2' : 'canvas2d')
    // x = 0 is the start of the line, at y = 50.
    await line.tooltipAt(0, 50).should.equal('time: 0, level: 50')
    await line.tickValues('y').should.deep.equal([0, 20, 40, 60, 80, 100])
    await auditLightAndDark()
  })

  test('zooms with the wheel, and the axis shows the values in view', async function () {
    const { x, y } = wave()
    await render(
      <template>
        <Surface>
          <h2>Signal</h2>
          <div style="width: 600px">
            <Line
              @x={{x}}
              @y={{y}}
              @label="Signal"
              @xDomain={{X_DOMAIN}}
              @yDomain={{Y_DOMAIN}}
              @height={{320}}
            />
          </div>
        </Surface>
      </template>,
    )
    const line = new LineHarness(ember())
    await line.state.should.equal('ready')
    await line.wheel({ x: 0, y: 142 }, -500 * Math.log(10))
    await line.zoom.should.equal(10)
    await line.xDomain.should.deep.equal([0, 9999.9])
    await auditLightAndDark()
  })
})
