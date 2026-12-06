# Installation

Spline needs ember-source 6.12 or later. The Ember packages are v2 add-ons.

```sh
pnpm add @spline-ts/core @spline-ts/ember
```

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
