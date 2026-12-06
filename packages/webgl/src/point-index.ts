/**
 * A spatial index of points for a nearest-point lookup: a uniform grid of about 2 points for
 * each cell. A counting sort builds it in O(n), and a query looks at the cells in rings around
 * the cell of the query point until no closer point can be in the next ring.
 *
 * The index keeps the coordinates that it gets. Give the coordinates in the units of the
 * distance: for a chart, the pixels of the plot at zoom 1.
 */
export class PointIndex {
  /** The number of points in the index: the points with finite coordinates. */
  readonly size: number
  readonly #xs: Float64Array
  readonly #ys: Float64Array
  readonly #minX: number
  readonly #minY: number
  readonly #cellW: number
  readonly #cellH: number
  readonly #cols: number
  readonly #rows: number
  /** The first item of each cell in `#items`; cell `c` has `#items[#starts[c] .. #starts[c+1]]`. */
  readonly #starts: Uint32Array
  /** The point indexes, sorted by cell. */
  readonly #items: Uint32Array

  /** An index of the points `x, y, x, y, …`. The result of `nearest` is the point number. */
  constructor(points: ArrayLike<number>) {
    const count = Math.floor(points.length / 2)
    const xs = new Float64Array(count)
    const ys = new Float64Array(count)
    for (let i = 0; i < count; i++) {
      xs[i] = points[i * 2]!
      ys[i] = points[i * 2 + 1]!
    }
    this.#xs = xs
    this.#ys = ys
    let minX = Infinity
    let minY = Infinity
    let maxX = -Infinity
    let maxY = -Infinity
    let finite = 0
    for (let i = 0; i < count; i++) {
      const x = xs[i]!
      const y = ys[i]!
      if (!Number.isFinite(x) || !Number.isFinite(y)) continue
      finite++
      if (x < minX) minX = x
      if (x > maxX) maxX = x
      if (y < minY) minY = y
      if (y > maxY) maxY = y
    }
    this.size = finite
    if (finite === 0) {
      ;[minX, minY, maxX, maxY] = [0, 0, 1, 1]
    }
    const width = Math.max(maxX - minX, 1e-9)
    const height = Math.max(maxY - minY, 1e-9)
    const cells = Math.max(1, Math.ceil(finite / 2))
    const cols = Math.min(cells, Math.max(1, Math.round(Math.sqrt(cells * (width / height)))))
    const rows = Math.max(1, Math.min(cells, Math.ceil(cells / cols)))
    this.#minX = minX
    this.#minY = minY
    // A little more than the bounds, so the point at the maximum falls in the last cell.
    this.#cellW = (width / cols) * (1 + 1e-9)
    this.#cellH = (height / rows) * (1 + 1e-9)
    this.#cols = cols
    this.#rows = rows

    const cellOf = new Int32Array(count)
    const starts = new Uint32Array(cols * rows + 1)
    for (let i = 0; i < count; i++) {
      const x = xs[i]!
      const y = ys[i]!
      if (!Number.isFinite(x) || !Number.isFinite(y)) {
        cellOf[i] = -1
        continue
      }
      const cell = this.#row(y) * cols + this.#col(x)
      cellOf[i] = cell
      starts[cell + 1]!++
    }
    for (let c = 0; c < cols * rows; c++) starts[c + 1]! += starts[c]!
    const fill = starts.slice(0, cols * rows)
    const items = new Uint32Array(finite)
    for (let i = 0; i < count; i++) {
      const cell = cellOf[i]!
      if (cell >= 0) items[fill[cell]!++] = i
    }
    this.#starts = starts
    this.#items = items
  }

  /** An index of the points with the coordinates `x[i], y[i]`. */
  static fromXY(x: ArrayLike<number>, y: ArrayLike<number>): PointIndex {
    const count = Math.min(x.length, y.length)
    const points = new Float64Array(count * 2)
    for (let i = 0; i < count; i++) {
      points[i * 2] = x[i]!
      points[i * 2 + 1] = y[i]!
    }
    return new PointIndex(points)
  }

  #col(x: number): number {
    const col = Math.floor((x - this.#minX) / this.#cellW)
    return col < 0 ? 0 : col >= this.#cols ? this.#cols - 1 : col
  }

  #row(y: number): number {
    const row = Math.floor((y - this.#minY) / this.#cellH)
    return row < 0 ? 0 : row >= this.#rows ? this.#rows - 1 : row
  }

  /**
   * The number of the point nearest to `(x, y)`, or -1 when the index is empty or no point is
   * within `maxDistance`.
   */
  nearest(x: number, y: number, maxDistance = Infinity): number {
    if (this.size === 0) return -1
    const cols = this.#cols
    const rows = this.#rows
    const cx = this.#col(x)
    const cy = this.#row(y)
    let best = -1
    let bestSq = maxDistance === Infinity ? Infinity : maxDistance * maxDistance
    const visit = (col: number, row: number) => {
      const cell = row * cols + col
      const end = this.#starts[cell + 1]!
      for (let k = this.#starts[cell]!; k < end; k++) {
        const i = this.#items[k]!
        const dx = this.#xs[i]! - x
        const dy = this.#ys[i]! - y
        const sq = dx * dx + dy * dy
        if (sq < bestSq || (sq === bestSq && best === -1)) {
          bestSq = sq
          best = i
        }
      }
    }
    for (let ring = 0; ; ring++) {
      const c0 = cx - ring
      const c1 = cx + ring
      const r0 = cy - ring
      const r1 = cy + ring
      if (ring === 0) {
        visit(cx, cy)
      } else {
        for (let col = Math.max(c0, 0); col <= Math.min(c1, cols - 1); col++) {
          if (r0 >= 0) visit(col, r0)
          if (r1 < rows) visit(col, r1)
        }
        for (let row = Math.max(r0 + 1, 0); row <= Math.min(r1 - 1, rows - 1); row++) {
          if (c0 >= 0) visit(c0, row)
          if (c1 < cols) visit(c1, row)
        }
      }
      // The least distance from the query to a cell that is not visited yet.
      let bound = Infinity
      if (c0 > 0) bound = Math.min(bound, x - (this.#minX + c0 * this.#cellW))
      if (c1 < cols - 1) bound = Math.min(bound, this.#minX + (c1 + 1) * this.#cellW - x)
      if (r0 > 0) bound = Math.min(bound, y - (this.#minY + r0 * this.#cellH))
      if (r1 < rows - 1) bound = Math.min(bound, this.#minY + (r1 + 1) * this.#cellH - y)
      if (bound === Infinity) break
      if (bound > 0 && bound * bound >= bestSq) break
    }
    return best
  }
}
