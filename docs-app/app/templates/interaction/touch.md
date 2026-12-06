# Touch

Each gesture of Spline works with a mouse, a pen and a finger (ADR-0001, NFR-8).

<Example @name="interaction-touch" @title="Use the flow with a finger" />

## The gestures

| Gesture              | Mouse               | Finger                                                    |
| -------------------- | ------------------- | --------------------------------------------------------- |
| Select a node        | Click.              | Tap.                                                      |
| Drag a node          | Drag the node.      | Drag the node with one finger.                            |
| Pan                  | Drag the pane.      | Drag the pane with one finger.                            |
| Zoom                 | Wheel.              | Pinch with two fingers.                                   |
| Selection box        | Shift and a drag.   | Press for 500 ms, then move.                              |
| Connect              | Drag from a handle. | Drag from a handle. The handle under the finger connects. |
| A button of Controls | Click.              | Tap. It acts on `pointerup`.                              |

## The page does not scroll

The pane has `touch-action: none`. A finger on the flow pans and zooms only the flow. The page
stays where it is.
Give the flow a size that leaves space to scroll the page.

## Test it

The pointer driver of `@spline-ts/test-support` sends Pointer Events. Give
`{ pointerType: 'touch' }` to a gesture of a harness:

```ts
const touch = { pointerType: 'touch' } as const
await (await flow.nodeWithId('a')).click(touch)
await flow.selectedNodeIds.should.deep.equal(['a'])
await (await flow.nodeWithId('c')).dragBy(40, 20, touch)
await (await flow.nodeWithId('c')).position.should.deep.equal({ x: 280, y: 180 })

const source = await (await flow.nodeWithId('a')).handleOf('source')
const target = await (await flow.nodeWithId('b')).handleOf('target')
await source.dragTo(target, touch)
await flow.edgeIds.should.deep.equal(['xy-edge__a-b'])

await flow.panBy(-60, 0, { ...touch, from: { x: 500, y: 280 } })
await flow.viewportX().should.be.below(0)
await new ControlsHarness(ember()).zoomIn(touch)
await flow.zoom.should.equal(1.2)
```
