import Component from '@glimmer/component'
import { modifier } from 'ember-modifier'
import type { EdgeBase, NodeBase, Viewport } from '@spline-ts/core'
import type { Renderer } from '@spline-ts/webgl'
import type { FlowState } from '../flow-state.ts'

export interface LodLayerSignature {
  Args: { flow: FlowState<NodeBase, EdgeBase> }
}

type State = 'loading' | 'on'

/** Reads a color token of the flow, for the renderer. */
function token(element: Element, name: string, fallback: string): string {
  const value = getComputedStyle(element).getPropertyValue(name).trim()
  return value || fallback
}

/**
 * The level of detail layer (WI-7, FR-10): a canvas under the node layer. Below the threshold it
 * draws each node as a box and each edge as a line. It loads `@spline-ts/webgl` with `import()`
 * the first time it shows, so a flow that stays above the threshold loads no WebGL code (NFR-6).
 * With no WebGL2, it uses the 2D canvas renderer of the same package.
 *
 * The data and the viewport are arguments of the modifier: Glimmer runs it again when the nodes
 * change (`version`) or the viewport changes, in the frame that moves the DOM viewport.
 */
export default class LodLayer extends Component<LodLayerSignature> {
  draw = modifier(
    (
      canvas: HTMLCanvasElement,
      [flow, viewport, version]: [FlowState<NodeBase, EdgeBase>, Viewport, number],
    ) => {
      const layer = canvas as HTMLCanvasElement & { __spline?: Promise<Renderer | null> }
      layer.__spline ??= this.#load(canvas)
      void layer.__spline
        .then(renderer => {
          if (!canvas.isConnected) return
          if (!renderer) throw new Error('no renderer: the canvas has no WebGL2 and no 2D context')
          const pane = flow.paneSize
          if (pane) renderer.resize(pane.width, pane.height, window.devicePixelRatio || 1)
          this.#pack(renderer, flow, version)
          renderer.setViewport(viewport)
          renderer.draw()
          canvas.dataset['state'] = 'on' satisfies State
          canvas.dataset['boxes'] = String(renderer.counts.boxes)
          canvas.dataset['edges'] = String(this.#edges)
          canvas.dataset['renderer'] = renderer.kind
        })
        .catch((error: unknown) => {
          canvas.dataset['state'] = 'error'
          canvas.dataset['error'] = String(error)
        })
    },
  )

  /** The data of the last pack: a pan draws again with no new pack. */
  #packed: number | null = null
  /** The edges of the last pack. */
  #edges = 0

  async #load(canvas: HTMLCanvasElement): Promise<Renderer | null> {
    const webgl = await import('@spline-ts/webgl')
    const color = (name: string, fallback: string) =>
      webgl.parseCssColor(token(canvas, name, fallback)) ??
      webgl.parseCssColor(fallback) ??
      undefined
    const options = {
      background: color('--spline-background', '#ffffff'),
      boxColor: color('--spline-lod-node', '#a1a1aa'),
      lineColor: color('--spline-edge-stroke', '#b1b1b7'),
    }
    // Ask for WebGL2 on a test canvas first: a canvas that gave a WebGL2 context gives no 2D one.
    if (webgl.isWebGL2Supported()) {
      const renderer = webgl.createRenderer(canvas, options)
      if (renderer) return renderer
    }
    return webgl.createCanvas2DRenderer(canvas, options)
  }

  #pack(renderer: Renderer, flow: FlowState<NodeBase, EdgeBase>, version: number): void {
    if (this.#packed === version) return
    this.#packed = version
    const lookup = flow.store.nodeLookup
    const boxes = new Float32Array(lookup.size * 4)
    const centers = new Map<string, [number, number, number, number]>()
    let i = 0
    for (const node of lookup.values()) {
      const box = flow.nodeBox(node.id)
      if (!box || node.hidden || flow.isCollapsedChild(node.id)) continue
      boxes.set([box.x, box.y, box.width, box.height], i * 4)
      centers.set(node.id, [box.x, box.y, box.width, box.height])
      i++
    }
    renderer.setBoxes(boxes.subarray(0, i * 4))
    const edges = flow.visibleEdges()
    const lines = new Float32Array(edges.length * 4)
    let j = 0
    for (const edge of edges) {
      const a = centers.get(edge.source)
      const b = centers.get(edge.target)
      if (!a || !b) continue
      lines.set([a[0] + a[2], a[1] + a[3] / 2, b[0], b[1] + b[3] / 2], j * 4)
      j++
    }
    this.#edges = j
    renderer.setLines(lines.subarray(0, j * 4), { curve: true })
  }

  <template>
    {{#if @flow.lodActive}}
      <canvas
        class='spline-lod'
        aria-hidden='true'
        data-state='loading'
        data-test-spline-lod
        {{this.draw @flow @flow.viewport @flow.version}}
      ></canvas>
    {{/if}}
  </template>
}
