// The AI flow demo, as a story: the same component as the demo page. A story has no model
// proxy, so a recorded stream plays. tests/story-plays-family.ts checks it.
import { createStoryProps } from '@jig-ts/ember'
import MarquetryDemo from 'test-app/demos/marquetry/demo'
import DemoStage from './stage.gts'

export const story = {
  name: 'Demos/Marquetry AI flow',
  props: createStoryProps({
    speed: {
      type: 'number',
      label: 'Speed of the recorded stream',
      defaultValue: 1,
      min: 0,
      max: 4,
      step: 0.5,
    },
    layoutTime: {
      type: 'number',
      label: 'Time of the layout animation (ms)',
      defaultValue: 400,
      min: 0,
      max: 2000,
      step: 100,
    },
  }),
}

export const template = <template>
  <DemoStage>
    <MarquetryDemo
      @modelUrl={{null}}
      @speed={{story.props.speed}}
      @layoutTime={{story.props.layoutTime}}
    />
  </DemoStage>
</template>
