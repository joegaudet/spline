import { ParseError } from './errors'
import { checkBytes, lineColumn } from './shared'

/** A JSON object. */
export type JsonRecord = Record<string, unknown>

/** True when `value` is a JSON object (not an array, not null). */
export function isRecord(value: unknown): value is JsonRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * Reads the input of a JSON importer. A string is parsed as JSON (after the `maxBytes` check),
 * and a syntax error becomes a `ParseError` with its line and column. An object is used as it
 * is.
 */
export function readJson(input: unknown, maxBytes: number): unknown {
  if (typeof input !== 'string') return input
  checkBytes(input, maxBytes)
  try {
    return JSON.parse(input)
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    const lineMatch = /line (\d+) column (\d+)/.exec(message)
    if (lineMatch) {
      throw new ParseError(message, Number(lineMatch[1]), Number(lineMatch[2]), { cause: error })
    }
    const positionMatch = /position (\d+)/.exec(message)
    const { line, column } = positionMatch
      ? lineColumn(input, Number(positionMatch[1]))
      : lineColumn(input, input.length)
    throw new ParseError(message, line, column, { cause: error })
  }
}

/** Throws a `ParseError` about the value at `path`. */
export function shapeError(path: string, expected: string): never {
  throw new ParseError(`${path} must be ${expected}.`, 1, 1, { path })
}

/** The record at `path`, or a `ParseError`. */
export function recordAt(value: unknown, path: string): JsonRecord {
  return isRecord(value) ? value : shapeError(path, 'an object')
}

/** The array at `path` (`undefined` gives an empty array), or a `ParseError`. */
export function arrayAt(value: unknown, path: string): unknown[] {
  if (value === undefined) return []
  return Array.isArray(value) ? value : shapeError(path, 'an array')
}

/** The string at `path`, or a `ParseError`. */
export function stringAt(value: unknown, path: string): string {
  return typeof value === 'string' ? value : shapeError(path, 'a string')
}

/** The string at `path`, `undefined` when it is not there, or a `ParseError`. */
export function optionalStringAt(value: unknown, path: string): string | undefined {
  return value === undefined ? undefined : stringAt(value, path)
}

/** The finite number at `path`, or a `ParseError`. */
export function numberAt(value: unknown, path: string): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? value
    : shapeError(path, 'a finite number')
}

/** The finite number at `path`, `undefined` when it is not there, or a `ParseError`. */
export function optionalNumberAt(value: unknown, path: string): number | undefined {
  return value === undefined ? undefined : numberAt(value, path)
}
