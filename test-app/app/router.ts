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
  this.route('playground-charts')
})
