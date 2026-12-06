# Port map

Spline ports code from one MIT-licensed project (see [NOTICE](NOTICE)). Each package that has
ported code keeps its own map, with one row for each ported file: the Spline path, the upstream
path, the upstream version, and what changed in the port.

| Package           | Upstream                          | Version                            | Map                                                    |
| ----------------- | --------------------------------- | ---------------------------------- | ------------------------------------------------------ |
| `@spline-ts/core` | `xyflow/xyflow` `packages/system` | 1.0.1 (tag `@xyflow/system@1.0.1`) | [packages/core/PORT_MAP.md](packages/core/PORT_MAP.md) |

`pnpm upstream:diff` fetches a newer upstream tag and shows the diff for each mapped file
(Lattice ADR 0009). `pnpm upstream:diff --to <version>` uses a given version.
