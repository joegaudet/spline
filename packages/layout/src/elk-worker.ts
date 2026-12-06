/**
 * The ELK module worker. `layout()` starts it with
 * `new Worker(new URL('./elk-worker.js', import.meta.url), { type: 'module' })`, so the bundler of
 * the app builds it from the app's own origin. In a worker scope, the elkjs module answers the
 * messages of `elk-protocol.ts`. This file is the only static import of elkjs, and the build keeps
 * elkjs external (EPL-2.0, an optional peer).
 */
import 'elkjs/lib/elk-worker.min.js'
