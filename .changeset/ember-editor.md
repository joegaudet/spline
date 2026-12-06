---
'@spline-ts/ember': minor
'@spline-ts/core': minor
'@spline-ts/test-support': minor
---

The editor (WI-10, WI-11, WI-12). `NodeResizer` and `NodeToolbar` mount on engaged nodes, and
the resizer has no listener. Delete, undo and redo with one history step for each user action,
copy, cut and paste at the pointer, select all, and `Palette`, which drops new nodes with a
mouse, a finger or the keyboard. Sub-flows with `extent: 'parent'`, the built-in `group` node,
Ctrl+G to group the selection, and collapsed groups that hide their children and take their
edges. The keyboard model: one tab stop, arrow keys to the nearest node (it mounts first), Shift
and an arrow key to move a node, and a live region with texts that `@texts` translates.

Core: `FlowHistory`, `diffElements`, `nearestInDirection`, `copyElements`, `pasteElements`,
`groupNodes` and `collapsedAncestors`. `updateNodes` and `updateEdges` put an added item at the
`index` of its change. Test-support: `PaletteHarness`, and resize, toolbar, collapse and focus
methods on the flow and node harnesses.
