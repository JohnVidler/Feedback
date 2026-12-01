# PLAN.md

## Done
- Monorepo (shared/server/client), rooms, socket protocol, host/voter/screen views
- Activities: poll (bar/pie + %), ideas (raise-or-back; ranked list or sticky-notes big-screen layout with top-N + rank fade, live vote-flight animation, host delete frees votes via `hostReduce`/`activity:host`), wordcloud
- Bad-word filter for ideas/wordcloud (configurable list, generic warning)
- Dockerfile + docker-compose

## Todo / ideas
- Per-socket rate limiting on `activity:act`
- Per-IP cap on rooms created
- Better word-cloud layout (packing/rotation)
- [x] DONE: Let host reset votes without recreating the activity; show "closed" state to lock voting
- Show room expiry countdown on manager view (`expiresAt` already sent)
- [x] DONE: QR code for join URL on big screen (manager "QR code" toggle, shown on the join card)
- Tests for shared activity reducers
- Tidy: oxlint `set-state-in-effect` warning in `net.ts`

### New activities (proposed)
- [x] **Mood meter** (`mood`) DONE: per-person traffic light (🟢🟡🔴) or thumbs up/down (config). Big screen = balanced grid of people-tiles, negative left, amber/neutral centre, positive right; tiles animate in as votes arrive. One vote per client, changeable.
- [x] **Rating** (`rating`): quick numeric scales, config-selectable: 0–10, 1–5 stars, plus 1–3 (😞😐😊 faces), 1–7 Likert, and NPS (0–10 with promoter/passive/detractor split). Display = histogram + animated average (`Num`).
- [x] DONE: **Emoji cloud** (`emoji`): voters send emoji (picker + quick-set); big screen is a cloud where each emoji's size scales with its count. Each incoming emoji animates in (floats/flies from edge into its place in the cloud). Per-user send cap + rate limit, like wordcloud; server-side validation that input is emoji only.
- [x] **Slider / spectrum** (`slider`): touch slider on mobile (e.g. disagree ↔ agree). Big screen = large horizontal line with a dot per vote (swarm, vote changes glide). Summary shown either as big overall % or a humanised scale (all / most / slightly agree·disagree, split) — config choice.
- [x] **Collective sketch** (`sketch`) DONE: fun pixel canvas, deliberately low-res (e.g. 32×32, host-tunable), small palette. Input rate-limited per client by a presenter-tunable lock time (X seconds between pixels); enforced server-side using server timestamps in `reduce`/room layer. Host can clear/freeze.
- **Random picker** (`picker`) [DONE]: picks from voters-who-joined or a host list. Big screen = edge-on wheel/drum: names scroll down the screen, scale up toward the centre as they pass, decelerate and land on the winner. Spin ≤ 5 s to keep pace. Server decides the winner; client only animates to it.

- [x] **Timer** (`timer`) DONE: countdown / count-up / wall clock. Host start/pause/reset via `hostReduce`; server stores `startedAt`+`elapsed`, view carries server `now` so clients correct clock skew.
- [x] **Short answers** (`answers`) DONE: free text (≤200 chars, 3 per user, bad-word filtered) as cards; host can pin/delete.
- [x] **2-axis grid** (`matrix`) DONE: 5×5 (-2..+2 each axis), one changeable vote per user, heatmap with counts on screen.

### Cross-cutting features (proposed)
- **Hold results** (reveal gate): optional mode for *any* applicable display. Incoming votes/results still animate (counts, dots, tiles arriving), but the actual results (values, bar lengths, percentages, ranking) stay hidden/masked until the presenter presses "Release" in the manager UI. Implement as a generic room/activity flag (`held`) handled in `project` or a shared Display wrapper so each plugin opts in; server must not leak held results to voters/screen (project a masked view, keep activity-only motion data such as "a vote arrived"). Needs a per-plugin definition of what is "result" vs "activity".
- **Accessibility display modes**: presenter-selectable high-contrast and colour-blind-safe palettes (plus patterns/shapes, not colour alone, for mood/poll/rating). Room-level setting synced to big screen and voters; centralise colours as theme tokens so all plugins respect it. Respect `prefers-contrast` as default.

### Next activities (approved) — design filter
Not a live-quiz system: spur-of-the-moment feedback and short interactions. Host starts in <10 s from one line of text or none; results readable in seconds. No scoring, rounds, names or prepared assets.

- [x] **Pulse presets** (`mood` presets, not a new activity): pace (too fast / just right / too slow) and understanding (got it / unsure / lost).
- [x] **Q&A** (`qa`): ideas variant. Ask + upvote, host marks answered / hides. Big screen = top question large, answered greyed. Anonymous.
- [x] **Dot-voting** (`dots`): each user gets N dots to spread over options, stacking allowed (poll with stacked `maxVotes`).
- [x] **Quick ranking** (`ranking`): drag to order 3–5 host items (typed inline); Borda aggregate, average rank shown.
- [x] **Estimate** (`guess`): numeric submission; histogram + mean/median; host may optionally enter the true answer afterwards (`hostReduce`).
- [x] **Live reactions overlay** (cross-cutting, not an activity): presenter toggle (like join/hold mode). When on, an emoji selector shows on every participant display across *all* activities; reactions float up on the big screen as a transient stream (no persistent counts), rate-limited server-side, emoji-only validation. Reuses VoteFlight-style motion.
- [x] **Group maker** (`groups`): split joined users into groups of N (or N groups); big screen lists groups, each voter sees "You're in group 3". No names needed.
- [x] **One-tap presets in `/new`**: e.g. Thumbs, 1–5, Pace, Understanding, Any questions? — launch a configured activity without a config form.
- [x] **Close / reset votes** DONE: (cross-cutting, from Todo): host can lock voting ("closed" state shown to voters) and reset votes without recreating the activity. Generic via room layer where possible.
- [x] **Per-activity icons** DONE (`plugins/icons.tsx`; `icon` required on `PluginUI`): every activity gets a representative, visually unique icon for the type picker, menus and buttons (and `/new` presets). Add `icon` to `PluginUI` (client only, so shared stays free of presentation) as a small inline SVG component in a consistent style (stroke weight, 24px grid, `currentColor` so it follows themes and high-contrast modes), not emoji, so it renders identically across devices. Cover all types: poll, ideas, wordcloud, answers, emoji, mood, rating, slider, matrix, sketch, picker, timer, qa, dots, ranking, guess, groups. Add a test or typecheck guard so a new plugin can't be registered without an icon.
- [x] **Reactions short buffer**: the reactions overlay stores nothing, so a big screen opened or reloaded mid-session misses recent reactions. Keep a short server-side ring buffer per room (e.g. last ~5 s / ≤ 30 entries, in memory, dropped with the room) and replay it to a newly attached screen with original relative timing, skipping any already past. Cap size, never persist, and keep the existing whitelist and 700 ms rate limit.

Rejected: quiz/leaderboard, names/check-in, scene, hotspot, sort-into-buckets, pairwise compare, yes/no+why (unclear classroom semantics).
