import type { TOC } from '@ember/component/template-only'

/**
 * A plain surface for a chart test. The test container of QUnit has a background gradient, so
 * axe can check the contrast of no text on it. On this surface it checks the heading.
 */
const Surface: TOC<{ Blocks: { default: [] } }> = <template>
  <div style="background-color: #ffffff; color: #1a1a1a; padding: 8px">{{yield}}</div>
</template>

export default Surface
