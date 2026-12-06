# Groups and sub-flows

A node with `parentId` is a child of another node. It moves with its parent. With
`extent: 'parent'`, it stays in its parent. This is a sub-flow (FR-7).

<Example @name="components-groups" @title="A group with two children" />

Click the **−** button of the group to collapse it. Drag **Quota** to the right: it stops at the
side of the group.

## Use

The built-in `group` node draws a box, the label and a collapse button. A child has a position
relative to its parent. Put a parent before its children in `@nodes`:

```ts
@tracked nodes: Node[] = [
  { id: 'in', type: 'input', position: { x: 0, y: 100 }, data: { label: 'Request' } },
  {
    id: 'checks',
    type: 'group',
    position: { x: 200, y: 0 },
    data: { label: 'Checks' },
    width: 220,
    height: 240,
  },
  {
    id: 'auth',
    parentId: 'checks',
    extent: 'parent',
    position: { x: 40, y: 50 },
    data: { label: 'Auth' },
  },
  {
    id: 'quota',
    parentId: 'checks',
    extent: 'parent',
    position: { x: 40, y: 150 },
    data: { label: 'Quota' },
  },
]
```

## Collapse

A collapsed group has `data.collapsed: true`. It hides its children, and an edge to a child goes
to the group. The button of the group, `flow.toggleCollapse(id)` and the API change it, as one
step of the history.

## Group with the keyboard

- Ctrl+G puts the selected nodes in a new group.
- Ctrl+Shift+G takes the selected nodes out of their group.

The API has `groupSelection()` and `ungroupSelection()`.

## Test it

`NodeHarness.toggleCollapse()` clicks the collapse button of a group.
