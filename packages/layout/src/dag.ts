/**
 * @spline-ts/layout/dag: the dag engine. It imports d3-dag (an optional peer) statically.
 * The import of this subpath registers the engine, so `layout()` accepts `engine: 'dag'`.
 */
import { registerEngine } from './registry'
import { dag } from './engines/dag'

registerEngine('dag', dag)

export { dag }
