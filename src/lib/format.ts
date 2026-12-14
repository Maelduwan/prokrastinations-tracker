// Gemeinsame Formatierung für App, PDF und CSV (Schweizer Schreibweise)
import type { KennzahlDef } from './berechnung'
import { veraenderung } from './berechnung'

export function zahl(v: number | null | undefined, stellen = 1): string {
  if (v == null || Number.isNaN(v)) return '–'
  return v.toLocaleString('de-CH', { minimumFractionDigits: stellen, maximumFractionDigits: stellen })
}
export function wert(def: KennzahlDef, v: number | null | undefined): string {
  if (v == null) return '–'
  if (def.id === 'quote') return `${zahl(v, 0)} %`
  if (def.einheit === 'Min.') return `${zahl(v, 0)} Min.`
  return zahl(v, 1)
}
export function diffText(def: KennzahlDef, a: number | null, b: number | null): { text: string; besser: boolean | null } {
  const v = veraenderung(def, a, b)
  if (!v) return { text: '–', besser: null }
  const vz = (n: number) => (n > 0 ? '+' : n < 0 ? '−' : '±')
  let text: string
  if (def.id === 'quote') text = `${vz(v.diff)}${zahl(Math.abs(v.diff), 0)} Pp.`
  else if (def.einheit === 'Min.') text = `${vz(v.diff)}${zahl(Math.abs(v.diff), 0)} Min.`
  else text = `${vz(v.diff)}${zahl(Math.abs(v.diff), 1)}`
  if (v.prozent != null && def.id !== 'quote') text += ` (${vz(v.prozent)}${zahl(Math.abs(v.prozent), 0)} %)`
  return { text, besser: v.besser }
}
