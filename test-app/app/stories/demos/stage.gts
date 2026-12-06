import type { TOC } from '@ember/component/template-only'
import '../../demos/demos.css'

/** A demo in a story: the demo page around it, with a height, as the demo page gives it. */
const DemoStage: TOC<{ Args: { auto?: boolean }; Blocks: { default: [] } }> = <template>
  <div class="demo-page demo-story-stage {{if @auto 'demo-story-auto'}}">{{yield}}</div>
</template>

export default DemoStage
