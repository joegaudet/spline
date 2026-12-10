# The viewport

The viewport is the pan and the zoom of the pane: `{ x, y, zoom }`. A point of the flow is at
`flow * zoom + (x, y)` on the pane.

<Example @name="concepts-viewport" @title="The viewport API" />

## Pan and zoom

- A drag on the pane pans. With a finger, one finger pans.
- The wheel zooms around the pointer. A pinch zooms with two fingers.
- A double click zooms in.

These arguments of Flow change the behavior:

| Argument             | Default | Use                                         |
| -------------------- | ------- | ------------------------------------------- |
| `@defaultViewport`   | `0,0,1` | The first viewport. Flow reads it one time. |
| `@minZoom`           | `0.1`   | The smallest zoom.                          |
| `@maxZoom`           | `2`     | The largest zoom.                           |
| `@fitView`           | `false` | Fit the view to the nodes one time.         |
| `@panOnDrag`         | `true`  | A drag on the pane pans.                    |
| `@zoomOnScroll`      | `true`  | The wheel zooms.                            |
| `@zoomOnPinch`       | `true`  | A pinch zooms.                              |
| `@zoomOnDoubleClick` | `true`  | A double click zooms in.                    |
| `@onViewportChange`  | none    | Flow calls it after each pan and zoom.      |

## The viewport API

Flow yields its API. Use it in the block of Flow:

```ts
zoomIn = (flow: FlowApi) => flow.zoomIn()
fit = (flow: FlowApi) => flow.fitView({ padding: '20px' })
centerOnC = (flow: FlowApi) => flow.setCenter(975, 420, { zoom: 1 })
```

```gts
<Flow @nodes={{nodes}} @edges={{edges}} as |flow|>
  <Button @variant='outline' @size='sm' type='button' {{on 'click' (fn this.zoomIn flow)}}>Zoom in</Button>
</Flow>
```

The viewport methods are `fitView`, `zoomIn`, `zoomOut`, `zoomTo`, `setViewport`,
`getViewport`, `setCenter` and `viewCenter`. Each method that moves the view takes a
`duration` in milliseconds.

`screenToFlowPosition` changes a point of the page (client pixels) to flow units.
`flowToScreenPosition` does the opposite. Use them to put a new node under the pointer.

## The padding of fitView

The `padding` of `fitView` is pixels (`'20px'`), a part of the pane (`'10%'`), or an object
with a value for each side.

## Culling

Only the nodes and the edges in the view of the pane render. In the example, **C** is far
away. It renders only when the view comes to it. Selected nodes, the node with the focus and
the nodes of a drag always render.
