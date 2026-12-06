// The node forms demo, as a story: the same component as the demo page.
// tests/story-plays-family.ts checks it.
import { createStoryProps } from '@jig-ts/ember'
import FormwrightDemo from 'test-app/demos/formwright/demo'
import DemoStage from './stage.gts'

export const story = {
  name: 'Demos/Formwright node forms',
  props: createStoryProps({
    snapToGrid: { type: 'boolean', label: 'Snap to the grid', defaultValue: false },
  }),
}

export const template = <template>
  <DemoStage>
    <FormwrightDemo @snapToGrid={{story.props.snapToGrid}} />
  </DemoStage>
</template>
