/**
 * @spline-ts/layout/elk: the ELK engine. In the browser, ELK runs in the module worker of the
 * package (`@spline-ts/layout/elk-worker`). On the main thread, the engine loads elkjs (an
 * optional peer) with `import()` on the first call. The import of this subpath registers the
 * engine, so `layout()` accepts `engine: 'elk'`.
 */
import { registerEngine } from './registry'
import { elk } from './engines/elk'

registerEngine('elk', elk)

export { elk }
