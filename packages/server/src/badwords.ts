import { readFileSync } from 'node:fs'
import { createWordFilter } from '@feedback/shared'

/**
 * Words users may not send to the big screen. Never sent to clients.
 * Whole words; trailing `*` = prefix match. Leetspeak/stretching/spacing are handled by the filter.
 *
 * Configure with env vars:
 *   BADWORDS_FILE=/path/list.txt   extra words, one per line (`#` comments), added to the defaults
 *   BADWORDS_DEFAULTS=off          use only the file (or nothing)
 */
const DEFAULTS = `
fuck* motherfuck* fck fuk* shit* bullshit* crap* piss* pissed bitch* bastard* bollock* bugger* wank* tosser
twat* cunt* cock cocks cocksuck* dick dicks dickhead* prick pricks arse arses arsehole* asshole* assholes ass asses
dumbass jackass slut* whore* hoe hoes skank* douche* douchebag* jerkoff cum cumming jizz* dildo* blowjob* handjob*
porn* pussy pussies tits titty titties boner* rape raped rapes raping rapist* molest* pedo pedos pedophile* paedo* nonce
nigger* niggas nigga niga fag fags faggot* dyke* tranny* trannies shemale* retard retards retarded spastic* spaz
chink* gook* spic spics wetback* kike* coon coons paki pakis towelhead* raghead* beaner* gypsy gypsies
`.split(/\s+/)

function load(): string[] {
  const words = process.env.BADWORDS_DEFAULTS === 'off' ? [] : [...DEFAULTS]
  const file = process.env.BADWORDS_FILE
  if (file) {
    try {
      for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
        const w = line.replace(/#.*/, '').trim()
        if (w) words.push(w)
      }
    } catch (e) {
      console.warn(`BADWORDS_FILE unreadable (${file}):`, e instanceof Error ? e.message : e)
    }
  }
  return words
}

export const isBad = createWordFilter(load())
