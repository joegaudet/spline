# Installation

Spline needs ember-source 6.12 or later and `@glimmer/component` 2 or later. The Ember packages
are v2 add-ons.

```sh
pnpm add @spline-ts/core @spline-ts/ember
```

`@spline-ts/core` has the change helpers (`updateNodes`, `updateEdges` and `addEdge`) and the
types. `@spline-ts/ember` has the components.

Or copy the source of a component into your app, so that you can change it
([Copy components](copy.md)):

```sh
npx @spline-ts/cli add flow
```

## The styles

`Flow` imports its own styles (`spline.css`). You do not import a CSS file. The styles use
custom properties, so you can change the colors. See [Theming](../recipes/theming.md).

The smallest flow has one node. Flow fills its parent, so give the parent a height:

<Example @name="start-installation" @title="The smallest flow" />

## The other packages

Install only the packages that you use:

| Package             | Install                           | Peers                                                                |
| ------------------- | --------------------------------- | -------------------------------------------------------------------- |
| `@spline-ts/layout` | `pnpm add @spline-ts/layout`      | `elkjs`, `d3-dag`, `d3-hierarchy`, `d3-force`: each one is optional. |
| `@spline-ts/io`     | `pnpm add @spline-ts/io`          | None.                                                                |
| `@spline-ts/charts` | `pnpm add @spline-ts/charts`      | `ember-source` and `@glimmer/component`.                             |
| `@spline-ts/webgl`  | It comes with `@spline-ts/ember`. | None.                                                                |

`@spline-ts/layout` loads a layout engine only when you call `layout()`. Install the engine that
you use. See [Layout](../layout-and-io/layout.md).

## Test support

`@spline-ts/test-support` has a harness for each component. Add it as a dev dependency:

```sh
pnpm add -D @spline-ts/test-support
```

A harness reads a component the way a user sees it:

```ts
const flow = SplineHarness.at(ember(), testId('flow'))
await flow.state.should.equal('ready')
```

See [Testing](../recipes/testing.md).
