// Per-activity-type history of recent questions/prompts (with their full config, e.g. poll options), kept in this browser so presenters can reuse them.
const MAX = 6
const key = (type: string) => `qhist:${type}`

export interface HistoryEntry {
  text: string
  /** Full config as it was started; absent for entries saved before configs were kept. */
  config?: Record<string, unknown>
}

/** The config field holding the host's question text (`question` or `prompt`), if any. */
export function textField(config: unknown): 'question' | 'prompt' | null {
  if (config && typeof config === 'object') {
    if ('question' in config) return 'question'
    if ('prompt' in config) return 'prompt'
  }
  return null
}

/** Number of answer options in a config, or null if it has none. */
export function optionCount(config: HistoryEntry['config']): number | null {
  const o = config?.options
  return Array.isArray(o) ? o.length : null
}

/** Pill label: "question (3 options)". */
export function entryLabel(e: HistoryEntry): string {
  const n = optionCount(e.config)
  return n === null ? e.text : `${e.text} (${n} option${n === 1 ? '' : 's'})`
}

const sameEntry = (a: HistoryEntry, b: HistoryEntry) => a.text === b.text && JSON.stringify(a.config?.options ?? null) === JSON.stringify(b.config?.options ?? null)

function persist(type: string, list: HistoryEntry[]) {
  try { localStorage.setItem(key(type), JSON.stringify(list)) } catch { /* storage unavailable */ }
}

export function loadHistory(type: string): HistoryEntry[] {
  try {
    const v = JSON.parse(localStorage.getItem(key(type)) ?? '[]')
    if (!Array.isArray(v)) return []
    return v.flatMap((x): HistoryEntry[] => {
      if (typeof x === 'string') return [{ text: x }]  // legacy format
      if (x && typeof x.text === 'string') return [{ text: x.text, config: x.config && typeof x.config === 'object' ? x.config : undefined }]
      return []
    })
  } catch { return [] }
}

export function saveHistory(type: string, text: string, config?: Record<string, unknown>): HistoryEntry[] {
  const t = text.trim()
  const list = loadHistory(type)
  if (!t) return list
  const entry: HistoryEntry = { text: t, config: config ? structuredClone(config) : undefined }
  const next = [entry, ...list.filter((e) => !sameEntry(e, entry))].slice(0, MAX)
  persist(type, next)
  return next
}

export function removeHistory(type: string, entry: HistoryEntry): HistoryEntry[] {
  const next = loadHistory(type).filter((e) => !sameEntry(e, entry))
  persist(type, next)
  return next
}
