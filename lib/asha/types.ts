export type Language = 'kn' | 'hi' | 'en'

export type VisitType = 'ANC' | 'Newborn' | 'Immunization' | ''

export interface VisitFields {
  name: string
  beneficiaryId: string
  visitType: VisitType
  vitals: string
  medicines: string
  nextVisit: string
}

export type FieldKey = keyof VisitFields

export type VisitStatus = 'verified' | 'urgent'

export interface VisitRecord extends VisitFields {
  id: string
  createdAt: number
  status: VisitStatus
  dangerSigns: string[]
  transcript: string
  language: Language
}

export interface TranscriptMeta {
  source: 'mic' | 'preset' | 'typed'
  confidence: number
  noiseSegmentsRemoved: number
}

export const EMPTY_FIELDS: VisitFields = {
  name: '',
  beneficiaryId: '',
  visitType: '',
  vitals: '',
  medicines: '',
  nextVisit: '',
}

export const FIELD_ORDER: FieldKey[] = [
  'name',
  'beneficiaryId',
  'visitType',
  'vitals',
  'medicines',
  'nextVisit',
]

export const FIELD_LABELS: Record<FieldKey, string> = {
  name: 'Beneficiary Name',
  beneficiaryId: 'Beneficiary ID',
  visitType: 'Visit Type',
  vitals: 'Weight / Vitals',
  medicines: 'Medicines / Vaccines Given',
  nextVisit: 'Next Visit Date',
}

export const LANGUAGES: { code: Language; label: string; short: string; bcp47: string; hint: string }[] = [
  { code: 'kn', label: 'Kannada', short: 'ಕನ್ನಡ', bcp47: 'kn-IN', hint: 'ಮಾತನಾಡಲು ಒತ್ತಿರಿ' },
  { code: 'hi', label: 'Hindi', short: 'हिंदी', bcp47: 'hi-IN', hint: 'बोलने के लिए दबाएं' },
  { code: 'en', label: 'English Code-Mix', short: 'EN+', bcp47: 'en-IN', hint: 'Hold or tap to speak' },
]
