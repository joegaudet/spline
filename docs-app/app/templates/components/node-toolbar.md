# NodeToolbar

`NodeToolbar` shows a toolbar on a side of a node. Its buttons can have their own listeners,
because only an engaged node mounts the toolbar.

<Example @name="components-node-toolbar" @title="Approve or reject a node" />

Click a node. Then click **Approve** or **Reject**.

## Use

Put `NodeToolbar` in the node component, in `{{#if @engaged}}`:

```gts
const ReviewNodeComponent: TOC<{ Args: NodeProps<ReviewNode> }> = <template>
  <Handle @type='target' @position='left' />
  <div style={{LABEL}}>{{@data.label}}: {{@data.status}}</div>
  {{#if @engaged}}
    <NodeToolbar @position='top' @label='Review {{@data.label}}'>
      <Button
        @variant='outline'
        @size='sm'
        type='button'
        {{on 'click' (fn @data.setStatus @id 'approved')}}
      >Approve</Button>
      <Button
        @variant='outline'
        @size='sm'
        type='button'
        {{on 'click' (fn @data.setStatus @id 'rejected')}}
      >Reject</Button>
    </NodeToolbar>
  {{/if}}
  <Handle @type='source' @position='right' />
</template>
```

A press in the toolbar does not start a drag. In this example, the node data has a function
that changes the status. The app can also give the node component a service or a context.

## Arguments

| Argument    | Default | Use                                                       |
| ----------- | ------- | --------------------------------------------------------- |
| `@position` | `top`   | The side of the node: `top`, `right`, `bottom` or `left`. |
| `@label`    | none    | The accessible name of the toolbar (`role="toolbar"`).    |

## Test it

`NodeHarness.clickToolbarButton(label)` clicks a button of the toolbar.
`FlowHarness.toolbarNodeIds()` gives the nodes with a mounted toolbar.
