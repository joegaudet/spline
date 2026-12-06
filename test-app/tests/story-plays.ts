// The checks of the demo stories, with the harnesses of @spline-ts/test-support. The lint rule
// ember/no-test-support-import refuses test-support in app/, so the checks are here, by story
// name. tests/stories-test.ts runs the check of a story after its own play function.
import { ember } from '@harnessed-ts/ember'
import { FlowHarness, PaletteHarness, SankeyHarness } from '@spline-ts/test-support'
import { FAMILY_STORY_PLAYS } from './story-plays-family.ts'

export type StoryPlay = () => Promise<void>

export const STORY_PLAYS: Record<string, StoryPlay> = {
  'Demos/Workflow editor': async () => {
    const flow = new FlowHarness(ember())
    await flow.state.should.equal('ready')
    await flow.nodeCount.should.equal(7)
    await new PaletteHarness(ember()).labels.should.include('Webhook')
  },
  'Demos/Large graph': async () => {
    const flow = new FlowHarness(ember())
    await flow.lodState.should.equal('on')
    await flow.lodBoxes.should.equal(20_000)
  },
  'Demos/Charts': async () => {
    await new SankeyHarness(ember()).nodeNames.should.have.length(6)
  },
  ...FAMILY_STORY_PLAYS,
}
