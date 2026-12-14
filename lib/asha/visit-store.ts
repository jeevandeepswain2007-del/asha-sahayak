'use client'

import { useSyncExternalStore } from 'react'
import type { VisitRecord } from './types'

const STORAGE_KEY = 'asha_sahayak_visits'
const MINUTE = 60_000

function buildSampleVisits(): VisitRecord[] {
  const now = Date.now()
  return [
    {
      id: 'sample-1',
      createdAt: now - 25 * MINUTE,
      name: 'Lakshmi',
      beneficiaryId: '318',
      visitType: 'ANC',
      vitals: 'Weight 58 kg • BP 110/70 • Gestation 6 months',
      medicines: 'IFA tablets, Calcium tablets',
      nextVisit: '2026-12-22',
      status: 'verified',
      dangerSigns: [],
      transcript: 'Lakshmi, ID 318, 6th month ANC, weight 58 kilo, BP 110 by 70, IFA and calcium given, next visit 22nd December.',
      language: 'kn',
    },
    {
      id: 'sample-2',
      createdAt: now - 70 * MINUTE,
      name: 'Kavya',
      beneficiaryId: '227',
      visitType: 'Newborn',
      vitals: 'Age 9 days • Reported breathing fast',
      medicines: '',
      nextVisit: '2026-12-08',
      status: 'urgent',
      dangerSigns: ['breathing fast'],
      transcript: 'Kavya, ID 227, newborn baby 9 days old, breathing fast, next visit 8th December.',
      language: 'hi',
    },
    {
      id: 'sample-3',
      createdAt: now - 130 * MINUTE,
      name: 'Rekha',
      beneficiaryId: '154',
      visitType: 'Immunization',
      vitals: 'Weight 6.2 kg • Age 10 weeks',
      medicines: 'OPV, Pentavalent',
      nextVisit: '2027-01-12',
      status: 'verified',
      dangerSigns: [],
      transcript: 'Rekha, ID 154, immunization, baby 10 weeks old, weight 6.2 kg, OPV and penta given, next visit 12th January.',
      language: 'en',
    },
    {
      id: 'sample-4',
      createdAt: now - 190 * MINUTE,
      name: 'Shabana',
      beneficiaryId: '096',
      visitType: 'ANC',
      vitals: 'Weight 51 kg • Gestation 4 months',
      medicines: 'TT injection, IFA tablets',
      nextVisit: '2026-12-29',
      status: 'verified',
      dangerSigns: [],
      transcript: 'Shabana, ID 096, 4th month ANC, TT injection, IFA goli, weight 51 kilo, next visit 29th December.',
      language: 'hi',
    },
  ]
}

const listeners = new Set<() => void>()
let cache: VisitRecord[] | null = null

function persist(next: VisitRecord[]) {
  cache = next
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    // Storage can be unavailable (private mode / quota); keep in-memory state.
  }
  listeners.forEach((listener) => listener())
}

function getSnapshot(): VisitRecord[] {
  if (cache) return cache
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (raw !== null) {
      const parsed: unknown = JSON.parse(raw)
      cache = Array.isArray(parsed) ? (parsed as VisitRecord[]) : []
      return cache
    }
    const samples = buildSampleVisits()
    persist(samples)
    return samples
  } catch {
    // Keep unreadable saved data untouched rather than replacing it with samples.
    cache = []
    return cache
  }
}

const getServerSnapshot = () => null

function subscribe(listener: () => void) {
  listeners.add(listener)
  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY) return
    cache = null
    listener()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

export function useVisits(): VisitRecord[] | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}

export const visitStore = {
  add(record: VisitRecord) {
    persist([record, ...getSnapshot()])
  },
  remove(id: string) {
    persist(getSnapshot().filter((visit) => visit.id !== id))
  },
  reset() {
    persist(buildSampleVisits())
  },
}
