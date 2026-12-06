/**
 * The message protocol of the ELK worker of elkjs, on the main side. The worker answers
 * `{ id, cmd: 'layout', graph, layoutOptions, options }` with `{ id, data }` (the graph with
 * positions) or `{ id, error }`. The in-thread worker of elkjs (`FakeWorker`) uses the same
 * protocol, so the main thread and the worker share this client.
 */

/** A graph of ELK JSON: the parts that `@spline-ts/layout` writes and reads. */
export interface ElkGraph {
  id: string
  x?: number
  y?: number
  width?: number
  height?: number
  layoutOptions?: Record<string, string>
  children?: ElkGraph[]
  edges?: ElkGraphEdge[]
}

export interface ElkGraphEdge {
  id: string
  sources: string[]
  targets: string[]
  sections?: {
    startPoint: { x: number; y: number }
    endPoint: { x: number; y: number }
    bendPoints?: { x: number; y: number }[]
  }[]
}

/** The part of `Worker` that the client uses. `terminate` is absent on the in-thread worker. */
export interface ElkWorkerLike {
  onmessage: ((event: { data: unknown }) => void) | null
  /** A real worker calls it when its module does not load (for example, no elkjs). */
  onerror?: ((event: { message?: string }) => void) | null
  postMessage(message: unknown): void
  terminate?(): void
}

export interface ElkClient {
  layout(graph: ElkGraph, signal?: AbortSignal): Promise<ElkGraph>
  /** Terminates the worker. Each pending layout rejects. */
  dispose(): void
  readonly disposed: boolean
}

/** The algorithms that the worker registers first, as `elk-api.js` of elkjs does. */
export const ELK_ALGORITHMS = [
  'layered',
  'stress',
  'mrtree',
  'radial',
  'force',
  'disco',
  'sporeOverlap',
  'sporeCompaction',
  'rectpacking',
]

interface Answer {
  id: number
  data?: ElkGraph
  error?: unknown
}

const isAnswer = (value: unknown): value is Answer =>
  typeof value === 'object' && value !== null && typeof (value as { id?: unknown }).id === 'number'

/** The message of an error from the worker: a GWT exception, an `Error` or a string. */
function errorOf(error: unknown): Error {
  const message =
    typeof error === 'object' && error !== null && 'message' in error
      ? String(error.message)
      : String(error)
  return new Error(`ELK could not lay out the graph: ${message}`, { cause: error })
}

/**
 * A client for one ELK worker. ELK cannot stop a layout in the middle, so an abort terminates
 * the worker when no other layout waits for it. After that, the client is disposed.
 */
export function createElkClient(worker: ElkWorkerLike): ElkClient {
  const pending = new Map<number, { resolve(graph: ElkGraph): void; reject(e: unknown): void }>()
  let nextId = 0
  let disposed = false

  worker.onmessage = event => {
    if (!isAnswer(event.data)) return
    const request = pending.get(event.data.id)
    if (!request) return
    pending.delete(event.data.id)
    if (event.data.error !== undefined) request.reject(errorOf(event.data.error))
    else if (event.data.data) request.resolve(event.data.data)
    else request.reject(errorOf('no graph in the answer'))
  }

  if ('onerror' in worker)
    worker.onerror = event =>
      dispose(
        new Error(
          `The ELK worker stopped: ${event.message ?? 'no message'}. ` +
            'Make sure that elkjs is installed: npm install elkjs',
        ),
      )

  const dispose = (reason: unknown = new Error('The ELK worker was terminated.')) => {
    if (disposed) return
    disposed = true
    worker.onmessage = null
    if ('onerror' in worker) worker.onerror = null
    worker.terminate?.()
    for (const request of pending.values()) request.reject(reason)
    pending.clear()
  }

  // The worker knows no algorithm until it gets this message. It answers in order.
  worker.postMessage({ id: nextId++, cmd: 'register', algorithms: ELK_ALGORITHMS })

  return {
    get disposed() {
      return disposed
    },
    dispose: () => dispose(),
    layout(graph, signal) {
      return new Promise<ElkGraph>((resolve, reject) => {
        if (disposed) return reject(new Error('The ELK worker was terminated.'))
        if (signal?.aborted) return reject(signal.reason)
        const id = nextId++
        const onAbort = () => {
          // Another layout still needs the worker: only forget the answer to this one.
          pending.delete(id)
          reject(signal?.reason)
          if (pending.size === 0) dispose()
        }
        const done = () => signal?.removeEventListener('abort', onAbort)
        pending.set(id, {
          resolve: value => {
            done()
            resolve(value)
          },
          reject: error => {
            done()
            reject(error)
          },
        })
        signal?.addEventListener('abort', onAbort, { once: true })
        worker.postMessage({ id, cmd: 'layout', graph, layoutOptions: {}, options: {} })
      })
    },
  }
}
