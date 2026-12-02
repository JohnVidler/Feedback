import { useState } from 'react'
import { Notice, Page } from '../components/ui.tsx'
import { AutoVoter } from '../components/AutoVoter.tsx'
import { ReactionBar } from '../components/reactions.tsx'
import { useRoom } from '../net.ts'
import { pluginByType } from '../plugins/index.ts'

export function Voter({ code }: { code: string }) {
  const { state, error, socket } = useRoom(code, 'voter')
  const [warning, setWarning] = useState<string | null>(null)
  if (error) return <Notice>{error}</Notice>
  if (!state) return <Notice>Joining room {code}…</Notice>
  const plugin = state.activity && pluginByType(state.activity.type)
  return (
    <Page>
      <p className="text-center text-sm text-slate-500">Room {code}</p>
      {warning && <p role="alert" className="rounded-lg bg-amber-100 px-3 py-2 text-center font-medium text-amber-900" onClick={() => setWarning(null)}>{warning}</p>}
      {state.activity && state.closed && <p role="status" className="rounded-lg bg-red-100 px-3 py-2 text-center font-semibold text-red-900">🔒 Voting is closed</p>}
      {state.activity && plugin ? (
        // key resets local input state when the host starts a new activity
        <div className={state.closed ? 'pointer-events-none flex flex-1 flex-col opacity-50' : 'flex flex-1 flex-col'} aria-disabled={state.closed}><plugin.Voter key={JSON.stringify(state.activity.config)} config={state.activity.config} view={state.activity.view} send={(a) => socket?.emit('activity:act', a, (r) => setWarning(r.ok ? null : r.error))} /></div>
      ) : (
        <p className="m-auto text-center text-xl text-slate-500">You’re in. Waiting for the presenter…</p>
      )}
      {state.reactions && <ReactionBar onSend={(e) => socket?.emit('reaction:send', e)} />}
      {import.meta.env.DEV && <AutoVoter />}
    </Page>
  )
}
