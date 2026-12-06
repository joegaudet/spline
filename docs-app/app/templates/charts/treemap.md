# Treemap

A treemap shows a tree as nested rectangles. The area of a cell is in proportion to its value. It
uses d3-hierarchy.

```gts
import { Treemap } from '@spline-ts/charts'

const sales = {
  name: 'All',
  children: [
    {
      name: 'Fruit',
      children: [
        { name: 'Apples', value: 40 },
        { name: 'Pears', value: 20 },
      ],
    },
    { name: 'Bread', value: 30 },
    { name: 'Milk', value: 10 },
  ],
}

<template><Treemap @data={{sales}} @label='Sales by group' /></template>
```

## Arguments

| Argument            | Use                                      |
| ------------------- | ---------------------------------------- |
| `@data`             | The tree: `{ name, value?, children? }`. |
| `@width`, `@height` | The size, in pixels.                     |
| `@padding`          | The space between two cells.             |
| `@label`            | The accessible name.                     |
| `@format`           | Writes a value for the accessible names. |

## Test it

`TreemapHarness` reads `cellNames()` and `cellAreas()`.

```ts
const treemap = new TreemapHarness(ember())
await treemap.label.should.equal('Sales by group')
await treemap.press('ArrowDown')
await treemap.activeName.should.equal('Fruit / Pears: 20')
```
