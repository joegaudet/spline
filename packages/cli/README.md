# @spline-ts/cli

Copy the components of [Spline](https://ember-workbench.dev/spline/) into your Ember app, and
update them: the `add` command of shadcn/ui, for Ember. The command is `spline`.

```bash
npx @spline-ts/cli add flow
```

This command writes the source of `Flow` into `app/spline/`. It also writes the components that
Flow uses (Background, Controls, MiniMap, the built-in nodes and edges, Handle), the files that
they import and `spline.css`. Then it installs the npm packages that the copies import, for
example `@spline-ts/core`. You own the copies. Change them as necessary.

A node or an edge does not need Flow. Copy one, and give it to the Flow of `@spline-ts/ember` in
`@nodeTypes` or `@edgeTypes`:

```bash
npx @spline-ts/cli add default-node
```

A chart goes into `app/spline/charts/`, with `charts.css`:

```bash
npx @spline-ts/cli add sankey
```

The copies are TypeScript (`.gts`). Your app needs TypeScript and
`@babel/plugin-transform-typescript`. The copies keep the CSS classes and the test selectors of
Spline, so the harnesses of `@spline-ts/test-support` test them.

## What you can copy

- **From `@spline-ts/ember`:** `flow`, `background`, `controls`, `minimap`, `palette`, `handle`,
  `node-resizer`, `node-toolbar`, `default-node`, `input-node`, `output-node`, `group-node`,
  `base-edge`, `bezier-edge`, `straight-edge`, `step-edge` and `smooth-step-edge`.
- **From `@spline-ts/charts`:** `sankey`, `treemap`, `sunburst`, `chord`, `gantt`, `scatter` and
  `line`.

The engine (`@spline-ts/core`), `@spline-ts/webgl`, `@spline-ts/layout` and `@spline-ts/io`
stay npm packages that the copies import.

## Commands

```bash
spline add [components...] [options]
spline list
```

| Option          | Short | What it does                                                                      |
| --------------- | ----- | --------------------------------------------------------------------------------- |
| `--yes`         | `-y`  | Do not ask. Files that you changed stay as they are.                              |
| `--overwrite`   | `-o`  | Overwrite the files that exist                                                    |
| `--cwd <cwd>`   | `-c`  | The folder of your app (default: the current folder)                              |
| `--all`         | `-a`  | Add all the components                                                            |
| `--path <path>` | `-p`  | The folder of the copies (default: the path in `spline.json`, or `app/spline`)    |
| `--silent`      | `-s`  | Show no output                                                                    |
| `--dry-run`     |       | Show the changes, and write nothing                                               |
| `--diff [path]` |       | Show the diffs: the first five changed files, or the named file. Writes nothing   |
| `--view [path]` |       | Show the files of this version: the first five, or the named file. Writes nothing |

The first `add` writes `spline.json`: the path of the copies, and a hash of each file that it
wrote. Later commands read it. Commit it with the copies.

`spline --version` shows the version. `--help` shows the usage.

## Update the copies

Run `add` again with the version that you want. A copy that you did not change gets the new
version. The CLI never overwrites a copy that you changed without a question:

```bash
npx @spline-ts/cli@latest add flow --dry-run           # the files that change
npx @spline-ts/cli@latest add flow --diff flow.gts     # the change to one file
npx @spline-ts/cli@latest add flow --overwrite         # use the new version
```

The guide page [Copy the source](https://ember-workbench.dev/spline/guide/getting-started/copy.md)
has the details.
