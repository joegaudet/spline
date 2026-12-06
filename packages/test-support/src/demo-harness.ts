import { ByTestId, ChildHarness, Harness, testId, type Query } from '@harnessed-ts/core'
import { FlowHarness } from './flow-harness'
import { SplineHarness } from './spline-harness'

/** A pane of a demo with more than one flow (as the two users of the multiplayer demo). */
@Harness({ host: testId('demo-pane') })
export class DemoPaneHarness extends SplineHarness {
  @ChildHarness(FlowHarness) accessor flow!: FlowHarness

  /** The name of the pane: its `data-pane` attribute. */
  async name(): Promise<string | null> {
    return this.self.attribute('data-pane')
  }
}

/**
 * A demo of the demo page (`data-test-demo`): its mode badge, its panes, its prompt and its
 * status line. A family demo shows its mode: `live` with a server, or its fallback in the page.
 */
@Harness({ host: testId('demo') })
export class DemoHarness extends SplineHarness {
  @ChildHarness(FlowHarness) accessor flow!: FlowHarness
  @ChildHarness(DemoPaneHarness) accessor pane!: DemoPaneHarness
  @ByTestId('demo-mode') private accessor modeBadge!: Query
  @ByTestId('demo-status') private accessor statusLine!: Query
  @ByTestId('demo-prompt') private accessor promptField!: Query
  @ByTestId('demo-example') private accessor exampleButtons!: Query
  @ByTestId('demo-run') private accessor runButton!: Query

  /** The mode of the demo: the `data-mode` of its badge, as `live` or `in-page`. */
  async mode(): Promise<string | null> {
    return this.modeBadge.attribute('data-mode')
  }

  /** The text of the mode badge. */
  async modeText(): Promise<string> {
    return (await this.modeBadge.text()).trim()
  }

  /** The text of the status line. */
  async status(): Promise<string> {
    return (await this.statusLine.text()).trim()
  }

  /** The names of the panes, in order. */
  async paneNames(): Promise<(string | null)[]> {
    return this.pane.map(pane => pane.name())
  }

  /** The flow of the pane `name`. */
  async paneFlow(name: string): Promise<FlowHarness> {
    const [found] = await this.pane.filter(async pane => (await pane.name()) === name)
    if (!found) throw new Error(`the demo has no pane ${name}`)
    return found.flow
  }

  /** The text of the prompt field. */
  async prompt(): Promise<string> {
    return this.promptField.inputValue()
  }

  /** Types `text` in the prompt field, in place of its text. */
  async typePrompt(text: string): Promise<void> {
    await this.promptField.fill(text)
  }

  /** The labels of the example prompts. */
  async examples(): Promise<string[]> {
    return this.exampleButtons.map(async button => (await button.text()).trim())
  }

  /** A click on the example prompt `label`. */
  async pickExample(label: string): Promise<void> {
    const [button] = await this.exampleButtons.filter(
      async query => (await query.text()).trim() === label,
    )
    if (!button) throw new Error(`the demo has no example ${label}`)
    await button.click()
  }

  /** A click on the Run button. */
  async run(): Promise<void> {
    await this.runButton.click()
  }

  /** True when the Run button is enabled. */
  async canRun(): Promise<boolean> {
    return this.runButton.isEnabled()
  }
}
