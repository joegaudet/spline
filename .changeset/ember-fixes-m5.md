---
'@spline-ts/ember': patch
'@spline-ts/test-support': patch
---

`@onInteractiveChange` of `Controls` gets true when the flow is editable again, as in React Flow
(it got the lock value). `flow.applyLayout()` has a test waiter, so `settled()` waits for the end
of its animation. The `watch` docs tell that a check reads the value when it runs.
