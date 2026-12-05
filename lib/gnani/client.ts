import { detectDangerSigns } from '@/lib/asha/danger-signs'
import { isCorrectionUtterance, parseTranscript } from '@/lib/asha/parser'
import type { Language, VisitFields } from '@/lib/asha/types'

/**
 * Gnani.ai adapter layer.
 * `mock` runs fully in the browser for the hackathon demo. Switch to `live` and implement
 * the route handlers under /api/gnani/* (server-side, so API keys never reach the client).
 */
export const GNANI_CONFIG = {
  mode: 'mock' as 'mock' | 'live',
  endpoints: {
    prisma: '/api/gnani/prisma',
    evon: '/api/gnani/evon',
    timbre: '/api/gnani/timbre',
  },
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export interface PrismaResult {
  transcript: string
  confidence: number
  noiseSegmentsRemoved: number
}

/** Gnani Prisma — speech-to-text with street-noise suppression. */
export async function prismaTranscribe(audio: Blob, language: Language): Promise<PrismaResult> {
  if (GNANI_CONFIG.mode === 'live') {
    const body = new FormData()
    body.append('audio', audio)
    body.append('language', language)
    const res = await fetch(GNANI_CONFIG.endpoints.prisma, { method: 'POST', body })
    if (!res.ok) throw new Error('Prisma STT request failed')
    return res.json()
  }
  throw new Error('Prisma mock mode streams via the browser recogniser or presets')
}

export interface EvonResult {
  fields: Partial<VisitFields>
  dangerSigns: string[]
  isCorrection: boolean
}

/** Gnani Evon — structured extraction of a visit note. Never returns diagnosis or treatment advice. */
export async function evonExtract(transcript: string, language: Language): Promise<EvonResult> {
  if (GNANI_CONFIG.mode === 'live') {
    const res = await fetch(GNANI_CONFIG.endpoints.evon, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ transcript, language }),
    })
    if (!res.ok) throw new Error('Evon extraction request failed')
    const data = (await res.json()) as EvonResult
    // Guardrail: danger-sign detection always runs locally too, so nothing is missed.
    return { ...data, dangerSigns: [...new Set([...data.dangerSigns, ...detectDangerSigns(transcript)])] }
  }
  await wait(420)
  return {
    fields: parseTranscript(transcript),
    dangerSigns: detectDangerSigns(transcript),
    isCorrection: isCorrectionUtterance(transcript),
  }
}

/** Gnani Timbre — text-to-speech. Mock mode uses the browser speech engine. */
export async function timbreSynthesize(text: string, language: Language): Promise<Blob | null> {
  if (GNANI_CONFIG.mode === 'live') {
    const res = await fetch(GNANI_CONFIG.endpoints.timbre, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, language }),
    })
    if (!res.ok) throw new Error('Timbre TTS request failed')
    return res.blob()
  }
  return null
}
