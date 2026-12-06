# The Spline bench

The harness of Lattice (Lattice ADR 0008), with React Flow 13 as the reference product (WI-2 of
the plan). A page exposes `window.__splineBench = { scenarios, run(name), prepare?(name) }`.
`bench/run.mjs` loads a fresh page for each run and each scenario, calls `prepare(name)` (not
measured), then measures `run(name)`: the wall time, the long tasks, the frames and the heap
after a garbage collection.

| File                      | Contents                                                        |
| ------------------------- | --------------------------------------------------------------- |
| `run.mjs`                 | The harness. `--compare` gives ratios; `--baseline` gates them. |
| `fixtures/graph.mjs`      | The scenarios and their seeded graphs. Both pages import it.    |
| `fixtures/self-test.html` | Dummy scenarios for the tests of the harness.                   |
| `react-flow/`             | The React Flow 13 page, with the scenarios of the Spline page.  |
| `serve.mjs`               | A static server: module scripts do not load from `file://`.     |

## Run it

```bash
pnpm bench:build                                   # build the React Flow page
node bench/serve.mjs bench/react-flow/dist 4180 &  # serve it
pnpm bench --url <the Spline page> --compare http://127.0.0.1:4180/
```

The Spline page comes with WI-4, in `test-app`. Until then, `--url http://127.0.0.1:4180/`
measures React Flow alone.

## The scenarios

| Name        | Graph  | Work                                                 |
| ----------- | ------ | ---------------------------------------------------- |
| `mount-1k`  | 1,000  | Mount the flow, then two frames.                     |
| `mount-5k`  | 5,000  | The same.                                            |
| `mount-10k` | 10,000 | The same.                                            |
| `pan-10k`   | 10,000 | 60 frames of pan. `prepare` mounts the flow.         |
| `zoom-10k`  | 10,000 | 60 frames of zoom out, from 1 to 0.3.                |
| `drag-5k`   | 5,000  | Drag the first node for 60 frames, one move a frame. |

React Flow gets its fast settings for large graphs: uncontrolled nodes and
`onlyRenderVisibleElements`.
