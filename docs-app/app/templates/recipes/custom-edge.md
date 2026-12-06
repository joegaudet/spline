# Custom edge

An edge type is a component that gets `EdgeProps`. It computes a path and renders `BaseEdge`.
Give the types to Flow with `@edgeTypes`.

<Example @name="recipes-custom-edge" @title="An edge with a label" />

## Write the component

The path helpers of `@spline-ts/core` return the path and the middle of the path. This edge
draws a label at the middle:

```ts
type PriceEdge = Edge<{ price: string }, 'price'>

/** The path, and the middle of the path for the label. */
const geometry = (
  sourceX: number,
  sourceY: number,
  sourcePosition: Position,
  targetX: number,
  targetY: number,
  targetPosition: Position,
) => {
  const [path, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  })
  return { path, labelX, labelY }
}

const PriceEdgeComponent: TOC<{ Element: Element; Args: EdgeProps<PriceEdge> }> = <template>
  {{#let
    (geometry @sourceX @sourceY @sourcePosition @targetX @targetY @targetPosition)
    as |geo|
  }}
    <BaseEdge @path={{geo.path}} ...attributes />
    <g class='price-label' transform='translate({{geo.labelX}} {{geo.labelY}})'>
      <rect x='-28' y='-11' width='56' height='22' rx='4' fill='#fff' stroke='#1a192b' />
      <text text-anchor='middle' dominant-baseline='central' fill='#1a192b'>{{@data.price}}</text>
    </g>
  {{/let}}
</template>

const edgeTypes = { price: PriceEdgeComponent }
```

```gts
<Flow @nodes={{nodes}} @edges={{edges}} @edgeTypes={{edgeTypes}} />
```

## The path helpers

| Helper              | Path                                          |
| ------------------- | --------------------------------------------- |
| `getBezierPath`     | A bezier curve, as the `default` edge.        |
| `getStraightPath`   | A straight line.                              |
| `getSmoothStepPath` | Horizontal and vertical lines, round corners. |

Each helper returns `[path, labelX, labelY, offsetX, offsetY]`.

## Rules

- Render `BaseEdge` with `...attributes`. It draws the path and a wide, clear path for the
  pointer, and the edge layer finds the edge from it.
- Keep the label in the SVG. Give it a background, so that the text has enough contrast.
- An edge has no listener. A click on it selects it, and the pane controller does it.
