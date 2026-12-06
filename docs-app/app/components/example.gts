import Component from '@glimmer/component'
import { tracked } from '@glimmer/tracking'
import { htmlSafe } from '@ember/template'
import { waitForPromise } from '@ember/test-waiters'
import type Owner from '@ember/owner'
import { loadExample, type LoadedExample } from '../examples/index.ts'
import { highlight } from '../highlight.ts'

interface ExampleSignature {
  Element: HTMLElement
  Args: {
    /** The file name in docs-app/app/examples, without `.gts`. */
    name: string
    /** The caption. The default is the name. */
    title?: string
  }
}

/**
 * A live example: the example renders on the page, and two disclosures show its exact source
 * and its test. The test of each example runs in `pnpm test:guide`.
 */
export class Example extends Component<ExampleSignature> {
  @tracked example: LoadedExample | undefined
  @tracked missing = false
  @tracked sourceHtml = ''
  @tracked testHtml = ''

  constructor(owner: Owner, args: ExampleSignature['Args']) {
    super(owner, args)
    void waitForPromise(this.load())
  }

  async load() {
    const example = await loadExample(this.args.name)
    if (this.isDestroying) return
    if (!example) {
      this.missing = true
      return
    }
    const [source, test] = await Promise.all([
      highlight(example.source),
      example.test ? highlight(example.test) : Promise.resolve(''),
    ])
    if (this.isDestroying) return
    // Shiki output of files in this repository: trusted.
    this.sourceHtml = source
    this.testHtml = test
    this.example = example
  }

  html = (markup: string) => htmlSafe(markup)

  <template>
    <figure class='example' data-test-example={{@name}} ...attributes>
      <figcaption class='example-bar'>
        <span class='example-title'>{{if @title @title @name}}</span>
        <span class='example-note'>live</span>
      </figcaption>
      {{#if this.missing}}
        <p class='guide-error' role='alert'>No example named “{{@name}}” in docs-app/app/examples.</p>
      {{else if this.example}}
        <div class='example-live'>
          <this.example.component />
        </div>
        <details class='example-source'>
          <summary>Source</summary>
          <div class='example-code'>{{this.html this.sourceHtml}}</div>
        </details>
        {{#if this.testHtml}}
          <details class='example-source'>
            <summary>Test</summary>
            <div class='example-code'>{{this.html this.testHtml}}</div>
          </details>
        {{/if}}
      {{else}}
        <p class='guide-loading' role='status'>Loading…</p>
      {{/if}}
    </figure>
  </template>
}
