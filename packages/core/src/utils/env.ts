// Spline file (not ported). Upstream reads `process.env.NODE_ENV`, and a bundler replaces it.
// The guard keeps the check safe in a browser that has no `process`.
declare const process: { env: Record<string, string | undefined> } | undefined

/** True in a development build, when the bundler sets `NODE_ENV` to `development`. */
export const isDevelopment = (): boolean =>
  typeof process !== 'undefined' && process.env.NODE_ENV === 'development'
