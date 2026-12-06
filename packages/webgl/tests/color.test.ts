import { describe, expect, it } from 'vitest'
import { parseCssColor } from '../src/index.ts'

const close = (actual: readonly number[] | null, expected: readonly number[], digits = 3) => {
  expect(actual).not.toBeNull()
  expect(actual!).toHaveLength(4)
  actual!.forEach((value, i) => expect(value).toBeCloseTo(expected[i]!, digits))
}

describe('parseCssColor', () => {
  it('reads the hex forms', () => {
    close(parseCssColor('#f00'), [1, 0, 0, 1])
    close(parseCssColor('#0f08'), [0, 1, 0, 0x88 / 255])
    close(parseCssColor('#3366cc'), [0x33 / 255, 0x66 / 255, 0xcc / 255, 1])
    close(parseCssColor('#3366CC80'), [0x33 / 255, 0x66 / 255, 0xcc / 255, 0x80 / 255])
  })

  it('reads rgb() and rgba(), with commas or spaces, numbers or percentages', () => {
    close(parseCssColor('rgb(255, 128, 0)'), [1, 128 / 255, 0, 1])
    close(parseCssColor('rgba(0, 0, 255, 0.5)'), [0, 0, 1, 0.5])
    close(parseCssColor('rgb(0 255 0 / 25%)'), [0, 1, 0, 0.25])
    close(parseCssColor('rgb(100% 0% 50%)'), [1, 0, 0.5, 1])
  })

  it('reads hsl()', () => {
    close(parseCssColor('hsl(120, 100%, 50%)'), [0, 1, 0, 1])
    close(parseCssColor('hsl(240deg 100% 50% / 0.5)'), [0, 0, 1, 0.5])
    close(parseCssColor('hsla(0, 0%, 100%, 1)'), [1, 1, 1, 1])
  })

  it('reads oklch() and oklab(), the colors of the Joinery chart tokens', () => {
    close(parseCssColor('oklch(1 0 0)'), [1, 1, 1, 1])
    close(parseCssColor('oklch(0 0 0)'), [0, 0, 0, 1])
    // oklch(0.628 0.2577 29.23) is sRGB red.
    close(parseCssColor('oklch(0.62796 0.25768 29.2339)'), [1, 0, 0, 1], 2)
    close(parseCssColor('oklch(62.796% 0.25768 29.2339 / 50%)'), [1, 0, 0, 0.5], 2)
    close(parseCssColor('oklab(0.51975 -0.1403 0.10768)'), [0, 128 / 255, 0, 1], 2)
  })

  it('reads the named colors that a computed style gives', () => {
    close(parseCssColor('transparent'), [0, 0, 0, 0])
    close(parseCssColor('black'), [0, 0, 0, 1])
    close(parseCssColor('White'), [1, 1, 1, 1])
    close(parseCssColor('  red '), [1, 0, 0, 1])
  })

  it('clamps the channels to 0..1', () => {
    close(parseCssColor('rgb(300, -5, 0)'), [1, 0, 0, 1])
    close(parseCssColor('rgba(0, 0, 0, 2)'), [0, 0, 0, 1])
  })

  it('gives null for a value that is not a color', () => {
    expect(parseCssColor('')).toBeNull()
    expect(parseCssColor('var(--chart-1)')).toBeNull()
    expect(parseCssColor('#12')).toBeNull()
    expect(parseCssColor('rgb(a, b, c)')).toBeNull()
    expect(parseCssColor('chartreuse-ish')).toBeNull()
  })
})
