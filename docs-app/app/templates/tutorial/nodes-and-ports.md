# 1. Nodes and ports

A workflow has four kinds of step. Each kind has input ports and output ports, and each port has
a type: `text` or `number`.

<Example @name="tutorial-nodes" @title="Four steps with typed ports" />

## Describe the kinds

Put the kinds in a file of the app, `workflow/kinds.ts`. The type of a node is its kind:

```ts
/** The type of the values that go through a port. */
export type PortType = 'text' | 'number'

export interface Port {
  id: string
  type: PortType
}

/** A kind of step: its name, its input ports and its output ports. */
export interface Kind {
  label: string
  inputs: Port[]
  outputs: Port[]
}

export const KINDS: Record<string, Kind> = {
  webhook: { label: 'Webhook', inputs: [], outputs: [{ id: 'body', type: 'text' }] },
  count: {
    label: 'Count words',
    inputs: [{ id: 'text', type: 'text' }],
    outputs: [{ id: 'count', type: 'number' }],
  },
  email: { label: 'Send email', inputs: [{ id: 'message', type: 'text' }], outputs: [] },
  log: { label: 'Log number', inputs: [{ id: 'value', type: 'number' }], outputs: [] },
}

export type StepNode = Node<{ label: string; done?: number }>
```

## Make the node component

One component draws each kind. It reads the kind from `@type`. It gives each input a `target`
handle on the left, and each output a `source` handle on the right. The `@id` of a handle is the
id of its port:

```gts
const kindOf = (type: string) => KINDS[type] ?? { label: type, inputs: [], outputs: [] }

/** The top of the handle of port `index` of `count`, as a style. */
const top = (index: number, count: number) => htmlSafe(`top: ${((index + 1) * 100) / (count + 1)}%`)

const PortList: TOC<{ Args: { ports: Port[]; side: 'in' | 'out' } }> = <template>
  <ul class='wf-ports wf-ports-{{@side}}'>
    {{#each @ports as |port|}}<li>{{port.id}}: {{port.type}}</li>{{/each}}
  </ul>
</template>

/** A step of the workflow: a target handle for each input, a source handle for each output. */
const WorkflowNode: TOC<{ Args: NodeProps<StepNode> }> = <template>
  {{#let (kindOf @type) as |kind|}}
    {{#each kind.inputs as |port index|}}
      <Handle
        @type='target'
        @position='left'
        @id={{port.id}}
        class='wf-handle wf-{{port.type}}'
        style={{top index kind.inputs.length}}
      />
    {{/each}}
    <div class='wf-node {{if @data.done "wf-done"}}'>
      <strong>{{@data.label}}</strong>
      {{#if @data.done}}<span class='wf-badge'>step {{@data.done}}</span>{{/if}}
      <div class='wf-port-columns'>
        <PortList @ports={{kind.inputs}} @side='in' />
        <PortList @ports={{kind.outputs}} @side='out' />
      </div>
    </div>
    {{#each kind.outputs as |port index|}}
      <Handle
        @type='source'
        @position='right'
        @id={{port.id}}
        class='wf-handle wf-{{port.type}}'
        style={{top index kind.outputs.length}}
      />
    {{/each}}
  {{/let}}
</template>

export const nodeTypes = {
  webhook: WorkflowNode,
  count: WorkflowNode,
  email: WorkflowNode,
  log: WorkflowNode,
}
```

The node component has no `{{on}}` and no modifier. A static node has no listener, so the editor
stays fast with many steps. See [Static nodes](../concepts/static-nodes.md).

The colors of the ports come from two classes: `wf-text` (blue) and `wf-number` (amber). Put
them in the CSS of your app:

```css
.wf-handle.wf-text {
  background: #1d4ed8;
}

.wf-handle.wf-number {
  background: #b45309;
}
```

## Give the edges their ports

An edge goes from a port to a port: `sourceHandle` and `targetHandle` are the ids of the ports.

```ts
{ id: 'count-log', source: 'count', sourceHandle: 'count', target: 'log', targetHandle: 'value' }
```

## Test it

`NodeHarness.handleOf(type, id)` finds a handle by its type and its id:

```ts
const count = await flow.nodeWithId('count')
await count.handleSides.should.deep.equal(['left', 'right'])
await (await count.handleOf('target', 'text')).handleId.should.equal('text')
await (await count.handleOf('source', 'count')).handleId.should.equal('count')
await flow.edgeEnds('count-log').should.deep.equal({
  source: 'count:source',
  target: 'log:target',
})
```

Next: [Connections](connections.md).
