import { describe, expect, it } from 'vitest'
import { nearestInDirection } from '@spline-ts/core'

const box = (x: number, y: number) => ({ x, y, width: 100, height: 40 })

describe('nearestInDirection (FR-13)', () => {
  const boxes = new Map([
    ['right', box(300, 0)],
    ['far-right', box(800, 0)],
    ['below', box(0, 200)],
    ['up-right', box(250, -300)],
  ])

  it('finds the nearest node in the direction of the arrow key', () => {
    expect(nearestInDirection(box(0, 0), boxes, 'right')).toBe('right')
    expect(nearestInDirection(box(0, 0), boxes, 'down')).toBe('below')
    expect(nearestInDirection(box(0, 0), boxes, 'up')).toBe('up-right')
    expect(nearestInDirection(box(0, 0), boxes, 'left')).toBeNull()
  })

  it('prefers a node in line over a nearer node off the line', () => {
    const more = new Map([
      ['diagonal', box(150, 150)],
      ['in-line', box(260, 5)],
    ])
    expect(nearestInDirection(box(0, 0), more, 'right')).toBe('in-line')
  })
})
