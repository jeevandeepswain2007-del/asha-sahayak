'use client'

import { Baby, CalendarDays, CircleCheck, Eraser, HeartPulse, IdCard, PencilLine, Pill, Save, Square, Syringe, User, Volume2 } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { FieldKey, VisitFields, VisitType } from '@/lib/asha/types'
import { FIELD_LABELS } from '@/lib/asha/types'

const VISIT_TYPES: { value: Exclude<VisitType, ''>; icon: LucideIcon }[] = [
  { value: 'ANC', icon: HeartPulse },
  { value: 'Newborn', icon: Baby },
  { value: 'Immunization', icon: Syringe },
]

const FIELD_ICONS: Record<FieldKey, LucideIcon> = {
  name: User,
  beneficiaryId: IdCard,
  visitType: HeartPulse,
  vitals: HeartPulse,
  medicines: Pill,
  nextVisit: CalendarDays,
}

interface VisitFormProps {
  fields: VisitFields
  onFieldChange: (key: FieldKey, value: string) => void
  changedKeys: FieldKey[]
  flashToken: number
  activeKey: FieldKey | null
  progress: number
  speaking: boolean
  onReadAloud: () => void
  onStopReading: () => void
  onFixByVoice: () => void
  onSave: () => void
  onClear: () => void
  hasDanger: boolean
  saveMessage: string | null
  autoSaveAfterSpeaking: boolean
  onAutoSaveAfterSpeakingChange: (enabled: boolean) => void
}

function FieldShell({
  fieldKey,
  active,
  flash,
  flashToken,
  children,
}: {
  fieldKey: FieldKey
  active: boolean
  flash: boolean
  flashToken: number
  children: React.ReactNode
}) {
  const Icon = FIELD_ICONS[fieldKey]
  return (
    <div
      key={flash ? `${fieldKey}-${flashToken}` : fieldKey}
      className={cn(
        'flex flex-col gap-1.5 rounded-xl border p-3 transition-all',
        flash && 'asha-flash',
        active ? 'border-primary bg-secondary ring-2 ring-primary/40' : 'border-border',
      )}
    >
      <label htmlFor={`field-${fieldKey}`} className="flex items-center justify-between gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <Icon className="size-3.5" aria-hidden="true" />
          {FIELD_LABELS[fieldKey]}
        </span>
        {active && (
          <span className="flex items-center gap-1 text-primary">
            <Volume2 className="size-3.5" aria-hidden="true" />
            Reading
          </span>
        )}
      </label>
      {children}
    </div>
  )
}

const inputClass =
  'min-h-12 w-full rounded-lg border border-input bg-card px-3 text-base placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring'

export function VisitForm({
  fields,
  onFieldChange,
  changedKeys,
  flashToken,
  activeKey,
  progress,
  speaking,
  onReadAloud,
  onStopReading,
  onFixByVoice,
  onSave,
  onClear,
  hasDanger,
  saveMessage,
  autoSaveAfterSpeaking,
  onAutoSaveAfterSpeakingChange,
}: VisitFormProps) {
  const isEmpty = Object.values(fields).every((value) => !value)
  const canSave = Boolean(fields.name.trim() || fields.beneficiaryId.trim())
  const shell = (key: FieldKey, children: React.ReactNode) => (
    <FieldShell fieldKey={key} active={activeKey === key} flash={changedKeys.includes(key)} flashToken={flashToken}>
      {children}
    </FieldShell>
  )

  return (
    <section aria-labelledby="form-heading" className={cn('flex flex-col gap-4 rounded-2xl border bg-card p-4 sm:p-6', hasDanger && 'border-destructive')}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h2 id="form-heading" className="text-base font-bold">
            Structured Visit Card
          </h2>
          <p className="text-xs text-muted-foreground">Gnani Evon extraction · editable before saving</p>
        </div>
        {!isEmpty && (
          <button
            type="button"
            onClick={onClear}
            className="flex min-h-10 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <Eraser className="size-4" aria-hidden="true" />
            Clear
          </button>
        )}
      </div>

      {saveMessage && (
        <p role="status" className="flex items-center gap-2 rounded-xl bg-success px-4 py-3 text-sm font-semibold text-success-foreground">
          <CircleCheck className="size-4 shrink-0" aria-hidden="true" />
          {saveMessage}
        </p>
      )}

      {isEmpty && !saveMessage && (
        <p className="rounded-xl bg-muted px-4 py-3 text-sm leading-relaxed text-muted-foreground">
          Speak, type, or tap a preset. Fields fill in automatically — check them, then save.
        </p>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {shell(
          'name',
          <input id="field-name" value={fields.name} onChange={(e) => onFieldChange('name', e.target.value)} placeholder="e.g. Sunita" className={inputClass} autoComplete="off" />,
        )}
        {shell(
          'beneficiaryId',
          <input
            id="field-beneficiaryId"
            value={fields.beneficiaryId}
            onChange={(e) => onFieldChange('beneficiaryId', e.target.value)}
            placeholder="e.g. 402"
            className={cn(inputClass, 'font-mono')}
            autoComplete="off"
            inputMode="text"
          />,
        )}
        <div className="sm:col-span-2">
          {shell(
            'visitType',
            <div id="field-visitType" role="radiogroup" aria-label="Visit type" className="grid grid-cols-3 gap-2">
              {VISIT_TYPES.map(({ value, icon: Icon }) => {
                const selected = fields.visitType === value
                return (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => onFieldChange('visitType', selected ? '' : value)}
                    className={cn(
                      'flex min-h-12 items-center justify-center gap-1.5 rounded-lg border px-2 text-sm font-semibold transition-colors',
                      selected ? 'border-primary bg-primary text-primary-foreground' : 'border-input hover:border-primary',
                    )}
                  >
                    <Icon className="size-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{value}</span>
                  </button>
                )
              })}
            </div>,
          )}
        </div>
        <div className="sm:col-span-2">
          {shell(
            'vitals',
            <input id="field-vitals" value={fields.vitals} onChange={(e) => onFieldChange('vitals', e.target.value)} placeholder="e.g. Weight 54 kg • BP 110/70" className={inputClass} autoComplete="off" />,
          )}
        </div>
        {shell(
          'medicines',
          <input id="field-medicines" value={fields.medicines} onChange={(e) => onFieldChange('medicines', e.target.value)} placeholder="e.g. TT injection, IFA tablets" className={inputClass} autoComplete="off" />,
        )}
        {shell(
          'nextVisit',
          <input id="field-nextVisit" type="date" value={fields.nextVisit} onChange={(e) => onFieldChange('nextVisit', e.target.value)} className={inputClass} />,
        )}
      </div>

      <label className="flex min-h-12 items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm">
        <span className="font-medium">Auto-save after speaking</span>
        <input
          type="checkbox"
          role="switch"
          checked={autoSaveAfterSpeaking}
          onChange={(event) => onAutoSaveAfterSpeakingChange(event.target.checked)}
          className="size-5 accent-primary"
          aria-label="Auto-save after speaking"
        />
      </label>

      <div className="flex flex-col gap-2 rounded-xl bg-muted p-3">
        <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <Volume2 className="size-3.5" aria-hidden="true" />
            Gnani Timbre read-back
          </span>
          <span className="font-mono">{speaking ? (activeKey ? FIELD_LABELS[activeKey] : 'Done') : 'Idle'}</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-input" role="progressbar" aria-label="Read-back progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}>
          <div className="h-full rounded-full bg-primary transition-[width] duration-500" style={{ width: `${speaking ? Math.max(progress * 100, 6) : 0}%` }} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={speaking ? onStopReading : onReadAloud}
          disabled={isEmpty}
          className="flex min-h-12 items-center justify-center gap-2 rounded-xl border-2 border-primary px-3 text-sm font-bold text-primary transition-colors hover:bg-secondary disabled:opacity-40"
        >
          {speaking ? <Square className="size-4 fill-current" aria-hidden="true" /> : <Volume2 className="size-4" aria-hidden="true" />}
          {speaking ? 'Stop Reading' : 'Read Aloud (TTS)'}
        </button>
        <button
          type="button"
          onClick={onFixByVoice}
          disabled={isEmpty}
          className="flex min-h-12 items-center justify-center gap-2 rounded-xl border-2 border-input px-3 text-sm font-bold transition-colors hover:border-foreground disabled:opacity-40"
        >
          <PencilLine className="size-4" aria-hidden="true" />
          Fix by Voice
        </button>
        <button
          type="button"
          onClick={onSave}
          disabled={!canSave}
          className={cn(
            'col-span-2 flex min-h-14 items-center justify-center gap-2 rounded-xl px-4 text-base font-bold transition-opacity hover:opacity-90 disabled:opacity-40',
            hasDanger ? 'bg-destructive text-destructive-foreground' : 'bg-primary text-primary-foreground',
          )}
        >
          <Save className="size-5" aria-hidden="true" />
          {hasDanger ? 'Save & Flag PHC Referral' : 'Save Record'}
        </button>
      </div>
    </section>
  )
}
