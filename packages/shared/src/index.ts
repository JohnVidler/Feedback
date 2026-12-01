import { slider } from './activities/slider.ts'
import { poll } from './activities/poll.ts'
import { ideas } from './activities/ideas.ts'
import { wordcloud } from './activities/wordcloud.ts'
import { mood } from './activities/mood.ts'
export { mood }
export type * from './activities/mood.ts'
import { sketch } from './activities/sketch.ts'
import { picker } from './activities/picker.ts'
import { rating, RATING_RANGE } from './activities/rating.ts'
import { emoji } from './activities/emoji.ts'
export { emoji }
export * from './activities/emoji.ts'
import { timer } from './activities/timer.ts'
import { answers } from './activities/answers.ts'
import { matrix } from './activities/matrix.ts'
export { timer, answers, matrix }
export type * from './activities/timer.ts'
export * from './activities/answers.ts'
export * from './activities/matrix.ts'
import type { ActivityDef } from './types.ts'

export * from './types.ts'
export * from './protocol.ts'
export * from './wordfilter.ts'
export { rating, RATING_RANGE }
export { picker, poll, ideas, wordcloud, sketch }
export type * from './activities/picker.ts'
export type * from './activities/poll.ts'
export type * from './activities/ideas.ts'
export type * from './activities/wordcloud.ts'
export type * from './activities/rating.ts'
export * from './activities/sketch.ts'

/** Pure, UI-free activity logic. Used by the server (authoritative) and client (types). */
export const activities: Record<string, ActivityDef> = { picker, emoji, poll,ideas, wordcloud, slider, mood, sketch, rating, timer, answers, matrix }
export { slider }
export type * from './activities/slider.ts'
