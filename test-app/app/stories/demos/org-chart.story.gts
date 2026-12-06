// The org chart, as a story: the same component as the demo page.
import { createStoryProps } from '@jig-ts/ember'
import OrgChartDemo from 'test-app/demos/org-chart/demo'
import DemoStage from './stage.gts'

export const story = {
  name: 'Demos/Org chart',
  props: createStoryProps({
    direction: {
      type: 'select',
      label: 'Direction',
      defaultValue: 'DOWN',
      options: ['DOWN', 'RIGHT'],
    },
  }),
}

export const template = <template>
  <DemoStage>
    <OrgChartDemo @direction={{story.props.direction}} />
  </DemoStage>
</template>
