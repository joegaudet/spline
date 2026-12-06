# Custom node

A node type is a component that gets `NodeProps`. Give the types to Flow with `@nodeTypes`.

<Example @name="recipes-custom-node" @title="A person card" />

## Write the component

```gts
type Person = Node<{ name: string; role: string; initials: string }, 'person'>

const PersonCard: TOC<{ Args: NodeProps<Person> }> = <template>
  <Handle @type='target' @position='top' />
  <div class='person-card {{if @selected "person-card-selected"}}'>
    <span class='person-avatar' aria-hidden='true'>{{@data.initials}}</span>
    <span>
      <strong>{{@data.name}}</strong>
      <span class='person-role'>{{@data.role}}</span>
    </span>
  </div>
  <Handle @type='source' @position='bottom' />
</template>

const nodeTypes = { person: PersonCard }
```

The component gets these arguments:

| Argument                             | Use                                                                            |
| ------------------------------------ | ------------------------------------------------------------------------------ |
| `@node`                              | The node, as the app gave it in `@nodes`.                                      |
| `@id`, `@type`, `@data`              | The id, the type (`default` when the node has none) and the data.              |
| `@selected`                          | True when the node is selected.                                                |
| `@engaged`                           | True when the node is under the pointer, has the focus, or is selected.        |
| `@sourcePosition`, `@targetPosition` | The sides of the handles of the built-in nodes.                                |
| `@width`, `@height`                  | The measured size. A node that reads them renders again when its size changes. |

## Rules

- Put a `Handle` for each point where edges start or end.
- Do not put `{{on}}` or a modifier on the node. Mount the interactive parts only when
  `@engaged` is true. See [Static nodes](../concepts/static-nodes.md).
- Give the node an accessible name: `ariaLabel` on the node, or `data.label`.
- `class` on the node goes on the node element. Use it for a style of one node.
- Give the text of a node a background and a color with enough contrast.

## Test it

`NodeHarness.text()` reads the text of the node component. `handleSides()` reads the sides of
its handles, and `isSelected()` reads the selection.
