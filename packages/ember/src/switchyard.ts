/**
 * @spline-ts/ember/switchyard: the statechart viewer (FR-14). It shows a Switchyard machine as a
 * flow, with its active states and the transitions that it takes. `@switchyard-ts/core` and
 * `@spline-ts/layout` (with `elkjs`) are optional peers: only this entry uses them. The main
 * entry does not import this file.
 */
export { default as StatechartViewer } from './switchyard/statechart-viewer.gts'
export type {
  MachineDefinition,
  StatechartViewerSignature,
  SwitchyardActor,
} from './switchyard/statechart-viewer.gts'
export {
  ANY_MARKER_ID,
  acyclicEdges,
  activeStateIds,
  fitHeaders,
  initialMarkerId,
  machineGraph,
  markActive,
  markFlashed,
  placeNodes,
  takenEdgeIds,
  withSpans,
} from './switchyard/convert.ts'
export type {
  FitHeadersOptions,
  FlashPhase,
  MachineGraphOptions,
  Microstep,
  Placement,
  StatechartDirection,
  StatechartEdge,
  StatechartEdgeData,
  StatechartGraph,
  StatechartNode,
  StatechartNodeData,
  StatechartNodeKind,
  StatechartNodeType,
} from './switchyard/convert.ts'
export { HEADER_HEIGHT, LABEL_MARGIN, layoutStatechart } from './switchyard/layout.ts'
export type { StatechartLayoutOptions } from './switchyard/layout.ts'
export { MarkerNode, StateGroupNode, StateNode } from './switchyard/state-nodes.gts'
export { default as TransitionEdge } from './switchyard/transition-edge.gts'
export { transitionGeometry } from './switchyard/geometry.ts'
export type { TransitionGeometry } from './switchyard/geometry.ts'
