# AGENTS.md — global decisions

Keep this file and PLAN.md current. When using subagents, give them minimal context (point at files, don't paste them).

## Product
In-classroom live feedback/voting. No logins. Rooms are 4-digit codes. In-memory only (no DB).

## Layout (npm workspaces monorepo)
- `packages/shared` — pure TS: protocol types + **activity logic** (`ActivityDef`: parseConfig/init/reduce/project). No React, no I/O. Source of truth for rules.
- `packages/server` — Express + socket.io. Rooms in a Map (`rooms.ts`), socket handlers (`index.ts`). Serves `client/dist` in prod. Built with esbuild (bundles shared).
- `packages/client` — Vite + React 19 + Tailwind v4. Plugin UIs in `src/plugins/`, views in `src/views/`.

## Decisions
- **Plugin = shared `ActivityDef` + client `PluginUI`** of the same `type`. Add one to `activities` (shared) and `plugins` (client). Plugin UI gets `Display` (used by big screen `big=true` and manager `big=false`) and `Voter` (mobile-first input). Plugins never touch sockets; they receive `view` and call `send(action)`.
- **Server is authoritative.** Clients send actions; server runs `reduce`, then sends each socket its own `project(state, clientId)` view. Broadcasts are coalesced (150 ms).
- **Server time:** `reduce` takes an optional 5th arg `now` (server `Date.now()`), used for server-enforced rate limits (sketch lock, emoji spacing). `hostReduce` (4th) and `project` (4th) also get `now`; `timer` puts it in its view so clients can offset their clocks.
- **Host-only actions:** `ActivityDef.hostReduce` via socket `activity:host` (host sockets only); plugin `Display` gets a `host` callback on the manager view only.
- **Identity / anti-duplication:** anonymous `clientId` UUID in localStorage, shared by all tabs of a browser → extra tabs are the same user (one vote, counted once). Residual hole (incognito / other browsers) accepted as "reasonably sure"; no logins. **Dev exception:** under `npm run dev` (`import.meta.env.DEV`) the id lives in sessionStorage, so every tab is a distinct user (for testing).
- **Host auth:** `room:create` returns a secret `hostKey`, stored in localStorage (`hostKey:<code>`). Hosts attach with it. Big screen (`/screen/:code`) is a same-origin popup so it shares the key. Hosts aren't counted as users.
- **Room lifetime:** destroyed 12 h after creation, or 60 s after the last connection (host, screen or voter) drops (grace allows page reloads).
- **Routes:** `/` landing/join · `/new` create · `/r/:code` voter · `/manage/:code` host · `/screen/:code` big screen. Tiny custom router (no lib).
- **Rules per activity:** poll = `maxVotes` (n, default 1) votes per user (n=1: one vote, changeable; n>1: tap to toggle up to n distinct options); ideas = either raise one point or back one point, never both (a backer may switch to another point; an author's point is fixed); the author's own point counts as their vote (+1); wordcloud = max 10 submissions/user, stopwords removed, one count per word per submission.
- **Bad words:** free text (ideas, wordcloud) is vetted server-side before `reduce` via the optional `ActivityDef.texts(action)` + `createWordFilter` (shared) with the list in `server/src/badwords.ts` (env `BADWORDS_FILE`, `BADWORDS_DEFAULTS=off`). List never leaves the server; sender gets a generic warning via the `activity:act` ack. Host-authored config (poll options, prompts) is trusted, not filtered.
- **Hold answers:** manager toggle (`useHoldMode`, BroadcastChannel like join mode, `Screen.tsx`) freezes the big screen on a snapshot behind an opaque `?` cover (`HoldCover`); the cover also shows the question and a live response total (`client/src/holdInfo.ts`). Releasing fades the cover and shows live state. Not persisted; stopping the activity releases it.
- **Vote flight:** `VoteFlight` in `Screen.tsx` is a common overlay (always on, above everything): each live view change within the same activity flies a dot from off-screen to the centre, fading out as it arrives (max 6 per update; skipped under reduced motion). A `PluginUI` can opt out with `noVoteFlight: true` (slider does: it has its own dots).
- **Join URL:** env `JOIN_URL` (compose passes it through; server serves it at `/config.js` → `joinHost()` in `client/src/net.ts`) overrides the host shown for joining; default is `location.host`.
- **Big screen** follows 10 ft rules: dark, huge type, no chrome. **Never exceeds the viewport**: root is `h-dvh overflow-hidden`; `Fit` in `Screen.tsx` centres content and scales it down to fit (never up).
- TS: `erasableSyntaxOnly` (no enums / param properties). Charts are hand-rolled CSS (no chart lib). Motion = anime.js v4 via `client/src/components/anim.tsx` (`useGlide`, `useTweenArray`, `Num`, `useFlip`, `useEnter`, `ModeTransition`); mark animatable parts `data-in` / `data-flip`; honours prefers-reduced-motion.

## Commands
`npm run dev` (server :3000 + vite :5173) · `npm run build` · `npm start` · `npm run typecheck` · `docker compose up --build` (port 3000)
