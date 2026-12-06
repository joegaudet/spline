# Selection and drag

A click selects a node or an edge. A drag moves the selected nodes.

<Example @name="interaction-selection-drag" @title="Select, drag and snap" />

## Select

- A click selects a node or an edge. A click on the pane clears the selection.
- Shift and a click adds a node to the selection, or removes it.
- Shift and a drag on the pane draws a selection box. The box selects each node in it.
- With a finger, press the pane for 500 ms, then move to draw a selection box.
- Ctrl+A (Cmd+A on macOS) selects all the nodes.

The selection goes to `@onNodesChange` and `@onEdgesChange` as `select` changes. `updateNodes`
writes `selected` in each node.

```ts
await (await flow.nodeWithId('a')).click()
await flow.selectedNodeIds.should.deep.equal(['a'])
await (await flow.nodeWithId('b')).click({ shiftKey: true })
await flow.selectedNodeIds.should.deep.equal(['a', 'b'])
await flow.clickPane({ x: 500, y: 280 })
await flow.selectedNodeIds.should.deep.equal([])
await flow.boxSelect({ x: 200, y: 10 }, { x: 360, y: 240 })
await flow.selectedNodeIds.should.deep.equal(['b', 'c'])
```

## Drag

A drag moves the selected nodes, or the node under the pointer.

- In each animation frame, the drag writes the `transform` of the node elements and the paths of
  their edges. It does not change `@nodes`.
- At the end, `@onNodesChange` gets one call with a position change for each node.
- Escape during a drag puts the nodes back. The app gets no position change.
- `@nodesDraggable={{false}}` turns the drag off.

## Snap to a grid

`@snapToGrid={{true}}` puts the nodes on the grid of `@snapGrid` (default `[15, 15]`) during a
drag. Shift and an arrow key also move a node one step of `@snapGrid`.

## Helper lines

`@helperLines={{true}}` shows a line when a side or the center of the dragged node is near a side
or the center of another node. The node snaps to the line.

```ts
const c = await flow.nodeWithId('c')
await c.dragBy(-197, 40, { release: false })
await flow.helperLines.should.deep.equal({ vertical: 0, horizontal: null })
await flow.releasePointer()
await c.position.should.deep.equal({ x: 0, y: 200 })
```

`FlowHarness.helperLines()` gives the x of the vertical line and the y of the horizontal line,
in flow units.
