---
'@spline-ts/charts': minor
---

The relational charts (WI-15) and the large-data charts (WI-16). `Sankey`, `Treemap`,
`Sunburst`, `Chord` and `Gantt` are Glimmer SVG with d3-sankey, d3-hierarchy, d3-chord and
d3-scale. Each chart is one image with an accessible name, and its marks are one roving tab
stop. `Scatter` and `Line` take typed arrays and draw on `@spline-ts/webgl`, which they load
with a dynamic import. Drag or one finger pans, and the wheel or two fingers zooms. The tooltip
shows the nearest point in the next frame. The colors are the Joinery chart tokens.
