# Layout

`@spline-ts/layout` computes the positions of the nodes. `applyLayout` of Flow moves the nodes
to the new positions in an animation.

## Move the nodes with applyLayout

`flow.applyLayout(result, { duration })` takes a map of positions. It moves the nodes in an
animation of `duration` ms (default 300, and 0 with `prefers-reduced-motion`). The move is one
step of the history, so undo puts the nodes back.

The result can come from `layout()`, or from your own code. This example uses a small layout of
its own:

<Example @name="layout-apply" @title="Arrange the nodes in a row" />

```ts
/** A small layout of the app: the nodes in a row, in the order of `nodes`. */
function rowLayout(nodes: readonly Node[]): { positions: Map<string, XYPosition> } {
  return { positions: new Map(nodes.map((node, i) => [node.id, { x: i * 180, y: 100 }])) }
}

/** waitForPromise lets the tests wait for the end of the animation. */
const arrange = (flow: FlowApi<Node>) =>
  waitForPromise(flow.applyLayout(rowLayout(flow.toObject().nodes)))
```

`applyLayout` has a test waiter, so `settled()` and the clicks of a test wait for the end of the
animation. The example also wraps it in `waitForPromise`: the result is the same.

## Compute a layout with layout()

```ts
import { layout } from '@spline-ts/layout'
import { elk } from '@spline-ts/layout/elk'

const result = await layout(nodes, edges, { engine: elk, direction: 'RIGHT' })
await flow.applyLayout(result)
```

Each engine is a subpath: `@spline-ts/layout/elk`, `/dag`, `/tree` and `/force`. Import only the
engines that you use. The main entry imports no engine, so a bundler adds only the engines of
your imports. `@spline-ts/layout/all` registers the four engines by name, for an app that installs
each peer: then `engine: 'elk'` works.

`layout(nodes, edges, options)` returns a `Promise<LayoutResult>`:

- `positions`: the top-left corner of each node that the engine moved. A child position is
  relative to its parent.
- `edges`: the route of each edge, from ELK and d3-dag. `tree` and `force` give no routes.
- `sizes`: the new size of each group node that ELK made larger.

The layout reads `node.measured`, then `width` and `height`, then the initial size, then 150 by 40. Measure the nodes before the layout: apply the `dimensions` changes of `@onNodesChange`.

### The options

| Option       | Default                   | Use                                                  |
| ------------ | ------------------------- | ---------------------------------------------------- |
| `engine`     | (necessary)               | An engine of a subpath, or a registered name.        |
| `direction`  | `'DOWN'`                  | `'RIGHT'`, `'LEFT'`, `'DOWN'` or `'UP'`.             |
| `spacing`    | `{ node: 40, layer: 60 }` | The gap between nodes, and between layers.           |
| `elkOptions` | none                      | ELK options. They replace the options of Spline.     |
| `signal`     | none                      | An `AbortSignal` that stops the layout.              |
| `worker`     | `true` in a browser       | ELK only: run ELK in a worker or on the main thread. |

## The engines and their peers

Each engine is an optional peer. Install only the engines that you use:

| Engine    | Peer           | Licence | What it does                                                       |
| --------- | -------------- | ------- | ------------------------------------------------------------------ |
| `'elk'`   | `elkjs`        | EPL-2.0 | Layers, orthogonal routes and sub-flows. It runs in a worker.      |
| `'dag'`   | `d3-dag`       | MIT     | A Sugiyama layout of a DAG, with the points of each edge.          |
| `'tree'`  | `d3-hierarchy` | ISC     | A tidy tree. The parent of a node is the source of its first edge. |
| `'force'` | `d3-force`     | ISC     | A force layout with a seeded random source.                        |

```sh
pnpm add d3-dag
```

`layout()` loads the engine with `import()` on the first call. A flow that does not call
`layout()` loads no engine. When the peer is not installed, the call throws `MissingPeerError`.
Its `packageName` tells the package to install.

Spline is MIT. elkjs is EPL-2.0. No code of elkjs is in Spline. An app that installs elkjs ships
ELK under the EPL-2.0. The d3 engines are MIT or ISC.

## ELK in a worker

In the browser, ELK runs in a module worker. Vite and Embroider build the worker into the app,
so a strict Content Security Policy (`worker-src 'self'`) works. Do not let Vite pre-bundle
`@spline-ts/layout`: add it to `optimizeDeps.exclude`.

When you install only some engines, mark the other engines as external. Then Vite builds the
app, and a call to a missing engine throws `MissingPeerError`:

```js
// vite.config.mjs: this app installs only d3-hierarchy.
const external = ['elkjs', /^elkjs\//, 'd3-dag', 'd3-force']
export default {
  build: { rollupOptions: { external } },
  worker: { rollupOptions: { external } },
}
```
