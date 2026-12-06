import { modifier } from 'ember-modifier'
import '../demos/demos.css'

/**
 * The demo page follows the theme of the system, as the Workbench sites do. The site gives its
 * own theme to a demo in a frame: it puts `.dark` on the <html> of the frame.
 */
const followSystem = modifier(() => {
  if (typeof matchMedia !== 'function') return
  const query = matchMedia('(prefers-color-scheme: dark)')
  const root = document.documentElement
  if (!root.classList.contains('light')) root.classList.toggle('dark', query.matches)
})

<template>
  <div class="demo-page" {{followSystem}}>{{outlet}}</div>
</template>
