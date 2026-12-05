'use client'

import { useCallback, useState } from 'react'
import { evonExtract, type EvonResult } from '@/lib/gnani/client'
import type { Language } from '@/lib/asha/types'

/** Gnani Evon LLM (simulated): converts a free-form visit note into structured fields. */
export function useEvonExtractor(language: Language) {
  const [extracting, setExtracting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const extract = useCallback(
    async (transcript: string): Promise<EvonResult | null> => {
      setExtracting(true)
      setError(null)
      try {
        return await evonExtract(transcript, language)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Extraction failed')
        return null
      } finally {
        setExtracting(false)
      }
    },
    [language],
  )

  return { extract, extracting, error }
}
