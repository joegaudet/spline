# @spline-ts/core

The flow engine of Spline: the node store, geometry, edge paths, viewport math, the spatial index
and the input controllers. It imports nothing from Ember, so it runs in Node and in a worker.

Part of [Spline](https://ember-workbench.dev/spline/), an Ember Workbench tool. The plan is in
[docs/prd/2026-12-06-spline-plan](../../docs/prd/2026-12-06-spline-plan/index.html).

## A port of @xyflow/system

Most of this package is a port of `@xyflow/system` 1.0.1 (MIT, Copyright (c) 2019-2025 webkid
GmbH). [PORT_MAP.md](PORT_MAP.md) names each ported file, its upstream file and the changes.
`pnpm upstream:diff` at the root shows what changed upstream after the pinned version. The
copyright is in NOTICE, and each package ships NOTICE.

## The node store

`NodeStore` replaces upstream `adoptUserNodes`. Upstream builds the node lookup and the parent
lookup again for each change. `NodeStore` keeps them, and it calculates again only the changed
nodes and their descendants.

```ts
import { NodeStore } from '@spline-ts/core'

const store = new NodeStore({ nodeOrigin: [0, 0] })
store.setNodes(nodes) // the full list: it finds the changed nodes by object identity
store.updateNodes([moved]) // only these nodes, for example at the end of a drag
store.removeNodes(['a', 'b'])
store.nodeLookup.get('a')?.internals.positionAbsolute
```

Each call returns the ids of the internal nodes that changed. For the `basic` and `manual`
z-index modes, the lookups are the same as those of `adoptUserNodes`. Property tests in
`tests/store/node-store.test.ts` compare the two.
