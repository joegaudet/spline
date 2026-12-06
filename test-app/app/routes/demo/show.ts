import Route from '@ember/routing/route'
import { demoById, type DemoInfo } from 'test-app/demos/registry'

/** One demo in the whole window: the marketing site loads it in a frame (`demo/#/demo/<id>`). */
export default class DemoShowRoute extends Route {
  model(params: { id: string }): DemoInfo | null {
    return demoById(params.id) ?? null
  }
}
