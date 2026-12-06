import type { LayoutEngine, LayoutEngineName } from './types'

/** The subpath of each engine of the package. */
const SUBPATHS: Record<LayoutEngineName, string> = {
  elk: '@spline-ts/layout/elk',
  dag: '@spline-ts/layout/dag',
  tree: '@spline-ts/layout/tree',
  force: '@spline-ts/layout/force',
}

const engines = new Map<string, LayoutEngine>()

/**
 * Registers an engine for a name, so `layout(nodes, edges, { engine: name })` uses it. The
 * import of a subpath (`import '@spline-ts/layout/dag'`) registers its engine. A second
 * registration of a name replaces the first.
 */
export function registerEngine(name: string, engine: LayoutEngine): void {
  engines.set(name, engine)
}

/** The engine of an option: the object itself, or the engine registered for the name. */
export function resolveEngine(engine: LayoutEngine | string): LayoutEngine {
  if (typeof engine !== 'string') return engine
  const found = engines.get(engine)
  if (found) return found
  const subpath = Object.hasOwn(SUBPATHS, engine) ? SUBPATHS[engine as LayoutEngineName] : undefined
  if (subpath)
    throw new Error(
      `@spline-ts/layout: the layout engine "${engine}" is not registered. ` +
        `Import its subpath first: import '${subpath}'. ` +
        `Or give the engine object: import { ${engine} } from '${subpath}'.`,
    )
  throw new Error(
    `@spline-ts/layout: unknown layout engine "${engine}". Register it with registerEngine(), ` +
      `or import one of ${Object.values(SUBPATHS).join(', ')}.`,
  )
}
