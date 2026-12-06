// The "no listener" demo, as a story: a hover mounts the toolbar of one node only.
import type { PlayContext } from '@jig-ts/ember'
import { ember } from '@harnessed-ts/ember'
import { FlowHarness } from '@spline-ts/test-support'
import ListenersDemo from 'test-app/demos/listeners/demo'
import DemoStage from './stage.gts'

export const story = {
  name: 'Demos/No listener',
  play: async (_context: PlayContext) => {
    const flow = new FlowHarness(ember())
    await flow.state.should.equal('ready')
    await flow.toolbarNodeIds.should.deep.equal([])
    const node = await flow.nodeWithId('n4')
    await node.hover()
    await flow.toolbarNodeIds.should.deep.equal(['n4'])
    await node.unhover()
    await flow.toolbarNodeIds.should.deep.equal([])
  },
}

export const template = <template>
  <DemoStage>
    <ListenersDemo />
  </DemoStage>
</template>
