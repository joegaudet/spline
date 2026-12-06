// The packages map, as a story.
import type { PlayContext } from '@jig-ts/ember'
import { ember } from '@harnessed-ts/ember'
import { FlowHarness } from '@spline-ts/test-support'
import PackagesDemo from 'test-app/demos/packages/demo'
import DemoStage from './stage.gts'

export const story = {
  name: 'Demos/Packages map',
  play: async (_context: PlayContext) => {
    const flow = new FlowHarness(ember())
    await flow.nodeCount.should.equal(7)
    await flow.edgeIds.should.have.length(7)
  },
}

export const template = <template>
  <DemoStage>
    <PackagesDemo />
  </DemoStage>
</template>
