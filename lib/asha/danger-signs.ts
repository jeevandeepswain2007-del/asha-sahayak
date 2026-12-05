/**
 * NHM ASHA danger-sign list used for referral escalation only.
 * Code-mix synonyms (Hindi / Kannada transliterations) map back to the canonical sign.
 */
export const NHM_DANGER_SIGNS: { sign: string; patterns: string[] }[] = [
  { sign: 'high fever', patterns: ['high fever', 'tez bukhar', 'tej bukhar', 'bahut bukhar', 'jaasti jwara', 'tumba jwara'] },
  { sign: 'bleeding', patterns: ['bleeding', 'blood loss', 'khoon beh', 'khoon aa', 'raktasrava'] },
  { sign: 'convulsions', patterns: ['convulsion', 'convulsions', 'convulsing'] },
  { sign: 'fits', patterns: ['fits', 'having fit', 'jhatke', 'daura', 'mirgi'] },
  { sign: 'not feeding', patterns: ['not feeding', 'not breastfeeding', 'doodh nahi', 'feeding nahi', 'haalu kudiyuttilla'] },
  { sign: 'breathing fast', patterns: ['breathing fast', 'fast breathing', 'rapid breathing', 'saans tez', 'saans phool'] },
  { sign: 'unconscious', patterns: ['unconscious', 'behosh', 'not responding', 'prajne illa'] },
]

const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const COMPILED = NHM_DANGER_SIGNS.map(({ sign, patterns }) => ({
  sign,
  regex: new RegExp(`\\b(?:${patterns.map(escape).join('|')})\\b`, 'i'),
}))

export function detectDangerSigns(text: string): string[] {
  if (!text.trim()) return []
  return COMPILED.filter(({ regex }) => regex.test(text)).map(({ sign }) => sign)
}
