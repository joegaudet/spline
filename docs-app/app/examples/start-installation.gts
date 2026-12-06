import { Flow, type Node } from '@spline-ts/ember'

const nodes: Node[] = [
  { id: 'hello', position: { x: 40, y: 40 }, data: { label: 'Hello, Spline' } },
]

<template>
  <div class='example-flow'>
    <Flow @nodes={{nodes}} @ariaLabel='Hello' />
  </div>
</template>
