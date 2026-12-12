// The registry of this repo: copy.config.json gives each component of @spline-ts/ember and
// @spline-ts/charts, and a copy of each one has every file that it imports.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildRegistry } from '../lib/build-registry.mjs'
import { run } from '../lib/copy.mjs'

const pkg = join(dirname(fileURLToPath(import.meta.url)), '..')
const outDir = mkdtempSync(join(tmpdir(), 'spline-registry-'))
const manifest = buildRegistry({ configFile: join(pkg, 'copy.config.json'), outDir })

/** The components of @spline-ts/ember: Flow, its parts, the nodes and the edges. */
const EMBER = [
  'flow',
  'background',
  'controls',
  'minimap',
  'handle',
  'node-resizer',
  'node-toolbar',
  'palette',
  'default-node',
  'input-node',
  'output-node',
  'group-node',
  'base-edge',
  'bezier-edge',
  'straight-edge',
  'step-edge',
  'smooth-step-edge',
]

/** The charts of @spline-ts/charts. */
const CHARTS = ['sankey', 'treemap', 'sunburst', 'chord', 'gantt', 'scatter', 'line']

/** Runs the CLI against the registry of this test, in `cwd`. */
async function cli(argv, cwd, installs = []) {
  let out = ''
  const code = await run(argv, {
    cwd,
    registryDir: outDir,
    isTTY: false,
    stdout: text => (out += text),
    stderr: text => (out += text),
    install: (pm, specs) => installs.push({ pm, specs }),
  })
  return { code, out }
}

/** A new app folder with a package.json. */
function app() {
  const cwd = mkdtempSync(join(tmpdir(), 'spline-app-'))
  writeFileSync(join(cwd, 'package.json'), JSON.stringify({ name: 'my-app' }))
  return cwd
}

test('the registry has the components of ember and charts, and nothing more', () => {
  assert.deepEqual(Object.keys(manifest.items).sort(), [...EMBER, ...CHARTS].sort())
  for (const name of EMBER) assert.equal(manifest.items[name].package, '@spline-ts/ember', name)
  for (const name of CHARTS) assert.equal(manifest.items[name].package, '@spline-ts/charts', name)
  assert.equal(manifest.command, 'spline')
  assert.equal(manifest.config, 'spline.json')
  assert.equal(manifest.path, 'app/spline')
  assert.equal(
    manifest.version,
    JSON.parse(readFileSync(join(pkg, 'package.json'), 'utf8')).version,
  )
})

test('each file of each item is in the registry', () => {
  for (const [name, item] of Object.entries(manifest.items)) {
    for (const file of item.files)
      assert.ok(existsSync(join(outDir, 'files', file)), `${name}: ${file}`)
    for (const other of item.registryDependencies)
      assert.ok(manifest.items[other], `${name}: ${other}`)
    for (const dependency of item.dependencies) {
      assert.ok(manifest.dependencies[dependency], `${name}: ${dependency}`)
    }
  }
})

test('flow has its layers and its CSS, and uses the parts, the nodes and the edges', () => {
  const flow = manifest.items.flow
  for (const file of [
    'components/flow.gts',
    'components/node-layer.gts',
    'components/edge-layer.gts',
    'components/lod-layer.gts',
    'components/flow-overlays.gts',
    'pane-controller.ts',
    'styles/spline.css',
  ]) {
    assert.ok(flow.files.includes(file), file)
  }
  for (const name of ['background', 'controls', 'minimap', 'default-node', 'bezier-edge']) {
    assert.ok(flow.registryDependencies.includes(name), name)
  }
  assert.deepEqual(flow.dependencies, [
    '@ember/test-waiters',
    '@spline-ts/core',
    '@spline-ts/webgl',
    'ember-modifier',
  ])
})

test('a node or an edge does not need flow, so it can go in the Flow of npm', () => {
  assert.deepEqual(manifest.items['default-node'].registryDependencies, ['handle'])
  assert.deepEqual(manifest.items['bezier-edge'].registryDependencies, ['base-edge'])
  assert.deepEqual(manifest.items['node-toolbar'].registryDependencies, [])
})

test('a chart goes under charts/, with its CSS and its d3 module', () => {
  assert.ok(manifest.items.sankey.files.includes('charts/components/sankey.gts'))
  assert.ok(manifest.items.sankey.files.includes('charts/styles/charts.css'))
  assert.deepEqual(manifest.items.sankey.dependencies, ['d3-sankey'])
  assert.ok(manifest.items.scatter.files.includes('charts/-private/plot-chart.gts'))
  assert.ok(manifest.items.scatter.dependencies.includes('@spline-ts/webgl'))
})

test('the packages of this repo install at the version of this release', () => {
  for (const name of ['@spline-ts/core', '@spline-ts/webgl']) {
    assert.equal(manifest.dependencies[name], `^${manifest.version}`, name)
  }
})

test('list shows each component', async () => {
  const { code, out } = await cli(['list'], app())
  assert.equal(code, 0)
  assert.deepEqual(out.trim().split('\n').sort(), [...EMBER, ...CHARTS].sort())
})

test('add flow copies Flow and the components that it uses into app/spline', async () => {
  const cwd = app()
  const installs = []
  const { code } = await cli(['add', 'flow'], cwd, installs)
  assert.equal(code, 0)
  for (const file of [
    'components/flow.gts',
    'components/controls.gts',
    'components/nodes/default-node.gts',
    'components/edges/bezier-edge.gts',
    'styles/spline.css',
  ]) {
    assert.equal(
      readFileSync(join(cwd, 'app/spline', file), 'utf8'),
      readFileSync(join(outDir, 'files', file), 'utf8'),
      file,
    )
  }
  assert.ok(existsSync(join(cwd, 'spline.json')))
  assert.equal(installs[0].pm, 'npm')
  assert.ok(installs[0].specs.includes(`@spline-ts/core@^${manifest.version}`))
})

test('add sankey copies the chart into app/spline/charts', async () => {
  const cwd = app()
  const installs = []
  const { code } = await cli(['add', 'sankey'], cwd, installs)
  assert.equal(code, 0)
  assert.ok(existsSync(join(cwd, 'app/spline/charts/components/sankey.gts')))
  assert.ok(existsSync(join(cwd, 'app/spline/charts/styles/charts.css')))
  assert.ok(!existsSync(join(cwd, 'app/spline/components/flow.gts')))
  assert.deepEqual(installs[0].specs, ['d3-sankey@0.12.3'])
})
