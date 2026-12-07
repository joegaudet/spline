import { describe, expect, it } from 'vitest'
import { format as reference } from 'msgid'
import { format } from '../src/message-format.ts'
import { messages } from '../src/messages.ts'

/** The values of a message: each placeholder gets a text, and `count` gets `count`. */
const valuesOf = (message: { message: string; plural?: string }, count: number) => {
  const names = `${message.message} ${message.plural ?? ''}`.match(/\{(\w+)\}/g) ?? []
  const values: Record<string, unknown> = { count }
  for (const name of names) if (name !== '{count}') values[name.slice(1, -1)] = `<${name}>`
  return values
}

describe('format', () => {
  for (const [key, message] of Object.entries(messages)) {
    it(`gives the same English as msgid for ${key}`, () => {
      expect(format(message)).toBe(reference(message))
      for (const count of [0, 1, 2, 1.5]) {
        const values = valuesOf(message, count)
        expect(format(message, values)).toBe(reference(message, values))
      }
    })
  }

  it('uses the singular for a NaN count', () => {
    expect(format(messages.liveMoveMany, { count: Number.NaN })).toBe('NaN node moved.')
  })

  it('keeps an unknown placeholder as written', () => {
    expect(format(messages.liveConnected, { source: 'A' })).toBe('A connected to {target}.')
  })
})
