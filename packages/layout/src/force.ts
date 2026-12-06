/**
 * @spline-ts/layout/force: the force engine. It imports d3-force (an optional peer) statically.
 * The import of this subpath registers the engine, so `layout()` accepts `engine: 'force'`.
 */
import { registerEngine } from './registry'
import { force } from './engines/force'

registerEngine('force', force)

export { force }
