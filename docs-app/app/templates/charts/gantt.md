# Gantt

A Gantt chart shows tasks on a time axis. A path with an arrow goes from the end of each task to
the start of each task that depends on it. The time axis uses d3-scale.

```gts
import { Gantt } from '@spline-ts/charts'

const day = (d: number) => new Date(2026, 0, d)
const tasks = [
  { id: 'design', name: 'Design', start: day(1), end: day(5) },
  { id: 'build', name: 'Build', start: day(6), end: day(15), dependencies: ['design'] },
  { id: 'ship', name: 'Ship', start: day(16), end: day(17), dependencies: ['build'] },
]

<template><Gantt @tasks={{tasks}} @label='Release plan' /></template>
```

## Arguments

| Argument      | Use                                                      |
| ------------- | -------------------------------------------------------- |
| `@tasks`      | `{ id, name, start, end, dependencies? }` for each task. |
| `@width`      | The width, in pixels.                                    |
| `@labelWidth` | The width of the column of task names.                   |
| `@rowHeight`  | The height of a row.                                     |
| `@formatDate` | Writes a date for the axis and the accessible names.     |
| `@label`      | The accessible name.                                     |

## Test it

`GanttHarness` reads `taskNames()`, `dependencies()` and `connectedDependencies()`: the
dependencies whose ends touch the two bars.

```ts
const gantt = new GanttHarness(ember())
await gantt.connectedDependencies.should.deep.equal(await gantt.dependencies())
```
