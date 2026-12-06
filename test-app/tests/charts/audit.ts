// The axe audit of a chart test, in the light and in the dark scheme (the `.dark` class on
// <html>, as an app with a Joinery theme sets it).
import { a11yAuditChecked } from '../helpers/a11y-audit-checked.ts'

export async function auditLightAndDark(): Promise<void> {
  await a11yAuditChecked()
  const root = document.documentElement
  root.classList.add('dark')
  try {
    await a11yAuditChecked()
  } catch (error) {
    throw new Error(`dark theme: ${error instanceof Error ? error.message : String(error)}`, {
      cause: error,
    })
  } finally {
    root.classList.remove('dark')
  }
}
