# Palette

`Palette` is a list of node types. A drag of an item to the pane drops a new node there. Enter,
Space or a tap adds the node in the middle of the view.

<Example @name="components-palette" @title="Drag an item to the pane" />

## Use

Put `Palette` in the block of Flow, and give it the yielded flow:

```ts
const items: PaletteItem[] = [
  { type: 'input', label: 'Start', data: { label: 'Start' } },
  { type: 'default', label: 'Step', data: { label: 'Step' } },
  { type: 'output', label: 'End', data: { label: 'End' } },
]
```

```gts
<Flow @nodes={{this.nodes}} @onNodesChange={{this.onNodesChange}} as |flow|>
  <Palette @flow={{flow}} @items={{items}} @label='Add a node' />
</Flow>
```

A new node goes to `@onNodesChange` as an `add` change, in one step of the history.

## Arguments

| Argument      | Use                                                                                                                         |
| ------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `@flow`       | The flow, as `Flow` yields it.                                                                                              |
| `@items`      | The items: `{ type, label, data?, description? }`.                                                                          |
| `@label`      | The accessible name of the list. Default "Nodes".                                                                           |
| `@createNode` | `(item, position, id) => Node`. It makes the node of a drop. The default makes a node of the type and the data of the item. |

## Test it

`PaletteHarness` drags an item with a mouse or a finger, and activates an item with the
keyboard:

```ts
const palette = new PaletteHarness(ember())
await palette.labels.should.deep.equal(['Start', 'Step', 'End'])
await palette.dragItemTo('Step', await flow.panePoint({ x: 400, y: 120 }))
await count.text.should.equal('Nodes: 2')
await palette.dragItemTo('End', await flow.panePoint({ x: 400, y: 240 }), {
  pointerType: 'touch',
})
await count.text.should.equal('Nodes: 3')
await palette.activate('Start')
await count.text.should.equal('Nodes: 4')
```
