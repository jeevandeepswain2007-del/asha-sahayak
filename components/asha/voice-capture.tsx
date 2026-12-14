'use client'

import { forwardRef, useRef, useState } from 'react'
import { AudioLines, LoaderCircle, Mic, PencilLine, Send, Square, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { usePrismaSTT } from '@/hooks/use-prisma-stt'
import type { Language, TranscriptMeta } from '@/lib/asha/types'
import { LANGUAGES } from '@/lib/asha/types'
import { Waveform } from './waveform'

export const VOICE_PRESETS = [
  {
    label: 'Normal ANC',
    text: 'Sunita, ID 402, 7th month ANC checkup done, TT injection given, IFA goli supplied, next visit 15th December.',
  },
  {
    label: 'Voice Correction',
    text: 'No, change next visit date to 20th December and weight is 54 kilo.',
  },
  {
    label: 'Danger Sign',
    text: 'Meera, newborn baby 4 days old has high fever and not feeding properly.',
    danger: true,
  },
]

interface VoiceCaptureProps {
  language: Language
  noise: boolean
  onNoiseChange: (value: boolean) => void
  onTranscript: (transcript: string, meta: TranscriptMeta) => void
  correctionMode: boolean
  onCancelCorrection: () => void
  extracting: boolean
  lastTranscript: { text: string; meta: TranscriptMeta } | null
}

const HOLD_THRESHOLD_MS = 450

export const VoiceCapture = forwardRef<HTMLElement, VoiceCaptureProps>(function VoiceCapture(
  { language, noise, onNoiseChange, onTranscript, correctionMode, onCancelCorrection, extracting, lastTranscript },
  ref,
) {
  const [note, setNote] = useState('')
  const pressStartRef = useRef(0)
  const { status, interim, error, start, stop, simulate } = usePrismaSTT({ language, noise, onFinal: onTranscript })

  const listening = status === 'listening'
  const busy = status !== 'idle' || extracting
  const hint = LANGUAGES.find((l) => l.code === language)?.hint

  const toggle = () => (listening ? stop() : start())

  const submitNote = () => {
    const text = note.trim()
    if (!text || busy) return
    setNote('')
    onTranscript(text, { source: 'typed', confidence: 1, noiseSegmentsRemoved: 0 })
  }

  return (
    <section
      ref={ref}
      aria-labelledby="capture-heading"
      className={cn(
        'flex scroll-mt-28 flex-col gap-5 rounded-2xl border bg-card p-4 sm:p-6',
        correctionMode && 'border-primary ring-2 ring-primary/30',
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h2 id="capture-heading" className="text-base font-bold">
            Voice Capture
          </h2>
          <p className="text-xs text-muted-foreground">Browser speech recognition with typed-note fallback</p>
        </div>
        <label className="flex min-h-12 cursor-pointer items-center gap-2.5 rounded-xl border bg-muted px-3 text-sm font-medium">
          <AudioLines className="size-4 text-muted-foreground" aria-hidden="true" />
          <span>Street Noise</span>
          <input
            type="checkbox"
            role="switch"
            checked={noise}
            onChange={(e) => onNoiseChange(e.target.checked)}
            className="peer sr-only"
          />
          <span
            aria-hidden="true"
            className="relative h-6 w-10 rounded-full bg-input transition-colors peer-checked:bg-primary peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring after:absolute after:top-0.5 after:left-0.5 after:size-5 after:rounded-full after:bg-card after:shadow after:transition-transform peer-checked:after:translate-x-4"
          />
        </label>
      </div>

      {correctionMode && (
        <div className="flex items-center justify-between gap-3 rounded-xl bg-secondary px-4 py-3 text-sm text-secondary-foreground">
          <p className="flex items-center gap-2 leading-relaxed">
            <PencilLine className="size-4 shrink-0" aria-hidden="true" />
            <span>
              <strong>Fix by Voice:</strong> say only the change, e.g. &ldquo;No, weight is 54 kilo&rdquo;.
            </span>
          </p>
          <button
            type="button"
            onClick={onCancelCorrection}
            className="flex size-10 shrink-0 items-center justify-center rounded-lg hover:bg-card"
            aria-label="Cancel fix by voice"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
      )}

      <div className="flex flex-col items-center gap-4 py-2">
        <div className="relative flex items-center justify-center">
          {listening && (
            <>
              <span className="asha-ring absolute inset-0 rounded-full bg-primary/40" aria-hidden="true" />
              <span
                className="asha-ring absolute inset-0 rounded-full bg-primary/30"
                style={{ animationDelay: '0.6s' }}
                aria-hidden="true"
              />
            </>
          )}
          <button
            type="button"
            aria-pressed={listening}
            aria-label={listening ? 'Stop recording' : 'Hold or tap to speak'}
            disabled={status === 'processing' || extracting}
            onPointerDown={(e) => {
              if (e.button !== 0) return
              if (listening) {
                pressStartRef.current = 0
                stop()
                return
              }
              pressStartRef.current = Date.now()
              start()
            }}
            onPointerUp={() => {
              if (pressStartRef.current && Date.now() - pressStartRef.current > HOLD_THRESHOLD_MS) stop()
              pressStartRef.current = 0
            }}
            onClick={(e) => {
              if (e.detail === 0) toggle()
            }}
            className={cn(
              'relative flex size-36 touch-none select-none items-center justify-center rounded-full text-primary-foreground transition-all focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-ring disabled:opacity-70 sm:size-40',
              listening
                ? 'scale-105 bg-primary shadow-[0_0_0_10px_color-mix(in_oklab,var(--primary)_18%,transparent)]'
                : 'bg-primary shadow-[0_12px_40px_-8px_color-mix(in_oklab,var(--primary)_60%,transparent)] hover:scale-[1.03]',
            )}
          >
            {status === 'processing' || extracting ? (
              <LoaderCircle className="size-14 animate-spin" aria-hidden="true" />
            ) : listening ? (
              <Square className="size-12 fill-current" aria-hidden="true" />
            ) : (
              <Mic className="size-14" aria-hidden="true" />
            )}
          </button>
        </div>
        <div className="flex flex-col items-center gap-0.5 text-center">
          <p className="text-base font-semibold">
            {listening ? 'Listening… tap to stop' : extracting ? 'Structuring with Evon…' : 'Hold or Tap to Speak'}
          </p>
          <p className="text-sm text-muted-foreground">{hint}</p>
        </div>
        <Waveform active={listening} noisy={noise} />
      </div>

      <div aria-live="polite" className="min-h-14 rounded-xl border border-dashed bg-muted/60 px-4 py-3">
        {interim ? (
          <p className="text-sm leading-relaxed">
            {interim.split(' ').map((word, i) =>
              word.startsWith('[') ? (
                <span key={i} className="mx-0.5 rounded bg-input px-1 font-mono text-xs text-muted-foreground line-through">
                  {word}
                </span>
              ) : (
                <span key={i}>{word} </span>
              ),
            )}
          </p>
        ) : lastTranscript ? (
          <div className="flex flex-col gap-1">
            <p className="text-sm leading-relaxed">&ldquo;{lastTranscript.text}&rdquo;</p>
            <p className="font-mono text-xs text-muted-foreground">
              {lastTranscript.meta.source} · confidence {Math.round(lastTranscript.meta.confidence * 100)}%
              {lastTranscript.meta.noiseSegmentsRemoved > 0 &&
                ` · ${lastTranscript.meta.noiseSegmentsRemoved} noise segments suppressed`}
            </p>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Live transcript appears here.</p>
        )}
      </div>

      {error && (
        <p role="status" className="rounded-xl bg-muted px-4 py-3 text-sm leading-relaxed text-foreground">
          {error}
        </p>
      )}

      <div className="flex flex-col gap-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Quick-test voice presets</p>
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          {VOICE_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              disabled={busy}
              onClick={() => simulate(preset.text)}
              title={preset.text}
              className={cn(
                'flex min-h-12 items-center gap-2 rounded-full border px-4 text-left text-sm font-semibold transition-colors disabled:opacity-50',
                preset.danger
                  ? 'border-destructive/40 text-destructive hover:bg-destructive/5'
                  : 'hover:border-primary hover:bg-secondary',
              )}
            >
              <Mic className="size-4 shrink-0" aria-hidden="true" />
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <form
        className="flex flex-col gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          submitNote()
        }}
      >
        <label htmlFor="visit-note" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Or type a visit note
        </label>
        <div className="flex gap-2">
          <textarea
            id="visit-note"
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter' || e.shiftKey) return
              if (e.nativeEvent.isComposing || e.keyCode === 229) return
              e.preventDefault()
              submitNote()
            }}
            placeholder="e.g. Priya, ID 511, 5th month ANC, weight 49 kg, IFA given, next visit 18th December"
            className="min-h-12 flex-1 resize-none rounded-xl border border-input bg-card px-4 py-3 text-sm leading-relaxed placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring"
          />
          <button
            type="submit"
            disabled={!note.trim() || busy}
            className="flex min-h-12 w-14 shrink-0 items-center justify-center rounded-xl bg-foreground text-background transition-opacity disabled:opacity-40"
            aria-label="Process note"
          >
            <Send className="size-5" aria-hidden="true" />
          </button>
        </div>
      </form>
    </section>
  )
})
