# 3. Palette

A palette lists the kinds. The user drags a kind to the pane to add a step.

<Example @name="tutorial-palette" @title="Add steps from the palette" />

## Make the items

Make one item for each kind. `createNode` makes the node of a drop. The palette gives it a unique
id and the position of the drop:

```ts
const items: PaletteItem[] = Object.entries(KINDS).map(([type, kind]) => ({
  type,
  label: kind.label,
}))

const createNode = (item: PaletteItem, position: XYPosition, id: string): StepNode => ({
  id,
  type: item.type,
  position,
  data: { label: item.label },
})
```

## Put the palette in the flow

```gts
<Flow @nodes={{this.nodes}} @nodeTypes={{nodeTypes}} as |flow|>
  <Palette @flow={{flow}} @items={{items}} @createNode={{createNode}} @label='Steps' />
</Flow>
```

The new node goes to `@onNodesChange` as an `add` change. With the keyboard, focus an item and
press Enter: the node goes to the middle of the view.

Next: [Undo and delete](undo-and-delete.md).
