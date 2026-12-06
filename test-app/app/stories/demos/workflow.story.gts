// The workflow editor of the site hero, as a story: the same component as the demo page.
import { createStoryProps } from '@jig-ts/ember'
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
