// The multiplayer demo, as a story: the same component as the demo page. A story has no sync
// server, so the two panes use the in-page Dovetail server. tests/story-plays-family.ts checks it.
import { createStoryProps } from '@jig-ts/ember'
import DovetailDemo from 'test-app/demos/dovetail/demo'
import DemoStage from './stage.gts'

export const story = {
  name: 'Demos/Dovetail multiplayer',
  props: createStoryProps({
    timeout: {
      type: 'number',
      label: 'Time to wait for a sync server (ms)',
      defaultValue: 3000,
      min: 100,
      max: 10000,
      step: 100,
    },
  }),
}

export const template = <template>
  <DemoStage>
    <DovetailDemo @syncUrl={{null}} @timeout={{story.props.timeout}} />
  </DemoStage>
</template>
