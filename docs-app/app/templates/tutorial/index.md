# Build a workflow editor

This tutorial builds a workflow editor in six steps. A workflow is a set of steps. Each step has
typed input ports and output ports. An edge takes a value from an output to an input of the same
type.

This is the editor at the end of the tutorial:

<Example @name="tutorial-run" @title="The workflow editor" />

Try it:

1. Drag **Log number** from the palette to the pane.
2. Drag from the `count` port of **Count words** to the `value` port of the new node.
3. Click **Run**. The steps run in the order of the edges.
4. Select a node and press Delete. Then click **Undo**.

## The steps

1. [Nodes and ports](nodes-and-ports.md): a custom node type with a handle for each port.
2. [Connections](connections.md): only ports of the same type connect.
3. [Palette](palette.md): the user adds steps.
4. [Undo and delete](undo-and-delete.md): a toolbar with the history API.
5. [Save and load](save-and-load.md): `toObject` and JSON.
6. [Run](run.md): walk the steps in order.

Each step has a live example with a test. Open **Source** under an example to read the full
code of the step.

## Before you start

Install Spline (see [Installation](../getting-started/installation.md)), and read the
[Quick start](../getting-started/quick-start.md). The editor uses only `@spline-ts/core` and
`@spline-ts/ember`.
