// The "no listener" demo, as a story: a hover mounts the toolbar of one node only.
import ListenersDemo from 'test-app/demos/listeners/demo'
import DemoStage from './stage.gts'

export const story = {
  name: 'Demos/No listener',
}

export const template = <template>
  <DemoStage>
    <ListenersDemo />
  </DemoStage>
</template>
