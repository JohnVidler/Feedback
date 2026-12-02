import { useState } from 'react'
import { Button, GhostButton, inputCls, Page } from '../components/ui.tsx'
import { navigate } from '../router.ts'

export function Landing() {
  const [code, setCode] = useState('')
  return (
    <Page>
      <h1 className="mt-10 text-center text-6xl font-extrabold tracking-tight">Feedback</h1>
      <p className="text-center text-lg text-slate-500">
        Live voting and feedback for the room. Ask a question, and everyone answers from their own device (any web browser works), with results appearing on the big screen as they come in.
      </p>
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
      <section className="mt-8 border-t border-slate-200 pt-6 dark:border-slate-800">
        <h2 className="mb-4 text-center text-xl font-bold">How it works</h2>
        <ol className="flex flex-col gap-4">
          {STEPS.map(([title, body], i) => (
            <li key={title} className="flex gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-600 font-bold text-white">{i + 1}</span>
              <div>
                <div className="font-semibold">{title}</div>
                <div className="text-sm text-slate-500">{body}</div>
              </div>
            </li>
          ))}
        </ol>
        <p className="mt-6 text-center text-sm text-slate-500">
          Polls, word clouds, ideas, Q&amp;A, ratings, rankings, sketches, quick-fire emoji and more. No accounts, no sign-up, and nothing is stored: a room disappears when the session ends.
        </p>
      </section>
    </Page>
  )
}

const STEPS: [string, string][] = [
  ['Presenter creates a room', 'Tap “Create a room” to get a 4-digit code. Show the big screen on the projector and share the code, or the QR code.'],
  ['Audience joins', 'Everyone enters the code here, or scans the QR code, on their own device. No login needed.'],
  ['Pick an activity', 'The presenter starts a poll, word cloud, Q&A or another activity, and can close, reset or hold answers back for a reveal.'],
  ['Watch it live', 'Responses appear on the big screen in real time. Votes are anonymous and each person counts once.'],
]
