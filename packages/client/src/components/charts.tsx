import { Num, useEnter, useGlide, useTweenArray } from './anim.tsx'

export const COLORS = ['#6366f1', '#f59e0b', '#10b981', '#ef4444', '#06b6d4', '#a855f7', '#84cc16', '#ec4899']
const pct = (n: number, total: number) => (total ? Math.round((n / total) * 100) : 0)

interface ChartProps { labels: string[]; counts: number[]; big?: boolean }

function Bar({ pct: p, color, big }: { pct: number; color: string; big?: boolean }) {
  const ref = useGlide<HTMLDivElement>(p)
  return (
    <div className={`overflow-hidden rounded-lg bg-slate-200 dark:bg-slate-800 ${big ? 'h-12' : 'h-5'}`}>
      <div ref={ref} className="h-full rounded-lg" style={{ background: color }} />
    </div>
  )
}

function Stat({ count, total }: { count: number; total: number }) {
  return <span className="tabular-nums"><Num value={pct(count, total)} />% <span className="opacity-60">(<Num value={count} />)</span></span>
}

export function BarChart({ labels, counts, big }: ChartProps) {
  const total = counts.reduce((a, b) => a + b, 0)
  const max = Math.max(1, ...counts)
  return (
    <div ref={useEnter<HTMLDivElement>()} className={`flex w-full flex-col ${big ? 'gap-6 text-4xl' : 'gap-3'}`}>
      {labels.map((l, i) => (
        <div key={i} data-in>
          <div className="mb-1 flex justify-between gap-4">
            <span className="font-medium">{l}</span>
            <Stat count={counts[i]} total={total} />
          </div>
          <Bar pct={(counts[i] / max) * 100} color={COLORS[i % COLORS.length]} big={big} />
        </div>
      ))}
    </div>
  )
}

function PieSlice({ counts: target, big }: { counts: number[]; big?: boolean }) {
  const counts = useTweenArray(target)
  const total = counts.reduce((a, b) => a + b, 0)
  const stops = counts.map((c, i) => {
    const before = counts.slice(0, i).reduce((a, b) => a + b, 0)
    return `${COLORS[i % COLORS.length]} ${(before / (total || 1)) * 100}% ${((before + c) / (total || 1)) * 100}%`
  })
  return (
    <div
      className={`aspect-square shrink-0 rounded-full bg-slate-200 dark:bg-slate-800 ${big ? 'w-[min(40vw,60vh)]' : 'w-48'}`}
      style={total ? { background: `conic-gradient(${stops.join(',')})` } : undefined}
    />
  )
}

export function PieChart({ labels, counts, big }: ChartProps) {
  const total = counts.reduce((a, b) => a + b, 0)
  return (
    <div ref={useEnter<HTMLDivElement>()} className={`flex w-full items-center justify-center ${big ? 'gap-16 text-4xl' : 'flex-col gap-4'}`}>
      <div data-in><PieSlice counts={counts} big={big} /></div>
      <ul data-in className={big ? 'space-y-4' : 'space-y-1'}>
        {labels.map((l, i) => (
          <li key={i} className="flex items-center gap-3">
            <span className="size-4 shrink-0 rounded-sm" style={{ background: COLORS[i % COLORS.length], width: big ? '1.5rem' : undefined, height: big ? '1.5rem' : undefined }} />
            <span className="font-medium">{l}</span>
            <Stat count={counts[i]} total={total} />
          </li>
        ))}
      </ul>
    </div>
  )
}
