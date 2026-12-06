---
'@spline-ts/ember': patch
---

`@fitView` fits the view in the next frame after the measure. Before, the fit ran in the
callback of the ResizeObserver. In a narrow pane the fit zooms out, and the new nodes in the
view had no measure in that loop. The browser then reported a ResizeObserver loop error.
