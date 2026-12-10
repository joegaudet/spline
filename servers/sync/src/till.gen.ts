// Do not edit. Source: till.yml. Written by `till gen`.
import { defineManifest, int, server, string } from '@till-ts/core'

export const manifest = defineManifest({
  /** The port. */
  PORT: server(int, 8080),
  /** The origins of the pages that can connect, separated by commas. */
  SPLINE_ALLOWED_ORIGINS: server(string),
  /** The flow documents that the server keeps in memory. */
  SPLINE_MAX_DOCS: server(int, 500),
})
