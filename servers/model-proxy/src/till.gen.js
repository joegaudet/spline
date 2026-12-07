// Do not edit. Source: till.yml. Written by `till gen`.
import { defineManifest, int, secret, server, string } from '@till-ts/core'

export const manifest = defineManifest({
  /** The key of the Claude API. The Anthropic client refuses a missing key. */
  ANTHROPIC_API_KEY: secret(string, undefined, { optional: true }),
  /** The model. */
  SPLINE_MODEL: server(string, 'claude-sonnet-5-5'),
  /** The origins that can call, separated by commas. */
  SPLINE_ALLOWED_ORIGINS: server(string, undefined, { optional: true }),
  /** The requests a minute from one address. */
  SPLINE_RATE_LIMIT: server(int, 10),
})
