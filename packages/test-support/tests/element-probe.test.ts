// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { ElementProbe, type RenderTreeNode } from '../src/index.ts'

const show = (html: string) => {
  document.body.innerHTML = html
}
const element = (selector: string) => document.querySelector(selector)!
const noop = () => {}

describe('ElementProbe', () => {
  let probe = new ElementProbe()
  afterEach(() => {
    probe.uninstall()
    probe = new ElementProbe()
    show('')
  })

  it('counts the listeners on the matching elements and in them', () => {
    show('<div class="node"><button>a</button></div><div class="other"><button>b</button></div>')
    probe.install()
    element('.node').addEventListener('click', noop)
    element('.node button').addEventListener('focus', noop)
    element('.other button').addEventListener('click', noop)
    expect(probe.listeners('.node')).toBe(2)
    expect(probe.listeners('.other')).toBe(1)
  })

  it('counts a listener once, as the DOM does, and not after its removal', () => {
    show('<div class="node"></div>')
    probe.install()
    const node = element('.node')
    node.addEventListener('click', noop)
    node.addEventListener('click', noop)
    node.addEventListener('click', noop, true)
    expect(probe.listeners('.node')).toBe(2)
    node.removeEventListener('click', noop)
    node.removeEventListener('click', noop, { capture: true })
    expect(probe.listeners('.node')).toBe(0)
  })

  it('does not count a listener on an element that left the page', () => {
    show('<div class="node"></div>')
    probe.install()
    element('.node').addEventListener('click', noop)
    show('')
    expect(probe.listeners('.node')).toBe(0)
  })

  it('puts addEventListener back on uninstall', () => {
    const before = EventTarget.prototype.addEventListener
    probe.install()
    expect(EventTarget.prototype.addEventListener).not.toBe(before)
    probe.uninstall()
    expect(EventTarget.prototype.addEventListener).toBe(before)
  })

  it('counts the modifiers of a render tree on the matching elements', () => {
    show('<div class="node"><span></span></div><div class="layer"></div>')
    const at = (selector: string, type: string, children: RenderTreeNode[] = []) => ({
      type,
      bounds: { firstNode: element(selector) },
      children,
    })
    const tree: RenderTreeNode[] = [
      at('.layer', 'component', [
        at('.layer', 'modifier'),
        at('.node', 'component', [at('.node span', 'modifier'), at('.node', 'modifier')]),
      ]),
      { type: 'outlet', bounds: null, children: [] },
    ]
    expect(probe.modifiers(tree, '.node')).toBe(2)
    expect(probe.modifiers(tree, '.layer')).toBe(1)
  })
})
