// The graph of 50,000 nodes, as a story: the same component as the demo page.
import { createStoryProps } from '@jig-ts/ember'
import type { PlayContext } from '@jig-ts/ember'
import { ember } from '@harnessed-ts/ember'
import { FlowHarness } from '@spline-ts/test-support'
import LargeGraphDemo from 'test-app/demos/large-graph/demo'
import DemoStage from './stage.gts'

export const story = {
  name: 'Demos/Large graph',
  props: createStoryProps({
    count: {
      type: 'number',
      label: 'Nodes',
      defaultValue: 20_000,
      min: 1_000,
      max: 100_000,
      step: 1_000,
    },
    threshold: {
      type: 'number',
      label: 'Level of detail zoom',
      defaultValue: 0.25,
      min: 0.05,
      max: 1,
      step: 0.05,
    },
  }),
  play: async (_context: PlayContext) => {
    const flow = new FlowHarness(ember())
    await flow.lodState.should.equal('on')
    await flow.lodBoxes.should.equal(20_000)
  },
}

export const template = <template>
  <DemoStage>
    <LargeGraphDemo @count={{story.props.count}} @threshold={{story.props.threshold}} />
  </DemoStage>
</template>
