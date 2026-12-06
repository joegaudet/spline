# Edges

An edge is an SVG path from a source handle to a target handle.

<Example @name="components-edges" @title="The edge types" />

## The built-in types

| Type         | Path                                          |
| ------------ | --------------------------------------------- |
| `default`    | A bezier curve.                               |
| `straight`   | A straight line.                              |
| `step`       | Horizontal and vertical lines.                |
| `smoothstep` | Horizontal and vertical lines, round corners. |

An edge with no type is a `default` edge. `animated: true` animates the dash of the path.

## A custom edge

An edge component gets `EdgeProps`: the edge, its `source` and `target`, the points of the two
handles (`sourceX`, `sourceY`, `targetX`, `targetY`) and their sides. It computes its path with a
path helper of `@spline-ts/core` and renders `BaseEdge`:

```ts
const pathOf = (sourceX: number, sourceY: number, targetX: number, targetY: number) =>
  getStraightPath({ sourceX, sourceY, targetX, targetY })[0]

const DashedEdge: TOC<{ Element: Element; Args: EdgeProps }> = <template>
  <BaseEdge
    @path={{pathOf @sourceX @sourceY @targetX @targetY}}
    stroke-dasharray='6 4'
    ...attributes
  />
</template>

const edgeTypes = { dashed: DashedEdge }
```

Give the types to Flow with `@edgeTypes={{edgeTypes}}`, and give the edge `type: 'dashed'`.
The path helpers are `getBezierPath`, `getStraightPath` and `getSmoothStepPath`. Each one
returns the path and the point for a label. See [Custom edge](../recipes/custom-edge.md).

## Select and reconnect

A click selects an edge, and Delete deletes it. A selected edge shows a point at each end. A
drag of a point to another handle calls `@onReconnect` with the edge and the new connection.
