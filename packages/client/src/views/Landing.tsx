import { useState } from 'react'
import { Button, GhostButton, inputCls, Page } from '../components/ui.tsx'
import { navigate } from '../router.ts'

export function Landing() {
  const [code, setCode] = useState('')
  return (
    <Page>
      <h1 className="mt-10 text-center text-6xl font-extrabold tracking-tight">Feedback</h1>
      <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); if (code.length === 4) navigate(`/r/${code}`) }}>
        <label className="text-center text-slate-500" htmlFor="code">Enter the 4-digit room code</label>
        <input
          id="code" className={`${inputCls} text-center text-4xl tracking-[.5em]`} inputMode="numeric" pattern="[0-9]*" maxLength={4} autoFocus autoComplete="off"
          value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 4))} placeholder="••••"
        />
        <Button disabled={code.length !== 4}>Join</Button>
      </form>
      <div className="mt-8 border-t border-slate-200 pt-6 text-center dark:border-slate-800">
        <p className="mb-3 text-slate-500">Presenting?</p>
        <GhostButton className="px-6 py-3 text-lg font-semibold" onClick={() => navigate('/new')}>Create a room</GhostButton>
      </div>
    </Page>
  )
}
