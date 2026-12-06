// Two parts of the page respond.
//
// The light and dark toggle puts `.dark` on <html> and keeps the choice. It gives the same class
// to each live demo in its frame (the same origin), so the demos follow the theme of the page
// (decision 12). The frame also gets `.light` in the light scheme: then the demo page does not
// follow the system.
//
// A link of the jump list glides to its demo (the CSS `scroll-behavior`), and the demo glows for
// a moment (decision 11). With `prefers-reduced-motion: reduce`, the jump is at once, and there
// is no glow.
const SCHEME_KEY = 'spline-site-scheme'
const root = document.documentElement
const demos = [...document.querySelectorAll('iframe[data-site-demo]')]

// ---- light and dark ------------------------------------------------------------------------

function showDemoScheme(frame, dark) {
  try {
    const html = frame.contentDocument?.documentElement
    html?.classList.toggle('dark', dark)
    html?.classList.toggle('light', !dark)
  } catch {
    // The frame is of another origin: it keeps the scheme of the system.
  }
}

function showScheme(dark) {
  root.classList.toggle('dark', dark)
  for (const toggle of document.querySelectorAll('[data-site-scheme-toggle]')) {
    toggle.setAttribute('aria-pressed', String(dark))
  }
  for (const frame of demos) showDemoScheme(frame, dark)
}

showScheme(root.classList.contains('dark'))

for (const frame of demos) {
  frame.addEventListener('load', () => showDemoScheme(frame, root.classList.contains('dark')))
}

for (const toggle of document.querySelectorAll('[data-site-scheme-toggle]')) {
  toggle.addEventListener('click', () => {
    const dark = !root.classList.contains('dark')
    try {
      localStorage.setItem(SCHEME_KEY, dark ? 'dark' : 'light')
    } catch {
      // Storage is off: the choice lasts until the page closes.
    }
    showScheme(dark)
  })
}

// ---- fly-to --------------------------------------------------------------------------------

for (const link of document.querySelectorAll('[data-fly-to]')) {
  link.addEventListener('click', () => {
    const target = document.getElementById(link.getAttribute('href').slice(1))
    if (!target) return
    target.classList.remove('fly-to')
    // Read the layout, so the animation starts again on a second click.
    void target.offsetWidth
    target.classList.add('fly-to')
  })
}
