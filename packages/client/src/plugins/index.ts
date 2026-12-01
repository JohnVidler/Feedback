import { sliderUI } from './slider.tsx'
import { ideasUI } from './ideas.tsx'
import { pollUI } from './poll.tsx'
import { wordcloudUI } from './wordcloud.tsx'
import { moodUI } from './mood.tsx'
import { sketchUI } from './sketch.tsx'
import { ratingUI } from './rating.tsx'
import { emojiUI } from './emoji.tsx'
import { pickerUI } from './picker.tsx'
import type { PluginUI } from './types.ts'

/** Register new activity UIs here (and their logic in @feedback/shared). */
export const plugins: PluginUI[] = [pickerUI, emojiUI, pollUI,ideasUI, wordcloudUI, sliderUI, moodUI, sketchUI, ratingUI]
export const pluginByType = (t: string) => plugins.find((p) => p.type === t)
