// WI-22: the AI flow demo in its fallback mode, a recorded stream (no model, no network).
import { module, test } from 'qunit'
import { setupRenderingTest } from 'ember-qunit'
import { render } from '@ember/test-helpers'
import { ember } from '@harnessed-ts/ember'
import { DemoHarness } from '@spline-ts/test-support'
import MarquetryDemo from 'test-app/demos/marquetry/demo'
import DemoStage from 'test-app/stories/demos/stage'
import { auditLightAndDark } from './audit.ts'

module('Demos | Marquetry AI flow', function (hooks) {
  setupRenderingTest(hooks)

  test('with no model proxy, Run plays a recorded stream that builds the flow', async function () {
    await render(
      <template>
        <DemoStage>
          <MarquetryDemo @modelUrl={{null}} @speed={{0}} @layoutTime={{0}} />
        </DemoStage>
      </template>,
    )
    const demo = new DemoHarness(ember())
    await demo.mode.should.equal('recorded')
    await demo.modeText.should.equal('Recorded stream')
    await demo.flow.nodeCount.should.equal(8)
    await demo.status.should.match(/^An example flow/)
    await demo.run()
    await demo.flow.nodeIds.should.deep.equal([
      'order',
      'fraud',
      'risky',
      'hold',
      'alert',
      'charge',
      'ship',
      'email',
    ])
    await demo.flow.edgeIds.should.have.length(7)
    await demo.status.should.equal('8 nodes and 7 edges.')
    await auditLightAndDark()
  })

  test('an example sets the prompt, and the flow takes a layered placement', async function () {
    await render(
      <template>
        <DemoStage>
          <MarquetryDemo @modelUrl={{null}} @speed={{0}} @layoutTime={{0}} />
        </DemoStage>
      </template>,
    )
    const demo = new DemoHarness(ember())
    await demo.pickExample('CI pipeline')
    await demo.prompt.should.match(/^A CI pipeline/)
    await demo.run()
    await demo.flow.nodeCount.should.equal(10)
    await (await demo.flow.nodeWithId('pr')).position.should.deep.equal({ x: 0, y: 45 })
    await (await demo.flow.nodeWithId('install')).position.should.deep.equal({ x: 240, y: 45 })
    await (await demo.flow.nodeWithId('lint')).position.should.deep.equal({ x: 480, y: 0 })
    await (await demo.flow.nodeWithId('test')).position.should.deep.equal({ x: 480, y: 90 })
    await auditLightAndDark()
  })

  test('a prompt with no recording plays the nearest recorded example', async function () {
    await render(
      <template>
        <DemoStage>
          <MarquetryDemo @modelUrl={{null}} @speed={{0}} @layoutTime={{0}} />
        </DemoStage>
      </template>,
    )
    const demo = new DemoHarness(ember())
    await demo.typePrompt('Help me triage each urgent support ticket')
    await demo.run()
    await demo.flow.nodeCount.should.equal(7)
    await demo.status.should.contain('Support triage')
    await auditLightAndDark()
  })

  test('with a model proxy that does not answer, the recorded stream plays', async function () {
    await render(
      <template>
        <DemoStage>
          <MarquetryDemo
            @modelUrl="http://127.0.0.1:9/api/flow"
            @timeout={{300}}
            @speed={{0}}
            @layoutTime={{0}}
          />
        </DemoStage>
      </template>,
    )
    const demo = new DemoHarness(ember())
    await demo.mode.should.equal('live')
    await demo.run()
    await demo.mode.should.equal('recorded')
    await demo.flow.nodeCount.should.equal(8)
    await demo.status.should.contain('The model did not answer')
    await auditLightAndDark()
  })
})
