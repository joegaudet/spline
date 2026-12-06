# 2. Connections

The user connects an output port to an input port. A text port does not connect to a number
port.

<Example @name="tutorial-connections" @title="Connect the ports" />

Drag from the `body` port of **Webhook** to the `value` port of **Log number**. The port shows
the invalid state. Then drag to the `text` port of **Count words**.

## Check the types

A connection has the source node, the source handle, the target node and the target handle.
The handles are the ports. Find the two ports, and compare their types:

```ts
/** The port of a handle: an output of the source node, or an input of the target node. */
function portOf(
  nodes: readonly StepNode[],
  nodeId: string,
  handleId: string | null | undefined,
  side: 'inputs' | 'outputs',
): Port | undefined {
  const node = nodes.find(n => n.id === nodeId)
  return KINDS[node?.type ?? '']?.[side].find(port => port.id === handleId)
}

/** A connection is valid between two nodes, from an output to an input of the same type. */
export function isTypedConnection(nodes: readonly StepNode[], connection: Connection): boolean {
  if (connection.source === connection.target) return false
  const from = portOf(nodes, connection.source, connection.sourceHandle, 'outputs')
  const to = portOf(nodes, connection.target, connection.targetHandle, 'inputs')
  return from !== undefined && from.type === to?.type
}
```

## Give the check to Flow

`@isValidConnection` gets each connection before Flow accepts it. `@onConnect` gets each valid
connection:

```ts
isValidConnection = (connection: Connection) => isTypedConnection(this.nodes, connection)

onConnect = (connection: Connection) => {
  this.edges = addEdge(connection, this.edges)
}
```

```gts
<Flow
  @nodes={{this.nodes}}
  @edges={{this.edges}}
  @nodeTypes={{nodeTypes}}
  @onConnect={{this.onConnect}}
  @isValidConnection={{this.isValidConnection}}
/>
```

## Test it

```ts
const body = await (await flow.nodeWithId('webhook')).handleOf('source', 'body')
const value = await (await flow.nodeWithId('log')).handleOf('target', 'value')
await body.dragTo(value, { release: false })
await value.validity.should.equal('invalid')
await flow.releasePointer()
await edgeCount.text.should.equal('Edges: 0')

const text = await (await flow.nodeWithId('count')).handleOf('target', 'text')
await body.dragTo(text)
await edgeCount.text.should.equal('Edges: 1')
```

Next: [Palette](palette.md).
