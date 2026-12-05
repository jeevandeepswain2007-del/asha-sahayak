'use client'

import { FlaskConical, Stethoscope } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Language } from '@/lib/asha/types'
import { LANGUAGES } from '@/lib/asha/types'

interface AppHeaderProps {
  language: Language
  onLanguageChange: (language: Language) => void
}

export function AppHeader({ language, onLanguageChange }: AppHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/85">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Stethoscope className="size-5" aria-hidden="true" />
            </span>
            <div className="flex flex-col">
              <h1 className="text-lg font-bold leading-tight tracking-tight">Asha Sahayak</h1>
              <p className="text-xs text-muted-foreground">Voice field register</p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-primary/50 bg-secondary px-2.5 py-1 text-xs font-semibold text-secondary-foreground sm:hidden">
            <FlaskConical className="size-3.5" aria-hidden="true" />
            Synthetic Data
          </span>
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden items-center gap-1.5 rounded-full border border-dashed border-primary/50 bg-secondary px-3 py-1.5 text-xs font-semibold text-secondary-foreground sm:inline-flex">
            <FlaskConical className="size-3.5" aria-hidden="true" />
            Synthetic Test Data Mode
          </span>
          <div
            role="radiogroup"
            aria-label="Voice language"
            className="flex w-full rounded-full border bg-muted p-1 sm:w-auto"
          >
            {LANGUAGES.map((lang) => {
              const selected = lang.code === language
              return (
                <button
                  key={lang.code}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => onLanguageChange(lang.code)}
                  className={cn(
                    'flex min-h-10 flex-1 items-center justify-center gap-1 rounded-full px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 sm:flex-none',
                    selected ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  <span>{lang.short}</span>
                  <span className="sr-only sm:not-sr-only sm:text-xs sm:opacity-80">
                    {lang.code === 'en' ? 'Code-Mix' : lang.label}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </header>
  )
}
