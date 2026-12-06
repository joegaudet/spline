import type { Connection } from '@spline-ts/core'
import type { Node } from '@spline-ts/ember'

// #region kinds
/** The type of the values that go through a port. */
export type PortType = 'text' | 'number'

export interface Port {
  id: string
  type: PortType
}

/** A kind of step: its name, its input ports and its output ports. */
export interface Kind {
  label: string
  inputs: Port[]
  outputs: Port[]
}

export const KINDS: Record<string, Kind> = {
  webhook: { label: 'Webhook', inputs: [], outputs: [{ id: 'body', type: 'text' }] },
  count: {
    label: 'Count words',
    inputs: [{ id: 'text', type: 'text' }],
    outputs: [{ id: 'count', type: 'number' }],
  },
  email: { label: 'Send email', inputs: [{ id: 'message', type: 'text' }], outputs: [] },
  log: { label: 'Log number', inputs: [{ id: 'value', type: 'number' }], outputs: [] },
}

export type StepNode = Node<{ label: string; done?: number }>
// #endregion

// #region typed-connection
/** The port of a handle: an output of the source node, or an input of the target node. */
function portOf(
  nodes: readonly StepNode[],
  nodeId: string,
  handleId: string | null | undefined,
  side: 'inputs' | 'outputs',
): Port | undefined {
  const node = nodes.find(n => n.id === nodeId)
  return KINDS[node?.type ?? '']?.[side].find(port => port.id === handleId)
}

/** A connection is valid between two nodes, from an output to an input of the same type. */
export function isTypedConnection(nodes: readonly StepNode[], connection: Connection): boolean {
  if (connection.source === connection.target) return false
  const from = portOf(nodes, connection.source, connection.sourceHandle, 'outputs')
  const to = portOf(nodes, connection.target, connection.targetHandle, 'inputs')
  return from !== undefined && from.type === to?.type
}
// #endregion

/** A node of `kind` at a position. */
export function step(id: string, kind: string, x: number, y: number): StepNode {
  return { id, type: kind, position: { x, y }, data: { label: KINDS[kind]?.label ?? kind } }
}

/** The four nodes of the tutorial, with no edges. */
export function firstNodes(): StepNode[] {
  return [
    step('webhook', 'webhook', 0, 80),
    step('count', 'count', 230, 0),
    step('email', 'email', 230, 170),
    step('log', 'log', 460, 0),
  ]
}

/** The three edges of the finished workflow. */
export function firstEdges() {
  return [
    {
      id: 'webhook-count',
      source: 'webhook',
      sourceHandle: 'body',
      target: 'count',
      targetHandle: 'text',
    },
    {
      id: 'webhook-email',
      source: 'webhook',
      sourceHandle: 'body',
      target: 'email',
      targetHandle: 'message',
    },
    {
      id: 'count-log',
      source: 'count',
      sourceHandle: 'count',
      target: 'log',
      targetHandle: 'value',
    },
  ]
}
