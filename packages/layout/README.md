# @spline-ts/layout

Automatic layout for Spline: ELK in a worker, d3-dag, d3-hierarchy and d3-force, each an optional peer.

Part of [Spline](https://joegaudet.com/spline/), an Ember Workbench tool. The plan is in
[docs/prd/2026-12-06-spline-plan](../../docs/prd/2026-12-06-spline-plan/index.html) (FR-8,
DEC-7, NFR-6, NFR-7).

## Use

```ts
import { layout } from '@spline-ts/layout'

const { positions, edges } = await layout(nodes, edges, { engine: 'elk', direction: 'RIGHT' })
// positions: Map { 'a' => { x: 0, y: 40 }, 'b' => { x: 220, y: 40 } }
// edges:     Map { 'a-b' => [{ x: 160, y: 60 }, { x: 220, y: 60 }] }
```

`layout(nodes, edges, options)` returns a `Promise<LayoutResult>`. The nodes and the edges have
the shape of `@spline-ts/core` (the React Flow shape). The function reads only `id`, `parentId`
and the size of a node, and `id`, `source` and `target` of an edge. It ignores an edge to a node
that is not in the list.

### Options

| Option       | Type                                  | Default      | Use                                                    |
| ------------ | ------------------------------------- | ------------ | ------------------------------------------------------ |
| `engine`     | `'elk' \| 'dag' \| 'tree' \| 'force'` | (necessary)  | The layout engine.                                     |
| `direction`  | `'RIGHT' \| 'LEFT' \| 'DOWN' \| 'UP'` | `'DOWN'`     | The direction from a source to its targets.            |
| `spacing`    | `{ node?: number, layer?: number }`   | `{ 40, 60 }` | The gap between nodes in a layer, and between layers.  |
| `elkOptions` | `Record<string, string>`              | none         | ELK options. They replace the options of Spline.       |
| `signal`     | `AbortSignal`                         | none         | Stops the layout. The promise rejects with the reason. |
| `worker`     | `boolean \| (() => Worker)`           | see below    | ELK only: where ELK runs.                              |

### The result

- `positions`: the top-left corner of each node that the engine moved. For a child node
  (`parentId`), the position is relative to its parent, as in React Flow.
- `edges`: the route of each edge, from the source to the target. ELK gives the start point, the
  bend points and the end point, on the borders of the nodes. d3-dag gives the points from the
  center of the source to the center of the target. `tree` and `force` give no route, so the map
  is empty.
- `sizes`: the new size of each group node that ELK made larger to hold its children. The other
  engines give an empty map.

### The size of a node

The layout uses `node.measured`, then `node.width` and `node.height`, then `node.initialWidth`
and `node.initialHeight`, then `DEFAULT_NODE_SIZE` (150 x 40). Each dimension falls back alone.
`nodeSize(node)` gives the size that the layout uses. Measure the nodes before the layout for
the best result.

## The engines

Each engine is an optional peer dependency. Install only the engines that you use.

| Engine    | Peer           | Licence | What it does                                                         |
| --------- | -------------- | ------- | -------------------------------------------------------------------- |
| `'elk'`   | `elkjs`        | EPL-2.0 | ELK layered: layers, orthogonal routes, sub-flows. Runs in a worker. |
| `'dag'`   | `d3-dag`       | MIT     | A Sugiyama layout of a DAG, with the points of each edge.            |
| `'tree'`  | `d3-hierarchy` | ISC     | A tidy tree. The parent of a node is the source of its first edge.   |
| `'force'` | `d3-force`     | ISC     | A force layout with 300 ticks and a seeded random source.            |

```bash
npm install elkjs        # for engine: 'elk'
npm install d3-dag       # for engine: 'dag'
npm install d3-hierarchy # for engine: 'tree'
npm install d3-force     # for engine: 'force'
```

`layout()` loads the engine with `import()` on the first call. The main entry imports no engine,
so a flow that does not call `layout()` loads no engine (NFR-6). When the peer is not installed,
the call throws `MissingPeerError`. Its message names the npm package to install, and its
`packageName` property has the name.

Spline is MIT. elkjs is EPL-2.0 (0.12 and later: EPL-2.0 or GPL-3.0). No code of elkjs is in
the tarball of this package (NFR-7). An app that installs elkjs ships ELK under the EPL-2.0. The
d3 engines are MIT or ISC.

### A graph with cycles

`dag`, `tree` and `force` remove the back edges of a depth-first search before they make the
layers. The removed edges stay in the graph of `force`. ELK breaks the cycles itself.

### Sub-flows (`parentId`)

- ELK lays out the children inside their parent (`elk.hierarchyHandling: INCLUDE_CHILDREN`).
  A child position is relative to its parent. `sizes` has the new size of the parent.
- `dag`, `tree` and `force` lay out only the top nodes. An edge to a child counts as an edge to
  its top ancestor. The children get no position, so they keep their positions in their parent.

## ELK in a worker

In the browser, ELK runs in a module worker by default. The worker is `dist/elk-worker.js`
(also the export `@spline-ts/layout/elk-worker`). `layout()` starts it with:

```ts
new Worker(new URL('./elk-worker.js', import.meta.url), { type: 'module' })
```

Vite and Embroider find this `new URL()` and build the worker into the app. The worker then
loads from the origin of the app, so a strict Content Security Policy (`worker-src 'self'`)
works.

The `worker` option:

- `true`: run ELK in the module worker of the package. All the calls share one worker.
- `false`: run ELK on the main thread. Node has no `Worker`, so ELK runs on the main thread there.
- A function: Spline calls it to make a worker for each call, and terminates the worker at the
  end. The worker must load `@spline-ts/layout/elk-worker`.

ELK cannot stop a layout in the middle. An abort terminates the worker if no other call waits
for it. The next call starts a new worker.

### When a peer is not installed

A bundler resolves each `import()` at build time. Vite stops the build when the package of an
`import()` is not installed, also for an engine that the app never uses. Mark the missing
engines as external, then the call throws `MissingPeerError` at run time:

```js
// vite.config.mjs: this app installs only d3-hierarchy.
const external = ['elkjs', /^elkjs\//, 'd3-dag', 'd3-force']
export default {
  build: { rollupOptions: { external } },
  worker: { rollupOptions: { external } },
}
```

### Vite dependency pre-bundling

Vite does not pre-bundle a workspace package. If Vite pre-bundles `@spline-ts/layout` from
`node_modules`, the worker URL can point to the wrong folder in development. Add the package
to `optimizeDeps.exclude`.

## Other exports

- `nodeSize(node)`, `DEFAULT_NODE_SIZE`, `DEFAULT_SPACING`.
- `MissingPeerError`.
- The types `LayoutOptions`, `LayoutResult`, `LayoutEngine`, `LayoutDirection`, `LayoutSpacing`,
  `LayoutNode` and `LayoutEdge`.
