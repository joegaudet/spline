import { module, test } from 'qunit'
import { setupRenderingTest } from 'docs-app/tests/helpers'
import { render } from '@ember/test-helpers'
import { role } from '@harnessed-ts/core'
import { ember } from '@harnessed-ts/ember'
import { FlowHarness, SplineHarness } from '@spline-ts/test-support'
import { a11yAuditChecked } from 'docs-app/tests/helpers/a11y-audit-checked'
import SaveLoad from 'docs-app/examples/recipes-save-load'

const button = (name: string) => SplineHarness.at(ember(), role('button', { name }))

module('Example | recipes-save-load', function (hooks) {
  setupRenderingTest(hooks)

  test('Save writes the JSON, and Load reads the JSON after an edit', async function () {
    await render(<template><SaveLoad /></template>)
    const flow = new FlowHarness(ember())
    const json = SplineHarness.at(ember(), role('textbox'))
    await flow.state.should.equal('ready')
    await button('Save').self.click()
    const edited = (await json.self.inputValue()).replace('"label": "Review"', '"label": "Edit"')
    await json.self.fill(edited)
    await button('Load').self.click()
    await flow.nodeTexts.should.deep.equal(['Draft', 'Edit', 'Publish'])
    await flow.focusNode('draft')
    await flow.press('z', { ctrlKey: true })
    await flow.nodeTexts.should.deep.equal(['Draft', 'Review', 'Publish'])
    await a11yAuditChecked()
  })
})
