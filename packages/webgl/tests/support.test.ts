import { describe, expect, it } from 'vitest'
import { createRenderer, isWebGL2Supported } from '../src/index.ts'

describe('WebGL2 support', () => {
  it('is false where there is no document (Node)', () => {
    expect(isWebGL2Supported()).toBe(false)
  })

  it('createRenderer gives null when the canvas has no WebGL2 context', () => {
    const asked: string[] = []
    const canvas = {
      width: 0,
      height: 0,
      getContext(kind: string) {
        asked.push(kind)
        return null
      },
    }
    expect(createRenderer(canvas)).toBeNull()
    expect(asked).toEqual(['webgl2'])
  })
})
