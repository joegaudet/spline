import type { TOC } from '@ember/component/template-only'
import DemoFrame from '../../demos/frame.gts'
import type { DemoInfo } from '../../demos/registry.ts'

const DemoShow: TOC<{ Args: { model: DemoInfo | null } }> = <template>
  <main class="demo-single">
    {{#if @model}}
      <DemoFrame @demo={{@model}} @eager={{true}} @header={{false}} />
    {{else}}
      <p>There is no demo with this name.</p>
    {{/if}}
  </main>
</template>

export default DemoShow
