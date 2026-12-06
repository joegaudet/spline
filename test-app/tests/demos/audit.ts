// The axe audit of a demo test, in the light and in the dark scheme (the `.dark` class on <html>,
// as the demo page sets it).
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
