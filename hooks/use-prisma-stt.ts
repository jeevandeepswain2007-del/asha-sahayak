'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { Language, TranscriptMeta } from '@/lib/asha/types'
import { LANGUAGES } from '@/lib/asha/types'

export type SttStatus = 'idle' | 'listening' | 'processing'

const NOISE_TOKENS = ['[horn]', '[traffic]', '[crowd]', '[bike]', '[dog bark]']
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

interface SpeechRecognitionLike {
  lang: string
  continuous: boolean
  interimResults: boolean
  start: () => void
  stop: () => void
  abort: () => void
  onresult: ((event: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string; confidence: number } }> }) => void) | null
  onerror: ((event: { error: string }) => void) | null
  onend: (() => void) | null
}

function getRecognizer(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === 'undefined') return null
  const w = window as unknown as Record<string, unknown>
  return (w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null) as (new () => SpeechRecognitionLike) | null
}

interface Options {
  language: Language
  noise: boolean
  onFinal: (transcript: string, meta: TranscriptMeta) => void
}

/** Gnani Prisma STT (simulated): live browser recogniser for the mic, scripted stream for presets. */
export function usePrismaSTT({ language, noise, onFinal }: Options) {
  const [status, setStatus] = useState<SttStatus>('idle')
  const [interim, setInterim] = useState('')
  const [error, setError] = useState<string | null>(null)
  const recognizerRef = useRef<SpeechRecognitionLike | null>(null)
  const runRef = useRef(0)
  const onFinalRef = useRef(onFinal)

  useEffect(() => {
    onFinalRef.current = onFinal
  }, [onFinal])

  useEffect(() => () => recognizerRef.current?.abort(), [])

  const simulate = useCallback(
    async (text: string, source: TranscriptMeta['source'] = 'preset') => {
      recognizerRef.current?.abort()
      const run = ++runRef.current
      setError(null)
      setStatus('listening')
      const words = text.split(/\s+/)
      let shown: string[] = []
      let noiseRemoved = 0
      for (let i = 0; i < words.length; i++) {
        if (runRef.current !== run) return
        if (noise && i % 4 === 2) {
          shown = [...shown, NOISE_TOKENS[(i / 4) % NOISE_TOKENS.length | 0]]
          noiseRemoved++
        }
        shown = [...shown, words[i]]
        setInterim(shown.join(' '))
        await wait(noise ? 95 : 70)
      }
      if (runRef.current !== run) return
      setStatus('processing')
      await wait(noise ? 520 : 280)
      if (runRef.current !== run) return
      setInterim('')
      setStatus('idle')
      onFinalRef.current(text, {
        source,
        confidence: noise ? 0.91 : 0.97,
        noiseSegmentsRemoved: noiseRemoved,
      })
    },
    [noise],
  )

  const start = useCallback(() => {
    const Recognizer = getRecognizer()
    setError(null)
    if (!Recognizer) {
      setError('Live mic recognition is not supported in this browser. Type a note or use a quick-test preset.')
      return
    }
    runRef.current++
    const recognizer = new Recognizer()
    recognizer.lang = LANGUAGES.find((l) => l.code === language)?.bcp47 ?? 'en-IN'
    recognizer.continuous = true
    recognizer.interimResults = true
    let finalText = ''
    let confidenceSum = 0
    let finalCount = 0
    recognizer.onresult = (event) => {
      let pending = ''
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i]
        if (result.isFinal) {
          finalText += `${result[0].transcript} `
          confidenceSum += result[0].confidence || 0.9
          finalCount++
        } else {
          pending += result[0].transcript
        }
      }
      setInterim(`${finalText}${pending}`.trim())
    }
    recognizer.onerror = (event) => {
      setError(
        event.error === 'not-allowed' || event.error === 'service-not-allowed'
          ? 'Microphone permission was blocked. You can continue with the typed transcript box or a quick-test preset.'
          : `Speech capture stopped (${event.error}). Continue with the typed transcript box or try again.`,
      )
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        recognizerRef.current = null
        setStatus('idle')
        setInterim('')
      }
    }
    recognizer.onend = () => {
      recognizerRef.current = null
      setInterim('')
      setStatus('idle')
      const transcript = finalText.trim()
      if (transcript) {
        onFinalRef.current(transcript, {
          source: 'mic',
          confidence: finalCount ? confidenceSum / finalCount : 0.9,
          noiseSegmentsRemoved: noise ? 2 : 0,
        })
      }
    }
    recognizerRef.current = recognizer
    try {
      recognizer.start()
      setStatus('listening')
    } catch {
      setError('Could not start the microphone. Type a note or use a preset.')
    }
  }, [language, noise])

  const stop = useCallback(() => {
    if (recognizerRef.current) {
      setStatus('processing')
      recognizerRef.current.stop()
    }
  }, [])

  return { status, interim, error, start, stop, simulate }
}
