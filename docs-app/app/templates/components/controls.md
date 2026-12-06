# Controls

`Controls` is a group of buttons: zoom in, zoom out, fit view and lock.

<Example @name="components-controls" @title="Zoom, fit and lock" />

## Use

```gts
<Flow
  @nodes={{this.nodes}}
  @onNodesChange={{this.onNodesChange}}
  @minZoom={{0.25}}
  @maxZoom={{1.5}}
  @ariaLabel='Controls'
  as |flow|
>
  <flow.Controls @position='top-left' @onInteractiveChange={{this.onInteractiveChange}} />
</Flow>
```

- Each button is a `<button type="button">` with an accessible name and an SVG icon.
- Zoom in is disabled at `@maxZoom` of Flow. Zoom out is disabled at `@minZoom`.
- When the lock is on, the user cannot drag, connect or select.
- A tap with a finger acts at once, on `pointerup`. A press on a button does not pan.

## Arguments

| Argument               | Default       | Use                                                                                    |
| ---------------------- | ------------- | -------------------------------------------------------------------------------------- |
| `@position`            | `bottom-left` | `top-left`, `top-right`, `bottom-left` or `bottom-right`.                              |
| `@fitViewOptions`      | none          | The options of the fit view button.                                                    |
| `@showZoom`            | `true`        | Show the zoom buttons.                                                                 |
| `@showFitView`         | `true`        | Show the fit view button.                                                              |
| `@showInteractive`     | `true`        | Show the lock button.                                                                  |
| `@onInteractiveChange` | none          | Called with `true` when the flow is editable again, and `false` when the lock goes on. |

The block of `Controls` adds buttons after the built-in buttons.

## Test it

```ts
const controls = new ControlsHarness(ember())
await controls.position.should.equal('top-left')
await controls.zoomIn()
await flow.zoom.should.equal(1.2)
await controls.zoomIn()
await controls.zoomIn()
await controls.isZoomInDisabled.should.equal(true)
await controls.fitView()
await flow.nodeIds.should.deep.equal(['a', 'b'])
await controls.toggleLock()
await controls.isLocked.should.equal(true)
```
