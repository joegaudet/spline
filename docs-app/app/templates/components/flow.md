# Flow

`Flow` renders the nodes, the edges and the handles. The user pans, zooms, selects, drags and
connects, with a mouse, a pen or a finger.

<Example @name="components-flow" @title="Flow with a grid, a zoom range and controls" />

Drag the **Default** node. It snaps to the grid of 20 flow units.

```gts
<Flow
  @nodes={{this.nodes}}
  @edges={{this.edges}}
  @onNodesChange={{this.onNodesChange}}
  @defaultViewport={{VIEWPORT}}
  @minZoom={{0.5}}
  @maxZoom={{1.5}}
  @snapToGrid={{true}}
  @snapGrid={{GRID}}
  @ariaLabel='Flow arguments'
  as |flow|
>
  <flow.Background @variant='lines' @gap={{20}} />
  <flow.Controls />
</Flow>
```

Flow fills its parent. Give the parent a size.

## The arguments

### The graph

| Argument                | Type                    | Default | Use                                                                        |
| ----------------------- | ----------------------- | ------- | -------------------------------------------------------------------------- |
| `@nodes`                | `Node[]`                | `[]`    | The nodes. Give a new array when the graph changes.                        |
| `@edges`                | `Edge[]`                | `[]`    | The edges.                                                                 |
| `@nodeTypes`            | `Record<string, Comp.>` | none    | The node components by type. See [Custom node](../recipes/custom-node.md). |
| `@edgeTypes`            | `Record<string, Comp.>` | none    | The edge components by type. See [Edges](edges.md).                        |
| `@nodeOrigin`           | `[number, number]`      | `[0,0]` | The point of a node that its position gives. Read one time.                |
| `@nodeExtent`           | `CoordinateExtent`      | none    | The area that the nodes must stay in. Read one time.                       |
| `@elevateNodesOnSelect` | `boolean`               | `true`  | Put a selected node over the others. Read one time.                        |

### The callbacks

| Argument             | Flow calls it                                                          |
| -------------------- | ---------------------------------------------------------------------- |
| `@onNodesChange`     | With the changes of the nodes: sizes, positions, selection, deletions. |
| `@onEdgesChange`     | With the changes of the edges: selection, additions and deletions.     |
| `@onConnect`         | With a new connection, after a drag between two handles.               |
| `@onReconnect`       | With an edge and its new connection, after a drag of the edge end.     |
| `@isValidConnection` | Before a connection. Return `false` to refuse it.                      |
| `@onViewportChange`  | With the viewport, after each pan and zoom.                            |
| `@onDelete`          | With the deleted nodes and edges, after a deletion.                    |
| `@onKeyDown`         | With each key press on the pane that the flow does not use.            |

### The viewport

| Argument             | Default | Use                                      |
| -------------------- | ------- | ---------------------------------------- |
| `@defaultViewport`   | `0,0,1` | The first viewport. Read one time.       |
| `@minZoom`           | `0.1`   | The smallest zoom.                       |
| `@maxZoom`           | `2`     | The largest zoom.                        |
| `@fitView`           | `false` | Fit the view to the nodes one time.      |
| `@fitViewOptions`    | none    | The padding, the duration and the nodes. |
| `@panOnDrag`         | `true`  | A drag on the pane pans.                 |
| `@zoomOnScroll`      | `true`  | The wheel zooms.                         |
| `@zoomOnPinch`       | `true`  | A pinch zooms.                           |
| `@zoomOnDoubleClick` | `true`  | A double click zooms in.                 |

### The editing

| Argument              | Default    | Use                                                         |
| --------------------- | ---------- | ----------------------------------------------------------- |
| `@nodesDraggable`     | `true`     | The user can drag the nodes.                                |
| `@nodesConnectable`   | `true`     | The user can connect the handles.                           |
| `@elementsSelectable` | `true`     | The user can select nodes and edges.                        |
| `@snapToGrid`         | `false`    | A drag puts the nodes on the grid.                          |
| `@snapGrid`           | `[15, 15]` | The grid, in flow units. The arrow keys also use this step. |
| `@helperLines`        | `false`    | A drag shows helper lines and snaps to the other nodes.     |
| `@connectionRadius`   | `20`       | A connection snaps to a handle in this distance, in pixels. |

### Other arguments

| Argument        | Default               | Use                                                                                                   |
| --------------- | --------------------- | ----------------------------------------------------------------------------------------------------- |
| `@ariaLabel`    | `"Flow"`              | The accessible name of the pane.                                                                      |
| `@texts`        | `DEFAULT_TEXTS`       | The texts of the live region. See [Keyboard](../interaction/keyboard.md).                             |
| `@lodThreshold` | `0.25` at 2,000 nodes | Below this zoom, a canvas draws the nodes. See [Level of detail](../large-graphs/level-of-detail.md). |

## The block

Flow yields its API and its parts:

- The parts with the flow bound: `flow.Background`, `flow.Controls` and `flow.MiniMap`.
- The viewport API: `fitView`, `zoomIn`, `zoomOut`, `zoomTo`, `setViewport`, `getViewport`,
  `setCenter`, `viewCenter`, `screenToFlowPosition` and `flowToScreenPosition`.
- The graph: `getNode`, `getEdge` and `toObject`.
- The editor: `undo`, `redo`, `canUndo`, `canRedo`, `recordHistory`, `addNodes`,
  `deleteSelection`, `updateNodeData`, `copy`, `paste`, `groupSelection`, `ungroupSelection`,
  `toggleCollapse`, `uniqueId` and `applyLayout`.

## The state

The flow element has `data-state`:

- `empty`: the flow has no nodes.
- `measuring`: a node in the view has no size yet.
- `ready`: each node in the view has its size.

`FlowHarness.state` reads it in a test.
