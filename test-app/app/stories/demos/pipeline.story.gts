// The data pipeline from Mermaid, as a story: the same component as the demo page.
import { createStoryProps } from '@jig-ts/ember'
import PipelineDemo from 'test-app/demos/pipeline/demo'
import DemoStage from './stage.gts'

export const story = {
  name: 'Demos/Pipeline',
  props: createStoryProps({
    direction: {
      type: 'select',
      label: 'Direction',
      defaultValue: 'RIGHT',
      options: ['RIGHT', 'DOWN'],
    },
  }),
}

export const template = <template>
  <DemoStage>
    <PipelineDemo @direction={{story.props.direction}} />
  </DemoStage>
</template>
