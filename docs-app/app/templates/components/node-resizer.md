# NodeResizer

`NodeResizer` puts eight controls on a node: four corners and four sides. A drag of a control
resizes the node. The resizer has no listener: the pane controller does the resize.

<Example @name="components-node-resizer" @title="Resize a note" />

Click the note to select it. Then drag a corner or a side.

## Use

Put `NodeResizer` in the node component, in `{{#if @engaged}}`. Then only the engaged node mounts
the controls.

```gts
const NoteNodeComponent: TOC<{ Args: NodeProps<NoteNode> }> = <template>
  <Handle @type='target' @position='left' />
  <div class='note' style={{NOTE_STYLE}}>{{@data.label}}</div>
  {{#if @engaged}}
    <NodeResizer @minWidth={{80}} @minHeight={{40}} @maxWidth={{320}} />
  {{/if}}
  <Handle @type='source' @position='right' />
</template>
```

Give the node a `width` and a `height`. A resize gives `@onNodesChange` a `dimensions` change,
and `updateNodes` writes the new `width` and `height` in the node. Undo puts the old size back.

A handle in the middle of a side covers the side control there. In this example, drag the
bottom side or a corner.

## Arguments

| Argument     | Default | Use                                 |
| ------------ | ------- | ----------------------------------- |
| `@minWidth`  | `10`    | The smallest width, in flow units.  |
| `@minHeight` | `10`    | The smallest height, in flow units. |
| `@maxWidth`  | none    | The largest width, in flow units.   |
| `@maxHeight` | none    | The largest height, in flow units.  |

## Test it

`NodeHarness.resizeBy(control, dx, dy)` drags a control. The controls are `top-left`, `top`,
`top-right`, `right`, `bottom-right`, `bottom`, `bottom-left` and `left`. Select the node
first, so that the resizer mounts.
