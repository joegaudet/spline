// The checks of the family demo stories (M7), with the harnesses of @spline-ts/test-support.
// tests/story-plays.ts adds them to STORY_PLAYS.
import { ember } from '@harnessed-ts/ember'
import { DemoHarness } from '@spline-ts/test-support'

export const FAMILY_STORY_PLAYS: Record<string, () => Promise<void>> = {
  'Demos/Dovetail multiplayer': async () => {
    const demo = new DemoHarness(ember())
    await demo.mode.should.equal('in-page')
    await (await demo.paneFlow('ana')).nodeCount.should.equal(5)
    await (await demo.paneFlow('ben')).nodeCount.should.equal(5)
  },
  'Demos/Marquetry AI flow': async () => {
    const demo = new DemoHarness(ember())
    await demo.mode.should.equal('recorded')
    await demo.modeText.should.equal('Recorded stream')
    await demo.examples.should.deep.equal(['Order flow', 'CI pipeline', 'Support triage'])
    await demo.canRun.should.equal(true)
  },
  'Demos/Formwright node forms': async () => {
    const demo = new DemoHarness(ember())
    await demo.flow.state.should.equal('ready')
    await (await demo.flow.nodeWithId('total')).text.should.contain('$33.75')
  },
}
