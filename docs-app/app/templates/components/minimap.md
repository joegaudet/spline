# MiniMap

`MiniMap` shows all the nodes as rectangles, also the nodes out of the view. A mask shows the
view. A drag on the minimap pans the flow, and the wheel on it zooms.

<Example @name="components-minimap" @title="A minimap of 24 nodes" />

## Use

```gts
<Flow @nodes={{nodes}} as |flow|>
  <flow.MiniMap
    @pannable={{true}}
    @zoomable={{true}}
    @nodeColor={{nodeColor}}
    @width={{160}}
    @height={{100}}
  />
</Flow>
```

`@nodeColor` is a color, or a function of the node:

```ts
const nodeColor = (node: Node) => (node.type === 'input' ? '#be185d' : '#64748b')
```

## Arguments

| Argument                                | Default        | Use                                      |
| --------------------------------------- | -------------- | ---------------------------------------- |
| `@pannable`                             | `false`        | A drag on the minimap pans the flow.     |
| `@inversePan`                           | `false`        | Turns the direction of the pan.          |
| `@zoomable`                             | `false`        | The wheel on the minimap zooms the flow. |
| `@zoomStep`                             | `10`           | The step of a zoom.                      |
| `@nodeColor`, `@nodeStrokeColor`        | the tokens     | A color, or a function of the node.      |
| `@nodeBorderRadius`, `@nodeStrokeWidth` | `5`, `1`       | The shape of a node rectangle.           |
| `@maskColor`, `@maskStrokeColor`        | the tokens     | The colors of the mask.                  |
| `@ariaLabel`                            | `"Mini map"`   | The accessible name.                     |
| `@position`                             | `bottom-right` | A corner of the flow.                    |
| `@width`, `@height`                     | `200`, `150`   | The size, in pixels.                     |

A pan renders only the mask again. A node rectangle reads only its own node.

## Test it

`MiniMapHarness` reads `nodeCount()`, `viewportRect()`, `label()` and `position()`, and does
`dragBy(dx, dy)` and `wheel(deltaY)`.
