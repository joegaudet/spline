import { Chord, Gantt, Line, Sankey, Scatter, Sunburst, Treemap } from '@spline-ts/charts'

/**
 * The charts of @spline-ts/charts with sample data, to try them by hand and for the screenshots
 * of a pull request. The gallery demos of M5 replace it.
 */
const nodes = [
  { id: 'solar', name: 'Solar' },
  { id: 'wind', name: 'Wind' },
  { id: 'gas', name: 'Gas' },
  { id: 'grid', name: 'Grid' },
  { id: 'homes', name: 'Homes' },
  { id: 'industry', name: 'Industry' },
]
const links = [
  { source: 'solar', target: 'grid', value: 30 },
  { source: 'wind', target: 'grid', value: 45 },
  { source: 'gas', target: 'grid', value: 60 },
  { source: 'grid', target: 'homes', value: 70 },
  { source: 'grid', target: 'industry', value: 65 },
  { source: 'solar', target: 'homes', value: 10 },
  { source: 'gas', target: 'industry', value: 20 },
  { source: 'wind', target: 'industry', value: 5 },
]
const tree = {
  name: 'Sales',
  children: [
    {
      name: 'Hardware',
      children: [
        { name: 'Laptops', value: 40 },
        { name: 'Phones', value: 32 },
      ],
    },
    {
      name: 'Software',
      children: [
        { name: 'Licences', value: 28 },
        { name: 'Cloud', value: 45 },
      ],
    },
    { name: 'Services', value: 22 },
  ],
}
const names = ['Europe', 'Asia', 'Americas', 'Africa']
const matrix = [
  [0, 30, 25, 10],
  [35, 0, 40, 12],
  [20, 30, 0, 8],
  [12, 15, 6, 0],
]
const day = (n: number) => new Date(Date.UTC(2026, 11, 1 + n))
const tasks = [
  { id: 'plan', name: 'Plan', start: day(0), end: day(3) },
  { id: 'build', name: 'Build', start: day(3), end: day(12), dependencies: ['plan'] },
  { id: 'docs', name: 'Docs', start: day(8), end: day(14), dependencies: ['plan'] },
  { id: 'release', name: 'Release', start: day(14), end: day(15), dependencies: ['build', 'docs'] },
]
const count = 100_000
const xs = new Float32Array(count)
const ys = new Float32Array(count)
let seed = 7
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
for (let i = 0; i < count; i++) {
  xs[i] = random() * 100
  ys[i] = 20 + xs[i]! * 0.6 + (random() + random() + random() - 1.5) * 25
}
const lineX = new Float32Array(2000).map((_, i) => i)
const lineY = new Float32Array(2000).map((_, i) => Math.sin(i / 60) * 40 + Math.sin(i / 7) * 6)

<template>
  <main class="playground-charts">
    <Sankey @nodes={{nodes}} @links={{links}} @label="Energy flow" />
    <Treemap @data={{tree}} @label="Sales by group" />
    <Sunburst @data={{tree}} @label="Sales by group" />
    <Chord @matrix={{matrix}} @names={{names}} @label="Trade between regions" />
    <Gantt @tasks={{tasks}} @label="Release plan" />
    <Scatter @x={{xs}} @y={{ys}} @label="Latency by size" @xLabel="size" @yLabel="ms" />
    <Line @x={{lineX}} @y={{lineY}} @label="Signal" />
  </main>
</template>
