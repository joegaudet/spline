import type { TOC } from '@ember/component/template-only'
import { getBezierPath, type Position } from '@spline-ts/core'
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
  getBezierPath({ sourceX, sourceY, sourcePosition, targetX, targetY, targetPosition })[0]

/** The `default` edge: a bezier curve. */
const BezierEdge: TOC<{ Element: Element; Args: EdgeProps }> = <template>
  <BaseEdge
    @path={{pathOf @sourceX @sourceY @sourcePosition @targetX @targetY @targetPosition}}
    ...attributes
  />
</template>

export default BezierEdge
