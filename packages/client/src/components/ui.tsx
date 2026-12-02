import type { ButtonHTMLAttributes, ReactNode } from 'react'

export const Button = ({ className = '', ...p }: ButtonHTMLAttributes<HTMLButtonElement>) => (
  <button
    {...p}
    className={`rounded-xl bg-indigo-600 px-5 py-3 text-lg font-semibold text-white shadow-sm transition active:scale-[.98] enabled:hover:bg-indigo-500 disabled:opacity-40 ${className}`}
  />
)

export const GhostButton = ({ className = '', ...p }: ButtonHTMLAttributes<HTMLButtonElement>) => (
  <button
    {...p}
    className={`rounded-xl border border-slate-300 px-4 py-2 font-medium transition active:scale-[.98] hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800 ${className}`}
  />
)

export const inputCls =
  'w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-lg dark:border-slate-700 dark:bg-slate-900'

export const Page = ({ children }: { children: ReactNode }) => (
  <main className="mx-auto flex min-h-dvh w-full max-w-xl flex-col gap-5 p-4 sm:p-6">{children}</main>
)

export const Notice = ({ children }: { children: ReactNode }) => (
  <Page><p className="m-auto text-center text-xl text-slate-500">{children}</p></Page>
)

/** Accessible toggle switch (role=switch) with an inline label. */
export const Switch = ({ checked, onChange, label, color = 'bg-indigo-600', className = '' }: {
  checked: boolean
  onChange: (v: boolean) => void
  label: ReactNode
  color?: string
  className?: string
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    onClick={() => onChange(!checked)}
    className={`inline-flex items-center gap-2 py-1 text-sm font-medium ${className}`}
  >
    <span className={`relative h-6 w-12 shrink-0 rounded-md border border-black/10 transition-colors dark:border-white/10 ${checked ? color : 'bg-slate-300 dark:bg-slate-700'}`}>
      <span className={`absolute inset-y-0.5 left-0.5 w-5 rounded-sm bg-white shadow transition-transform ${checked ? 'translate-x-6' : ''}`} />
    </span>
    <span>{label}</span>
  </button>
)

/** Sticky-note palette shared by every post-it style rendering (pair with the `font-note` class). */
export const NOTE_COLOURS = ['bg-yellow-200', 'bg-pink-200', 'bg-sky-200', 'bg-lime-200', 'bg-orange-200', 'bg-violet-200']
