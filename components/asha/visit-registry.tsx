'use client'

import { useMemo, useState } from 'react'
import { Search, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useVisits } from '@/lib/asha/visit-store'
import type { VisitStatus } from '@/lib/asha/types'
import { VisitCard } from './visit-card'

type Filter = 'all' | VisitStatus

export function VisitRegistry({ highlightId }: { highlightId: string | null }) {
  const visits = useVisits()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')

  const counts = useMemo(() => {
    const list = visits ?? []
    return {
      all: list.length,
      urgent: list.filter((v) => v.status === 'urgent').length,
      verified: list.filter((v) => v.status === 'verified').length,
    }
  }, [visits])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return (visits ?? []).filter((visit) => {
      if (filter !== 'all' && visit.status !== filter) return false
      if (!q) return true
      return visit.name.toLowerCase().includes(q) || visit.beneficiaryId.toLowerCase().includes(q)
    })
  }, [visits, query, filter])

  const filters: { value: Filter; label: string }[] = [
    { value: 'all', label: 'All' },
    { value: 'urgent', label: 'Urgent' },
    { value: 'verified', label: 'Verified' },
  ]

  return (
    <section aria-labelledby="registry-heading" className="flex flex-col gap-4 rounded-2xl border bg-card p-4 sm:p-6">
      <div className="flex flex-col gap-0.5">
        <h2 id="registry-heading" className="text-base font-bold">
          {"Today's Visits & Follow-Up Queue"}
        </h2>
        <p className="text-xs text-muted-foreground">Saved on this device · survives page refresh</p>
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <label htmlFor="registry-search" className="sr-only">
          Search by patient name or ID
        </label>
        <input
          id="registry-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search name or ID…"
          className="min-h-12 w-full rounded-xl border border-input bg-card pr-12 pl-11 text-base placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring [&::-webkit-search-cancel-button]:hidden"
          autoComplete="off"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            className="absolute top-1/2 right-1.5 flex size-10 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted"
            aria-label="Clear search"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        )}
      </div>

      <div role="radiogroup" aria-label="Filter by status" className="flex gap-2">
        {filters.map(({ value, label }) => {
          const selected = filter === value
          return (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => setFilter(value)}
              className={cn(
                'flex min-h-10 items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold transition-colors',
                selected
                  ? value === 'urgent'
                    ? 'border-destructive bg-destructive text-destructive-foreground'
                    : value === 'verified'
                      ? 'border-success bg-success text-success-foreground'
                      : 'border-foreground bg-foreground text-background'
                  : 'hover:border-foreground',
              )}
            >
              {label}
              <span className="font-mono text-xs opacity-80">{counts[value]}</span>
            </button>
          )
        })}
      </div>

      <div aria-live="polite" className="flex flex-col gap-3">
        {visits === null ? (
          <p className="text-sm text-muted-foreground">Loading register…</p>
        ) : filtered.length === 0 ? (
          <p className="rounded-xl bg-muted px-4 py-6 text-center text-sm text-muted-foreground">
            {query ? `No visits match “${query}”.` : 'No visits recorded yet.'}
          </p>
        ) : (
          filtered.map((visit) => <VisitCard key={visit.id} visit={visit} highlighted={visit.id === highlightId} />)
        )}
      </div>
    </section>
  )
}
