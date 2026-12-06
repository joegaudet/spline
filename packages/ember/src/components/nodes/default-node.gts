import type { TOC } from '@ember/component/template-only'
import Handle from '../handle.gts'
import { labelOf } from './label.ts'
import type { NodeProps } from '../../types.ts'

/** The `default` node: a target handle, the label of `data.label`, and a source handle. */
const DefaultNode: TOC<{ Args: NodeProps }> = <template>
  <Handle @type='target' @position={{@targetPosition}} />{{labelOf @data}}<Handle
    @type='source'
    @position={{@sourcePosition}}
  />
</template>

export default DefaultNode
