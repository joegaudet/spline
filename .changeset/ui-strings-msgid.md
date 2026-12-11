---
'@spline-ts/ember': minor
'@spline-ts/test-support': minor
---

The built-in strings of `@spline-ts/ember` go through msgid. Each aria-label, title, role description and live-region text is a message in `@spline-ts/ember/messages` (`{ id, message, plural? }`). Register a `translator:main` in the app to translate them: `owner.register('translator:main', translator, { instantiate: false })`. Without a translator, the strings stay in English. An argument (`@ariaLabel`, `@label`, `@texts`) still wins over the translator.

`FlowHarness.label()`, `NodeHarness.collapseLabel()` and `PaletteHarness.label()` read the new accessible names.
