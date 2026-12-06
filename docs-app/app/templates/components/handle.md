# Handle

A handle is a point where edges start or end. A `source` handle starts edges. A `target` handle
ends them. A handle is a plain element with no listener: the pane controller finds it from the
event target.

<Example @name="components-handle" @title="A node with two target handles" />

Drag from the right side of **Y** to the lower handle of **Merge**.

## Arguments

| Argument         | Type                                     | Default                                                          |
| ---------------- | ---------------------------------------- | ---------------------------------------------------------------- |
| `@type`          | `'source' \| 'target'`                   | Necessary.                                                       |
| `@position`      | `'top' \| 'right' \| 'bottom' \| 'left'` | `bottom` (source), `top` (target).                               |
| `@id`            | `string`                                 | None. Give an id when a node has more than one handle of a type. |
| `@isConnectable` | `boolean`                                | `true`. False: no connection starts or ends here.                |

## More than one handle of a type

Give each handle an `@id`. A connection to that handle has it as `sourceHandle` or
`targetHandle`, and the edge keeps it. Use a style to put the handle on its side:

```gts
const MergeNodeComponent: TOC<{ Args: NodeProps<MergeNode> }> = <template>
  <Handle @type='target' @position='left' @id='first' style='top: 30%' />
  <Handle @type='target' @position='left' @id='second' style='top: 70%' />
  <div style={{BOX}}>{{@data.label}}</div>
  <Handle @type='source' @position='right' />
</template>
```

A test finds a handle by its type and its id:

```ts
const source = await (await flow.nodeWithId('y')).handleOf('source')
const second = await merge.handleOf('target', 'second')
await source.dragTo(second)
```
