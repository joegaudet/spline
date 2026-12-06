// ElementProbe in a real browser: it sees the listener of `{{on}}` and the modifier in the Ember
// render tree. So a count of 0 in the tests of FR-2 means that there is none.
import { module, test } from 'qunit'
import { setupRenderingTest } from 'ember-qunit'
import { render } from '@ember/test-helpers'
import { captureRenderTree } from '@ember/debug'
import { on } from '@ember/modifier'
import { ember } from '@harnessed-ts/ember'
import { ElementProbe, FlowHarness } from '@spline-ts/test-support'

const noop = () => {}

module('Test support | ElementProbe', function (hooks) {
  setupRenderingTest(hooks)

  const probe = new ElementProbe()
  hooks.beforeEach(() => {
    probe.install()
  })
  hooks.afterEach(() => {
    probe.uninstall()
  })

  test('counts the listener and the modifier of {{on}} in a node element', async function () {
    await render(
      <template>
        <div data-test-spline-flow>
          <div data-test-spline-node>
            <button type="button" {{on "click" noop}}>Go</button>
          </div>
          <button type="button" {{on "click" noop}}>Not in a node</button>
        </div>
      </template>,
    )
    const flow = new FlowHarness(ember())
    await flow.nodeListeners(probe).should.equal(1)
    await flow.nodeModifiers(probe, captureRenderTree(this.owner)).should.equal(1)
  })
})
