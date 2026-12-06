# Save and load

`toObject()` of the flow API gives the nodes, the edges and the viewport. Save them as JSON, and
give them back to Flow to load.

<Example @name="recipes-save-load" @title="Save, edit and load the JSON" />

Click **Save**. Change a label in the JSON. Click **Load**. Press Ctrl+Z on the flow to undo the
load.

## Save and load with toObject

```ts
save = (flow: FlowApi) => {
  const { nodes, edges, viewport } = flow.toObject()
  // Keep only what the app needs: not the measured sizes or the selection.
  const plain = nodes.map(({ id, type, position, data }) => ({ id, type, position, data }))
  this.json = JSON.stringify({ nodes: plain, edges, viewport }, null, 2)
}

load = (flow: FlowApi) => {
  try {
    const saved = JSON.parse(this.json) as { nodes: Node[]; edges: Edge[] }
    flow.recordHistory()
    this.nodes = saved.nodes
    this.edges = saved.edges
    this.error = ''
  } catch (error) {
    this.error = `The JSON is not valid: ${(error as Error).message}`
  }
}
```

- `toObject()` gives the nodes with their measured sizes and their selection. Keep only what you
  need.
- `recordHistory()` records one step of the history before a change of the app. Then undo takes
  the load back.
- The JSON comes from outside the app. Check it before you load it.

## JSON Canvas

JSON Canvas is an open format that other tools read. `@spline-ts/io` reads it and writes it:

```ts
import { exportJsonCanvas, importJsonCanvas } from '@spline-ts/io'

const { nodes, edges } = flow.toObject()
const file = JSON.stringify(exportJsonCanvas(nodes, edges))

const loaded = importJsonCanvas(file)
this.nodes = loaded.nodes
this.edges = loaded.edges
```

JSON Canvas has no parents. Its round trip applies to a flow with no `parentId`. See
[Import and export](../layout-and-io/import-export.md).
