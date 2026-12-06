// @vitest-environment jsdom
import { afterEach, describe, it } from 'vitest'
import userEvent from '@testing-library/user-event'
import { dom as domEnv } from '@harnessed-ts/dom'
import '@harnessed-ts/should/register'
import { BackgroundHarness, ControlsHarness, MiniMapHarness } from '../src/index.ts'

const dom = () => domEnv({ user: userEvent.setup() })

const show = (html: string) => {
  document.body.innerHTML = html
}

describe('the harnesses of the parts of Flow', () => {
  afterEach(() => show(''))

  it('BackgroundHarness reads the variant, the gap and the offset of the pattern', async () => {
    show(`
      <div data-testid="spline-background" data-variant="cross">
        <svg><pattern data-testid="spline-background-pattern" x="-7.5" y="3" width="30" height="30"></pattern></svg>
      </div>`)
    const background = new BackgroundHarness(dom())
    await background.variant.should.equal('cross')
    await background.gap.should.equal(30)
    await background.patternOffset.should.deep.equal({ x: -7.5, y: 3 })
    await background.patternX.should.equal(-7.5)
  })

  it('ControlsHarness reads the buttons, the lock and the position', async () => {
    show(`
      <div data-testid="spline-controls" data-position="top-left">
        <button type="button" data-testid="spline-controls-zoom-in" aria-label="Zoom in" disabled></button>
        <button type="button" data-testid="spline-controls-zoom-out" aria-label="Zoom out"></button>
        <button type="button" data-testid="spline-controls-lock" aria-label="Lock" aria-pressed="true"></button>
      </div>`)
    const controls = new ControlsHarness(dom())
    await controls.position.should.equal('top-left')
    await controls.labels.should.deep.equal(['Zoom in', 'Zoom out', 'Lock'])
    await controls.isZoomInDisabled.should.equal(true)
    await controls.isZoomOutDisabled.should.equal(false)
    await controls.isLocked.should.equal(true)
  })

  it('MiniMapHarness reads the nodes and the view rect from the mask path', async () => {
    show(`
      <div data-testid="spline-minimap" data-position="bottom-right">
        <svg role="img" aria-label="Mini map" data-testid="spline-minimap-svg">
          <rect data-testid="spline-minimap-node"></rect>
          <rect data-testid="spline-minimap-node"></rect>
          <path data-testid="spline-minimap-mask" d="M-10,-10h220v170h-220z M-12.5,40h800v400h-800z"></path>
        </svg>
      </div>`)
    const minimap = new MiniMapHarness(dom())
    await minimap.nodeCount.should.equal(2)
    await minimap.label.should.equal('Mini map')
    await minimap.position.should.equal('bottom-right')
    await minimap.viewportRect.should.deep.equal({ x: -12.5, y: 40, width: 800, height: 400 })
    await minimap.viewportX.should.equal(-12.5)
    await minimap.viewportY.should.equal(40)
  })
})
