// The geometry of the edge of a transition: a bezier curve, a loop for a transition to its own
// state, and lines at right angles for a transition back against the layout.
import { getBezierPath, Position } from '@spline-ts/core'

export interface TransitionGeometry {
  path: string
  labelX: number
  labelY: number
  /** The points of the arrowhead, for `<polygon points>`. */
  arrow: string
}

/** The direction from the side of a node into the node. */
const INTO: Record<Position, [number, number]> = {
  [Position.Left]: [1, 0],
  [Position.Right]: [-1, 0],
  [Position.Top]: [0, 1],
  [Position.Bottom]: [0, -1],
}

/** The arrowhead: its tip on the target point, 8 units long and 8 units wide. */
function arrowAt(x: number, y: number, side: Position): string {
  const [dx, dy] = INTO[side]
  const baseX = x - dx * 8
  const baseY = y - dy * 8
  return `${x},${y} ${baseX - dy * 4},${baseY - dx * 4} ${baseX + dy * 4},${baseY + dx * 4}`
}

/** How far a back transition goes past the nodes, and out of their sides. */
const BACK_GAP = 22

/**
 * The path of a transition back against the layout. `spans` are half the size of the source
 * and the target across the layout (half the height for `RIGHT`), so the path passes them.
 */
function backGeometry(
  sourceX: number,
  sourceY: number,
  sourcePosition: Position,
  targetX: number,
  targetY: number,
  targetPosition: Position,
  spans: { source?: number | undefined; target?: number | undefined },
): TransitionGeometry {
  // `m` points out of the source side, `c` across the layout.
  const [ix, iy] = INTO[sourcePosition]
  const m: [number, number] = [-ix, -iy]
  const c: [number, number] = [Math.abs(iy), Math.abs(ix)]
  const along = (x: number, y: number) => x * m[0] + y * m[1]
  const across = (x: number, y: number) => x * c[0] + y * c[1]
  const at = (a: number, b: number) => `${m[0] * a + c[0] * b},${m[1] * a + c[1] * b}`
  const [tx, ty] = INTO[targetPosition]
  const end = { x: targetX - tx * 8, y: targetY - ty * 8 }
  const sourceA = along(sourceX, sourceY)
  const sourceC = across(sourceX, sourceY)
  const targetC = across(targetX, targetY)
  const out = sourceA + BACK_GAP
  const into = along(end.x, end.y) - BACK_GAP
  const far = Math.max(sourceC + (spans.source ?? 18), targetC + (spans.target ?? 18)) + BACK_GAP
  const points = [
    at(sourceA, sourceC),
    at(out, sourceC),
    at(out, far),
    at(into, far),
    at(into, targetC),
    at(along(end.x, end.y), targetC),
  ]
  const [labelX, labelY] = at((out + into) / 2, far)
    .split(',')
    .map(Number) as [number, number]
  return {
    path: `M${points.join(' L')}`,
    labelX,
    labelY,
    arrow: arrowAt(targetX, targetY, targetPosition),
  }
}

/** The path, the label point and the arrowhead of a transition. */
export function transitionGeometry(
  sourceX: number,
  sourceY: number,
  sourcePosition: Position,
  targetX: number,
  targetY: number,
  targetPosition: Position,
  self: boolean,
  spans: { source?: number | undefined; target?: number | undefined } = {},
): TransitionGeometry {
  const [dx, dy] = INTO[targetPosition]
  // The curve ends at the base of the arrowhead, so the line does not show through its tip.
  const endX = targetX - dx * 8
  const endY = targetY - dy * 8
  if (self) {
    // A loop out of the source side, over the node, and into the target side.
    const [ox, oy] = INTO[sourcePosition]
    const lift = 46
    const c1x = sourceX - ox * lift + (oy === 0 ? 0 : lift)
    const c1y = sourceY - oy * lift - (ox === 0 ? 0 : lift)
    const c2x = endX - dx * lift + (dy === 0 ? 0 : lift)
    const c2y = endY - dy * lift - (dx === 0 ? 0 : lift)
    return {
      path: `M${sourceX},${sourceY} C${c1x},${c1y} ${c2x},${c2y} ${endX},${endY}`,
      // The middle of the curve, and a little out of it.
      labelX: (sourceX + 3 * c1x + 3 * c2x + endX) / 8 + (oy === 0 ? 0 : 10),
      labelY: (sourceY + 3 * c1y + 3 * c2y + endY) / 8 - (ox === 0 ? 0 : 10),
      arrow: arrowAt(targetX, targetY, targetPosition),
    }
  }
  // A transition back against the direction of the layout: lines at right angles, out of the
  // source, past the far side of both nodes, and into the target. A curve would cross them.
  const [inX, inY] = INTO[sourcePosition]
  if ((targetX - sourceX) * inX + (targetY - sourceY) * inY > 0) {
    return backGeometry(sourceX, sourceY, sourcePosition, targetX, targetY, targetPosition, spans)
  }
  const [path, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX: endX,
    targetY: endY,
    targetPosition,
  })
  return { path, labelX, labelY, arrow: arrowAt(targetX, targetY, targetPosition) }
}
