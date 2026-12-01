/**
 * Pure word filter for text that ends up on the big screen.
 * List entries are whole words; a trailing `*` makes it a prefix match (`fuck*`).
 * Input is normalised against common evasions: case, accents, leetspeak (`sh1t`, `@ss`),
 * stretched letters (`fuuuck`) and spaced-out letters (`f u c k`, `f.u.c.k`).
 */
const LEET: Record<string, string> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', '$': 's', '!': 'i' }

const fold = (s: string) => s.normalize('NFKD').replace(/\p{M}+/gu, '').toLowerCase()
const unleet = (s: string) => s.replace(/[013457@$!]/g, (c) => LEET[c])
const squeeze = (s: string, keep: 1 | 2) => s.replace(/(.)\1{2,}/g, keep === 1 ? '$1' : '$1$1')

/** Candidate spellings of one token. */
const variants = (t: string) => new Set([t, unleet(t), squeeze(t, 1), squeeze(t, 2), squeeze(unleet(t), 1), squeeze(unleet(t), 2)])

export function createWordFilter(list: Iterable<string>): (text: string) => boolean {
  const exact = new Set<string>()
  const prefixes: string[] = []
  for (const raw of list) {
    const w = unleet(fold(raw.trim()))
    if (!w) continue
    if (w.endsWith('*')) { const p = w.slice(0, -1); if (p.length >= 3) prefixes.push(p) } else exact.add(w)
  }
  const hit = (t: string) => {
    for (const v of variants(t)) {
      if (exact.has(v) || prefixes.some((p) => v.startsWith(p))) return true
    }
    return false
  }
  return (text) => {
    if (!exact.size && !prefixes.length) return false
    const f = fold(text)
    const chunks = f.split(/[^\p{L}\p{N}@$!'’-]+/u).map((c) => c.replace(/['’-]/g, '')).filter(Boolean)
    if (chunks.some(hit)) return true
    // Spaced-out letters: join runs of 3+ single characters ("f u c k", "f.u.c.k").
    const singles = f.split(/[\s.,_*\-]+/u).filter(Boolean)
    for (let i = 0, run = ''; i <= singles.length; i++) {
      const s = singles[i]
      if (s && [...s].length === 1) { run += s; continue }
      if (run.length >= 3 && hit(run)) return true
      run = ''
    }
    return false
  }
}
