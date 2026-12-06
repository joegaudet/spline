# Keyboard and screen readers

The flow is one tab stop. The arrow keys move the focus between the nodes. A live region tells
each change to a screen reader (FR-13).

<Example @name="interaction-keyboard" @title="Use the flow with the keyboard" />

Press Tab to put the focus on the flow. Use the arrow keys. Hold Shift and press an arrow key to
move a node.

## The keys

| Key                            | Action                                                       |
| ------------------------------ | ------------------------------------------------------------ |
| Arrow keys                     | Move the focus to the nearest node in that direction.        |
| Shift and an arrow key         | Move the selected nodes (or the focused node) a grid step.   |
| Enter or Space                 | Select the focused node. With Shift, add it.                 |
| Delete or Backspace            | Delete the selection, with the edges of the deleted nodes.   |
| Ctrl+Z, Ctrl+Shift+Z or Ctrl+Y | Undo, redo.                                                  |
| Ctrl+C, Ctrl+X, Ctrl+V         | Copy, cut, and paste at the pointer.                         |
| Ctrl+A                         | Select all the nodes.                                        |
| Ctrl+G, Ctrl+Shift+G           | Put the selection in a group, take the nodes out of a group. |
| Escape                         | Clear the selection, or cancel a gesture.                    |

On macOS, use Cmd in place of Ctrl.

## The tab stop

Only one node has `tabindex="0"`: the node with the focus, or the first node. The other nodes
have `tabindex="-1"`. So Tab goes into the flow and out of it with one press. A node out of the
view mounts when the focus goes to it.

## The accessible names

Each node has `role="group"` and an accessible name: `ariaLabel` of the node, then
`data.label`, then the id. The pane has `role="application"` and the name of `@ariaLabel`.

## The live region

The flow has a live region (`role="status"`). It tells each move, connection, deletion, paste,
undo and redo. `@texts` changes these texts, for example for a translation:

```ts
const texts: Partial<FlowTexts> = {
  moved: (label, { x, y }) => `${label} is now at ${Math.round(x)}, ${Math.round(y)}.`,
  deleted: nodes => `Removed ${nodes} ${nodes === 1 ? 'step' : 'steps'}.`,
}
```

The texts are `moved`, `moveMany`, `connected`, `deleted`, `pasted`, `resized`, `undone`,
`redone`, `grouped` and `collapsed`. `DEFAULT_TEXTS` has the English texts.

## Test it

```ts
await flow.tabStops.should.deep.equal(['plan'])
await flow.focusNode('plan')
await flow.press('ArrowRight')
await flow.focusedNodeId.should.equal('build')
await flow.press('ArrowDown', { shiftKey: true })
await (await flow.nodeWithId('build')).position.should.deep.equal({ x: 180, y: 80 })
await flow.liveText.should.equal('Step 2: Build is now at 180, 80.')
await flow.press('z', { ctrlKey: true })
await (await flow.nodeWithId('build')).position.should.deep.equal({ x: 180, y: 60 })
```
