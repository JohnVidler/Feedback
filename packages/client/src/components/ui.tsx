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
