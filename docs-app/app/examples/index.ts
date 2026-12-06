import type { ComponentLike } from '@glint/template'

/**
 * The live examples of the guide: one `.gts` file each in this folder, named
 * `<section>-<page>[-<part>]`, with its test in docs-app/tests/examples/<name>-test.gts. The
 * default export is the component that the page shows. Each example loads on demand, so a page
 * loads only its own examples.
 *
 * The files in a folder here (`workflow/`) are parts of the examples, not examples.
 */
export interface ExampleModule {
  default: ComponentLike
}

export interface LoadedExample {
  name: string
  component: ComponentLike
  /** The source of the example, without the region marks of the samples. */
  source: string
  /** The source of its test, or undefined. */
  test: string | undefined
}

const modules = import.meta.glob<ExampleModule>('./*.gts')
const sources = import.meta.glob<string>('./*.gts', { query: '?raw', import: 'default' })
const tests = import.meta.glob<string>('../../tests/examples/*-test.gts', {
  query: '?raw',
  import: 'default',
})

/** The name of each example, A to Z. */
export function exampleNames(): string[] {
  return Object.keys(modules)
    .map(path => path.slice('./'.length, -'.gts'.length))
    .sort()
}

/** The name of each example test, A to Z, without `-test`. */
export function exampleTestNames(): string[] {
  return Object.keys(tests)
    .map(path => path.slice('../../tests/examples/'.length, -'-test.gts'.length))
    .sort()
}

/** The source without the lines `// #region <name>` and `// #endregion`. */
export function withoutRegions(source: string): string {
  return source.replace(/^[ \t]*\/\/ #(?:end)?region\b.*\n/gm, '')
}

/** Loads an example with its source and its test, or undefined when it does not exist. */
export async function loadExample(name: string): Promise<LoadedExample | undefined> {
  const load = modules[`./${name}.gts`]
  if (!load) return undefined
  const testFile = tests[`../../tests/examples/${name}-test.gts`]
  const [module, source, test] = await Promise.all([
    load(),
    sources[`./${name}.gts`]!(),
    testFile ? testFile() : Promise.resolve(undefined),
  ])
  return {
    name,
    component: module.default,
    source: withoutRegions(source),
    test: test === undefined ? undefined : withoutRegions(test),
  }
}
