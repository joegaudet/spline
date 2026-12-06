import { Harness, testId, type EnvConfig } from '@harnessed-ts/core'
import { SplineHarness } from './spline-harness'

/**
 * A value of the app of a test (the calls of a callback, for example), read through a harness
 * method, so a check has `should` and reads the value again on each retry:
 *
 *     await watch(ember(), () => app.connections).value.should.deep.equal([...])
 */
@Harness({ host: testId('spline-watch') })
export class WatchHarness<T> extends SplineHarness {
  reader: () => T = () => {
    throw new Error('WatchHarness: no reader')
  }

  /** The value now. */
  async value(): Promise<T> {
    return this.reader()
  }
}

/** A `WatchHarness` that reads `read`. */
export function watch<T>(env: EnvConfig, read: () => T): WatchHarness<T> {
  const harness = new WatchHarness<T>(env)
  harness.reader = read
  return harness
}
