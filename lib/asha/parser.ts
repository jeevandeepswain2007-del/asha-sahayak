import { detectDangerSigns } from './danger-signs'
import type { FieldKey, VisitFields, VisitType } from './types'
import { FIELD_ORDER } from './types'

const MONTH_PATTERN =
  '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)'
const MONTH_KEYS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']

const NOT_NAMES = new Set([
  'no', 'nahi', 'nahin', 'illa', 'change', 'correct', 'actually', 'sorry', 'update', 'next', 'weight',
  'baby', 'newborn', 'mother', 'today', 'visit', 'the', 'and', 'yes', 'okay', 'haan', 'anc', 'patient',
])

const MEDICINES: { label: string; regex: RegExp }[] = [
  { label: 'TT injection', regex: /\b(?:tt|td)\b|tetanus/i },
  { label: 'IFA tablets', regex: /\bifa\b|iron\s*(?:folic|tablet|goli)/i },
  { label: 'Calcium tablets', regex: /\bcalcium\b/i },
  { label: 'Albendazole', regex: /albendazole|deworm/i },
  { label: 'ORS', regex: /\bors\b/i },
  { label: 'Zinc', regex: /\bzinc\b/i },
  { label: 'BCG', regex: /\bbcg\b/i },
  { label: 'OPV', regex: /\bopv\b|\bpolio\b/i },
  { label: 'Pentavalent', regex: /\bpenta(?:valent)?\b/i },
  { label: 'Hepatitis B', regex: /\bhep(?:atitis)?\s*b\b/i },
  { label: 'MR vaccine', regex: /\bmr\b|measles/i },
  { label: 'Vitamin A', regex: /vitamin\s*a\b/i },
]

const CORRECTION_PATTERN = /^\s*(?:no|nahi|nahin|illa|alla|change|correct(?:ion)?|actually|sorry|update|galat)\b/i

export function isCorrectionUtterance(text: string) {
  return CORRECTION_PATTERN.test(text)
}

const capitalize = (value: string) => value.charAt(0).toUpperCase() + value.slice(1).toLowerCase()

function extractName(text: string) {
  const explicit = text.match(/\b(?:name\s*(?:is|:|to)?|naam|hesaru)\s+([a-z]{3,})/i)
  if (explicit && !NOT_NAMES.has(explicit[1].toLowerCase())) return capitalize(explicit[1])
  const lead = text.match(/^\s*([a-z]{3,})(?=\s*[,.:\-]|\s+(?:id|ji|newborn|baby)\b)/i)
  if (lead && !NOT_NAMES.has(lead[1].toLowerCase())) return capitalize(lead[1])
  return ''
}

function extractId(text: string) {
  const match = text.match(/\b(?:id|i\.d\.?|mcts|rch)\s*(?:no\.?|number)?\s*(?:is|to|:|#|-)?\s*([a-z]{0,3}-?\d{2,8})\b/i)
  return match ? match[1].toUpperCase() : ''
}

function extractVisitType(text: string): VisitType {
  if (/immuni[sz]ation|vaccination|teeka|tika\b/i.test(text)) return 'Immunization'
  if (/\bnew\s?born\b|neonat|\bbaby\b|shishu|\bmagu\b/i.test(text)) return 'Newborn'
  if (/\banc\b|antenatal|pregnan|garbh|\d{1,2}(?:st|nd|rd|th)?\s*month\b(?!s?\s*old)/i.test(text)) return 'ANC'
  if (/\bbcg\b|\bopv\b|penta|measles|\bmr\b/i.test(text)) return 'Immunization'
  return ''
}

function extractVitals(text: string) {
  const parts: string[] = []
  const weight = text.match(/(\d{1,3}(?:\.\d)?)\s*(?:kilo(?:gram)?s?|kgs?)\b/i)
  if (weight) parts.push(`Weight ${weight[1]} kg`)
  const bp = text.match(/\b(?:bp|blood pressure)\s*(?:is)?\s*(\d{2,3})\s*(?:\/|by|over)\s*(\d{2,3})/i)
  if (bp) parts.push(`BP ${bp[1]}/${bp[2]}`)
  const temp = text.match(/(\d{2,3}(?:\.\d)?)\s*(?:degrees?|°)\s*(f|c)?\b/i)
  if (temp) parts.push(`Temp ${temp[1]}°${(temp[2] ?? 'F').toUpperCase()}`)
  const hb = text.match(/\b(?:hb|haemoglobin|hemoglobin)\s*(?:is)?\s*(\d{1,2}(?:\.\d)?)/i)
  if (hb) parts.push(`Hb ${hb[1]} g/dL`)
  const gestation = text.match(/(\d{1,2})(?:st|nd|rd|th)?\s*month\b(?!s?\s*old)/i)
  if (gestation) parts.push(`Gestation ${gestation[1]} months`)
  const age = text.match(/(\d{1,2})\s*(day|week|month)s?\s*old/i)
  if (age) parts.push(`Age ${age[1]} ${age[2].toLowerCase()}${age[1] === '1' ? '' : 's'}`)
  const signs = detectDangerSigns(text)
  if (signs.length) parts.push(`Reported ${signs.join(', ')}`)
  return parts.join(' • ')
}

function extractMedicines(text: string) {
  return MEDICINES.filter(({ regex }) => regex.test(text))
    .map(({ label }) => label)
    .join(', ')
}

function toFutureIsoDate(day: number, monthIndex: number) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  let year = today.getFullYear()
  if (new Date(year, monthIndex, day) < today) year += 1
  const mm = String(monthIndex + 1).padStart(2, '0')
  const dd = String(day).padStart(2, '0')
  return `${year}-${mm}-${dd}`
}

function extractNextVisit(text: string) {
  const match =
    text.match(new RegExp(`next\\s*visit[^0-9]{0,24}?(\\d{1,2})(?:st|nd|rd|th)?\\s*(?:of\\s*)?${MONTH_PATTERN}`, 'i')) ??
    text.match(new RegExp(`(?:date|visit|on)[^0-9]{0,12}?(\\d{1,2})(?:st|nd|rd|th)?\\s*(?:of\\s*)?${MONTH_PATTERN}`, 'i'))
  if (!match) return ''
  const day = Number(match[1])
  const monthIndex = MONTH_KEYS.indexOf(match[2].slice(0, 3).toLowerCase())
  if (day < 1 || day > 31 || monthIndex < 0) return ''
  return toFutureIsoDate(day, monthIndex)
}

export function parseTranscript(text: string): Partial<VisitFields> {
  const parsed: Partial<VisitFields> = {
    name: extractName(text),
    beneficiaryId: extractId(text),
    visitType: extractVisitType(text),
    vitals: extractVitals(text),
    medicines: extractMedicines(text),
    nextVisit: extractNextVisit(text),
  }
  return Object.fromEntries(Object.entries(parsed).filter(([, value]) => value)) as Partial<VisitFields>
}

function mergeVitals(base: string, patch: string) {
  const segments = new Map<string, string>()
  for (const part of [...base.split(' • '), ...patch.split(' • ')]) {
    const trimmed = part.trim()
    if (trimmed) segments.set(trimmed.split(' ')[0].toLowerCase(), trimmed)
  }
  return [...segments.values()].join(' • ')
}

export function mergeFields(base: VisitFields, patch: Partial<VisitFields>) {
  const next = { ...base }
  const changed: FieldKey[] = []
  for (const key of FIELD_ORDER) {
    const value = patch[key]
    if (!value) continue
    const merged = key === 'vitals' ? mergeVitals(base.vitals, value) : value
    if (merged !== base[key]) {
      ;(next[key] as string) = merged
      changed.push(key)
    }
  }
  return { fields: next, changed }
}

export function formatVisitDate(iso: string) {
  if (!iso) return ''
  const [y, m, d] = iso.split('-').map(Number)
  if (!y || !m || !d) return iso
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}
