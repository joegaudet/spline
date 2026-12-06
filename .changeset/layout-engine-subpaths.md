---
'@spline-ts/layout': minor
---

Move each layout engine to its own subpath: `@spline-ts/layout/elk`, `/dag`, `/tree` and
`/force`. Each subpath exports its engine object (`elk`, `dag`, `tree`, `force`) and imports only
its own peer. `@spline-ts/layout/all` registers the four engines.

The `engine` option of `layout()` now takes an engine object or a name. The import of a subpath
registers the name of its engine. `registerEngine(name, engine)` registers an engine of the app.
A name with no registered engine throws an error that names the subpath to import.

The main entry now has no `import()` and no import of an engine. Before this change, a bundler
added all four peers to an app that used one engine. The build failed when a peer was not
installed. With terser, the build also failed because of d3-dag, also when the app did not use
`dag`.

To update, import the engine from its subpath:
`import { dag } from '@spline-ts/layout/dag'`, then `layout(nodes, edges, { engine: dag })`.
The type `LayoutEngine` is now the engine object. `LayoutEngineName` is the union of the names.
