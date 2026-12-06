// A Switchyard machine, running in the page, in the statechart viewer of Spline
// (@spline-ts/ember/switchyard). ELK lays the states out in a worker. Send an event with a
// button, or turn on the auto-play: the active states show in the accent color, and the edge of
// each transition that the machine takes flashes.
import Component from '@glimmer/component'
import { tracked } from '@glimmer/tracking'
import { waitForPromise } from '@ember/test-waiters'
import { on } from '@ember/modifier'
import { fn } from '@ember/helper'
import { Button } from '@ember-joinery/ember'
import { StatechartViewer } from '@spline-ts/ember/switchyard'
import { EVENTS, MediaPlayer, SCRIPT, type PlayerEvent } from './player.ts'
import './switchyard.css'

export interface SwitchyardDemoSignature {
  Args: {
    /** Send the events of a script, one each second. Default false. */
    autoplay?: boolean
    /** `RIGHT` or `DOWN`. The default is `RIGHT`, and `DOWN` on a narrow screen. */
    direction?: 'RIGHT' | 'DOWN'
  }
}

export default class SwitchyardDemo extends Component<SwitchyardDemoSignature> {
  @tracked player = new MediaPlayer()
  /** Changes when the player changes state: the buttons and the status read it. */
  @tracked version = 0
  @tracked autoplay: boolean
  #off: () => void
  #timer: ReturnType<typeof setInterval> | undefined
  #step = 0

  constructor(owner: unknown, args: SwitchyardDemoSignature['Args']) {
    super(owner as never, args)
    this.#off = this.#follow(this.player)
    this.autoplay = args.autoplay ?? false
    if (this.autoplay) this.#start()
  }

  get direction(): 'RIGHT' | 'DOWN' {
    const narrow = typeof matchMedia === 'function' && matchMedia('(width <= 640px)').matches
    return this.args.direction ?? (narrow ? 'DOWN' : 'RIGHT')
  }

  /** A machine can call back in a render (a read starts it), so the change waits a microtask. */
  #follow(player: MediaPlayer): () => void {
    return player.subscribe(
      () =>
        void waitForPromise(
          Promise.resolve().then(() => {
            if (!this.isDestroying) this.version++
          }),
        ),
    )
  }

  /** The buttons: one for each event, disabled when the player cannot take it now. */
  get buttons(): { event: PlayerEvent; disabled: boolean }[] {
    void this.version
    return EVENTS.map(event => ({ event, disabled: !this.player.can[event] }))
  }

  get status(): string {
    void this.version
    const { configuration, status } = this.player.snapshot()
    return `${configuration.join(', ')} · track ${this.player.track}${status === 'done' ? ' · done' : ''}`
  }

  send = (event: PlayerEvent) => {
    if (this.player.can[event]) this.player.send(event)
  }

  toggleAutoplay = () => {
    this.autoplay = !this.autoplay
    if (this.autoplay) this.#start()
    else this.#stop()
  }

  reset = () => {
    this.#off()
    this.player.stop()
    this.player = new MediaPlayer()
    this.#off = this.#follow(this.player)
    this.#step = 0
  }

  #start() {
    this.#stop()
    this.#timer = setInterval(() => this.#tick(), 1000)
  }

  #stop() {
    clearInterval(this.#timer)
    this.#timer = undefined
  }

  /** One step of the script. A player that cannot take the event waits for the next tick. */
  #tick() {
    if (this.player.snapshot().status === 'done') this.reset()
    const event = SCRIPT[this.#step % SCRIPT.length]
    this.#step++
    if (event) this.send(event)
  }

  willDestroy() {
    super.willDestroy()
    this.#stop()
    this.#off()
  }

  <template>
    <div class="sy-demo" data-test-demo="switchyard">
      <div class="sy-bar" role="toolbar" aria-label="Media player events">
        {{#each this.buttons as |button|}}
          <Button
            @size="sm"
            @variant="outline"
            disabled={{button.disabled}}
            data-test-sy-event={{button.event}}
            {{on "click" (fn this.send button.event)}}
          >{{button.event}}</Button>
        {{/each}}
        <Button
          @size="sm"
          aria-pressed={{if this.autoplay "true" "false"}}
          data-test-sy-autoplay
          {{on "click" this.toggleAutoplay}}
        >Auto-play</Button>
        <Button @size="sm" @variant="ghost" {{on "click" this.reset}}>Reset</Button>
      </div>
      <p class="sy-status" data-test-sy-status>{{this.status}}</p>
      <div class="sy-canvas">
        <StatechartViewer
          @machine={{this.player}}
          @direction={{this.direction}}
          @ariaLabel="Media player statechart"
          as |flow|
        >
          <flow.Background @variant="dots" />
          <flow.Controls @position="bottom-left" @showInteractive={{false}} />
        </StatechartViewer>
      </div>
    </div>
  </template>
}
