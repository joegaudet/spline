/**
 * The color of the item `index`: the Joinery chart tokens `--chart-1` to `--chart-5` in turn.
 * `charts.css` sets `--spline-chart-<n>` from `--chart-<n>`, with a fallback for the light and
 * the dark scheme when the app has no Joinery theme.
 */
export function chartColor(index: number): string {
  return `var(--spline-chart-${(((index % 5) + 5) % 5) + 1})`
}
