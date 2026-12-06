import type { TOC } from '@ember/component/template-only'
import { Position } from '@spline-ts/core'

export interface HandleSignature {
  Element: HTMLDivElement
  Args: {
    /** `source`: edges start here. `target`: edges end here. */
    type: 'source' | 'target'
    /** The side of the node. The default is `bottom` for a source and `top` for a target. */
    position?: Position | `${Position}`
    /** The id of the handle, for a node with more than one handle of a type. */
    id?: string
  }
  Blocks: { default: [] }
}

/** The side of a handle: the given one, or the default side of its type. */
const sideOf = (type: 'source' | 'target', position?: Position | `${Position}`): `${Position}` =>
  position ?? (type === 'source' ? Position.Bottom : Position.Top)

/**
 * A point where edges start or end. A plain element with no listener: the node layer measures
 * its box, and the connection code (WI-8) finds it from the event target.
 */
const Handle: TOC<HandleSignature> = <template>
  {{~#let (sideOf @type @position) as |side|~}}
    <div
      class='spline-handle {{@type}} spline-handle-{{side}}'
      data-handleid={{@id}}
      data-handlepos={{side}}
      data-test-spline-handle
      ...attributes
    >{{yield}}</div>
  {{~/let~}}
</template>

export default Handle
