import DemoFrame from '../../demos/frame.gts'
import { DEMOS } from '../../demos/registry.ts'

<template>
  <main class="demo-gallery">
    <h1>Spline demos</h1>
    {{#each DEMOS as |demo index|}}
      <DemoFrame @demo={{demo}} @eager={{if index false true}} />
    {{/each}}
  </main>
</template>
