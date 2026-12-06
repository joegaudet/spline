// The demos of Spline (ADR-0002). One source feeds the demo page (`/demo`), the Jig stories
// (app/stories/demos/) and the Code tab of the marketing site. Each demo loads with `import()`
// (decision 17): the page loads the hero first, and WebGL and ELK only for their demos.
import type { ComponentLike } from '@glint/template'

/** A file of a demo, for its Code tab. */
export interface DemoFile {
  name: string
  load: () => Promise<string>
}

export interface DemoInfo {
  /** The id in the URL: `/demo/<id>`. */
  id: string
  title: string
  /** One or two sentences for the gallery. */
  summary: string
  /** The Spline packages that the demo imports. */
  packages: readonly string[]
  /** The demo component. It fills its parent. */
  load: () => Promise<ComponentLike>
  /** The source files, read at build time with `?raw`. */
  files: readonly DemoFile[]
}

const text = (module: Promise<{ default: string }>) => module.then(m => m.default)

export const DEMOS: readonly DemoInfo[] = [
  {
    id: 'workflow',
    title: 'Workflow editor',
    summary:
      'A workflow editor with typed ports. Drag a node from the palette, connect the ports, and run the flow.',
    packages: ['@spline-ts/ember', '@spline-ts/core', '@spline-ts/layout'],
    load: () => import('./workflow/demo.gts').then(m => m.default),
    files: [
      { name: 'demo.gts', load: () => text(import('./workflow/demo.gts?raw')) },
      { name: 'workflow-node.gts', load: () => text(import('./workflow/workflow-node.gts?raw')) },
      { name: 'model.ts', load: () => text(import('./workflow/model.ts?raw')) },
    ],
  },
]

export function demoById(id: string): DemoInfo | undefined {
  return DEMOS.find(demo => demo.id === id)
}
