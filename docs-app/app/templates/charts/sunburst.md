# Sunburst

A sunburst shows a tree as rings. The center is the root, and each ring is one level of the
tree. It uses d3-hierarchy.

```gts
import { Sunburst } from '@spline-ts/charts'

<template><Sunburst @data={{sales}} @size={{320}} @label='Sales by group' /></template>
```

`@data` has the shape of the [Treemap](treemap.md) data: `{ name, value?, children? }`.

## Arguments

| Argument  | Use                                      |
| --------- | ---------------------------------------- |
| `@data`   | The tree.                                |
| `@size`   | The width and the height, in pixels.     |
| `@label`  | The accessible name.                     |
| `@format` | Writes a value for the accessible names. |

## Test it

`SunburstHarness` reads `arcNames()`. The arrow keys move the focus between the arcs:

```ts
const sunburst = new SunburstHarness(ember())
await sunburst.press('End')
await sunburst.activeName.should.equal('Fruit / Pears: 20')
```
