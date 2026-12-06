import type { TOC } from '@ember/component/template-only'
import { getSmoothStepPath, type Position } from '@spline-ts/core'
import BaseEdge from './base-edge.gts'
import type { EdgeProps } from '../../types.ts'

const pathOf = (
  sourceX: number,
  sourceY: number,
  sourcePosition: Position,
  targetX: number,
  targetY: number,
  targetPosition: Position,
): string =>
  getSmoothStepPath({ sourceX, sourceY, sourcePosition, targetX, targetY, targetPosition })[0]

/** The `smoothstep` edge: lines at right angles, with round corners. */
const SmoothStepEdge: TOC<{ Element: Element; Args: EdgeProps }> = <template>
  <BaseEdge
    @path={{pathOf @sourceX @sourceY @sourcePosition @targetX @targetY @targetPosition}}
    ...attributes
  />
</template>

export default SmoothStepEdge
