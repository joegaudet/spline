'use strict'

module.exports = function (environment) {
  const ENV = {
    modulePrefix: 'test-app',
    environment,
    // `pnpm demo:build` builds the demo page for ember-workbench.dev/spline/demo/ (ADR-0002).
    rootURL: process.env.SPLINE_DEMO ? '/spline/demo/' : '/',
    // Pages has no fallback for a deep link, so the demo page uses hash URLs.
    locationType: process.env.SPLINE_DEMO ? 'hash' : 'history',
    EmberENV: {
      EXTEND_PROTOTYPES: false,
      FEATURES: {},
    },

    APP: {},
  }

  if (environment === 'test') {
    ENV.locationType = 'none'
    ENV.APP.LOG_ACTIVE_GENERATION = false
    ENV.APP.LOG_VIEW_LOOKUPS = false
    ENV.APP.rootElement = '#ember-testing'
    ENV.APP.autoboot = false
  }

  return ENV
}
