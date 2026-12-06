# Theming

The styles of Spline use CSS custom properties on `.spline`. Change the properties to change the
look. The `.dark` class turns on the dark scheme.

<Example @name="recipes-theming" @title="A teal accent, in light and dark" />

## The dark scheme

Put the class `dark` on an element around the flow, or on the flow. Joinery and the Ember
Workbench sites put it on `<html>`:

```gts
<div class='teal-flow {{if this.dark "dark"}}'>
  <Flow @nodes={{nodes}} @edges={{edges}} />
</div>
```

## Change the colors

Set the properties on an element around the flow. A selector with two classes wins over the
base styles:

```css
.teal-flow .spline {
  --spline-accent: #0f766e;
  --spline-helper-line: #0f766e;
  --spline-selection-border: rgb(15 118 110 / 60%);
  --spline-selection-background: rgb(15 118 110 / 8%);
  --spline-handle-ring: rgb(15 118 110 / 25%);
}

.teal-flow.dark .spline {
  --spline-accent: #2dd4bf;
  --spline-helper-line: #2dd4bf;
  --spline-selection-border: rgb(45 212 191 / 60%);
  --spline-selection-background: rgb(45 212 191 / 10%);
  --spline-handle-ring: rgb(45 212 191 / 30%);
}
```

## The custom properties

### The flow

| Property                                    | Use                                       |
| ------------------------------------------- | ----------------------------------------- |
| `--spline-background`                       | The background of the flow.               |
| `--spline-node-color`                       | The text of the built-in nodes.           |
| `--spline-node-background`                  | The background of the built-in nodes.     |
| `--spline-node-border`                      | The border of the built-in nodes.         |
| `--spline-edge-stroke`                      | The color of the edges.                   |
| `--spline-handle-color`                     | The color of the handles.                 |
| `--spline-handle-border`                    | The border of the handles.                |
| `--spline-handle-ring`                      | The ring of a handle of an engaged node.  |
| `--spline-accent`                           | The selection, the focus and the resizer. |
| `--spline-selection-background`             | The fill of the selection box.            |
| `--spline-selection-border`                 | The border of the selection box.          |
| `--spline-helper-line`                      | The helper lines of a drag.               |
| `--spline-connection-stroke`                | The connection line.                      |
| `--spline-valid`, `--spline-valid-ring`     | A handle that accepts a connection.       |
| `--spline-invalid`, `--spline-invalid-ring` | A handle that refuses a connection.       |

### The parts

| Property                                                                               | Use                                                     |
| -------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| `--spline-background-pattern`                                                          | The marks of `Background`.                              |
| `--spline-panel-background`, `--spline-panel-color`, `--spline-panel-border`           | The buttons of `Controls`.                              |
| `--spline-panel-hover`, `--spline-panel-ring`, `--spline-panel-radius`                 | The hover, the focus ring and the radius of `Controls`. |
| `--spline-minimap-background`, `--spline-minimap-node`, `--spline-minimap-node-stroke` | The minimap and its nodes.                              |
| `--spline-minimap-mask`, `--spline-minimap-mask-stroke`                                | The mask of the view in the minimap.                    |

## Joinery

`Controls` uses the tokens of Joinery when the page has them: `--background`, `--foreground`,
`--border`, `--muted`, `--ring` and `--radius`. Then the controls look like the outline buttons
of Joinery. The charts use the Joinery chart tokens `--chart-1` to `--chart-5`.

## Check the contrast

The test of this example runs an axe audit in the light and the dark scheme. Do the same for
your theme.
