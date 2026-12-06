// The Spline side of the bench (bench/README.md). It has the scenarios of the React Flow 13 page
// (bench/react-flow) and the same seeded graphs (bench/fixtures/graph.mjs). In WI-4 the flow is
// read-only, so the page has only the mount scenarios: pan and zoom come with WI-5, the drag with
// WI-8. Build the app (`pnpm --filter test-app build`), serve test-app/dist, and run the bench
// with the URL of /bench.
import Component from '@glimmer/component'
import { tracked } from '@glimmer/tracking'
import type Owner from '@ember/owner'
import { Flow, type Edge, type Node } from '@spline-ts/ember'
import { SCENARIOS, makeGraph } from '../../../bench/fixtures/graph.mjs'

type Name = keyof typeof SCENARIOS

interface SplineBench {
  scenarios: string[]
  run(name: string): Promise<void>
}

declare global {
  interface Window {
    __splineBench?: SplineBench
  }
}

interface Graph {
  nodes: Node[]
  edges: Edge[]
  viewport: { x: number; y: number; zoom: number }
}

const frame = () => new Promise(resolve => requestAnimationFrame(resolve))

/**
 * Removes the CSS rules that are not for Spline, so the page has only the CSS of the library, as
 * the React Flow page has only the CSS of React Flow. The test app loads the Joinery CSS for its
 * stories: about 1,500 rules, many with `:has()`. In WI-4 they added 1.3 s of style work to the
 * mount of 5,000 nodes, a cost of the page and not of Spline.
 */
function keepOnlySplineRules(): void {
  const prune = (list: CSSStyleSheet | CSSGroupingRule) => {
    for (let i = list.cssRules.length - 1; i >= 0; i--) {
      const rule = list.cssRules[i]
      if (rule instanceof CSSGroupingRule) prune(rule)
      else if (rule instanceof CSSStyleRule && !rule.selectorText.includes('spline'))
        list.deleteRule(i)
    }
  }
  for (const sheet of document.styleSheets) prune(sheet)
}

const MOUNT = (Object.keys(SCENARIOS) as Name[]).filter(name => SCENARIOS[name].kind === 'mount')

export default class BenchPage extends Component {
  @tracked graph: Graph | null = null

  constructor(owner: Owner, args: object) {
    super(owner, args)
    keepOnlySplineRules()
    window.__splineBench = { scenarios: MOUNT, run: name => this.run(name as Name) }
  }

  willDestroy(): void {
    super.willDestroy()
    delete window.__splineBench
  }

  /** Mounts a flow of the size of the scenario, and waits as the React Flow page does. */
  async run(name: Name): Promise<void> {
    const scenario: { nodes: number; zoom?: number } = SCENARIOS[name]
    this.graph = {
      ...makeGraph(scenario.nodes),
      viewport: { x: 0, y: 0, zoom: scenario.zoom ?? 1 },
    }
    while (!document.querySelector('.spline-node')) await frame()
    await frame()
    await frame()
  }

  <template>
    <div class="spline-bench">
      {{#if this.graph}}
        <Flow
          @nodes={{this.graph.nodes}}
          @edges={{this.graph.edges}}
          @defaultViewport={{this.graph.viewport}}
        />
      {{/if}}
    </div>
  </template>
}
