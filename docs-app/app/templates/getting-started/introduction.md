# Introduction

Spline is the Ember Workbench tool for flowcharts, node editors and the charts that need a graph
engine. It draws with the Glimmer renderer, and it is a port of `@xyflow/system`, the engine of
React Flow.

## What Spline does

- It draws node-and-edge diagrams: flowcharts, workflow editors, state machines and pipelines.
- A node has no event listener until the pointer or the focus comes to it. One controller on the
  pane gets each event.
- It lays out a graph with ELK, d3-dag, d3-hierarchy or d3-force.
- It draws graphs of 10,000 nodes in the DOM, and more on a WebGL layer.
- It draws relational charts (Sankey, Treemap, Sunburst, Chord, Gantt) and large-data charts.

## The packages

| Package                   | Contents                                                              |
| ------------------------- | --------------------------------------------------------------------- |
| `@spline-ts/core`         | The engine: the node store, geometry, edge paths and the controllers. |
| `@spline-ts/ember`        | `Flow`, the node and edge layers, `Handle`, `Controls`, `MiniMap`.    |
| `@spline-ts/webgl`        | The WebGL2 layer for large graphs and large-data charts.              |
| `@spline-ts/layout`       | The layout engines, each an optional peer.                            |
| `@spline-ts/io`           | Import and export: Mermaid, DOT, JSON Canvas, ELK JSON, SVG, PNG.     |
| `@spline-ts/charts`       | The relational charts and the large-data charts.                      |
| `@spline-ts/test-support` | Harnesses for your tests.                                             |

## Status

Spline is not released yet. The plan is in the
[Spline knowledge base](https://github.com/joegaudet/spline/tree/main/docs).
