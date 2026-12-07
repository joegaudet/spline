# 4. Undo and delete

Flow keeps a history of each user action. A toolbar gives the user buttons for undo, redo and
delete.

<Example @name="tutorial-undo-delete" @title="Undo, redo and delete" />

Select **Count words**. Click **Delete**. Then click **Undo** and **Redo**.

## Use the API

Flow yields its API. Put the toolbar in the block of Flow, and give the API to the actions:

```ts
undo = (flow: FlowApi<StepNode>) => flow.undo()
redo = (flow: FlowApi<StepNode>) => flow.redo()
remove = (flow: FlowApi<StepNode>) => flow.deleteSelection()
```

```gts
<Flow @nodes={{this.nodes}} @edges={{this.edges}} as |flow|>
  <div class='spline-panel spline-panel-top-right'>
    <Button @variant='outline' @size='sm' type='button' disabled={{if flow.canUndo false true}} {{on 'click' (fn this.undo flow)}}>Undo</Button>
    <Button @variant='outline' @size='sm' type='button' disabled={{if flow.canRedo false true}} {{on 'click' (fn this.redo flow)}}>Redo</Button>
    <Button @variant='outline' @size='sm' type='button' {{on 'click' (fn this.remove flow)}}>Delete</Button>
  </div>
</Flow>
```

- `canUndo` and `canRedo` are tracked. The buttons change when the history changes.
- `deleteSelection()` deletes the selected nodes and edges, with the edges of the deleted
  nodes. The Delete key does the same.
- The class `spline-panel spline-panel-top-right` puts the toolbar in a corner of the flow.

The keys also work: Ctrl+Z undoes, and Ctrl+Shift+Z or Ctrl+Y redoes. On macOS, use Cmd.

## Test it

```ts
await (await flow.nodeWithId('count')).click()
await button('Delete').self.click()
await flow.nodeIds.should.deep.equal(['webhook', 'email', 'log'])
await flow.edgeIds.should.deep.equal(['webhook-email'])
await button('Undo').self.click()
await flow.nodeIds.should.deep.equal(['webhook', 'count', 'email', 'log'])
await flow.edgeIds.should.deep.equal(['webhook-count', 'webhook-email', 'count-log'])
await button('Redo').self.click()
await flow.nodeIds.should.deep.equal(['webhook', 'email', 'log'])
```

Next: [Save and load](save-and-load.md).
