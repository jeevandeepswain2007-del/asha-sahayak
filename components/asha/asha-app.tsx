'use client'

import { useCallback, useMemo, useRef, useState } from 'react'
import { useEvonExtractor } from '@/hooks/use-evon-extractor'
import { useTimbreTTS, type SpeechSegment } from '@/hooks/use-timbre-tts'
import { detectDangerSigns } from '@/lib/asha/danger-signs'
import { formatVisitDate, mergeFields } from '@/lib/asha/parser'
import type { FieldKey, Language, TranscriptMeta, VisitFields } from '@/lib/asha/types'
import { EMPTY_FIELDS, FIELD_LABELS, FIELD_ORDER } from '@/lib/asha/types'
import { visitStore } from '@/lib/asha/visit-store'
import { AppFooter } from './app-footer'
import { AppHeader } from './app-header'
import { DangerBanner } from './danger-banner'
import { VisitForm } from './visit-form'
import { VisitRegistry } from './visit-registry'
import { VoiceCapture } from './voice-capture'

export function AshaApp() {
  const [language, setLanguage] = useState<Language>('en')
  const [noise, setNoise] = useState(false)
  const [fields, setFields] = useState<VisitFields>(EMPTY_FIELDS)
  const [transcripts, setTranscripts] = useState<string[]>([])
  const [lastTranscript, setLastTranscript] = useState<{ text: string; meta: TranscriptMeta } | null>(null)
  const [correctionMode, setCorrectionMode] = useState(false)
  const [changedKeys, setChangedKeys] = useState<FieldKey[]>([])
  const [flashToken, setFlashToken] = useState(0)
  const [saveMessage, setSaveMessage] = useState<string | null>(null)
  const [highlightId, setHighlightId] = useState<string | null>(null)
  const captureRef = useRef<HTMLElement>(null)

  const { extract, extracting } = useEvonExtractor(language)
  const tts = useTimbreTTS<FieldKey>(language)

  const dangerSigns = useMemo(
    () => detectDangerSigns([...transcripts, fields.vitals].join(' . ')),
    [transcripts, fields.vitals],
  )

  const handleTranscript = useCallback(
    async (text: string, meta: TranscriptMeta) => {
      setLastTranscript({ text, meta })
      setSaveMessage(null)
      tts.stop()
      const result = await extract(text)
      if (!result) return
      const correcting = correctionMode || result.isCorrection
      const startsNewVisit =
        !correcting && Boolean(result.fields.name) && result.fields.name?.toLowerCase() !== fields.name.toLowerCase()
      const base = startsNewVisit ? EMPTY_FIELDS : fields
      const { fields: merged, changed } = mergeFields(base, result.fields)
      setFields(merged)
      setTranscripts((prev) => (startsNewVisit ? [text] : [...prev, text]))
      setChangedKeys(changed)
      setFlashToken((t) => t + 1)
      setCorrectionMode(false)
    },
    [correctionMode, extract, fields, tts],
  )

  const handleFieldChange = (key: FieldKey, value: string) => {
    setFields((prev) => ({ ...prev, [key]: value }))
    setSaveMessage(null)
  }

  const readAloud = () => {
    const segments: SpeechSegment<FieldKey>[] = FIELD_ORDER.filter((key) => fields[key]).map((key) => ({
      key,
      text: `${FIELD_LABELS[key]}: ${key === 'nextVisit' ? formatVisitDate(fields[key]) : fields[key]}.`,
    }))
    if (dangerSigns.length) {
      segments.push({ key: 'vitals', text: 'Warning. Danger sign detected. Refer to Primary Health Centre immediately.' })
    }
    tts.speak(segments)
  }

  const fixByVoice = () => {
    tts.stop()
    setCorrectionMode(true)
    captureRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const clearDraft = () => {
    tts.stop()
    setFields(EMPTY_FIELDS)
    setTranscripts([])
    setLastTranscript(null)
    setChangedKeys([])
    setCorrectionMode(false)
  }

  const save = () => {
    if (!fields.name.trim() && !fields.beneficiaryId.trim()) return
    tts.stop()
    const id = `visit-${Date.now()}`
    const urgent = dangerSigns.length > 0
    visitStore.add({
      ...fields,
      name: fields.name.trim(),
      beneficiaryId: fields.beneficiaryId.trim(),
      id,
      createdAt: Date.now(),
      status: urgent ? 'urgent' : 'verified',
      dangerSigns,
      transcript: transcripts.join(' | '),
      language,
    })
    setHighlightId(id)
    setSaveMessage(
      urgent
        ? `${fields.name || 'Record'} saved and flagged for urgent PHC referral.`
        : `${fields.name || 'Record'} saved & verified.`,
    )
    setFields(EMPTY_FIELDS)
    setTranscripts([])
    setLastTranscript(null)
    setChangedKeys([])
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <AppHeader language={language} onLanguageChange={setLanguage} />
      <DangerBanner signs={dangerSigns} name={fields.name} />
      <main className="mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 gap-4 px-4 py-5 lg:grid-cols-12 lg:gap-6 lg:py-8">
        <div className="flex flex-col gap-4 lg:col-span-7">
          <VoiceCapture
            ref={captureRef}
            language={language}
            noise={noise}
            onNoiseChange={setNoise}
            onTranscript={handleTranscript}
            correctionMode={correctionMode}
            onCancelCorrection={() => setCorrectionMode(false)}
            extracting={extracting}
            lastTranscript={lastTranscript}
          />
          <VisitForm
            fields={fields}
            onFieldChange={handleFieldChange}
            changedKeys={changedKeys}
            flashToken={flashToken}
            activeKey={tts.activeKey}
            progress={tts.progress}
            speaking={tts.speaking}
            onReadAloud={readAloud}
            onStopReading={tts.stop}
            onFixByVoice={fixByVoice}
            onSave={save}
            onClear={clearDraft}
            hasDanger={dangerSigns.length > 0}
            saveMessage={saveMessage}
          />
        </div>
        <div className="lg:col-span-5">
          <VisitRegistry highlightId={highlightId} />
        </div>
      </main>
      <AppFooter />
    </div>
  )
}
