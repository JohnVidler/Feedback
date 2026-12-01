import type { ComponentType } from 'react'

export interface ConfigProps<C = any> { config: C; onChange: (c: C) => void }
/** Host-side display (big screen + manager overview). */
export interface DisplayProps<C = any, V = any> { config: C; view: V; users: number; big: boolean; /** Host-only moderation channel; present on the manager, absent on the big screen. */ host?: (a: any) => void }
/** Participant input. `send` ships an action to the server. */
export interface VoterProps<C = any, V = any, A = any> { config: C; view: V; send: (a: A) => void }

/** A UI plugin pairs with an `ActivityDef` of the same `type` in @feedback/shared. */
export interface PluginUI {
  type: string
  name: string
  /** Required inline-SVG icon (see icons.tsx); a plugin can't be registered without one. */
  icon: ComponentType<{ className?: string }>
  blurb: string
  defaultConfig: unknown
  ConfigForm: ComponentType<ConfigProps>
  Display: ComponentType<DisplayProps>
  Voter: ComponentType<VoterProps>
  /** Suppress the big-screen vote-flight overlay (for activities that already animate votes themselves, or have none). */
  noVoteFlight?: boolean
}
