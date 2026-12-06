// NFR-6 and NFR-7: the main entry loads no engine, and the build bundles no engine code.
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { build } from 'esbuild'
import ts from 'typescript'
import { describe, expect, it } from 'vitest'
import tsupConfig from '../tsup.config'

const PACKAGE = resolve(import.meta.dirname, '..')
const PEERS = ['elkjs', 'd3-dag', 'd3-hierarchy', 'd3-force']
const manifest = JSON.parse(readFileSync(join(PACKAGE, 'package.json'), 'utf8')) as {
  peerDependencies: Record<string, string>
  peerDependenciesMeta: Record<string, { optional?: boolean }>
  dependencies: Record<string, string>
  exports: Record<string, unknown>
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
  it('imports no engine statically', () => {
    const graph = [...staticGraph(join(PACKAGE, 'src/index.ts'))]
    expect(graph.some(file => file.endsWith('src/engines/elk.ts'))).toBe(false)
    for (const peer of PEERS)
      expect(graph.filter(module => module === peer || module.startsWith(`${peer}/`))).toEqual([])
  })

  it('has the ELK worker as a separate entry', () => {
    expect(manifest.exports['./elk-worker']).toEqual({
      types: './dist/elk-worker.d.ts',
      default: './dist/elk-worker.js',
    })
    expect(staticGraph(join(PACKAGE, 'src/elk-worker.ts'))).toContain('elkjs/lib/elk-worker.min.js')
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

  it('stay outside a bundle of the tsup config, and load only with import()', async () => {
    const config = Array.isArray(tsupConfig) ? tsupConfig[0] : tsupConfig
    if (!config || typeof config === 'function') throw new Error('expected a static tsup config')
    expect(config.entry).toEqual(['src/index.ts', 'src/elk-worker.ts'])
    expect(config.noExternal).toBeUndefined()
    const result = await build({
      absWorkingDir: PACKAGE,
      entryPoints: ['src/index.ts', 'src/elk-worker.ts'],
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
    const entry = result.metafile.outputs['dist/index.js']!
    const isPeer = (path: string) =>
      PEERS.some(peer => path === peer || path.startsWith(`${peer}/`))
    expect(entry.imports.filter(i => isPeer(i.path))).toEqual([])
    const dynamic = Object.values(result.metafile.outputs)
      .flatMap(output => output.imports)
      .filter(i => isPeer(i.path))
    expect(new Set(dynamic.map(i => i.kind))).toEqual(
      new Set(['dynamic-import', 'import-statement']),
    )
    // Only the worker entry imports elkjs statically.
    const statics = Object.entries(result.metafile.outputs).filter(([, output]) =>
      output.imports.some(i => isPeer(i.path) && i.kind === 'import-statement'),
    )
    expect(statics.map(([name]) => name)).toEqual(['dist/elk-worker.js'])
  })
})
