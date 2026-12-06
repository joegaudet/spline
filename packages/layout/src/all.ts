/**
 * @spline-ts/layout/all: registers the four engines. Use it only when the app installs all
 * four peers: the bundler adds each of them to the app.
 */
import { registerEngine } from './registry'
import { dag } from './engines/dag'
import { elk } from './engines/elk'
import { force } from './engines/force'
import { tree } from './engines/tree'

for (const engine of [elk, dag, tree, force]) registerEngine(engine.name, engine)

export { dag, elk, force, tree }
