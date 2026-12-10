import { Harness, role } from '@harnessed-ts/core'
import { SplineHarness } from './spline-harness'

/** The link that a guide heading has to itself (`#` after the heading text). */
@Harness({ host: role('link', { name: /^Link to “/ }) })
export class HeadingAnchorHarness extends SplineHarness {
  /** The `href` attribute of the link: `#<heading id>`. */
  async href(): Promise<string | null> {
    return this.self.attribute('href')
  }
}
