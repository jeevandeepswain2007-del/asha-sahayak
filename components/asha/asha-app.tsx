'use client'

import { useCallback, useMemo, useRef, useState } from 'react'
import { useEvonExtractor } from '@/hooks/use-evon-extractor'
import { useTimbreTTS, type SpeechSegment } from '@/hooks/use-timbre-tts'
import { detectDangerSigns } from '@/lib/asha/danger-signs'
import { formatVisitDate, mergeFields, parseTranscript } from '@/lib/asha/parser'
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
  const [autoSaveAfterSpeaking, setAutoSaveAfterSpeaking] = useState(false)
  const [highlightId, setHighlightId] = useState<string | null>(null)
  const captureRef = useRef<HTMLElement>(null)

  const { extract, extracting } = useEvonExtractor(language)
  const tts = useTimbreTTS<FieldKey>(language)

  const dangerSigns = useMemo(
    () => detectDangerSigns([...transcripts, fields.vitals].join(' . ')),
    [transcripts, fields.vitals],
  )

  const saveRecord = useCallback(
    (recordFields: VisitFields, transcript: string) => {
      if (!recordFields.name.trim() && !recordFields.beneficiaryId.trim()) return false
      tts.stop()
      const id = typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `visit-${Date.now()}-${Math.random().toString(36).slice(2)}`
      const recordedAt = Date.now()
      const dangerSignsForRecord = detectDangerSigns(`${transcript} . ${recordFields.vitals}`)
      visitStore.add({
        ...recordFields,
        name: recordFields.name.trim(),
        beneficiaryId: recordFields.beneficiaryId.trim(),
        id,
        createdAt: recordedAt,
        status: dangerSignsForRecord.length ? 'urgent' : 'verified',
        dangerSigns: dangerSignsForRecord,
        transcript,
        language,
      })
      setHighlightId(id)
      setSaveMessage(`Saved ${recordFields.name.trim() || recordFields.beneficiaryId.trim()} to Today's Visits`)
      setFields(EMPTY_FIELDS)
      setTranscripts([])
      setLastTranscript(null)
      setChangedKeys([])
      return true
    },
    [language, tts],
  )

  const handleTranscript = useCallback(
    async (text: string, meta: TranscriptMeta) => {
      setLastTranscript({ text, meta })
      setSaveMessage(null)
      tts.stop()
      const result = await extract(text)
      const localFields = parseTranscript(text)
      const parsedFields = mergeFields({ ...EMPTY_FIELDS, ...localFields }, result?.fields ?? {}).fields
      const correcting = correctionMode || Boolean(result?.isCorrection)
      const startsNewVisit =
        !correcting && Boolean(parsedFields.name) && parsedFields.name?.toLowerCase() !== fields.name.toLowerCase()
      const base = startsNewVisit ? EMPTY_FIELDS : fields
      const { fields: merged, changed } = mergeFields(base, parsedFields)
      const transcript = startsNewVisit ? text : [...transcripts, text].join(' | ')
      setFields(merged)
      setTranscripts((prev) => (startsNewVisit ? [text] : [...prev, text]))
      setChangedKeys(changed)
      setFlashToken((t) => t + 1)
      setCorrectionMode(false)
      if (autoSaveAfterSpeaking && meta.source === 'mic') saveRecord(merged, transcript)
    },
    [autoSaveAfterSpeaking, correctionMode, extract, fields, saveRecord, transcripts, tts],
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
    saveRecord(fields, transcripts.join(' | '))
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
            autoSaveAfterSpeaking={autoSaveAfterSpeaking}
            onAutoSaveAfterSpeakingChange={setAutoSaveAfterSpeaking}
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
