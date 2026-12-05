'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { Language } from '@/lib/asha/types'
import { LANGUAGES } from '@/lib/asha/types'

export interface SpeechSegment<K extends string = string> {
  key: K
  text: string
}

function speakSegment(text: string, bcp47: string, isCancelled: () => boolean) {
  return new Promise<void>((resolve) => {
    const words = text.split(/\s+/).length
    const minMs = words * 320 + 500
    const startedAt = Date.now()
    const synth = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null
    let settled = false
    const finish = () => {
      if (settled) return
      settled = true
      clearTimeout(ceiling)
      const remaining = isCancelled() ? 0 : Math.max(0, minMs - (Date.now() - startedAt))
      setTimeout(resolve, remaining)
    }
    const ceiling = setTimeout(finish, synth ? words * 700 + 2500 : minMs)
    if (synth) {
      const utterance = new SpeechSynthesisUtterance(text)
      utterance.lang = bcp47
      utterance.rate = 0.95
      utterance.onend = finish
      utterance.onerror = finish
      synth.speak(utterance)
    }
  })
}

/** Gnani Timbre TTS (simulated): reads each segment aloud and exposes the active segment for highlighting. */
export function useTimbreTTS<K extends string>(language: Language) {
  const [activeKey, setActiveKey] = useState<K | null>(null)
  const [progress, setProgress] = useState(0)
  const [speaking, setSpeaking] = useState(false)
  const runRef = useRef(0)

  const stop = useCallback(() => {
    runRef.current++
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel()
    setActiveKey(null)
    setSpeaking(false)
    setProgress(0)
  }, [])

  useEffect(() => stop, [stop])

  const speak = useCallback(
    async (segments: SpeechSegment<K>[]) => {
      stop()
      const run = runRef.current
      const bcp47 = LANGUAGES.find((l) => l.code === language)?.bcp47 ?? 'en-IN'
      setSpeaking(true)
      for (let i = 0; i < segments.length; i++) {
        if (runRef.current !== run) return
        setActiveKey(segments[i].key)
        setProgress(i / segments.length)
        await speakSegment(segments[i].text, bcp47, () => runRef.current !== run)
      }
      if (runRef.current !== run) return
      setProgress(1)
      setActiveKey(null)
      setSpeaking(false)
    },
    [language, stop],
  )

  return { speak, stop, activeKey, progress, speaking }
}
