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
  getSmoothStepPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    borderRadius: 0,
  })[0]

/** The `step` edge: lines at right angles. */
const StepEdge: TOC<{ Element: Element; Args: EdgeProps }> = <template>
  <BaseEdge
    @path={{pathOf @sourceX @sourceY @sourcePosition @targetX @targetY @targetPosition}}
    ...attributes
  />
</template>

export default StepEdge
