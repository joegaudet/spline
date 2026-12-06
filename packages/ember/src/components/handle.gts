import type { TOC } from '@ember/component/template-only'
import { get } from '@ember/helper'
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
    /** False: the user cannot start or end a connection here. The default is true. */
    isConnectable?: boolean
  }
  Blocks: { default: [] }
}

/** The default side of a handle of each type. */
const DEFAULT_SIDE: Record<'source' | 'target', `${Position}`> = {
  source: Position.Bottom,
  target: Position.Top,
}

/**
 * A point where edges start or end. A plain element with no listener: the node layer measures
 * its box, and the connection code (WI-8) finds it from the event target.
 *
 * The side comes from `if` and `get`, the built-in helpers of Ember, not from a function helper:
 * Glimmer makes an argument proxy for each call of a function helper, and a flow has two handles
 * for each node. For the same reason, `connectable` uses `get`: `@isConnectable` false has a
 * `toString`, and an absent `@isConnectable` has none, so only false removes the class.
 */
const Handle: TOC<HandleSignature> = <template>
  {{~#let (if @position @position (get DEFAULT_SIDE @type)) as |side|~}}
    <div
      class='spline-handle
        {{@type}}
        spline-handle-{{side}}{{if
          @isConnectable
          " connectable"
          (if (get @isConnectable "toString") "" " connectable")
        }}'
      data-handleid={{@id}}
      data-handlepos={{side}}
      data-test-spline-handle
      ...attributes
    >{{yield}}</div>
  {{~/let~}}
</template>

export default Handle
