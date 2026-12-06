import { describe, expect, it } from 'vitest'
import { nextIndex } from '../src/roving.ts'

describe('nextIndex: the keys of the roving tab stop of a chart', () => {
  it('moves to the next mark with ArrowRight and ArrowDown, and the previous one with ArrowLeft and ArrowUp', () => {
    expect(nextIndex(0, 'ArrowRight', 4)).toBe(1)
    expect(nextIndex(1, 'ArrowDown', 4)).toBe(2)
    expect(nextIndex(2, 'ArrowLeft', 4)).toBe(1)
    expect(nextIndex(1, 'ArrowUp', 4)).toBe(0)
  })

  it('goes round at the ends', () => {
    expect(nextIndex(3, 'ArrowRight', 4)).toBe(0)
    expect(nextIndex(0, 'ArrowLeft', 4)).toBe(3)
  })

  it('goes to the first mark with Home and the last mark with End', () => {
    expect(nextIndex(2, 'Home', 4)).toBe(0)
    expect(nextIndex(0, 'End', 4)).toBe(3)
  })

  it('gives null for another key, or when there is no mark', () => {
    expect(nextIndex(0, 'Enter', 4)).toBeNull()
    expect(nextIndex(0, 'ArrowRight', 0)).toBeNull()
  })
})
