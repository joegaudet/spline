import { module, test } from 'qunit'
import { exampleNames, exampleTestNames, withoutRegions } from 'docs-app/examples/index'

/** The source of each guide page. */
const PAGES = Object.values(
  import.meta.glob<string>('../../app/templates/**/*.md', {
    query: '?raw',
    import: 'default',
    eager: true,
  }),
)

/** The examples that a page shows with `<Example @name="…" />`. */
const SHOWN = new Set(
  PAGES.flatMap(source => [...source.matchAll(/<Example\s+@name="([^"]+)"/g)].map(m => m[1]!)),
)

module('Unit | guide examples', function () {
  test('each live example has a test', function (assert) {
    assert.true(exampleNames().length > 0, 'there are examples')
    const tests = new Set(exampleTestNames())
    assert.deepEqual(
      exampleNames().filter(name => !tests.has(name)),
      [],
      'examples with no test',
    )
  })

  test('a page shows each example, and each example that a page names exists', function (assert) {
    const names = new Set(exampleNames())
    assert.deepEqual(
      exampleNames().filter(name => !SHOWN.has(name)),
      [],
      'examples that no page shows',
    )
    assert.deepEqual(
      [...SHOWN].filter(name => !names.has(name)),
      [],
      'pages that show a missing example',
    )
  })

  test('the source of an example has no region marks', function (assert) {
    assert.strictEqual(withoutRegions('a\n  // #region one\nb\n  // #endregion\nc\n'), 'a\nb\nc\n')
  })
})
