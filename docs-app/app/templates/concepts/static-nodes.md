# Static nodes

A node of Spline has no event listener and no modifier. This is the "no listener" model (FR-2 of
the plan). It keeps a flow of thousands of nodes fast.

## One controller on the pane

React Flow puts listeners on each node. Spline does not. The pane has one listener for each event
type: `pointerdown`, `pointerover`, `focusin`, `keydown` and the others. The pane controller finds
the node, the handle or the edge from the event target.

So a node element is plain markup. Flow mounts it, measures it with one `ResizeObserver` for all
the nodes, and moves it with `style.transform`.

## The engaged tier

A node is **engaged** when the pointer is on it, when it has the focus, or when it is selected.
An engaged node gets the class `engaged`, and its component gets `@engaged` as `true`.

Mount the interactive parts of a node only when `@engaged` is true: `NodeToolbar`,
`NodeResizer`, and buttons with their own listeners. Then only one node or a few nodes have
listeners at a time.

```gts
const StepNodeComponent: TOC<{ Args: NodeProps<StepNode> }> = <template>
  <Handle @type='target' @position='left' />
  <span style={{LABEL}}>{{@data.label}} ({{@data.runs}})</span>
  {{#if @engaged}}
    <NodeToolbar @label='Actions of {{@data.label}}'>
      <Button
        @variant='outline'
        @size='sm'
        type='button'
        {{on 'click' (fn @data.run @id)}}
      >Run</Button>
    </NodeToolbar>
  {{/if}}
  <Handle @type='source' @position='right' />
</template>
```

Move the pointer over a node. The toolbar comes into view. Click **Run**.

<Example @name="concepts-static-nodes" @title="The toolbar mounts on the engaged node" />

## Count the listeners

`ElementProbe` of `@spline-ts/test-support` counts the listeners that the page adds. The test of
this example counts the listeners of the node elements before and after the toolbar mounts:

```ts
const probe = new ElementProbe().install()
try {
  await render(<template><StaticNodes /></template>)
  const flow = new FlowHarness(ember())
  await flow.state.should.equal('ready')
  await flow.nodeListeners(probe).should.equal(0)
  await flow.toolbarNodeIds.should.deep.equal([])

  const parse = await flow.nodeWithId('parse')
  await parse.hover()
  await flow.engagedNodeIds.should.deep.equal(['parse'])
  await flow.toolbarNodeIds.should.deep.equal(['parse'])
  await parse.clickToolbarButton('Run')
  await parse.text.should.match(/^Parse \(1\)/)

  await parse.unhover()
  await flow.clickPane({ x: 8, y: 300 })
  await flow.toolbarNodeIds.should.deep.equal([])
  await flow.nodeListeners(probe).should.equal(0)
} finally {
  probe.uninstall()
}
```

## Rules for a node component

- Do not use `{{on}}` or a modifier in a node component, except in a part that mounts only when
  `@engaged` is true.
- Do not read `@width` or `@height` if the node does not need them. A node that reads them
  renders again when its size changes.
- Give a node its label in `data.label`, or give it `ariaLabel`. A screen reader reads it.
