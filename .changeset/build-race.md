---
'@spline-ts/io': patch
'@spline-ts/layout': patch
'@spline-ts/webgl': patch
'@spline-ts/test-support': patch
---

The build of a package that depends on `@spline-ts/core` no longer forces a new build of core. Two
of these builds ran at the same time and wrote the declarations of core together, so a build could
fail at random.
