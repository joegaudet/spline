// The demos of Spline (ADR-0002). One source feeds the demo page (`/demo`), the Jig stories
// (app/stories/demos/) and the Code tab of the marketing site. Each demo loads with `import()`
// (decision 17): the page loads the hero first, and WebGL and ELK only for their demos. The
// family demos (M7) load Dovetail, Marquetry and Formwright only for their demo.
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
  {
    id: 'org-chart',
    title: 'Org chart',
    summary:
      'A tree layout. Hide or show the people under a manager, and the tree moves to its new layout.',
    packages: ['@spline-ts/ember', '@spline-ts/layout'],
    load: () => import('./org-chart/demo.gts').then(m => m.default),
    files: [
      { name: 'demo.gts', load: () => text(import('./org-chart/demo.gts?raw')) },
      { name: 'person-node.gts', load: () => text(import('./org-chart/person-node.gts?raw')) },
      { name: 'people.ts', load: () => text(import('./org-chart/people.ts?raw')) },
    ],
  },
  {
    id: 'pipeline',
    title: 'Data pipeline from Mermaid',
    summary:
      'Edit the Mermaid text of a DAG. ELK lays it out in a worker, and the nodes move to their new places.',
    packages: ['@spline-ts/ember', '@spline-ts/io', '@spline-ts/layout'],
    load: () => import('./pipeline/demo.gts').then(m => m.default),
    files: [{ name: 'demo.gts', load: () => text(import('./pipeline/demo.gts?raw')) }],
  },
  {
    id: 'switchyard',
    title: 'Switchyard statechart',
    summary:
      'A media player machine runs in the page. Send an event: the active states light up, and each transition flashes its edge.',
    packages: ['@spline-ts/ember', '@spline-ts/layout', '@switchyard-ts/core'],
    load: () => import('./switchyard/demo.gts').then(m => m.default),
    files: [
      { name: 'demo.gts', load: () => text(import('./switchyard/demo.gts?raw')) },
      { name: 'player.ts', load: () => text(import('./switchyard/player.ts?raw')) },
    ],
  },
  {
    id: 'large-graph',
    title: 'A graph of 50,000 nodes',
    summary:
      'Far out, a canvas draws each node and each edge. Zoom in, and the nodes in the view mount as DOM.',
    packages: ['@spline-ts/ember', '@spline-ts/webgl'],
    load: () => import('./large-graph/demo.gts').then(m => m.default),
    files: [
      { name: 'demo.gts', load: () => text(import('./large-graph/demo.gts?raw')) },
      { name: 'graph.ts', load: () => text(import('./large-graph/graph.ts?raw')) },
    ],
  },
  {
    id: 'charts',
    title: 'Relational and large-data charts',
    summary:
      'Sankey, treemap, sunburst, chord and Gantt in SVG, and a scatter of 100,000 points on the canvas.',
    packages: ['@spline-ts/charts', '@spline-ts/webgl'],
    load: () => import('./charts/demo.gts').then(m => m.default),
    files: [
      { name: 'demo.gts', load: () => text(import('./charts/demo.gts?raw')) },
      { name: 'data.ts', load: () => text(import('./charts/data.ts?raw')) },
    ],
  },
  {
    id: 'listeners',
    title: 'No listener on a static node',
    summary:
      'A static node has no event listener. Hover or tap a node: its toolbar mounts with its listeners, and goes when you move away.',
    packages: ['@spline-ts/ember'],
    load: () => import('./listeners/demo.gts').then(m => m.default),
    files: [
      { name: 'demo.gts', load: () => text(import('./listeners/demo.gts?raw')) },
      { name: 'probe.ts', load: () => text(import('./listeners/probe.ts?raw')) },
    ],
  },
  {
    id: 'packages',
    title: 'The packages of Spline',
    summary: 'Each package is a node, and each dependency an edge. Spline draws the map.',
    packages: ['@spline-ts/ember'],
    load: () => import('./packages/demo.gts').then(m => m.default),
    files: [{ name: 'demo.gts', load: () => text(import('./packages/demo.gts?raw')) }],
  },
  {
    id: 'dovetail',
    title: 'Two users, one flow',
    summary:
      'Two panes edit one flow through a Dovetail document. Move, add or connect a node in one pane, and the other pane shows it.',
    packages: ['@spline-ts/ember', '@spline-ts/core', '@dovetail-ts/core', '@dovetail-ts/server'],
    load: () => import('./dovetail/demo.gts').then(m => m.default),
    files: [
      { name: 'demo.gts', load: () => text(import('./dovetail/demo.gts?raw')) },
      { name: 'model.ts', load: () => text(import('./dovetail/model.ts?raw')) },
      { name: 'task-node.gts', load: () => text(import('./dovetail/task-node.gts?raw')) },
    ],
  },
  {
    id: 'marquetry',
    title: 'A flow from a prompt',
    summary:
      'A model streams a flow spec through Marquetry. Spline adds each node while the stream arrives, then lays out the flow.',
    packages: [
      '@spline-ts/ember',
      '@spline-ts/core',
      '@ember-marquetry/core',
      '@ember-marquetry/ai-sdk',
    ],
    load: () => import('./marquetry/demo.gts').then(m => m.default),
    files: [
      { name: 'demo.gts', load: () => text(import('./marquetry/demo.gts?raw')) },
      { name: 'model.ts', load: () => text(import('./marquetry/model.ts?raw')) },
      { name: 'source.ts', load: () => text(import('./marquetry/source.ts?raw')) },
      { name: 'step-node.gts', load: () => text(import('./marquetry/step-node.gts?raw')) },
    ],
  },
  {
    id: 'formwright',
    title: 'Forms in the nodes',
    summary:
      'Each input node of a price calculator has a Formwright form. Edit a value, and the edges carry it to the total.',
    packages: ['@spline-ts/ember', '@spline-ts/core', '@ember-formwright/ember'],
    load: () => import('./formwright/demo.gts').then(m => m.default),
    files: [
      { name: 'demo.gts', load: () => text(import('./formwright/demo.gts?raw')) },
      { name: 'nodes.gts', load: () => text(import('./formwright/nodes.gts?raw')) },
      { name: 'model.ts', load: () => text(import('./formwright/model.ts?raw')) },
    ],
  },
]

export function demoById(id: string): DemoInfo | undefined {
  return DEMOS.find(demo => demo.id === id)
}
