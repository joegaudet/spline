// The packages map, as a story.
import PackagesDemo from 'test-app/demos/packages/demo'
import DemoStage from './stage.gts'

export const story = {
  name: 'Demos/Packages map',
}

export const template = <template>
  <DemoStage>
    <PackagesDemo />
  </DemoStage>
</template>
