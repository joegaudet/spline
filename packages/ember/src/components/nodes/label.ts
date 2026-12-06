/** The label of a built-in node: `data.label` as text, or nothing. */
export const labelOf = (data: Record<string, unknown>): string => {
  const { label } = data
  return typeof label === 'string' || typeof label === 'number' ? String(label) : ''
}
