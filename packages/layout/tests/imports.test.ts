// NFR-6 and NFR-7: the main entry loads no engine, each subpath loads only its own engine, and
// the build bundles no engine code. A bundler follows each `import()` string, so the main entry
// has no `import()`: an app that uses one engine must not bundle (or need) the other peers.
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { build } from 'esbuild'
import ts from 'typescript'
import { describe, expect, it } from 'vitest'
import tsupConfig from '../tsup.config'

const PACKAGE = resolve(import.meta.dirname, '..')
const PEERS = ['elkjs', 'd3-dag', 'd3-hierarchy', 'd3-force']
/** Each engine subpath and its peer. */
const SUBPATHS = { elk: 'elkjs', dag: 'd3-dag', tree: 'd3-hierarchy', force: 'd3-force' }
const ENTRIES = [
  'src/index.ts',
  'src/elk.ts',
  'src/dag.ts',
  'src/tree.ts',
  'src/force.ts',
  'src/all.ts',
  'src/elk-worker.ts',
]
const manifest = JSON.parse(readFileSync(join(PACKAGE, 'package.json'), 'utf8')) as {
  peerDependencies: Record<string, string>
  peerDependenciesMeta: Record<string, { optional?: boolean }>
  dependencies: Record<string, string>
  exports: Record<string, unknown>
  sideEffects: unknown
  typesVersions: Record<string, Record<string, string[]>>
}
const isPeer = (path: string) => PEERS.some(peer => path === peer || path.startsWith(`${peer}/`))

/** The specifiers of each `import()` in a file. */
function dynamicImports(file: string): string[] {
  const source = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest)
  const found: string[] = []
  const visit = (node: ts.Node) => {
    if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) {
      const [argument] = node.arguments
      found.push(argument && ts.isStringLiteral(argument) ? argument.text : '(computed)')
    }
    ts.forEachChild(node, visit)
  }
  visit(source)
  return found
}

/** The static imports of a file: `import … from`, `export … from` and `import '…'`. */
function staticImports(file: string): string[] {
  const source = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest)
  const found: string[] = []
  for (const statement of source.statements) {
    if (ts.isImportDeclaration(statement) && !statement.importClause?.isTypeOnly) {
      if (ts.isStringLiteral(statement.moduleSpecifier)) found.push(statement.moduleSpecifier.text)
    } else if (
      ts.isExportDeclaration(statement) &&
      !statement.isTypeOnly &&
      statement.moduleSpecifier &&
      ts.isStringLiteral(statement.moduleSpecifier)
    ) {
      found.push(statement.moduleSpecifier.text)
    }
  }
  return found
}

/** Each module that a file reaches through static imports, local files as paths. */
function staticGraph(entry: string): Set<string> {
  const seen = new Set<string>()
  const visit = (file: string) => {
    if (seen.has(file)) return
    seen.add(file)
    for (const specifier of staticImports(file)) {
      if (!specifier.startsWith('.')) seen.add(specifier)
      else {
        const path = join(dirname(file), specifier.replace(/\.js$/, ''))
        visit(existsSync(`${path}.ts`) ? `${path}.ts` : join(path, 'index.ts'))
      }
    }
  }
  visit(entry)
  return seen
}

describe('the main entry (NFR-6)', () => {
  it('imports no engine statically, and has no import()', () => {
    const graph = [...staticGraph(join(PACKAGE, 'src/index.ts'))]
    expect(graph.filter(file => file.includes('/src/engines/'))).toEqual([])
    expect(graph.filter(isPeer)).toEqual([])
    const files = graph.filter(file => file.startsWith('/'))
    expect(files.flatMap(dynamicImports)).toEqual([])
  })

  it('has the ELK worker as a separate entry', () => {
    expect(manifest.exports['./elk-worker']).toEqual({
      types: './dist/elk-worker.d.ts',
      default: './dist/elk-worker.js',
    })
    expect(staticGraph(join(PACKAGE, 'src/elk-worker.ts'))).toContain('elkjs/lib/elk-worker.min.js')
  })
})

describe.each(Object.entries(SUBPATHS))('the subpath %s', (name, peer) => {
  it('is an export of the package, with its types', () => {
    expect(manifest.exports[`./${name}`]).toEqual({
      types: `./dist/${name}.d.ts`,
      default: `./dist/${name}.js`,
    })
    expect(manifest.typesVersions['*']?.[name]).toEqual([`./dist/${name}.d.ts`])
  })

  it('is a side effect, so a bundler keeps its registration', () => {
    expect(manifest.sideEffects).toContain(`./dist/${name}.js`)
  })

  it('reaches only its own peer', () => {
    const file = join(PACKAGE, `src/${name}.ts`)
    const graph = [...staticGraph(file)]
    const files = graph.filter(each => each.startsWith('/'))
    const peers = [...graph.filter(isPeer), ...files.flatMap(dynamicImports).filter(isPeer)]
    expect(
      new Set(peers.map(each => PEERS.find(p => each === p || each.startsWith(`${p}/`)))),
    ).toEqual(new Set([peer]))
  })
})

describe('the subpath all', () => {
  it('is an export and a side effect, and reaches the four peers', () => {
    expect(manifest.exports['./all']).toEqual({
      types: './dist/all.d.ts',
      default: './dist/all.js',
    })
    expect(manifest.sideEffects).toContain('./dist/all.js')
    const graph = [...staticGraph(join(PACKAGE, 'src/all.ts'))]
    expect(graph.some(each => each.endsWith('src/elk.ts') || each.endsWith('engines/elk.ts'))).toBe(
      true,
    )
    for (const peer of ['d3-dag', 'd3-hierarchy', 'd3-force']) expect(graph).toContain(peer)
  })
})

describe('the engines (NFR-7)', () => {
  it('are optional peers, not dependencies', () => {
    for (const peer of PEERS) {
      expect(manifest.peerDependencies[peer]).toBeDefined()
      expect(manifest.peerDependenciesMeta[peer]?.optional).toBe(true)
      expect(manifest.dependencies[peer]).toBeUndefined()
    }
  })

  it('stay outside a bundle of the tsup config, and only a subpath imports one', async () => {
    const config = Array.isArray(tsupConfig) ? tsupConfig[0] : tsupConfig
    if (!config || typeof config === 'function') throw new Error('expected a static tsup config')
    expect(config.entry).toEqual(ENTRIES)
    expect(config.noExternal).toBeUndefined()
    const result = await build({
      absWorkingDir: PACKAGE,
      entryPoints: ENTRIES,
      bundle: true,
      splitting: true,
      format: 'esm',
      outdir: 'dist',
      write: false,
      metafile: true,
      logLevel: 'silent',
      external: [...(config.external ?? []).map(String), '@spline-ts/core'],
    })
    const inputs = Object.keys(result.metafile.inputs)
    for (const peer of PEERS)
      expect(inputs.filter(input => input.includes(`node_modules/${peer}/`))).toEqual([])

    const outputs = result.metafile.outputs
    const texts = new Map(
      result.outputFiles.map(file => [
        relative(PACKAGE, file.path).replaceAll('\\', '/'),
        file.text,
      ]),
    )
    /** The output files that an entry loads: itself and its chunks, by static import only. */
    const closure = (entry: string): string[] => {
      const seen = new Set<string>()
      const visit = (path: string) => {
        if (seen.has(path) || !outputs[path]) return
        seen.add(path)
        for (const each of outputs[path].imports)
          if (each.kind === 'import-statement') visit(each.path)
      }
      visit(entry)
      return [...seen]
    }
    const peersOf = (entry: string) =>
      new Set(
        closure(entry).flatMap(path =>
          outputs[path]!.imports.filter(each => isPeer(each.path)).map(each =>
            PEERS.find(p => each.path === p || each.path.startsWith(`${p}/`))!,
          ),
        ),
      )

    // The main entry: no peer, and no import() at all (a bundler follows each one).
    const main = closure('dist/index.js')
    expect([...peersOf('dist/index.js')]).toEqual([])
    for (const path of main) {
      expect(outputs[path]!.imports.filter(each => each.kind === 'dynamic-import')).toEqual([])
      expect(texts.get(path)).not.toMatch(/\bimport\(/)
    }

    for (const [name, peer] of Object.entries(SUBPATHS))
      expect(peersOf(`dist/${name}.js`)).toEqual(new Set([peer]))
    expect(peersOf('dist/all.js')).toEqual(new Set(PEERS))
  })
})
