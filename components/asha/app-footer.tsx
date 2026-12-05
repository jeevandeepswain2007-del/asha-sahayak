'use client'

import { useState } from 'react'
import { RotateCcw, ShieldCheck } from 'lucide-react'
import { visitStore } from '@/lib/asha/visit-store'

export function AppFooter() {
  const [restored, setRestored] = useState(false)

  return (
    <footer className="border-t bg-card">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-start gap-2 text-sm leading-relaxed text-muted-foreground">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
          <span>
            Follows NHM ASHA Guidelines • Zero-Diagnosis Policy (Does not generate medical prescriptions or treatment
            advice)
          </span>
        </p>
        <button
          type="button"
          onClick={() => {
            visitStore.reset()
            setRestored(true)
            setTimeout(() => setRestored(false), 2000)
          }}
          className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 self-start rounded-lg border px-3 text-xs font-semibold text-muted-foreground hover:border-foreground hover:text-foreground sm:self-auto"
        >
          <RotateCcw className="size-3.5" aria-hidden="true" />
          {restored ? 'Demo data restored' : 'Reset Demo Data'}
        </button>
      </div>
    </footer>
  )
}
