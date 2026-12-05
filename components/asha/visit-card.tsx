import { CalendarDays, CircleCheck, HeartPulse, Pill, TriangleAlert } from 'lucide-react'
import { cn } from '@/lib/utils'
import { formatVisitDate } from '@/lib/asha/parser'
import type { VisitRecord } from '@/lib/asha/types'

export function VisitCard({ visit, highlighted }: { visit: VisitRecord; highlighted: boolean }) {
  const urgent = visit.status === 'urgent'
  const time = new Date(visit.createdAt).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })

  return (
    <article
      className={cn(
        'flex flex-col gap-3 rounded-xl border-l-4 border bg-card p-4 transition-shadow',
        urgent ? 'border-l-destructive' : 'border-l-success',
        highlighted && 'asha-flash ring-2 ring-primary/40',
      )}
    >
      <header className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h3 className="truncate text-base font-bold">{visit.name || 'Unnamed beneficiary'}</h3>
          <p className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
            <span className="font-mono">ID {visit.beneficiaryId || '—'}</span>
            {visit.visitType && <span>· {visit.visitType}</span>}
            <span>· {time}</span>
          </p>
        </div>
        <span
          className={cn(
            'inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold',
            urgent ? 'bg-destructive text-destructive-foreground' : 'bg-success text-success-foreground',
          )}
        >
          {urgent ? <TriangleAlert className="size-3.5" aria-hidden="true" /> : <CircleCheck className="size-3.5" aria-hidden="true" />}
          {urgent ? 'PHC Referral' : 'Verified'}
        </span>
      </header>

      <dl className="flex flex-col gap-1.5 text-sm">
        {visit.vitals && (
          <div className="flex gap-2">
            <dt className="shrink-0 pt-0.5">
              <HeartPulse className="size-4 text-muted-foreground" aria-hidden="true" />
              <span className="sr-only">Vitals</span>
            </dt>
            <dd className="leading-relaxed">{visit.vitals}</dd>
          </div>
        )}
        {visit.medicines && (
          <div className="flex gap-2">
            <dt className="shrink-0 pt-0.5">
              <Pill className="size-4 text-muted-foreground" aria-hidden="true" />
              <span className="sr-only">Medicines</span>
            </dt>
            <dd className="leading-relaxed">{visit.medicines}</dd>
          </div>
        )}
        {visit.nextVisit && (
          <div className="flex gap-2">
            <dt className="shrink-0 pt-0.5">
              <CalendarDays className="size-4 text-muted-foreground" aria-hidden="true" />
              <span className="sr-only">Next visit</span>
            </dt>
            <dd className="leading-relaxed">Next visit {formatVisitDate(visit.nextVisit)}</dd>
          </div>
        )}
      </dl>

      {urgent && visit.dangerSigns.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label="Danger signs">
          {visit.dangerSigns.map((sign) => (
            <li key={sign} className="rounded-full border border-destructive/40 px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-destructive">
              {sign}
            </li>
          ))}
        </ul>
      )}
    </article>
  )
}
