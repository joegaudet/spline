// The samples of the installation page. Each region is a code block of a page (samples-test).
import { module, test } from 'qunit'
import { setupRenderingTest } from 'ember-qunit'
import { render } from '@ember/test-helpers'
import { testId } from '@harnessed-ts/core'
import { ember } from '@harnessed-ts/ember'
import { SplineHarness } from '@spline-ts/test-support'

module('Examples | harness', function (hooks) {
  setupRenderingTest(hooks)

  test('a harness reads a component', async function () {
    await render(
      <template>
        <div data-test-flow data-state='ready'></div>
      </template>,
    )
    // #region read-flow
    const flow = SplineHarness.at(ember(), testId('flow'))
    await flow.state.should.equal('ready')
    // #endregion
  })
})
