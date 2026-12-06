// Ported from @xyflow/system (MIT, Copyright (c) 2019-2025 webkid GmbH), packages/system/src/xyhandle/index.ts @ 1.0.1.
export * from './XYHandle'
// Spline: the pane controller of @spline-ts/ember finds the handles with these, in place of
// XYHandle.onPointerDown (a delegated connection, with Pointer Events).
export { getClosestHandle, getHandle } from './utils'
