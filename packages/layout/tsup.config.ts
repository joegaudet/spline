import { defineConfig } from 'tsup'

// JS only: `tsc --build` writes the declarations next to it.
export default defineConfig({
  // The ELK worker is its own entry: `layout()` starts it with `new URL('./elk-worker.js', …)`.
  entry: ['src/index.ts', 'src/elk-worker.ts'],
  // ESM only: every target loads it, Node 22 included (`require(esm)`).
  format: ['esm'],
  target: 'es2022',
  dts: false,
  sourcemap: true,
  clean: false,
  treeshake: true,
  // The engines are optional peers. No engine code goes into dist (NFR-6, NFR-7): elkjs is
  // EPL-2.0. A package name also covers its subpaths (`elkjs/lib/elk-worker.min.js`).
  external: ['elkjs', 'd3-dag', 'd3-hierarchy', 'd3-force'],
})
