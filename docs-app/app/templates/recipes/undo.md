# Undo

Flow keeps a history. Each user action is one step: a drag, a connection, a deletion, a paste, a
resize and a palette drop. The app can record its own changes too.

<Example @name="recipes-undo" @title="The history API" />

## The history API

| Member                     | Use                                                     |
| -------------------------- | ------------------------------------------------------- |
| `undo()`                   | Undoes the last step.                                   |
| `redo()`                   | Does the last undone step again.                        |
| `canUndo`                  | True when there is a step to undo. It is tracked.       |
| `canRedo`                  | True when there is a step to redo. It is tracked.       |
| `recordHistory()`          | Records a step before a change of the app.              |
| `updateNodeData(id, data)` | Changes the data of a node, as one step of the history. |
| `addNodes(nodes, edges?)`  | Adds nodes and edges, as one step of the history.       |

The keys are Ctrl+Z to undo, and Ctrl+Shift+Z or Ctrl+Y to redo. On macOS, use Cmd.

## Record a change of the app

A change that the app makes to `@nodes` or `@edges` is not a user action of the flow. Call
`recordHistory()` before the change, so that undo takes it back:

```ts
/** A change of the app: record a step of the history first. */
shout = (flow: FlowApi) => {
  flow.recordHistory()
  this.nodes = this.nodes.map(node => ({
    ...node,
    data: { ...node.data, label: String(node.data['label']).toUpperCase() },
  }))
}

/** updateNodeData records its own step. */
rename = (flow: FlowApi) => flow.updateNodeData('b', { label: 'Gamma' })
```

Undo gives the old nodes back through `@onNodesChange` and `@onEdgesChange`. Apply the changes
with `updateNodes` and `updateEdges`, as for each other change.
