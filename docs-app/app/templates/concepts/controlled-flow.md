# The controlled flow

Flow is controlled, as React Flow is. It does not change `@nodes` or `@edges`. It tells the app
what changed, and the app keeps the new lists.

<Example @name="concepts-controlled-flow" @title="Changes, connections and deletions" />

Drag from the right side of **Source B** to the left side of **Sink C**. Then click the first
edge and press Delete.

## The three callbacks

| Argument         | Flow calls it with                                                    | Apply it with |
| ---------------- | --------------------------------------------------------------------- | ------------- |
| `@onNodesChange` | `NodeChange[]`: sizes, positions, selection, additions and deletions. | `updateNodes` |
| `@onEdgesChange` | `EdgeChange[]`: selection, additions and deletions.                   | `updateEdges` |
| `@onConnect`     | A `Connection`: `source`, `sourceHandle`, `target`, `targetHandle`.   | `addEdge`     |

```ts
@tracked nodes: Node[] = [
  node('a', 'Source A', 0, 0),
  node('b', 'Source B', 0, 120),
  node('c', 'Sink C', 260, 60),
]
@tracked edges: Edge[] = [{ id: 'a-c', source: 'a', target: 'c' }]

onNodesChange = (changes: NodeChange<Node>[]) => {
  this.nodes = updateNodes(this.nodes, changes)
}

onEdgesChange = (changes: EdgeChange<Edge>[]) => {
  this.edges = updateEdges(this.edges, changes)
}

onConnect = (connection: Connection) => {
  this.edges = addEdge(connection, this.edges)
}
```

`addEdge` gives the new edge the id `xy-edge__<source>-<target>`, as React Flow does. It does not
add an edge that is already in the list.

## Why the flow is controlled

- The app has the only copy of the graph. It can save it, send it to a server or check it.
- The app can refuse a change. For example, it can keep a node out of an area, or refuse a
  deletion.
- Flow finds the changed nodes by object identity. `updateNodes` keeps each node that did not
  change, so only the changed nodes render again (DEC-8).

## A drag commits once

A drag does not call `@onNodesChange` in each frame. It moves the node elements with
`style.transform` in each animation frame. At the end of the drag, Flow calls `@onNodesChange`
one time, with a position change for each moved node.

## Sizes

Flow measures each node. A new size goes to `@onNodesChange` as a `dimensions` change, and
`updateNodes` writes it in `node.measured`. Apply these changes too: a layout and `fitView` use
the sizes.
