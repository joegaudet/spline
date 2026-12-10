# @spline-ts/charts

Charts on the Spline engine: Sankey, Treemap, Sunburst, Chord, Gantt, and large-data Scatter and Line on WebGL.

Part of [Spline](https://ember-workbench.dev/spline/), an Ember Workbench tool. The plan is in
[docs/prd/2026-12-06-spline-plan](../../docs/prd/2026-12-06-spline-plan/index.html).

Small charts (bar, line, area and pie) stay in `@ember-joinery/chart`. This package draws only
the relational charts (WI-15) and the large-data charts (WI-16).

## A change to the plan: Glimmer SVG, not the node layer

The plan said that the relational charts use the node and edge layers of Flow. They do not.
Each relational chart is Glimmer SVG. A sankey link, a treemap cell and a chord ribbon are not
the shape of a node with handles, so the node layer does not help them.

- The chart is one `<figure role="img" aria-label="…">`.
- Each mark (a node, a link, a cell, an arc, a group, a ribbon or a task) is in one roving tab
  stop. Its accessible name has its value or its total.
- The arrow keys move the focus to the next or the previous mark. `Home` and `End` go to the
  first and the last mark. The SVG has one `keydown` and one `focusin` listener for all the
  marks.

## Colors and themes

The marks use the Joinery chart tokens `--chart-1` to `--chart-5`. An app with no Joinery theme
gets the shadcn default colors, for the light and the dark scheme (`prefers-color-scheme`, or a
`.dark` class). The text uses `currentColor`. The axes use `--muted-foreground` and `--border`,
as `@ember-joinery/chart` does. The axes and the scales come from d3-scale.

## The relational charts (WI-15)

```gts
import { Sankey, Treemap, Sunburst, Chord, Gantt } from '@spline-ts/charts'

<template>
  <Sankey @nodes={{nodes}} @links={{links}} @label='Energy flow' />
  <Treemap @data={{tree}} @label='Sales by group' />
  <Sunburst @data={{tree}} @label='Sales by group' />
  <Chord @matrix={{matrix}} @names={{names}} @label='Trade between regions' />
  <Gantt @tasks={{tasks}} @label='Release plan' />
</template>
```

| Component  | Arguments                                                                                                                     | Library      |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------- | ------------ |
| `Sankey`   | `@nodes` (`{ id, name?, color? }`), `@links` (`{ source, target, value }`), `@width`, `@height`, `@nodeWidth`, `@nodePadding` | d3-sankey    |
| `Treemap`  | `@data` (`{ name, value?, children? }`), `@width`, `@height`, `@padding`                                                      | d3-hierarchy |
| `Sunburst` | `@data`, `@size`                                                                                                              | d3-hierarchy |
| `Chord`    | `@matrix` (square: `matrix[i][j]` goes from `i` to `j`), `@names`, `@size`                                                    | d3-chord     |
| `Gantt`    | `@tasks` (`{ id, name, start, end, dependencies? }`), `@width`, `@labelWidth`, `@rowHeight`, `@formatDate`                    | d3-scale     |

Each chart also takes `@label` (the accessible name) and `@format` (it writes a value for the
accessible names). A sankey link has a width in proportion to its value. A sankey node has the
name `<name>: <total>`. A Gantt chart draws a path with an arrow from the end of each task to
the start of each task that depends on it.

The layout functions are public, so a test or another renderer can use them:
`sankeyLayout`, `treemapLayout`, `sunburstLayout`, `chordLayout` and `ganttLayout`.

## The large-data charts (WI-16)

```gts
import { Scatter, Line } from '@spline-ts/charts'

<template>
  <Scatter @x={{xs}} @y={{ys}} @label='Latency' @xLabel='time' @yLabel='ms' />
  <Line @x={{xs}} @y={{ys}} @label='Signal' />
</template>
```

- `@x` and `@y` are typed arrays (or any arrays of numbers) of the same length. A chart of
  100,000 points or more is the normal case.
- The chart loads `@spline-ts/webgl` with a dynamic import. It draws on WebGL2, or on a 2D canvas
  when the browser has no WebGL2.
- The wrapper is `<div role="img" aria-label="<label>: <count> points">`.
- The axes are SVG over the canvas, with d3-scale ticks.
- Drag, or one finger, pans the plot. The wheel, or two fingers, zooms around the pointer. The
  plot has `touch-action: none`.
- The tooltip shows the values of the nearest point in the next animation frame. A
  `PointIndex` (a uniform grid) finds the point.
- The other arguments are `@height` (default 320), `@xDomain`, `@yDomain`, `@color`, `@xLabel`,
  `@yLabel`, `@format`, `@pointSize` (Scatter) and `@lineWidth` (Line).

## Tests

The harnesses are in `@spline-ts/test-support`: `SankeyHarness`, `TreemapHarness`,
`SunburstHarness`, `ChordHarness`, `GanttHarness`, `ScatterHarness` and `LineHarness`.
