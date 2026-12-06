// The Switchyard statechart, as a story: the same component as the demo page.
import { createStoryProps } from '@jig-ts/ember'
import SwitchyardDemo from 'test-app/demos/switchyard/demo'
import DemoStage from './stage.gts'

export const story = {
  name: 'Demos/Switchyard statechart',
  props: createStoryProps({
    autoplay: {
      type: 'boolean',
      label: 'Auto-play',
      defaultValue: false,
    },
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
    <SwitchyardDemo @autoplay={{story.props.autoplay}} @direction={{story.props.direction}} />
  </DemoStage>
</template>
