import { clean, type ActivityDef } from '../types.ts'

export interface WordCloudConfig { prompt: string }
export interface WordCloudState { words: Record<string, number>; submissions: Record<string, number> }
export interface WordCloudView { words: { word: string; count: number }[]; mine: number; /** submissions from everyone */ total: number }
export type WordCloudAction = { type: 'submit'; text: string }

const MAX_SUBMISSIONS = 10
const MAX_WORDS = 150
const STOP = new Set('a an and are as at be but by for from has have i if in into is it its me my of on or our so that the their them then there they this to was we were what when which who will with you your am do does did not no yes just very can could would should'.split(' '))

export const wordcloud: ActivityDef<WordCloudConfig, WordCloudState, WordCloudView, WordCloudAction> = {
  type: 'wordcloud',
  parseConfig: (raw: any) => ({ prompt: clean(raw?.prompt, 140) || 'Describe it in a few words' }),
  texts: (a) => (a?.type === 'submit' ? [String(a.text ?? '')] : []),
  init: () => ({ words: {}, submissions: {} }),
  reduce(state, action, userId) {
    if (action?.type !== 'submit') return state
    if ((state.submissions[userId] ?? 0) >= MAX_SUBMISSIONS) return state
    const tokens = clean(action.text, 200).toLowerCase().split(/[^\p{L}\p{N}'’-]+/u)
      .map((w) => w.replace(/^['’-]+|['’-]+$/g, ''))
      .filter((w) => w.length > 1 && w.length <= 30 && !STOP.has(w))
    if (!tokens.length) return state
    const words = { ...state.words }
    for (const w of new Set(tokens)) { // one count per word per sentence
      if (words[w] === undefined && Object.keys(words).length >= MAX_WORDS) continue
      words[w] = (words[w] ?? 0) + 1
    }
    return { words, submissions: { ...state.submissions, [userId]: (state.submissions[userId] ?? 0) + 1 } }
  },
  project(state, userId) {
    const words = Object.entries(state.words).map(([word, count]) => ({ word, count })).sort((a, b) => b.count - a.count)
    return { words, mine: userId ? (state.submissions[userId] ?? 0) : 0, total: Object.values(state.submissions).reduce((a, b) => a + b, 0) }
  },
}
