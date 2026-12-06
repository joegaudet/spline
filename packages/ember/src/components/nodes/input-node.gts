import type { TOC } from '@ember/component/template-only'
import Handle from '../handle.gts'
import { labelOf } from './label.ts'
import type { NodeProps } from '../../types.ts'

/** The `input` node: the label of `data.label` and a source handle. */
const InputNode: TOC<{ Args: NodeProps }> = <template>
  {{labelOf @data}}<Handle @type='source' @position={{@sourcePosition}} />
</template>

export default InputNode
