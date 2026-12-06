import { describe, expect, it } from 'vitest'
import { clickSelection, snapMove } from '@spline-ts/core'

const items = (selected: string[]) =>
  new Map(['a', 'b', 'c'].map(id => [id, { id, selected: selected.includes(id) }]))

describe('clickSelection (WI-8)', () => {
  it('selects only the clicked item', () => {
    expect([...clickSelection(items(['a', 'b']), 'c', false)]).toEqual(['c'])
  })

  it('adds the clicked item with Shift', () => {
    expect([...clickSelection(items(['a']), 'c', true)].sort()).toEqual(['a', 'c'])
  })

  it('removes a selected item with Shift', () => {
    expect([...clickSelection(items(['a', 'c']), 'c', true)]).toEqual(['a'])
  })

  it('clears the selection for a click on the pane', () => {
    expect([...clickSelection(items(['a', 'c']), null, false)]).toEqual([])
  })
})

describe('snapMove (FR-4)', () => {
  it('snaps the next position to the nearest grid point', () => {
    expect(snapMove({ x: 0, y: 0 }, { x: 50, y: 7 }, [16, 16])).toEqual({ x: 48, y: 0 })
  })

  it('puts a node that is off the grid on the grid', () => {
    expect(snapMove({ x: 5, y: 5 }, { x: 50, y: 0 }, [16, 16])).toEqual({ x: 48, y: 0 })
  })
})
