---
'@spline-ts/ember': minor
'@spline-ts/test-support': minor
---

The statechart viewer (FR-14, WI-19). The new entry `@spline-ts/ember/switchyard` exports
`StatechartViewer`. It shows a Switchyard machine as a flow. Each state is a node, each compound
state is a group, and each transition is an edge with its event and its guard. ELK lays out the
machine in a worker, and the `sizes` of the layout give the size of each compound state. The
active states have the accent color and "active" in their accessible name. The edge of each
transition that the machine takes flashes. The viewer is read-only, and pan, zoom and select work.
`@switchyard-ts/core` and `@spline-ts/layout` are optional peers. The main entry does not import
the new entry.

`StatechartHarness` reads the active states, the flashed edges and the labels of a viewer.
