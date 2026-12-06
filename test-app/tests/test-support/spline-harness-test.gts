// SplineHarness, the base of the Spline harnesses, in a real browser. The Vitest tests of
// @spline-ts/test-support run it on jsdom. This test runs the built package in Chrome.
import { module, test } from 'qunit'
import { setupRenderingTest } from 'ember-qunit'
import { render } from '@ember/test-helpers'
import { testId } from '@harnessed-ts/core'
import { ember } from '@harnessed-ts/ember'
import { SplineHarness } from '@spline-ts/test-support'

module('Test support | SplineHarness', function (hooks) {
  setupRenderingTest(hooks)

  test('reads the state and the text of a host', async function () {
    await render(
      <template>
        <div data-test-flow data-state="ready">12 nodes</div>
      </template>,
    )
    const flow = SplineHarness.at(ember(), testId('flow'))
    await flow.state.should.equal('ready')
    await flow.text.should.equal('12 nodes')
  })
})
