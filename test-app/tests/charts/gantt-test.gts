// FR-11 of the plan (WI-15): Gantt draws the dependency edges between the tasks.
import { module, test } from 'qunit'
import { setupRenderingTest } from 'ember-qunit'
import { render } from '@ember/test-helpers'
import { ember } from '@harnessed-ts/ember'
import { Gantt } from '@spline-ts/charts'
import { GanttHarness } from '@spline-ts/test-support'
import Surface from './surface.gts'
import { auditLightAndDark } from './audit.ts'

const day = (d: number) => new Date(2026, 0, d)

const TASKS = [
  { id: 'design', name: 'Design', start: day(1), end: day(5) },
  { id: 'build', name: 'Build', start: day(5), end: day(15), dependencies: ['design'] },
  { id: 'test', name: 'Test', start: day(12), end: day(20), dependencies: ['build'] },
  { id: 'docs', name: 'Docs', start: day(5), end: day(9), dependencies: ['design'] },
]

const isoDate = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

module('Charts | Gantt', function (hooks) {
  setupRenderingTest(hooks)

  test('a bar for each task, and a dependency edge from the end of a task to the start of the next', async function () {
    await render(
      <template>
        <Surface>
          <h2>Plan</h2>
          <Gantt @tasks={{TASKS}} @label="Release plan" @formatDate={{isoDate}} />
        </Surface>
      </template>,
    )
    const gantt = new GanttHarness(ember())
    await gantt.role.should.equal('img')
    await gantt.label.should.equal('Release plan')
    await gantt.taskNames.should.deep.equal([
      'Design: 2026-01-01 to 2026-01-05, 4 days',
      'Build: 2026-01-05 to 2026-01-15, 10 days',
      'Test: 2026-01-12 to 2026-01-20, 8 days',
      'Docs: 2026-01-05 to 2026-01-09, 4 days',
    ])
    await gantt.dependencies.should.deep.equal(['design->build', 'build->test', 'design->docs'])
    await gantt.connectedDependencies.should.deep.equal([
      'design->build',
      'build->test',
      'design->docs',
    ])
    await gantt.tabStops.should.equal(1)
    await gantt.press('ArrowDown')
    await gantt.activeName.should.equal('Build: 2026-01-05 to 2026-01-15, 10 days')
    await auditLightAndDark()
  })
})
