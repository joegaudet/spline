// The charts demo, as a story: the same component as the demo page.
import ChartsDemo from 'test-app/demos/charts/demo'
import DemoStage from './stage.gts'

export const story = {
  name: 'Demos/Charts',
}

export const template = <template>
  <DemoStage @auto={{true}}>
    <ChartsDemo />
  </DemoStage>
</template>
