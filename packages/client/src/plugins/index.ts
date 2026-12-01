import { sliderUI } from './slider.tsx'
import { ideasUI } from './ideas.tsx'
import { pollUI } from './poll.tsx'
import { dotsUI } from './dots.tsx'
import { wordcloudUI } from './wordcloud.tsx'
import { moodUI } from './mood.tsx'
import { sketchUI } from './sketch.tsx'
import { ratingUI } from './rating.tsx'
import { emojiUI } from './emoji.tsx'
import { pickerUI } from './picker.tsx'
import { groupsUI } from './groups.tsx'
import { timerUI } from './timer.tsx'
import { answersUI } from './answers.tsx'
import { matrixUI } from './matrix.tsx'
import { qaUI } from './qa.tsx'
import { rankingUI } from './ranking.tsx'
import { guessUI } from "./guess.tsx"
import type { PluginUI } from './types.ts'

/** Register new activity UIs here (and their logic in @feedback/shared). */
export const plugins: PluginUI[] = [pickerUI, groupsUI, emojiUI, pollUI, dotsUI, ideasUI, wordcloudUI, sliderUI, moodUI, sketchUI, ratingUI, answersUI, matrixUI, rankingUI, timerUI, qaUI, guessUI]
export const pluginByType = (t: string) => plugins.find((p) => p.type === t)
