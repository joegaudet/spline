/**
 * The error that an importer throws when the input has a syntax error or a bad shape.
 * `line` and `column` start at 1. When the input is an object (not text), they are 1 and 1,
 * and `path` tells which value is bad (for example `nodes[3].id`).
 */
export class ParseError extends Error {
  /** The line of the error. The first line is 1. */
  readonly line: number
  /** The column of the error. The first column is 1. */
  readonly column: number
  /** The path of the bad value in a JSON input, when the error is about the shape. */
  readonly path: string | undefined

  constructor(
    message: string,
    line: number,
    column: number,
    options?: { path?: string; cause?: unknown },
  ) {
    super(message, options?.cause === undefined ? undefined : { cause: options.cause })
    this.name = 'ParseError'
    this.line = line
    this.column = column
    this.path = options?.path
  }
}

/**
 * The error that an importer throws when the input is above a limit of `ImportOptions`
 * (`maxBytes` or `maxNodes`). The importer stops before it returns a flow.
 */
export class ImportLimitError extends Error {
  /** The limit that the input is above. */
  readonly limit: 'bytes' | 'nodes'
  /** The value of the limit. */
  readonly max: number
  /** The value of the input (bytes or nodes). */
  readonly actual: number

  constructor(limit: 'bytes' | 'nodes', max: number, actual: number) {
    super(
      limit === 'bytes'
        ? `The input has ${actual} bytes. The limit is ${max} bytes (option maxBytes).`
        : `The input has ${actual} nodes or more. The limit is ${max} nodes (option maxNodes).`,
    )
    this.name = 'ImportLimitError'
    this.limit = limit
    this.max = max
    this.actual = actual
  }
}
