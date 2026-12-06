// FR-11 of the plan (WI-15): the chord diagram.
import { module, test } from 'qunit'
import { setupRenderingTest } from 'ember-qunit'
import { render } from '@ember/test-helpers'
import { ember } from '@harnessed-ts/ember'
import { Chord } from '@spline-ts/charts'
import { ChordHarness } from '@spline-ts/test-support'
import Surface from './surface.gts'
import { auditLightAndDark } from './audit.ts'

const MATRIX = [
  [0, 10, 20],
  [5, 0, 15],
  [10, 5, 0],
]
const NAMES = ['Asia', 'Europe', 'Africa']

module('Charts | Chord', function (hooks) {
  setupRenderingTest(hooks)

  test('a group for each row with its total, and a ribbon for each pair with a flow', async function () {
    await render(
      <template>
        <Surface>
          <h2>Trade</h2>
          <Chord @matrix={{MATRIX}} @names={{NAMES}} @label="Trade between regions" />
        </Surface>
      </template>,
    )
    const chord = new ChordHarness(ember())
    await chord.role.should.equal('img')
    await chord.label.should.equal('Trade between regions')
    await chord.groupNames.should.deep.equal(['Asia: 30', 'Europe: 20', 'Africa: 15'])
    await chord.ribbonNames.should.deep.equal([
      'Asia to Europe: 10, Europe to Asia: 5',
      'Asia to Africa: 20, Africa to Asia: 10',
      'Europe to Africa: 15, Africa to Europe: 5',
    ])
    await chord.tabStops.should.equal(1)
    await chord.press('ArrowLeft')
    await chord.activeName.should.equal('Europe to Africa: 15, Africa to Europe: 5')
    await auditLightAndDark()
  })
})
