import type { LayoutNode } from './types'

/** The size of a node that has no measured size, no size and no initial size. */
export const DEFAULT_NODE_SIZE: Readonly<{ width: number; height: number }> = Object.freeze({
  width: 150,
  height: 40,
})

/** The gaps when the options have no `spacing`. */
export const DEFAULT_SPACING: Readonly<{ node: number; layer: number }> = Object.freeze({
  node: 40,
  layer: 60,
})

/**
 * The size that the layout uses for a node: `measured`, then `width` and `height`, then
 * `initialWidth` and `initialHeight`, then `DEFAULT_NODE_SIZE`. Each dimension falls back alone.
 */
export function nodeSize(node: LayoutNode): { width: number; height: number } {
  return {
    width: node.measured?.width ?? node.width ?? node.initialWidth ?? DEFAULT_NODE_SIZE.width,
    height: node.measured?.height ?? node.height ?? node.initialHeight ?? DEFAULT_NODE_SIZE.height,
  }
}
