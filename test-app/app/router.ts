import EmberRouter from '@embroider/router'
import config from 'test-app/config/environment'

export default class Router extends EmberRouter {
  location = config.locationType
  rootURL = config.rootURL
}

Router.map(function () {
  // The Spline page of the bench (bench/README.md).
  this.route('bench')
  // A plain flow, to try the interaction by hand.
  this.route('playground')
  // The demo page (ADR-0002): all the demos, and one demo for a frame of the site.
  this.route('demo', function () {
    this.route('show', { path: '/:id' })
  })
  this.route('playground-charts')
})
