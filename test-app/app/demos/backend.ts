// The servers of the family demos (ADR-0003). The demo build reads their URLs from the
// environment: `VITE_SPLINE_SYNC_URL` (the sync server of servers/sync/, as
// `wss://spline-sync.fly.dev/ws`) and `VITE_SPLINE_MODEL_URL` (the model proxy of
// servers/model-proxy/, as `https://spline-model.vercel.app/api/flow`). Vite gives only the
// `VITE_` variables to the page. With no URL, or when a server does not answer in time, each demo
// uses its fallback in the page. servers/README.md has the deploy steps.

/** The time that a demo waits for a server before it uses its fallback. */
export const SERVER_TIMEOUT = 3000

function read(name: string): string | null {
  const value: unknown = import.meta.env[name]
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : null
}

/** The URL of the sync server, or null. */
export const SYNC_URL = read('VITE_SPLINE_SYNC_URL')

/** The URL of the model proxy, or null. */
export const MODEL_URL = read('VITE_SPLINE_MODEL_URL')

/** Rejects when `promise` does not settle in `ms` milliseconds. */
export function withTimeout<T>(promise: Promise<T>, ms: number, what: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${what}: no answer in ${ms} ms`)), ms)
    promise.then(
      value => {
        clearTimeout(timer)
        resolve(value)
      },
      (error: unknown) => {
        clearTimeout(timer)
        reject(error instanceof Error ? error : new Error(String(error)))
      },
    )
  })
}

/** A random id of letters and digits, for a room or an anonymous user. */
export function randomId(length = 10): string {
  const bytes = new Uint8Array(length)
  globalThis.crypto.getRandomValues(bytes)
  return Array.from(bytes, byte => 'abcdefghijklmnopqrstuvwxyz0123456789'[byte % 36]).join('')
}
