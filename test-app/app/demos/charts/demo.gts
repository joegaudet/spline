// The charts of @spline-ts/charts: the relational charts that Joinery chart does not draw, and a
// scatter of 100,000 points on the canvas renderer. Each mark has a name with its value.
import { Chord, Gantt, Sankey, Scatter, Sunburst, Treemap } from '@spline-ts/charts'
import { links, matrix, names, nodes, points, tasks, tree } from './data.ts'
import './charts.css'

<template>
  <div class="ch-demo" data-test-demo="charts">
    <figure class="ch-cell ch-wide"><figcaption>Sankey: where the energy goes</figcaption>
      <Sankey @nodes={{nodes}} @links={{links}} @label="Energy flow, in TWh" />
    </figure>
    <figure class="ch-cell"><figcaption>Treemap: sales by group</figcaption><Treemap
        @data={{tree}}
        @label="Sales by group"
      /></figure>
    <figure class="ch-cell"><figcaption>Sunburst: the same tree as rings</figcaption><Sunburst
        @data={{tree}}
        @label="Sales by group, as rings"
      /></figure>
    <figure class="ch-cell"><Chord
        @matrix={{matrix}}
        @names={{names}}
        @label="Trade between regions"
      /></figure>
    <figure class="ch-cell"><figcaption>Gantt: tasks and their dependencies</figcaption><Gantt
        @tasks={{tasks}}
        @label="Release plan"
      /></figure>
    <figure class="ch-cell ch-wide">
      <figcaption>Scatter: 100,000 points on the canvas</figcaption>
      <Scatter
        @x={{points.xs}}
        @y={{points.ys}}
        @label="Latency by request size, 100,000 requests"
        @xLabel="size (KB)"
        @yLabel="latency (ms)"
      />
    </figure>
  </div>
</template>
