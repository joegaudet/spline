import type { TOC } from '@ember/component/template-only'
import { getStraightPath } from '@spline-ts/core'
import BaseEdge from './base-edge.gts'
import type { EdgeProps } from '../../types.ts'

const pathOf = (sourceX: number, sourceY: number, targetX: number, targetY: number): string =>
  getStraightPath({ sourceX, sourceY, targetX, targetY })[0]

/** The `straight` edge: a line. */
const StraightEdge: TOC<{ Element: Element; Args: EdgeProps }> = <template>
  <BaseEdge @path={{pathOf @sourceX @sourceY @targetX @targetY}} ...attributes />
</template>

export default StraightEdge
