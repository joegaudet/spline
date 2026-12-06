/**
 * @spline-ts/layout/tree: the tree engine. It imports d3-hierarchy (an optional peer) statically.
 * The import of this subpath registers the engine, so `layout()` accepts `engine: 'tree'`.
 */
import { registerEngine } from './registry'
import { tree } from './engines/tree'

registerEngine('tree', tree)

export { tree }
