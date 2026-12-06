// Ported from @xyflow/system (MIT, Copyright (c) 2019-2025 webkid GmbH), packages/system/src/utils/types.ts @ 1.0.1.
import { type Rect } from '../types'

export type Optional<T, K extends keyof T> = Pick<Partial<T>, K> & Omit<T, K>

export type ParentExpandChild = { id: string; parentId: string; rect: Rect }
