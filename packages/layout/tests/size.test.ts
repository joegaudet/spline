import { describe, expect, it } from 'vitest'
import { DEFAULT_NODE_SIZE, nodeSize } from '@spline-ts/layout'

describe('nodeSize()', () => {
  it('uses the measured size first', () => {
    const node = {
      id: 'a',
      measured: { width: 10, height: 20 },
      width: 30,
      height: 40,
      initialWidth: 50,
      initialHeight: 60,
    }
    expect(nodeSize(node)).toEqual({ width: 10, height: 20 })
  })

  it('then the width and height', () => {
    const node = { id: 'a', width: 30, height: 40, initialWidth: 50, initialHeight: 60 }
    expect(nodeSize(node)).toEqual({ width: 30, height: 40 })
  })

  it('then the initial width and height', () => {
    expect(nodeSize({ id: 'a', initialWidth: 50, initialHeight: 60 })).toEqual({
      width: 50,
      height: 60,
    })
  })

  it('then the default size, for each dimension', () => {
    expect(DEFAULT_NODE_SIZE).toEqual({ width: 150, height: 40 })
    expect(nodeSize({ id: 'a' })).toEqual(DEFAULT_NODE_SIZE)
    expect(nodeSize({ id: 'a', measured: { width: 70 } })).toEqual({ width: 70, height: 40 })
  })
})
