import type { TOC } from '@ember/component/template-only'
import Handle from '../handle.gts'
import { labelOf } from './label.ts'
import type { NodeProps } from '../../types.ts'

/** The `output` node: a target handle and the label of `data.label`. */
const OutputNode: TOC<{ Args: NodeProps }> = <template>
  <Handle @type='target' @position={{@targetPosition}} />{{labelOf @data}}
</template>

export default OutputNode
