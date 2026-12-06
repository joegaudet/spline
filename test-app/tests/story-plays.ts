// The checks of the demo stories (app/stories/demos/), by story name. The story tests run each
// one after the render, with the axe audits. They are here, not in the stories: app code does
// not import test-support (ember/no-test-support-import).
import { ember } from '@harnessed-ts/ember'
import {
  FlowHarness,
  PaletteHarness,
  SankeyHarness,
  StatechartHarness,
} from '@spline-ts/test-support'
import { FAMILY_STORY_PLAYS } from './story-plays-family.ts'

export type StoryPlay = () => Promise<void>

export const STORY_PLAYS: Record<string, StoryPlay> = {
  ...FAMILY_STORY_PLAYS,
  'Demos/Charts': async () => {
    await new SankeyHarness(ember()).nodeNames.should.have.length(6)
  },
  'Demos/Large graph': async () => {
    const flow = new FlowHarness(ember())
    await flow.lodState.should.equal('on')
    await flow.lodBoxes.should.equal(20_000)
  },
  'Demos/No listener': async () => {
    const flow = new FlowHarness(ember())
    await flow.state.should.equal('ready')
    await flow.toolbarNodeIds.should.deep.equal([])
    const node = await flow.nodeWithId('n4')
    await node.hover()
    await flow.toolbarNodeIds.should.deep.equal(['n4'])
    await node.unhover()
    await flow.toolbarNodeIds.should.deep.equal([])
  },
  'Demos/Org chart': async () => {
    const flow = new FlowHarness(ember())
    await flow.state.should.equal('ready')
    await flow.nodeCount().should.be.above(5)
  },
  'Demos/Packages map': async () => {
    const flow = new FlowHarness(ember())
    await flow.nodeCount.should.equal(7)
    await flow.edgeIds.should.have.length(7)
  },
  'Demos/Pipeline': async () => {
    const flow = new FlowHarness(ember())
    await flow.state.should.equal('ready')
    await flow.nodeCount.should.equal(10)
    await flow.edgeIds.should.have.length(11)
  },
  'Demos/Switchyard statechart': async () => {
    const chart = new StatechartHarness(ember())
    await chart.state.should.equal('ready')
    await chart.flow.state.should.equal('ready')
    await chart.activeStateIds.should.deep.equal(['idle'])
    await chart.flow.nodeIds().should.include('ready.playback.playing')
  },
  'Demos/Workflow editor': async () => {
    const flow = new FlowHarness(ember())
    await flow.state.should.equal('ready')
    await flow.nodeCount.should.equal(7)
    await new PaletteHarness(ember()).labels.should.include('Webhook')
  },
}
