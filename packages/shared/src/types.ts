/**
 * An activity is a mini-plugin. The server owns `state` and runs `reduce`;
 * each socket only ever sees `project(state, userId)`.
 * Votes are keyed by an anonymous per-browser client id.
 */
export interface ActivityDef<Config = any, State = any, View = any, Action = any> {
  type: string
  /** Validate/normalise config from the host. Throw to reject. */
  parseConfig(raw: unknown): Config
  init(config: Config): State
  /** Apply a user action. Return the same state to ignore it. Must not throw on bad input. */
  reduce(state: State, action: Action, userId: string, config: Config, /** server clock (ms), for time-based rules */ now?: number): State
  /** What a given user (or the host, userId = null) is allowed to see. */
  /** Free text a user action would put on screen; the server vets it against the bad-word list first. */
  texts?(action: Action): string[]
  /** Optional host-only moderation action (e.g. delete an item). Never reachable by participants. */
  hostReduce?(state: State, action: any, config: Config, /** server clock (ms) */ now?: number): State
  project(state: State, userId: string | null, config: Config, /** server clock (ms) at projection, for time-synced views */ now?: number): View
}

export const MAX_TEXT = 140
export const clean = (v: unknown, max = MAX_TEXT): string =>
  typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : ''
