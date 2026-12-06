# Testing

`@spline-ts/test-support` has a harness for each component. A test reads and drives the
component the way a user does. It does not query the DOM.

```sh
pnpm add -D @spline-ts/test-support
```

<Example @name="recipes-testing" @title="An approval flow" />

## A full test

Open **Test** under the example to read it. This is the test:

```ts
test('a connection from Request to Reject goes to @onConnect', async function () {
  const connections: Connection[] = []
  const record = (connection: Connection) => connections.push(connection)
  await render(<template><ApprovalFlow @onConnect={{record}} /></template>)

  // FlowHarness reads the flow after the render settles.
  const flow = new FlowHarness(ember())
  await flow.state.should.equal('ready')
  await flow.nodeTexts.should.deep.equal(['Request', 'Approve', 'Reject'])

  // NodeHarness finds the handles of a node, and drags a connection between them.
  const request = await flow.nodeWithId('request')
  const reject = await flow.nodeWithId('reject')
  await (await request.handleOf('source')).dragTo(await reject.handleOf('target'))

  // watch() gives a value of the test a `should`, as a harness method has.
  await watch(ember(), () => connections).value.should.deep.equal([
    { source: 'request', sourceHandle: null, target: 'reject', targetHandle: null },
  ])
  await flow.edgeEnds('xy-edge__request-reject').should.deep.equal({
    source: 'request:source',
    target: 'reject:target',
  })

  // The pointer driver sends Pointer Events: here a finger pans the pane.
  const from = await flow.panePoint({ x: 500, y: 280 })
  await drag(from, { x: from.x - 50, y: from.y }, { pointerType: 'touch' })
  await flow.viewportX().should.be.below(0)
  await a11yAuditChecked()
})
```

## The harnesses

| Harness                                                  | What it does                                                                                                                                 |
| -------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `FlowHarness`                                            | Reads the state, the nodes, the edges, the viewport, the selection and the live region. Pans, zooms, draws a selection box and presses keys. |
| `NodeHarness`                                            | Reads the id, the position, the text and the handles. Clicks, drags, resizes and focuses.                                                    |
| `EdgeHarness`                                            | Reads the id, the ends and the selection.                                                                                                    |
| `HandleHarness`                                          | Reads the type, the side, the id and the validity. Drags a connection.                                                                       |
| `PaletteHarness`                                         | Drags an item to the pane, taps it or activates it with Enter.                                                                               |
| `BackgroundHarness`, `ControlsHarness`, `MiniMapHarness` | Read and drive the parts of Flow.                                                                                                            |
| The chart harnesses                                      | Read the marks of each chart. See [Charts](../charts/index.md).                                                                              |

Each harness extends `SplineHarness`. `SplineHarness.at(ember(), selector)` reads any element,
for example an output of your app.

## The pointer driver

The gestures send Pointer Events. Each gesture takes `GestureOptions`:

- `pointerType`: `mouse` (the default), `touch` or `pen`.
- `shiftKey`: hold Shift during the gesture.
- `steps`: the moves between the start and the end. The default is 5.
- `holdMs`: wait after the press, for a long press.
- `release: false`: do not release the pointer. `FlowHarness.releasePointer()` releases it.

The functions `drag`, `tap`, `hover`, `unhover`, `wheel`, `pinch` and `pressKey` take page
points. `FlowHarness.panePoint()` and `toPage()` give a page point.

## watch()

A check of a harness reads the value when it runs, after the render settles. `watch(env, read)`
gives a `should` to a value of the test, for example the calls of a callback:

```ts
await watch(ember(), () => app.nodes.length).value.should.equal(4)
```

## Count the listeners

`ElementProbe` counts the listeners and the modifiers on the node elements. See
[Static nodes](../concepts/static-nodes.md).

## Rules

- Use the harnesses and the `@harnessed-ts/should` matchers. Do not use `assert.*`,
  `expect(...)` or a raw DOM query in a component test.
- Wait for `flow.state.should.equal('ready')` before you read the nodes.
- End a render test with an axe audit.
