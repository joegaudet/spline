import { module, test } from 'qunit'

/**
 * The guide offers two ways in: `pnpm add` and `npx @spline-ts/cli add`, the CLI that copies the
 * source in (getting-started/copy.md). These tests hold the pages to the manifest of the CLI
 * (packages/cli/registry, which `pnpm build` writes): each page that installs a package of
 * components has a copy command, and each command names components that the CLI has.
 */
const pages = import.meta.glob<string>('../../app/templates/**/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
})
const manifests = Object.values(
  import.meta.glob<{ items: Record<string, unknown> }>(
    '../../../packages/cli/registry/manifest.json',
    { import: 'default', eager: true },
  ),
)

/** An install command of a package that the CLI copies from. */
const INSTALLS_COMPONENTS = /pnpm add [^\n]*@spline-ts\/(?:ember|charts)\b/

/** The names of each copy command of a page. */
const copyCommands = (source: string): string[][] =>
  [...source.matchAll(/npx @spline-ts\/cli(?:@\S+)? add ([^\n`#]+)/g)].map(match =>
    // Options, file names (`--diff flow.gts`) and placeholders (`[components...]`) are not names.
    match[1]!.split(/\s+/).filter(arg => /^[a-z][a-z-]*$/.test(arg)),
  )

module('Unit | copy commands', function () {
  test('the manifest of the CLI is built', function (assert) {
    assert.strictEqual(manifests.length, 1, 'run `pnpm build` to write packages/cli/registry')
  })

  test('each page that installs @spline-ts/ember or @spline-ts/charts has a copy command', function (assert) {
    const installs = Object.entries(pages).filter(([, source]) => INSTALLS_COMPONENTS.test(source))
    assert.true(installs.length >= 2, `${installs.length} pages install the components`)
    const missing = installs
      .filter(([, source]) => copyCommands(source).length === 0)
      .map(([path]) => path)
    assert.deepEqual(missing, [], 'pages with no copy command')
  })

  test('each copy command names components that the CLI has', function (assert) {
    const items = manifests[0]?.items ?? {}
    const unknown = Object.entries(pages).flatMap(([path, source]) =>
      copyCommands(source)
        .flat()
        .filter(name => !(name in items))
        .map(name => `${path}: ${name}`),
    )
    assert.deepEqual(unknown, [])
  })

  test('the check reads the names of a command, not its options', function (assert) {
    assert.deepEqual(copyCommands('npx @spline-ts/cli@latest add flow --diff flow.gts # x\n'), [
      ['flow'],
    ])
    assert.deepEqual(copyCommands('npx @spline-ts/cli add [components...] [options]'), [[]])
  })
})
