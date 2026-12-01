import { slider } from './activities/slider.ts'
import { poll } from './activities/poll.ts'
import { dots } from './activities/dots.ts'
import { ideas } from './activities/ideas.ts'
import { wordcloud } from './activities/wordcloud.ts'
import { mood, MOOD_PRESETS } from './activities/mood.ts'
export { mood, MOOD_PRESETS }
export type * from './activities/mood.ts'
import { sketch } from './activities/sketch.ts'
import { picker } from './activities/picker.ts'
import { groups } from './activities/groups.ts'
export { groups }
export type * from './activities/groups.ts'
import { rating, RATING_RANGE } from './activities/rating.ts'
import { emoji } from './activities/emoji.ts'
export { emoji }
export * from './activities/emoji.ts'
import { timer } from './activities/timer.ts'
import { answers } from './activities/answers.ts'
import { matrix } from './activities/matrix.ts'
import { qa } from './activities/qa.ts'
export { qa }
export * from './activities/qa.ts'
import { guess } from './activities/guess.ts'
export { timer, answers, matrix, guess }
export type * from './activities/guess.ts'
export type * from './activities/timer.ts'
export * from './activities/answers.ts'
export * from './activities/matrix.ts'
import { ranking } from './activities/ranking.ts'
export { ranking }
export type * from './activities/ranking.ts'
import type { ActivityDef } from './types.ts'

export * from './types.ts'
export * from './protocol.ts'
export * from './wordfilter.ts'
export { rating, RATING_RANGE }
export { picker, poll, ideas, wordcloud, sketch }
export type * from './activities/picker.ts'
export type * from './activities/poll.ts'
export type * from './activities/dots.ts'
export type * from './activities/ideas.ts'
export type * from './activities/wordcloud.ts'
export type * from './activities/rating.ts'
export * from './activities/sketch.ts'

/** Pure, UI-free activity logic. Used by the server (authoritative) and client (types). */
export const activities: Record<string, ActivityDef> = { dots, picker, emoji, poll,ideas, wordcloud, slider, mood, sketch, rating, timer, answers, matrix, qa, ranking, guess, groups }
export { slider }
export type * from './activities/slider.ts'
