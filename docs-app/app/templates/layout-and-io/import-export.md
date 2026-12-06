# Import and export

`@spline-ts/io` reads Mermaid, Graphviz DOT, JSON Canvas and ELK JSON. It writes SVG, PNG, JSON
Canvas and ELK JSON.

```sh
pnpm add @spline-ts/io
```

## Import

Each importer returns the nodes and the edges in the shape of Spline:

```ts
import { importMermaid } from '@spline-ts/io'
import { layout } from '@spline-ts/layout'
import { elk } from '@spline-ts/layout/elk'

const graph = importMermaid('flowchart LR\n  A[Start] --> B{OK?}')
// graph.nodes: A (type 'rect') and B (type 'diamond'), each with `unplaced: true`
// graph.edges: [{ id: 'A-B', source: 'A', target: 'B' }]
// graph.direction: 'LR', graph.needsLayout: true

if (graph.needsLayout) {
  const { positions } = await layout(graph.nodes, graph.edges, {
    engine: elk,
    direction: 'RIGHT',
  })
  // Give each node its position, then give the nodes to Flow.
}
```

| Function                            | Input                                                            |
| ----------------------------------- | ---------------------------------------------------------------- |
| `importMermaid(text, options?)`     | Mermaid `flowchart`, `graph`, `stateDiagram`, `stateDiagram-v2`. |
| `importDot(text, options?)`         | Graphviz `graph` and `digraph`.                                  |
| `importJsonCanvas(input, options?)` | JSON Canvas 1.0, as a string or an object.                       |
| `importElkJson(input, options?)`    | ELK JSON, as a string or an object.                              |

- `data.label` is plain text. Spline shows it as text. HTML in a label stays text.
- A group (a Mermaid subgraph, a DOT cluster, a JSON Canvas group) is a `group` node. A child has
  `parentId`.
- A node with no position in the file has `unplaced: true`, and `needsLayout` is `true`. Give
  the nodes to `layout()` before you show them.

### Errors and limits

- A syntax error throws `ParseError`, with `line`, `column` and `message`. For JSON with a bad
  shape, `path` tells the bad value.
- An input over a limit throws `ImportLimitError`. The options are `maxBytes` (default 1 MB) and
  `maxNodes` (default 10,000).
- The importers read the text. They never run code from it.

```ts
try {
  importMermaid(text, { maxBytes: 256 * 1024, maxNodes: 2000 })
} catch (error) {
  if (error instanceof ParseError) showError(error.line, error.column, error.message)
}
```

## Export

```ts
import { exportSvg, exportPng, exportJsonCanvas, exportElkJson } from '@spline-ts/io'

const { nodes, edges } = flow.toObject()
const svg = exportSvg(nodes, edges, { direction: 'LR', title: 'Order flow' })
const png = await exportPng(svg, { scale: 2 }) // a Blob, in a browser
const canvas = JSON.stringify(exportJsonCanvas(nodes, edges))
const graph = exportElkJson(nodes, edges, { layoutOptions: { 'elk.direction': 'RIGHT' } })
```

- `exportSvg` returns a standalone SVG string. `nodeSvg: node => string | undefined` draws a
  node. It must return pure SVG and escape its text. The SVG has no script, no `on*`
  attribute and no `<foreignObject>`.
- `exportPng(svg, { scale?, background? })` draws the SVG on a canvas and returns a
  `Promise<Blob>`. It needs a browser.
- `exportJsonCanvas` writes absolute, integer positions.
- `exportElkJson` nests the children and writes a handle as the port `<node>:<handle>`.

`importJsonCanvas(exportJsonCanvas(nodes, edges))` and `importElkJson(exportElkJson(nodes, edges))`
give the same nodes, edges, positions and sizes. JSON Canvas has no parents, so its round trip
applies to a flow with no `parentId`.

See [Save and load](../recipes/save-and-load.md) for a save button with `toObject`.
