# Chord

A chord chart shows the flows between the groups of a square matrix. It uses d3-chord.

```gts
import { Chord } from '@spline-ts/charts'

// matrix[i][j] goes from names[i] to names[j].
const matrix = [
  [0, 20, 5],
  [15, 0, 10],
  [5, 8, 0],
]
const names = ['Asia', 'Europe', 'Africa']

<template><Chord @matrix={{matrix}} @names={{names}} @label='Trade between regions' /></template>
```

## Arguments

| Argument  | Use                                                   |
| --------- | ----------------------------------------------------- |
| `@matrix` | A square matrix. `matrix[i][j]` goes from `i` to `j`. |
| `@names`  | The name of each group.                               |
| `@size`   | The width and the height, in pixels.                  |
| `@label`  | The accessible name.                                  |
| `@format` | Writes a value for the accessible names.              |

## Test it

`ChordHarness` reads `groupNames()` and `ribbonNames()`.
