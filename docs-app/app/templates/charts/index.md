# Charts

`@spline-ts/charts` draws the charts that need a graph engine or a WebGL layer:

- The relational charts: [Sankey](sankey.md), [Treemap](treemap.md), [Sunburst](sunburst.md),
  [Chord](chord.md) and [Gantt](gantt.md). Each one is Glimmer SVG.
- The large-data charts: [Scatter](scatter.md) and [Line](line.md). They draw 100,000 points
  or more on WebGL2.

Small charts (bar, line, area and pie) are in `@ember-joinery/chart`.

```sh
pnpm add @spline-ts/charts
```

Or copy the source of a chart into your app, so that you can change it
([Copy components](../getting-started/copy.md)):

```sh
npx @spline-ts/cli add sankey
```

## Accessibility

- A relational chart is one `<figure role="img">` with the name of `@label`.
- Each mark (a node, a link, a cell, an arc, a group, a ribbon or a task) is in one roving tab
  stop. Its accessible name has its value or its total.
- The arrow keys move the focus to the next or the previous mark. Home and End go to the first
  and the last mark.
- A large-data chart is `<div role="img">` with the name `<label>: <count> points`.

Each chart takes `@label` (the accessible name) and `@format` (it writes a value for the
accessible names).

## Colors and themes

The marks use the Joinery chart tokens `--chart-1` to `--chart-5`. With no Joinery theme, the
charts use the shadcn default colors, for the light and the dark scheme (`prefers-color-scheme`
or a `.dark` class). The text uses `currentColor`. The axes use `--muted-foreground` and
`--border`.

## The layout functions

The layout functions are public, so a test or another renderer can use them: `sankeyLayout`,
`treemapLayout`, `sunburstLayout`, `chordLayout` and `ganttLayout`.

## Test a chart

Each chart has a harness in `@spline-ts/test-support`. The relational chart harnesses have
`label()`, `role()`, `marks(kind)`, `markNames(kind)`, `tabStops()`, `activeName()` and
`press(key)`.
