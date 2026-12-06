/** A function that writes a value for a label or a tooltip. */
export type Formatter = (value: number) => string

const numbers = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 })

/** The default formatter: the number in the locale of the browser, with 2 decimals at most. */
export const formatNumber: Formatter = value => numbers.format(value)
