// A media player as a Switchyard machine: a compound state (loading), a parallel state with two
// regions (ready: playback and sound), delayed transitions, a guarded self transition, and a
// final state.
import { tracked } from '@glimmer/tracking'
import { after, Machine, State, transition } from '@switchyard-ts/core'

export class Loading extends State {
  declare private readonly brand: never
  static Fetching = Loading.of('fetching')
  static Buffering = Loading.of('buffering')
}

export class Playback extends State {
  declare private readonly brand: never
  static Paused = Playback.of('paused')
  static Playing = Playback.of('playing')
}

export class Sound extends State {
  declare private readonly brand: never
  static Loud = Sound.of('loud')
  static Muted = Sound.of('muted')
}

export class Player extends State<Loading | Playback | Sound> {
  declare private readonly brand: never
  static Idle = Player.of('idle')
  static Loading = Player.of('loading', { children: Loading })
  static Ready = Player.of('ready', { regions: { playback: Playback, sound: Sound } })
  static Ejected = Player.of('ejected', { final: true })
}

/** The number of tracks on the disc. */
export const TRACKS = 4

export class MediaPlayer extends Machine<Player> {
  @tracked track = 1

  get hasNext(): boolean {
    return this.track < TRACKS
  }

  @transition({ from: Player.Idle, to: Player.Loading })
  load() {}

  @after(700, { from: Loading.Fetching, to: Loading.Buffering })
  fetched() {}

  @after(700, { from: Loading.Buffering, to: Player.Ready })
  buffered() {}

  @transition({ from: Playback.Paused, to: Playback.Playing })
  play() {}

  @transition({ from: Playback.Playing, to: Playback.Paused })
  pause() {}

  @transition({
    from: Playback.Playing,
    to: Playback.Playing,
    reenter: true,
    guard: (m: MediaPlayer) => m.hasNext,
  })
  next() {
    this.track++
  }

  @transition({ from: Sound.Loud, to: Sound.Muted })
  mute() {}

  @transition({ from: Sound.Muted, to: Sound.Loud })
  unmute() {}

  @transition({ from: Player.Ready, to: Player.Idle })
  unload() {
    this.track = 1
  }

  @transition({ from: Player.Idle, to: Player.Ejected })
  eject() {}
}

/** The events of the player, in the order of the buttons. */
export const EVENTS = [
  'load',
  'play',
  'pause',
  'next',
  'mute',
  'unmute',
  'unload',
  'eject',
] as const satisfies readonly (keyof MediaPlayer)[]

export type PlayerEvent = (typeof EVENTS)[number]

/**
 * The script of the auto-play: one event for each tick, and null to wait (the delayed
 * transitions of loading run then). It does not eject, so it can loop.
 */
export const SCRIPT: readonly (PlayerEvent | null)[] = [
  'load',
  null,
  null,
  'play',
  'next',
  'mute',
  'next',
  'unmute',
  'pause',
  'unload',
]
