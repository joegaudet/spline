import { describe, expect, it } from 'vitest'
import { sunburstLayout, treemapLayout } from '../src/layout/hierarchy.ts'

const DATA = {
  name: 'All',
  children: [
    {
      name: 'Fruit',
      children: [
        { name: 'Apples', value: 40 },
        { name: 'Pears', value: 20 },
      ],
    },
    { name: 'Bread', value: 30 },
    { name: 'Milk', value: 10 },
  ],
}

describe('treemapLayout', () => {
  const cells = treemapLayout(DATA, { width: 400, height: 300, padding: 0 })

  it('gives a cell to each leaf, with an area in proportion to its value', () => {
    expect(cells.map(cell => cell.name).sort()).toEqual(['Apples', 'Bread', 'Milk', 'Pears'])
    const total = cells.reduce((sum, cell) => sum + cell.width * cell.height, 0)
    expect(total).toBeCloseTo(400 * 300, 3)
    for (const cell of cells) {
      expect((cell.width * cell.height) / (400 * 300)).toBeCloseTo(cell.value / 100, 6)
    }
  })

  it('gives each cell its path from the top and the color of its top branch', () => {
    const apples = cells.find(cell => cell.name === 'Apples')!
    const pears = cells.find(cell => cell.name === 'Pears')!
    const milk = cells.find(cell => cell.name === 'Milk')!
    expect(apples.path).toEqual(['Fruit', 'Apples'])
    expect(apples.color).toBe(pears.color)
    expect(milk.color).not.toBe(apples.color)
    expect(apples.color).toMatch(/^var\(--spline-chart-[1-5]\)$/)
  })
})

describe('sunburstLayout', () => {
  const arcs = sunburstLayout(DATA, { radius: 200 })

  it('gives an arc to each node but the root, with an angle in proportion to its value', () => {
    expect(arcs.map(arc => arc.name)).toEqual(['Fruit', 'Bread', 'Milk', 'Apples', 'Pears'])
    const top = arcs.filter(arc => arc.depth === 1)
    const sweep = top.reduce((sum, arc) => sum + (arc.endAngle - arc.startAngle), 0)
    expect(sweep).toBeCloseTo(Math.PI * 2, 6)
    for (const arc of arcs) {
      expect((arc.endAngle - arc.startAngle) / (Math.PI * 2)).toBeCloseTo(arc.value / 100, 6)
    }
  })

  it('puts each depth in its own ring, and gives each arc a path', () => {
    const fruit = arcs.find(arc => arc.name === 'Fruit')!
    const apples = arcs.find(arc => arc.name === 'Apples')!
    expect(apples.innerRadius).toBeCloseTo(fruit.outerRadius, 6)
    expect(apples.outerRadius).toBeCloseTo(200, 6)
    expect(fruit.d).toMatch(/^M/)
    expect(apples.path).toEqual(['Fruit', 'Apples'])
    expect(fruit.value).toBe(60)
  })
})
