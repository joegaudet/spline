# Background

`Background` draws an SVG pattern under the pane. The pattern moves with the pan and the zoom.

<Example @name="components-background" @title="Dots, lines and crosses" />

## Use

Put it in the block of Flow:

```gts
<Flow @nodes={{nodes}} as |flow|>
  <flow.Background @variant={{this.variant}} @gap={{24}} />
</Flow>
```

The package also exports `Background`. Give it the yielded flow:
`<Background @flow={{flow}} />`.

## Arguments

| Argument     | Default                       | Use                                                      |
| ------------ | ----------------------------- | -------------------------------------------------------- |
| `@variant`   | `dots`                        | `dots`, `lines` (a grid) or `cross`.                     |
| `@gap`       | `20`                          | The space between two marks, in flow units, or `[x, y]`. |
| `@size`      | `1`, and `6` for `cross`      | The size of a mark.                                      |
| `@lineWidth` | `1`                           | The width of a line.                                     |
| `@color`     | `--spline-background-pattern` | The color of the marks.                                  |
| `@offset`    | `0`                           | Moves the pattern, in flow units, or `[x, y]`.           |

## Test it

`BackgroundHarness` reads `variant()`, `gap()`, `patternOffset()`, `patternX()` and
`patternY()`.
