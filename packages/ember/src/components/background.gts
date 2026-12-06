// The Background of Flow, from Background.tsx of @xyflow/react (MIT, Copyright (c) 2019-2025
// webkid GmbH) @ 13.0.3: an SVG pattern that follows the pan and the zoom.
import Component from '@glimmer/component'
import { htmlSafe, type SafeString } from '@ember/template'
import type { FlowInstance } from './flow.gts'

export type BackgroundVariant = 'dots' | 'lines' | 'cross'

export interface BackgroundSignature {
  Element: SVGSVGElement
  Args: {
    /** The flow. `flow.Background` binds it. */
    flow: FlowInstance
    /** `dots` (the default), `lines` (a grid) or `cross`. */
    variant?: BackgroundVariant
    /** The space between two marks, in flow units: one number, or `[x, y]`. Default 20. */
    gap?: number | readonly [number, number]
    /** The size of a dot or a cross, in flow units. Default 1 (dots and lines), 6 (cross). */
    size?: number
    /** The width of a line of `lines` and `cross`. Default 1. */
    lineWidth?: number
    /** The color of the marks. The default comes from the tokens of the theme. */
    color?: string
    /** Moves the pattern, in flow units: one number, or `[x, y]`. Default 0. */
    offset?: number | readonly [number, number]
  }
}

const DEFAULT_SIZE: Record<BackgroundVariant, number> = { dots: 1, lines: 1, cross: 6 }

let nextId = 0

const pair = (value: number | readonly [number, number]): readonly [number, number] =>
  typeof value === 'number' ? [value, value] : value

/**
 * The background of a flow: dots, lines or crosses that move with the viewport. It is under the
 * pane and has no listener. It reads only the viewport tag, so only a pan or a zoom renders it
 * again.
 */
export default class Background extends Component<BackgroundSignature> {
  readonly patternId = `spline-background-${nextId++}`

  get variant(): BackgroundVariant {
    return this.args.variant ?? 'dots'
  }

  get isDots(): boolean {
    return this.variant === 'dots'
  }

  get pattern() {
    const { x, y, zoom } = this.args.flow.state.viewport
    const [gapX, gapY] = pair(this.args.gap ?? 20)
    const scaledGap = [gapX * zoom || 1, gapY * zoom || 1] as const
    const scaledSize = (this.args.size ?? DEFAULT_SIZE[this.variant]) * zoom
    const dimensions = this.variant === 'cross' ? ([scaledSize, scaledSize] as const) : scaledGap
    const [offsetX, offsetY] = pair(this.args.offset ?? 0)
    const shiftX = offsetX * zoom || 1 + dimensions[0] / 2
    const shiftY = offsetY * zoom || 1 + dimensions[1] / 2
    const [w, h] = dimensions
    return {
      x: x % scaledGap[0],
      y: y % scaledGap[1],
      width: scaledGap[0],
      height: scaledGap[1],
      transform: `translate(-${shiftX},-${shiftY})`,
      radius: scaledSize / 2,
      path: `M${w / 2} 0 V${h} M0 ${h / 2} H${w}`,
    }
  }

  get lineWidth(): number {
    return this.args.lineWidth ?? 1
  }

  get fill(): string {
    return `url(#${this.patternId})`
  }

  get style(): SafeString | undefined {
    return this.args.color ? htmlSafe(`--spline-background-pattern: ${this.args.color}`) : undefined
  }

  <template>
    <svg
      class='spline-background spline-background-{{this.variant}}'
      data-variant={{this.variant}}
      aria-hidden='true'
      style={{this.style}}
      data-test-spline-background
      ...attributes
    >
      {{#let this.pattern as |p|}}
        <pattern
          id={{this.patternId}}
          x={{p.x}}
          y={{p.y}}
          width={{p.width}}
          height={{p.height}}
          patternUnits='userSpaceOnUse'
          patternTransform={{p.transform}}
          data-test-spline-background-pattern
        >
          {{#if this.isDots}}
            <circle class='spline-background-mark' cx={{p.radius}} cy={{p.radius}} r={{p.radius}} />
          {{else}}
            <path class='spline-background-mark' d={{p.path}} stroke-width={{this.lineWidth}} />
          {{/if}}
        </pattern>
      {{/let}}
      <rect x='0' y='0' width='100%' height='100%' fill={{this.fill}} />
    </svg>
  </template>
}
