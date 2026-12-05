import { Phone, TriangleAlert } from 'lucide-react'

export function DangerBanner({ signs, name }: { signs: string[]; name: string }) {
  if (!signs.length) return null
  return (
    <div role="alert" aria-live="assertive" className="bg-destructive text-destructive-foreground">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="relative mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-full bg-destructive-foreground/15">
            <span className="asha-ring absolute inset-0 rounded-full bg-destructive-foreground/30" aria-hidden="true" />
            <TriangleAlert className="relative size-5" aria-hidden="true" />
          </span>
          <div className="flex flex-col gap-1.5">
            <p className="text-base font-extrabold uppercase leading-snug tracking-wide text-balance">
              Urgent PHC Referral Required
            </p>
            <p className="text-sm leading-relaxed text-pretty">
              Refer {name ? <strong>{name}</strong> : 'patient'} to Primary Health Centre immediately.
            </p>
            <ul className="flex flex-wrap gap-1.5" aria-label="Detected NHM danger signs">
              {signs.map((sign) => (
                <li
                  key={sign}
                  className="rounded-full bg-destructive-foreground px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide text-destructive"
                >
                  {sign}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <a
          href="tel:108"
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-destructive-foreground px-5 text-sm font-bold text-destructive transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-destructive-foreground"
        >
          <Phone className="size-4" aria-hidden="true" />
          Call 108 Ambulance
        </a>
      </div>
    </div>
  )
}
