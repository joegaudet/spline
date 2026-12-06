---
'@spline-ts/layout': minor
---

Add `layout(nodes, edges, options)`. It calculates new node positions with one of four engines:
ELK (`elk`), d3-dag (`dag`), d3-hierarchy (`tree`) or d3-force (`force`). Each engine is an
optional peer dependency. The function loads the engine on the first call. If the peer is not
installed, the function throws `MissingPeerError` with the name of the package to install. In
the browser, ELK runs in a module worker from the origin of the app. The package contains no
code of an engine.
