/** One-tap room presets for /new. To add one, append an entry: `type` must be an existing activity, `config` is run through its parseConfig. */
export interface Preset { id: string; label: string; /** Emoji; omit to use the activity's own icon. */ icon?: string; type: string; config: Record<string, unknown> }

export const PRESETS: Preset[] = [
  { id: 'thumbs', label: 'Thumbs', icon: '👍', type: 'mood', config: { question: 'Thumbs up or down?', mode: 'thumbs' } },
  { id: 'rating', label: '1–5', type: 'rating', config: { question: 'Rate this from 1 to 5', scale: 'stars' } },
  { id: 'pace', label: 'Pace', icon: '🐇', type: 'mood', config: { preset: 'pace' } },
  { id: 'understanding', label: 'Understanding', icon: '🤔', type: 'mood', config: { preset: 'understanding' } },
  { id: 'questions', label: 'Any questions?', type: 'qa', config: { prompt: 'Any questions?' } },
  { id: 'groups', label: 'Groups of 3', type: 'groups', config: { mode: 'size', n: 3 } },
]
