import type { TOC } from '@ember/component/template-only'
import { hash } from '@ember/helper'
import { t } from '../../i18n.ts'
import { messages } from '../../messages.ts'
import Handle from '../handle.gts'
import { labelOf } from './label.ts'
import type { NodeProps } from '../../types.ts'

/**
 * The `group` node (FR-7): a box around its children, its label, and a button that collapses
 * it. The button has no listener: the pane controller runs its `data-spline-action`. A
 * collapsed group gets the edges of its children, so it has a target and a source handle.
 */
const GroupNode: TOC<{ Args: NodeProps }> = <template>
  <Handle @type='target' @position='left' /><div class='spline-group-header'><button
      type='button'
      class='spline-group-toggle nodrag'
      data-spline-action='toggle-collapse'
      aria-expanded={{if @data.collapsed 'false' 'true'}}
      aria-label={{t
        (if @data.collapsed messages.groupExpand messages.groupCollapse)
        (hash label=(labelOf @data))
      }}
      data-test-spline-collapse
    >{{if @data.collapsed '+' '−'}}</button><span>{{labelOf @data}}</span></div><Handle
    @type='source'
    @position='right'
  />
</template>

export default GroupNode
