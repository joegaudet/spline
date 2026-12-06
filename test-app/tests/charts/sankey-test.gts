// FR-11 of the plan (WI-15): a sankey of 6 nodes and 8 links. Each link has a width in
// proportion to its value, and each node has an accessible name with its total.
import { module, test } from 'qunit'
import { setupRenderingTest } from 'ember-qunit'
import { render } from '@ember/test-helpers'
import { ember } from '@harnessed-ts/ember'
import { Sankey } from '@spline-ts/charts'
import { SankeyHarness } from '@spline-ts/test-support'
import Surface from './surface.gts'
import { auditLightAndDark } from './audit.ts'

const NODES = [
  { id: 'solar', name: 'Solar' },
  { id: 'wind', name: 'Wind' },
  { id: 'grid', name: 'Grid' },
  { id: 'battery', name: 'Battery' },
  { id: 'homes', name: 'Homes' },
  { id: 'industry', name: 'Industry' },
]
const LINKS = [
  { source: 'solar', target: 'grid', value: 30 },
  { source: 'solar', target: 'battery', value: 10 },
  { source: 'wind', target: 'grid', value: 50 },
  { source: 'wind', target: 'battery', value: 5 },
  { source: 'grid', target: 'homes', value: 45 },
  { source: 'grid', target: 'industry', value: 35 },
  { source: 'battery', target: 'homes', value: 12 },
  { source: 'battery', target: 'industry', value: 3 },
]

module('Charts | Sankey', function (hooks) {
  setupRenderingTest(hooks)

  test('FR-11: each link width is in proportion to its value, and each node names its total', async function () {
    await render(
      <template>
        <Surface>
          <h2>Energy</h2>
          <Sankey @nodes={{NODES}} @links={{LINKS}} @label="Energy flow" />
        </Surface>
      </template>,
    )
    const sankey = new SankeyHarness(ember())
    await sankey.role.should.equal('img')
    await sankey.label.should.equal('Energy flow')
    await sankey.nodeNames.should.deep.equal([
      'Solar: 40',
      'Wind: 55',
      'Grid: 80',
      'Battery: 15',
      'Homes: 57',
      'Industry: 38',
    ])
    await sankey.linkValues.should.deep.equal([30, 10, 50, 5, 45, 35, 12, 3])
    await sankey.linkWidthSpread.should.equal(1)
    await sankey.linkNames.should.deep.equal([
      'Solar to Grid: 30',
      'Solar to Battery: 10',
      'Wind to Grid: 50',
      'Wind to Battery: 5',
      'Grid to Homes: 45',
      'Grid to Industry: 35',
      'Battery to Homes: 12',
      'Battery to Industry: 3',
    ])
    await auditLightAndDark()
  })

  test('the nodes and the links are one roving tab stop', async function () {
    await render(
      <template>
        <Surface>
          <h2>Energy</h2>
          <Sankey @nodes={{NODES}} @links={{LINKS}} @label="Energy flow" />
        </Surface>
      </template>,
    )
    const sankey = new SankeyHarness(ember())
    await sankey.tabStops.should.equal(1)
    await sankey.activeName.should.equal('Solar: 40')
    await sankey.press('ArrowRight')
    await sankey.activeName.should.equal('Wind: 55')
    await sankey.press('End')
    await sankey.activeName.should.equal('Battery to Industry: 3')
    await sankey.press('ArrowRight')
    await sankey.activeName.should.equal('Solar: 40')
    await sankey.tabStops.should.equal(1)
    await auditLightAndDark()
  })
})
