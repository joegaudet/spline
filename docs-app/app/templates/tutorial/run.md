# 6. Run

The **Run** button walks the steps in the order of the edges. Each step gets its number.

<Example @name="tutorial-run" @title="Run the workflow" />

## Find the order

A step runs after each step that has an edge to it. This is a topological sort:

```ts
/**
 * The nodes in the order of a run: a node comes after each node that has an edge to it (a
 * topological sort). The nodes with no input edge start, in the order of `nodes`. A node in a
 * cycle does not run.
 */
export function runOrder(nodes: readonly StepNode[], edges: readonly Edge[]): StepNode[] {
  const waiting = new Map(nodes.map(node => [node.id, 0]))
  for (const edge of edges) {
    if (waiting.has(edge.source) && waiting.has(edge.target))
      waiting.set(edge.target, waiting.get(edge.target)! + 1)
  }
  const order: StepNode[] = []
  let ready = nodes.filter(node => waiting.get(node.id) === 0)
  while (ready.length > 0) {
    const [next, ...rest] = ready
    order.push(next!)
    ready = rest
    for (const edge of edges.filter(e => e.source === next!.id)) {
      const left = (waiting.get(edge.target) ?? 0) - 1
      waiting.set(edge.target, left)
      if (left === 0) ready = [...ready, nodes.find(node => node.id === edge.target)!]
    }
  }
  return order
}
```

## Mark the steps

`run` gives each node its step number in `data.done`. The node component shows the number:

```ts
@tracked log = ''

run = () => {
  const order = runOrder(this.nodes, this.edges)
  const step = new Map(order.map((node, i) => [node.id, i + 1]))
  this.nodes = this.nodes.map(node => ({
    ...node,
    data: { ...node.data, done: step.get(node.id) },
  }))
  this.log = order.map(node => node.data.label).join(' → ')
}
```

`this.nodes` gets new node objects, so the nodes render again with their numbers.

## Test it

```ts
await log.text.should.equal('Not run.')
await button('Run').self.click()
await log.text.should.equal('Webhook → Count words → Send email → Log number')
await (await flow.nodeWithId('log')).text.should.match(/step 4/)
```

## What you built

- Custom node types with typed ports (`Handle` with `@id`).
- A check of the connections (`@isValidConnection`).
- A palette (`Palette` with `@createNode`).
- A toolbar with the history API (`undo`, `redo`, `deleteSelection`).
- Save and load (`toObject` and `recordHistory`).
- A run in the order of the edges.

See the [recipes](../recipes/custom-node.md) for more.
