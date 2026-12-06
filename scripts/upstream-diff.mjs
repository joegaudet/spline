#!/usr/bin/env node
//
// Shows the xyflow changes for each file that @spline-ts/core ports (Lattice ADR 0009).
//
//   pnpm upstream:diff                  # the newest stable tag of @xyflow/system
//   pnpm upstream:diff --to 1.1.0       # a given version
//
// The script reads PORT_MAP.md (the pinned version) and packages/core/PORT_MAP.md (one row for
// each ported file). It fetches the pinned tags and the target tag into .upstream/<name>, with a
// partial, shallow fetch. Then, for each mapped file, it prints the upstream diff from the pin of
// that row to the target. Last, it lists the files that upstream added in the package folder and
// that the map does not have.
//
// The script only fetches tags and reads trees. It never changes HEAD or the work tree of
// .upstream/<name>.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')

export const PROJECTS = [
  {
    name: 'xyflow',
    package: '@spline-ts/core',
    repo: 'https://github.com/xyflow/xyflow.git',
    tagPrefix: '@xyflow/system@',
    dir: 'packages/system',
    map: 'packages/core/PORT_MAP.md',
  },
]

const cells = line =>
  line
    .trim()
    .replace(/^\||\|$/g, '')
    .split('|')
    .map(cell => cell.trim().replace(/^`|`$/g, ''))

// The body rows of the first markdown table: no header row, no `|---|` row.
const tableRows = markdown => {
  const lines = markdown.split('\n').filter(line => line.trim().startsWith('|'))
  return lines.slice(2).map(cells)
}

/** The rows of a package map: Spline path | Upstream path | Version | Changes. */
export const parsePortMap = markdown =>
  tableRows(markdown).map(([spline, upstream, version, changes = '']) => ({
    spline,
    upstream,
    version,
    changes,
  }))

/** The pinned version of each package, from the root map: "1.0.1 (tag ...)" gives 1.0.1. */
export const parsePins = markdown =>
  Object.fromEntries(tableRows(markdown).map(([pkg, , version]) => [pkg, version.split(' ')[0]]))

const numbers = version => version.split('.').map(Number)
const newer = (a, b) => {
  const [x, y] = [numbers(a), numbers(b)]
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]
  return false
}

/** The highest stable version among the tags that start with `prefix`. */
export const latestVersion = (tags, prefix) =>
  tags
    .filter(tag => tag.startsWith(prefix))
    .map(tag => tag.slice(prefix.length))
    .filter(version => /^\d+\.\d+\.\d+$/.test(version))
    .reduce((best, version) => (!best || newer(version, best) ? version : best), undefined)

const defaultGit = (args, cwd) =>
  execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })

/**
 * Runs the diff for each project. `git` runs a git command and returns its stdout, so a test
 * can replace it. Returns, for each project: from, to, changed (mapped upstream paths) and added.
 */
export async function upstreamDiff({
  root = ROOT,
  upstreamDir = join(root, '.upstream'),
  projects = PROJECTS,
  to,
  git = defaultGit,
  log = line => process.stdout.write(`${line}\n`),
}) {
  const pins = parsePins(readFileSync(join(root, 'PORT_MAP.md'), 'utf8'))
  const results = []

  for (const project of projects) {
    const pin = pins[project.package]
    if (!pin) throw new Error(`PORT_MAP.md has no pin for ${project.package}`)
    const rows = parsePortMap(readFileSync(join(root, project.map), 'utf8'))
    // An upstream path is from the repo root; a path without the package folder is in it.
    const pathOf = row =>
      row.upstream.startsWith(`${project.dir}/`) ? row.upstream : `${project.dir}/${row.upstream}`

    const target =
      to ??
      latestVersion(
        git(['ls-remote', '--tags', '--refs', project.repo, `refs/tags/${project.tagPrefix}*`])
          .split('\n')
          .map(line => line.split('\trefs/tags/')[1])
          .filter(Boolean),
        project.tagPrefix,
      )
    if (!target) throw new Error(`${project.repo} has no ${project.tagPrefix}* tag`)

    const checkout = join(upstreamDir, project.name)
    if (!existsSync(join(checkout, '.git'))) {
      mkdirSync(checkout, { recursive: true })
      git(['init', '-q'], checkout)
      git(['remote', 'add', 'origin', project.repo], checkout)
    }
    const tagOf = version => `${project.tagPrefix}${version}`
    const versions = [...new Set([pin, target, ...rows.map(row => row.version)])]
    for (const version of versions) {
      const ref = `refs/tags/${tagOf(version)}`
      try {
        git(['rev-parse', '--verify', '-q', ref], checkout)
      } catch {
        // The clone's refspec names only the pinned tag, so fetch each tag by its full ref.
        git(
          ['fetch', '-q', '--depth=1', '--filter=blob:none', project.repo, `${ref}:${ref}`],
          checkout,
        )
      }
    }

    log(`\n== ${project.name}: ${pin} -> ${target} (${rows.length} mapped files)`)
    const changed = []
    for (const row of rows) {
      const path = pathOf(row)
      const diff = git(['diff', tagOf(row.version), tagOf(target), '--', path], checkout)
      if (!diff.trim()) {
        log(`${path}: unchanged`)
        continue
      }
      changed.push(path)
      log(`\n-- ${path} (${row.version} -> ${target}), ported to ${row.spline}`)
      log(diff.trimEnd())
    }

    const mapped = new Set(rows.map(pathOf))
    const added = git(
      ['diff', '--name-only', '--diff-filter=A', tagOf(pin), tagOf(target), '--', project.dir],
      checkout,
    )
      .split('\n')
      .filter(path => path && !mapped.has(path))
    log(`\nNew upstream files that the map does not have: ${added.length ? '' : 'none'}`)
    for (const path of added) log(`  ${path}`)

    results.push({ name: project.name, from: pin, to: target, changed, added })
  }
  return results
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2)
  const option = name => {
    const i = args.indexOf(name)
    return i === -1 ? undefined : args[i + 1]
  }
  const to = option('--to')
  const only = option('--project')
  const projects = only ? PROJECTS.filter(project => project.name === only) : PROJECTS
  // One --to version applies to one upstream only.
  if ((to && projects.length !== 1) || !projects.length) {
    process.stderr.write(
      'usage: node scripts/upstream-diff.mjs [--project xyflow] [--to <version>]\n',
    )
    process.exit(2)
  }
  await upstreamDiff({ projects, to })
}
