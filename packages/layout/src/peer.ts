/** The error when the optional peer of an engine is not installed. */
export class MissingPeerError extends Error {
  override readonly name = 'MissingPeerError'
  /** The npm package to install. */
  readonly packageName: string

  constructor(packageName: string, cause: unknown) {
    super(
      `@spline-ts/layout: the layout engine needs the optional peer "${packageName}". ` +
        `Install it: npm install ${packageName}`,
      { cause },
    )
    this.packageName = packageName
  }
}

/** How an engine imports its peer. Tests give another importer to see a missing peer. */
export interface Peer<Module> {
  importer: () => Promise<Module>
  /** The key of the cache. Default: the package name. */
  key?: string
}

const cache = new Map<string, Promise<unknown>>()

/**
 * Imports an optional peer on the first call, and gives the same module after that. A failed
 * import throws `MissingPeerError`, and the next call tries again.
 */
export function loadPeer<Module>(
  packageName: string,
  importer: () => Promise<Module>,
  key = packageName,
): Promise<Module> {
  const cached = cache.get(key) as Promise<Module> | undefined
  if (cached) return cached
  const loading = importer().catch((error: unknown) => {
    cache.delete(key)
    throw new MissingPeerError(packageName, error)
  })
  cache.set(key, loading)
  return loading
}
