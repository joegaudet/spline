// The charts demo, as a story: the same component as the demo page.
import type { PlayContext } from '@jig-ts/ember'
import { ember } from '@harnessed-ts/ember'
import { SankeyHarness } from '@spline-ts/test-support'
import ChartsDemo from 'test-app/demos/charts/demo'
import DemoStage from './stage.gts'

export const story = {
  name: 'Demos/Charts',
  play: async (_context: PlayContext) => {
    await new SankeyHarness(ember()).nodeNames.should.have.length(6)
  },
}

export const template = <template>
  <DemoStage @auto={{true}}>
    <ChartsDemo />
  </DemoStage>
</template>
