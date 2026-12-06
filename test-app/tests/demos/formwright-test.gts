// WI-23: the node forms demo. A form in a node changes the data of its node, and the edges carry
// the value to the calc nodes.
import { module, test } from 'qunit'
import { setupRenderingTest } from 'ember-qunit'
import { render } from '@ember/test-helpers'
import { ember } from '@harnessed-ts/ember'
import { DemoHarness, ElementProbe } from '@spline-ts/test-support'
import FormwrightDemo from 'test-app/demos/formwright/demo'
import DemoStage from 'test-app/stories/demos/stage'
import { auditLightAndDark } from './audit.ts'

module('Demos | Formwright node forms', function (hooks) {
  setupRenderingTest(hooks)

  test('an edit of the quantity updates the subtotal and the total, and undo puts it back', async function () {
    await render(
      <template>
        <DemoStage><FormwrightDemo /></DemoStage>
      </template>,
    )
    const flow = new DemoHarness(ember()).flow
    await flow.state.should.equal('ready')
    const total = await flow.nodeWithId('total')
    await total.text.should.contain('$33.75')
    await flow.focusNode('quantity')
    const quantity = await flow.nodeWithId('quantity')
    await quantity.fieldValue('Quantity').should.equal('3')
    await quantity.fillField('Quantity', '4')
    await (await flow.nodeWithId('subtotal')).text.should.contain('$50.00')
    await total.text.should.contain('$45.00')
    await flow.focusNode('discount')
    await (await flow.nodeWithId('discount')).selectField('Discount', '20')
    await total.text.should.contain('$40.00')
    await flow.focusNode('total')
    await flow.press('z', { ctrlKey: true })
    await total.text.should.contain('$45.00')
    await auditLightAndDark()
  })

  test('a static node has no listener: the form mounts only on an engaged node', async function () {
    const probe = new ElementProbe().install()
    try {
      await render(
        <template>
          <DemoStage><FormwrightDemo /></DemoStage>
        </template>,
      )
      const flow = new DemoHarness(ember()).flow
      await flow.state.should.equal('ready')
      await flow.nodeListeners(probe).should.equal(0)
      await (await flow.nodeWithId('price')).hover()
      await (await flow.nodeWithId('price')).fieldValue('Unit price').should.equal('12.5')
      await flow.nodeListeners(probe).should.be.above(0)
    } finally {
      probe.uninstall()
    }
    await auditLightAndDark()
  })

  test('a drag in a field does not move the node', async function () {
    await render(
      <template>
        <DemoStage><FormwrightDemo /></DemoStage>
      </template>,
    )
    const flow = new DemoHarness(ember()).flow
    await flow.focusNode('quantity')
    const quantity = await flow.nodeWithId('quantity')
    const before = await quantity.position()
    await quantity.fillField('Quantity', '5')
    await quantity.dragBy(40, 40)
    await quantity.position.should.deep.equal(before)
    await auditLightAndDark()
  })
})
