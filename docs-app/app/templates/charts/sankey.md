# Sankey

A sankey chart shows flows between nodes. The width of a link is in proportion to its value. It
uses d3-sankey.

```gts
import { Sankey } from '@spline-ts/charts'

const nodes = [
  { id: 'solar', name: 'Solar' },
  { id: 'wind', name: 'Wind' },
  { id: 'grid', name: 'Grid' },
  { id: 'homes', name: 'Homes' },
]
const links = [
  { source: 'solar', target: 'grid', value: 30 },
  { source: 'wind', target: 'grid', value: 50 },
  { source: 'grid', target: 'homes', value: 80 },
]

<template><Sankey @nodes={{nodes}} @links={{links}} @label='Energy flow' /></template>
```

## Arguments

| Argument            | Use                                        |
| ------------------- | ------------------------------------------ |
| `@nodes`            | `{ id, name?, color? }` for each node.     |
| `@links`            | `{ source, target, value }` for each link. |
| `@width`, `@height` | The size, in pixels.                       |
| `@nodeWidth`        | The width of a node bar.                   |
| `@nodePadding`      | The space between two nodes of a column.   |
| `@label`            | The accessible name.                       |
| `@format`           | Writes a value for the accessible names.   |

A node has the accessible name `<name>: <total>`.

## Test it

```ts
const sankey = new SankeyHarness(ember())
await sankey.label.should.equal('Energy flow')
await sankey.nodeNames.should.deep.equal(['Solar: 30', 'Wind: 50', 'Grid: 80', 'Homes: 80'])
await sankey.linkWidthSpread.should.equal(1)
```

`SankeyHarness` also has `linkNames()`, `linkValues()` and `linkWidths()`.
`linkWidthSpread()` is 1 when each link width is in proportion to its value.
