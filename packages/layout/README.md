# @spline-ts/layout

Automatic layout for Spline: ELK in a worker, d3-dag, d3-hierarchy and d3-force, each an optional peer.

Part of [Spline](https://ember-workbench.dev/spline/), an Ember Workbench tool. The plan is in
[docs/prd/2026-12-06-spline-plan](../../docs/prd/2026-12-06-spline-plan/index.html) (FR-8,
DEC-7, NFR-6, NFR-7).

## Use

Import `layout()` from the main entry, and the engine from its subpath:

```ts
import { layout } from '@spline-ts/layout'
import { elk } from '@spline-ts/layout/elk'

const { positions, edges } = await layout(nodes, edges, { engine: elk, direction: 'RIGHT' })
// positions: Map { 'a' => { x: 0, y: 40 }, 'b' => { x: 220, y: 40 } }
// edges:     Map { 'a-b' => [{ x: 160, y: 60 }, { x: 220, y: 60 }] }
```

You can also give the name of the engine. The import of a subpath registers its engine, so
import the subpath once, for example in the entry of the app:

```ts
import '@spline-ts/layout/dag'
import { layout } from '@spline-ts/layout'

await layout(nodes, edges, { engine: 'dag' })
```

A name with no registered engine throws an `Error`. The message names the subpath to import
(`import '@spline-ts/layout/dag'`).

`layout(nodes, edges, options)` returns a `Promise<LayoutResult>`. The nodes and the edges have
the shape of `@spline-ts/core` (the React Flow shape). The function reads only `id`, `parentId`
and the size of a node, and `id`, `source` and `target` of an edge. It ignores an edge to a node
that is not in the list.

### Options

| Option       | Type                                  | Default      | Use                                                    |
| ------------ | ------------------------------------- | ------------ | ------------------------------------------------------ |
| `engine`     | `LayoutEngine \| string`              | (necessary)  | The engine object, or the name of a registered engine. |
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

Each engine has its own subpath and its own optional peer dependency. Install only the engines
that you use.

| Subpath                   | Export   | Peer           | Licence | What it does                                                         |
| ------------------------- | -------- | -------------- | ------- | -------------------------------------------------------------------- |
| `@spline-ts/layout/elk`   | `elk`    | `elkjs`        | EPL-2.0 | ELK layered: layers, orthogonal routes, sub-flows. Runs in a worker. |
| `@spline-ts/layout/dag`   | `dag`    | `d3-dag`       | MIT     | A Sugiyama layout of a DAG, with the points of each edge.            |
| `@spline-ts/layout/tree`  | `tree`   | `d3-hierarchy` | ISC     | A tidy tree. The parent of a node is the source of its first edge.   |
| `@spline-ts/layout/force` | `force`  | `d3-force`     | ISC     | A force layout with 300 ticks and a seeded random source.            |
| `@spline-ts/layout/all`   | all four | all four       |         | Registers the four engines. Install all four peers to use it.        |

```bash
npm install elkjs        # for @spline-ts/layout/elk
npm install d3-dag       # for @spline-ts/layout/dag
npm install d3-hierarchy # for @spline-ts/layout/tree
npm install d3-force     # for @spline-ts/layout/force
```

### Why each engine has a subpath

A bundler (Vite, Rollup, webpack) follows each `import()` and each `import` of the code that the
app imports. If one entry referred to the four peers, the app would bundle all four, also when it
uses one engine. The build would also stop when a peer is not installed. Thus:

- The main entry `@spline-ts/layout` imports no engine and has no `import()` (NFR-6).
- Each subpath imports only its own peer. The app bundles only the engines that it imports.
- The `dag`, `tree` and `force` subpaths import their peer statically. When the peer is not
  installed, the bundler of the app stops the build and names the package.
- The `elk` subpath starts the ELK worker. Only on the main thread does it load elkjs, with
  `import()` on the first call. When elkjs is not installed there, the call throws
  `MissingPeerError`. Its message names the npm package to install, and its `packageName`
  property has the name.

`package.json` lists each subpath file in `sideEffects`, so a bundler keeps the registration of
an engine also when the app uses only the name.

### d3-dag and terser

d3-dag 2.0.0 depends on `stringify-object`, and that depends on `quote-js-string`. The code of
`quote-js-string` has `` String.raw`\u{${…}}` ``. terser 5 cannot parse it, and stops with
"Unicode reference out of bounds". Thus a build that minifies with terser fails when the app
imports `@spline-ts/layout/dag` (or `/all`). The default minifier of Vite (Oxc or esbuild)
does not have this problem. With terser, use the `elk` or `tree` engine. Before this change, the
main entry referred to d3-dag, so each app with terser failed, also an app that did not use
`dag`.

### An engine of your own

An engine is an object with a `name` and a `layout(nodes, edges, options)` method that returns a
`Promise<LayoutResult>`. Give it to `layout()` as `engine`, or give it a name with
`registerEngine(name, engine)`.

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
(also the export `@spline-ts/layout/elk-worker`). The `elk` subpath starts it with:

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

### Vite dependency pre-bundling

Vite does not pre-bundle a workspace package. If Vite pre-bundles `@spline-ts/layout` from
`node_modules`, the worker URL can point to the wrong folder in development. Add the package
to `optimizeDeps.exclude`.

## Other exports

- `nodeSize(node)`, `DEFAULT_NODE_SIZE`, `DEFAULT_SPACING`.
- `registerEngine(name, engine)`.
- `MissingPeerError`.
- The types `LayoutOptions`, `LayoutResult`, `LayoutEngine`, `LayoutEngineName`,
  `LayoutDirection`, `LayoutSpacing`, `LayoutNode` and `LayoutEdge`.
