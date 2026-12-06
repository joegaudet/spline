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
pnpm build && pnpm --filter test-app build         # build Spline and the test app
pnpm bench:build                                   # build the React Flow page
node bench/serve.mjs test-app/dist 4181 &          # serve the Spline page at /bench
node bench/serve.mjs bench/react-flow/dist 4180 &  # serve the React Flow page
pnpm bench --url http://127.0.0.1:4181/bench --compare http://127.0.0.1:4180/
```

The Spline page is the `/bench` route of `test-app` (`test-app/app/bench/`). A path of an app
route has no file, so `serve.mjs` gives it `index.html`. The page removes the CSS rules that are
not for Spline: the test app loads the Joinery CSS for its stories, and the React Flow page has
only the CSS of React Flow.

The Spline page has the scenarios that the flow can run. In WI-4 the flow is read-only, so it
has only the mount scenarios: pan and zoom come with WI-5, the drag with WI-8.

## The scenarios

| Name        | Graph  | Work                                                 |
| ----------- | ------ | ---------------------------------------------------- |
| `mount-1k`  | 1,000  | Mount the flow, then two frames.                     |
| `mount-5k`  | 5,000  | The same.                                            |
| `mount-10k` | 10,000 | The same.                                            |
| `fit-1k`    | 1,000  | Mount at zoom 0.13: each node is in the view.        |
| `pan-10k`   | 10,000 | 60 frames of pan. `prepare` mounts the flow.         |
| `zoom-10k`  | 10,000 | 60 frames of zoom out, from 1 to 0.3.                |
| `drag-5k`   | 5,000  | Drag the first node for 60 frames, one move a frame. |

React Flow gets its fast settings for large graphs: uncontrolled nodes and
`onlyRenderVisibleElements`. Spline culls by default. React Flow renders all the nodes once to
measure them, and then culls. Spline culls before the first render.
