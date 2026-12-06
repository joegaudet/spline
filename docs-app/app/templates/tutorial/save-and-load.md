# 5. Save and load

`toObject()` gives the nodes, the edges and the viewport of the flow. The editor saves them as
JSON, and loads them again.

<Example @name="tutorial-save-load" @title="Save and load the workflow" />

Click **Save**. Move a node. Click **Load**: the node goes back. Click **Undo** to take the load
back.

## Save and load

```ts
save = (flow: FlowApi<StepNode>) => {
  const { nodes, edges } = flow.toObject()
  this.saved = JSON.stringify({ nodes, edges })
}

load = (flow: FlowApi<StepNode>) => {
  if (!this.saved) return
  const { nodes, edges } = JSON.parse(this.saved) as { nodes: StepNode[]; edges: Edge[] }
  flow.recordHistory()
  this.nodes = nodes
  this.edges = edges
}
```

- `toObject()` gives the nodes as the flow has them, with their sizes.
- The load is a change of the app. The flow does not record it. `recordHistory()` records one
  step of the history before the change, so undo takes the load back.
- Send the JSON to a server, or keep it in `localStorage`.

For a file that other tools read, use JSON Canvas. See
[Import and export](../layout-and-io/import-export.md).

Next: [Run](run.md).
