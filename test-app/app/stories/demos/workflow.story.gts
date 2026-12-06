// The workflow editor of the site hero, as a story: the same component as the demo page.
import { createStoryProps } from '@jig-ts/ember'
import type { PlayContext } from '@jig-ts/ember'
import { ember } from '@harnessed-ts/ember'
import { FlowHarness, PaletteHarness } from '@spline-ts/test-support'
import WorkflowDemo from 'test-app/demos/workflow/demo'
import DemoStage from './stage.gts'

export const story = {
  name: 'Demos/Workflow editor',
  props: createStoryProps({
    snapToGrid: { type: 'boolean', label: 'Snap to the grid', defaultValue: true },
    helperLines: { type: 'boolean', label: 'Helper lines', defaultValue: true },
    stepTime: {
      type: 'number',
      label: 'Time of a run step (ms)',
      defaultValue: 450,
      min: 0,
      max: 2000,
    },
  }),
  play: async (_context: PlayContext) => {
    const flow = new FlowHarness(ember())
    await flow.state.should.equal('ready')
    await flow.nodeCount.should.equal(7)
    await new PaletteHarness(ember()).labels.should.include('Webhook')
  },
}

export const template = <template>
  <DemoStage>
    <WorkflowDemo
      @snapToGrid={{story.props.snapToGrid}}
      @helperLines={{story.props.helperLines}}
      @stepTime={{story.props.stepTime}}
    />
  </DemoStage>
</template>
