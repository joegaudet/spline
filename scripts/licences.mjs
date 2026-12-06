#!/usr/bin/env node
// `node scripts/licences.mjs`: checks the licence of each package that an app gets when it
// installs a Spline package. It reads the `dependencies` and the `peerDependencies` of each
// package in packages/*, then the dependencies of those, to the end of the tree.
//
// A licence must be in ALLOWED. An exception names one package, the licence, and the reason.
// The unit step runs this check through scripts/licences.test.mjs (NFR-7 of the plan).
import { existsSync, readFileSync, readdirSync, realpathSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')

/** The permissive licences. An app can ship them with a notice. */
export const ALLOWED = new Set([
  'MIT',
  'ISC',
  'BSD-2-Clause',
  'BSD-3-Clause',
  'Apache-2.0',
  '0BSD',
  'BlueOak-1.0.0',
  'CC0-1.0',
  'Unlicense',
  'Python-2.0',
])

/**
 * The packages with another licence, and why each one can stay. A package that ships in an app
 * bundle must be an optional peer: an app installs it only when it uses the engine.
 */
export const EXCEPTIONS = new Map([
  ['elkjs', { licence: 'EPL-2.0', reason: 'ELK, an optional peer of @spline-ts/layout (DEC-7)' }],
  [
    'caniuse-lite',
    { licence: 'CC-BY-4.0', reason: 'browser data that Babel reads at build time; no code ships' },
  ],
  [
    'lightningcss',
    {
      licence: 'MPL-2.0',
      reason:
        'a Vite tool, only through @spline-ts/test-support (a dev dependency); files unchanged',
    },
  ],
])

/** The licence of a package.json, as one SPDX string. */
export function licenceOf(manifest) {
  const value = manifest.license ?? manifest.licenses
  if (typeof value === 'string') return value
  if (Array.isArray(value)) return value.map(entry => entry.type ?? entry).join(' OR ')
  if (value && typeof value === 'object') return value.type ?? 'UNKNOWN'
  return 'UNKNOWN'
}

/** True when each choice of an SPDX expression (`A OR B`, `(A OR B)`) is allowed. */
export function allowed(spdx) {
  const choices = spdx.replace(/[()]/g, '').split(/\s+OR\s+/)
  return choices.some(choice => choice.split(/\s+AND\s+/).every(part => ALLOWED.has(part.trim())))
}

/**
 * The real folder of a dependency, as Node finds it from `fromDir`. pnpm links each package
 * from node_modules/.pnpm, and its own dependencies are next to its real folder.
 */
function findPackage(name, fromDir) {
  for (let dir = fromDir; ; dir = dirname(dir)) {
    const candidate = join(dir, 'node_modules', name, 'package.json')
    if (existsSync(candidate)) return realpathSync(dirname(candidate))
    if (dirname(dir) === dir) return null
  }
}

const read = file => JSON.parse(readFileSync(file, 'utf8'))

/**
 * The problems of the tree under the workspace packages in `root`, as messages. A package that
 * is not installed and is an optional peer is skipped: an app installs it only by choice.
 */
export function checkLicences(root = ROOT) {
  const problems = []
  const seen = new Set()
  const visit = (dir, via) => {
    const manifest = read(join(dir, 'package.json'))
    const key = `${manifest.name}@${manifest.version}`
    if (seen.has(key)) return
    seen.add(key)
    if (!manifest.name.startsWith('@spline-ts/')) {
      const licence = licenceOf(manifest)
      const exception = EXCEPTIONS.get(manifest.name)
      if (exception ? exception.licence !== licence : !allowed(licence))
        problems.push(`${key} (${via}): licence ${licence}`)
    }
    const optional = manifest.peerDependenciesMeta ?? {}
    const names = [
      ...Object.keys(manifest.dependencies ?? {}),
      ...Object.keys(manifest.peerDependencies ?? {}),
    ]
    for (const name of names) {
      const found = findPackage(name, dir)
      if (found) visit(found, `${via} > ${name}`)
      else if (!optional[name]?.optional) problems.push(`${name} (${via}): not installed`)
    }
  }
  const packages = join(root, 'packages')
  for (const entry of readdirSync(packages, { withFileTypes: true })) {
    const dir = join(packages, entry.name)
    if (entry.isDirectory() && existsSync(join(dir, 'package.json')))
      visit(dir, read(join(dir, 'package.json')).name)
  }
  return { problems, count: seen.size }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { problems, count } = checkLicences()
  for (const problem of problems) console.error(`licences: ${problem}`)
  if (problems.length > 0) process.exit(1)
  console.log(`licences: ${count} packages, each with an allowed licence`)
}
