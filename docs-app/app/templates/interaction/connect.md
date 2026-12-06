# Connect

A drag from a handle draws a connection line. A drop on a handle of the other type calls
`@onConnect`.

<Example @name="interaction-connect" @title="Refuse a connection" />

Drag from the right side of **A** to the left side of **Locked**. The handle shows the invalid
state, and the drop does not connect. Then drag to **C**.

## Valid connections

`@isValidConnection` gets each connection before Flow accepts it. Return `false` to refuse it:

```ts
isValidConnection = (connection: Connection) =>
  connection.source !== connection.target && connection.target !== 'locked'
```

While the connection line is over a handle, the handle shows its state:

- The class `spline-handle-valid` (green) when the connection is valid.
- The class `spline-handle-invalid` (red) when `@isValidConnection` refuses it.

A drop on an invalid handle does nothing.

## The connection radius

A drop near a handle connects to it. `@connectionRadius` sets the distance, in pixels. The
default is 20. With a finger, the controller finds the handle under the finger.

## Reconnect an edge

Select an edge. Each end of the edge shows a point. Drag a point to another handle. Flow calls
`@onReconnect` with the edge and the new connection.

## Test it

`HandleHarness.dragTo(other, { release: false })` holds the pointer over the other handle.
`validity()` reads the state, and `FlowHarness.releasePointer()` drops:

```ts
const source = await (await flow.nodeWithId('a')).handleOf('source')
const locked = await (await flow.nodeWithId('locked')).handleOf('target')
await source.dragTo(locked, { release: false })
await flow.hasConnectionLine.should.equal(true)
await locked.validity.should.equal('invalid')
await flow.releasePointer()
await edgeList.text.should.equal('Edges: none')
```
