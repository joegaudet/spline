---
'@spline-ts/io': minor
---

The importers and the exporters (FR-9). `importMermaid` reads Mermaid flowcharts and state
diagrams with pele. `importDot` reads Graphviz DOT with `@ts-graphviz/ast`. `importJsonCanvas`
and `importElkJson` read JSON Canvas 1.0 and ELK JSON. Each importer returns nodes and edges in
the shape of `@spline-ts/core`. A node with no position in the file gets `unplaced: true`. A
syntax error throws `ParseError` with its line and column. The importers limit the input size
(1 MB) and the node count (10,000), and they never run code from a file. `exportSvg` writes a
standalone SVG with no script, no event attribute and no `foreignObject`. `exportPng` draws that
SVG on a canvas and returns a PNG `Blob`. `exportJsonCanvas` and `exportElkJson` write the two
JSON formats. A round trip keeps the nodes, the edges, the positions and the sizes.
