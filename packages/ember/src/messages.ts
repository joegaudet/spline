import type { Message } from './message-format.ts'

/**
 * Each string that `@spline-ts/ember` shows or announces itself, in English, for a translation
 * catalog (the msgid contract). An app translates them with a `translator:main`. An argument
 * (`@ariaLabel`, `@label`, `@texts`) still wins over the translator.
 */
export const messages = {
  flowLabel: { id: 'spline.flow.label', message: 'Flow' },
  flowRole: {
    id: 'spline.flow.role',
    message: 'flow',
    description: 'The aria-roledescription of the pane.',
  },
  nodeRole: {
    id: 'spline.node.role',
    message: 'node',
    description: 'The aria-roledescription of each node.',
  },
  controlsLabel: { id: 'spline.controls.label', message: 'Flow controls' },
  controlsZoomIn: { id: 'spline.controls.zoomIn', message: 'Zoom in' },
  controlsZoomOut: { id: 'spline.controls.zoomOut', message: 'Zoom out' },
  controlsFitView: { id: 'spline.controls.fitView', message: 'Fit view' },
  controlsLock: { id: 'spline.controls.lock', message: 'Lock' },
  minimapLabel: { id: 'spline.minimap.label', message: 'Mini map' },
  paletteLabel: { id: 'spline.palette.label', message: 'Nodes' },
  groupExpand: {
    id: 'spline.group-node.expand',
    message: 'Expand {label}',
    description: 'The button of a collapsed group. {label} is the label of the group.',
  },
  groupCollapse: {
    id: 'spline.group-node.collapse',
    message: 'Collapse {label}',
    description: 'The button of an open group. {label} is the label of the group.',
  },
  groupDefaultLabel: {
    id: 'spline.group-node.defaultLabel',
    message: 'Group',
    description: 'The label of a new group that Ctrl+G makes.',
  },
  liveMoved: { id: 'spline.live.moved', message: '{label} moved to {x}, {y}.' },
  liveMoveMany: {
    id: 'spline.live.moveMany',
    message: '{count} node moved.',
    plural: '{count} nodes moved.',
  },
  liveConnected: { id: 'spline.live.connected', message: '{source} connected to {target}.' },
  liveNodeCount: { id: 'spline.live.nodeCount', message: '{count} node', plural: '{count} nodes' },
  liveEdgeCount: { id: 'spline.live.edgeCount', message: '{count} edge', plural: '{count} edges' },
  liveDeleted: {
    id: 'spline.live.deleted',
    message: '{nodes} and {edges} deleted.',
    description: '{nodes} is spline.live.nodeCount, and {edges} is spline.live.edgeCount.',
  },
  livePasted: {
    id: 'spline.live.pasted',
    message: '{count} node pasted.',
    plural: '{count} nodes pasted.',
  },
  liveResized: { id: 'spline.live.resized', message: '{label} resized to {width} by {height}.' },
  liveUndone: { id: 'spline.live.undone', message: 'Undone.' },
  liveRedone: { id: 'spline.live.redone', message: 'Redone.' },
  liveGrouped: {
    id: 'spline.live.grouped',
    message: '{count} node grouped.',
    plural: '{count} nodes grouped.',
  },
  liveCollapsed: { id: 'spline.live.collapsed', message: '{label} collapsed.' },
  liveExpanded: { id: 'spline.live.expanded', message: '{label} expanded.' },
  statechartLabel: { id: 'spline.statechart.label', message: 'Statechart' },
  statechartActive: {
    id: 'spline.statechart.active',
    message: 'Active: {states}',
    description: 'The live region of a statechart. {states} is a list of state ids.',
  },
  statechartLayoutError: {
    id: 'spline.statechart.layoutError',
    message: 'The layout of the statechart failed: {error}',
  },
} satisfies Record<string, Message>
