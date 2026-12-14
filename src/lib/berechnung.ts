// Abgeleitete Werte: Status eines Tages, effektive Strategie-Werte, Kennzahlen.
import { CODES, personById, type AusloeserCode } from '../config'
import { alle, setzeVollstaendigPruefung, tagHolen } from './store'
import { alleTage, datumVon, heute, istStrategieWoche, tageDerWoche, uhrzeitVon, wocheVon } from './datum'
import type { Ausloeser, StrategieEreignis, Tageseintrag } from './types'

export type TagStatus = 'vollstaendig' | 'teilweise' | 'fehlt'

// ---- Einzelner Tag ----
export function ausloeserDesTages(person: string, datum: string): Ausloeser[] {
  return alle('ausloeser')
    .filter((a) => a.person === person && datumVon(a.zeitpunkt) === datum)
    .sort((a, b) => a.zeitpunkt.localeCompare(b.zeitpunkt))
}
export function ereignisseDesTages(person: string, datum: string): StrategieEreignis[] {
  return alle('strategie_ereignisse')
    .filter((e) => e.person === person && datumVon(e.zeitpunkt) === datum)
    .sort((a, b) => a.zeitpunkt.localeCompare(b.zeitpunkt))
}

/** Alle Auslöser des Tages: erfasste (mit Uhrzeit) + im Tageseintrag angetippte (ohne Uhrzeit) */
export function codesDesTages(person: string, datum: string): { code: AusloeserCode; zeit: string | null; text?: string }[] {
  const mitZeit = ausloeserDesTages(person, datum).map((a) => ({
    code: a.code, zeit: uhrzeitVon(a.zeitpunkt), text: a.code === 'G' ? a.anderes_text : undefined,
  }))
  const ohne = (tagHolen(person, datum)?.codes ?? []).map((code) => ({ code, zeit: null }))
  return [...mitZeit, ...ohne]
}

export interface EffektiveStrategie {
  pomodoros: number
  pomodorosAusTimer: number
  handyfrei_bloecke: number
  handyfrei_min: number
  handy_griffe: number
  laufenderBlock: StrategieEreignis | null
  ziele_anzahl: number
  ziele_erledigt: number
  ziele_geschickt: boolean
  checkin_gemacht: boolean
}

/** Strategie-Werte eines Tages: aus den Ereignissen gezählt, ausser sie wurden von Hand überschrieben */
export function strategieDesTages(person: string, datum: string, tag = tagHolen(person, datum)): EffektiveStrategie {
  const ev = ereignisseDesTages(person, datum)
  const sw = tag?.strategie_werte ?? {}
  const bloecke = ev.filter((e) => e.typ === 'handyfrei_block')
  const fertig = bloecke.filter((e) => e.dauer_min != null)
  const ziele = tag?.tagesziele ?? []
  const ausTimer = ev.filter((e) => e.typ === 'pomodoro_fertig').length
  return {
    pomodorosAusTimer: ausTimer,
    pomodoros: sw.pomodoros ?? ausTimer + ev.filter((e) => e.typ === 'pomodoro_manuell').length,
    handyfrei_bloecke: sw.handyfrei_bloecke ?? fertig.length,
    handyfrei_min: sw.handyfrei_min ?? fertig.reduce((s, e) => s + (e.dauer_min ?? 0), 0),
    handy_griffe: sw.handy_griffe ?? ev.filter((e) => e.typ === 'handy_griff').length,
    laufenderBlock: bloecke.find((e) => e.dauer_min == null) ?? null,
    ziele_anzahl: ziele.length,
    ziele_erledigt: ziele.filter((z) => z.erledigt).length,
    ziele_geschickt: !!sw.ziele_geschickt,
    checkin_gemacht: !!sw.checkin_gemacht,
  }
}

/** Geplant/erledigt: bei Accountability automatisch aus den Tageszielen, solange nicht von Hand gesetzt */
export function aufgabenDesTages(tag: Tageseintrag | undefined, person: string): { geplant: number | null; erledigt: number | null; automatisch: boolean } {
  const ziele = tag?.tagesziele ?? []
  const auto = personById(person).strategie === 'accountability' && ziele.length > 0
  const geplant = tag?.geplant ?? (auto ? ziele.length : null)
  const erledigt = tag?.erledigt ?? (auto ? ziele.filter((z) => z.erledigt).length : null)
  return { geplant, erledigt, automatisch: auto && (tag?.geplant == null || tag?.erledigt == null) }
}

export function quote(geplant: number | null, erledigt: number | null): number | null {
  if (geplant == null || erledigt == null || geplant <= 0) return null
  return Math.min(100, (erledigt / geplant) * 100)
}

/** Diese Felder braucht ein vollständiger Tageseintrag */
export function fehlendeFelder(tag: Tageseintrag | undefined, person: string, datum: string): string[] {
  const a = aufgabenDesTages(tag, person)
  const f: string[] = []
  if (a.geplant == null) f.push('Geplante Aufgaben')
  if (a.erledigt == null) f.push('Erledigte Aufgaben')
  if (tag?.startverzoegerung_min == null) f.push('Startverzögerung')
  if (tag?.aufgeschoben_min == null) f.push('Aufgeschobene Zeit')
  if (tag?.handy_min == null) f.push('Bildschirmzeit')
  if (tag?.stress == null) f.push('Stress')
  if (tag?.fokus == null) f.push('Fokus')
  if (istStrategieWoche(wocheVon(datum)) && !tag?.strategie_angewendet) f.push('Strategie angewendet?')
  return f
}

function istVollstaendig(t: Tageseintrag): boolean {
  return fehlendeFelder(t, t.person, t.datum).length === 0
}
setzeVollstaendigPruefung(istVollstaendig)

function hatWerte(t: Tageseintrag): boolean {
  const zahlen = [t.geplant, t.erledigt, t.startverzoegerung_min, t.aufgeschoben_min, t.handy_min, t.stress, t.fokus]
  return (
    zahlen.some((x) => x != null) || !!t.strategie_angewendet || !!t.notiz || t.codes.length > 0 ||
    t.tagesziele.length > 0 || Object.keys(t.strategie_werte).length > 0
  )
}

export function tagStatus(person: string, datum: string): TagStatus {
  const tag = tagHolen(person, datum)
  if (tag && !tag.geloescht && istVollstaendig(tag)) return 'vollstaendig'
  const etwas =
    (tag && !tag.geloescht && hatWerte(tag)) ||
    ausloeserDesTages(person, datum).length > 0 ||
    ereignisseDesTages(person, datum).length > 0
  return etwas ? 'teilweise' : 'fehlt'
}

/** Vergangene Tage im Zeitraum, die nicht vollständig sind (heute zählt noch nicht) */
export function offeneTage(person: string): string[] {
  const h = heute()
  return alleTage().filter((d) => d < h && tagStatus(person, d) !== 'vollstaendig')
}

// ---- Kennzahlen ----
export type KennzahlId = 'quote' | 'startverzoegerung' | 'aufgeschoben' | 'handy' | 'stress' | 'fokus'
export interface KennzahlDef {
  id: KennzahlId
  titel: string
  kurz: string
  einheit: string
  wenigerIstBesser: boolean
  max?: number
}
export const KENNZAHLEN: KennzahlDef[] = [
  { id: 'quote', titel: 'Erledigungsquote', kurz: 'Quote', einheit: '%', wenigerIstBesser: false, max: 100 },
  { id: 'startverzoegerung', titel: 'Startverzögerung', kurz: 'Start', einheit: 'Min.', wenigerIstBesser: true },
  { id: 'aufgeschoben', titel: 'Aufgeschobene Zeit', kurz: 'Aufgesch.', einheit: 'Min.', wenigerIstBesser: true },
  { id: 'handy', titel: 'Bildschirmzeit Handy', kurz: 'Handy', einheit: 'Min.', wenigerIstBesser: true },
  { id: 'stress', titel: 'Stress', kurz: 'Stress', einheit: '/10', wenigerIstBesser: true, max: 10 },
  { id: 'fokus', titel: 'Fokus', kurz: 'Fokus', einheit: '/10', wenigerIstBesser: false, max: 10 },
]

export function tageswert(person: string, datum: string, k: KennzahlId): number | null {
  const tag = tagHolen(person, datum)
  if (!tag) return null
  switch (k) {
    case 'quote': {
      const a = aufgabenDesTages(tag, person)
      return quote(a.geplant, a.erledigt)
    }
    case 'startverzoegerung': return tag.startverzoegerung_min
    case 'aufgeschoben': return tag.aufgeschoben_min
    case 'handy': return tag.handy_min
    case 'stress': return tag.stress
    case 'fokus': return tag.fokus
  }
}

export const mittel = (xs: (number | null | undefined)[]): number | null => {
  const v = xs.filter((x): x is number => typeof x === 'number' && !Number.isNaN(x))
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null
}

export type Kennzahlen = Record<KennzahlId, number | null> & { tageMitEintrag: number; tageVollstaendig: number; tageNachgetragen: number; tage: number }

/** Durchschnitt pro Tag über die gegebenen Tage */
export function kennzahlen(person: string, tage: string[]): Kennzahlen {
  const r = {} as Kennzahlen
  for (const k of KENNZAHLEN) r[k.id] = mittel(tage.map((d) => tageswert(person, d, k.id)))
  const st = tage.map((d) => tagStatus(person, d))
  r.tage = tage.length
  r.tageMitEintrag = st.filter((s) => s !== 'fehlt').length
  r.tageVollstaendig = st.filter((s) => s === 'vollstaendig').length
  r.tageNachgetragen = tage.filter((d) => tagHolen(person, d)?.nachgetragen).length
  return r
}

export function kennzahlenGruppe(personen: string[], tage: string[]): Kennzahlen {
  const r = {} as Kennzahlen
  for (const k of KENNZAHLEN) r[k.id] = mittel(personen.flatMap((p) => tage.map((d) => tageswert(p, d, k.id))))
  const einzel = personen.map((p) => kennzahlen(p, tage))
  r.tage = tage.length * personen.length
  r.tageMitEintrag = einzel.reduce((s, x) => s + x.tageMitEintrag, 0)
  r.tageVollstaendig = einzel.reduce((s, x) => s + x.tageVollstaendig, 0)
  r.tageNachgetragen = einzel.reduce((s, x) => s + x.tageNachgetragen, 0)
  return r
}

/** Veränderung von a nach b; «besser» berücksichtigt, ob weniger besser ist */
export function veraenderung(def: KennzahlDef, a: number | null, b: number | null) {
  if (a == null || b == null) return null
  const diff = b - a
  const prozent = a !== 0 ? (diff / Math.abs(a)) * 100 : null
  const besser = Math.abs(diff) < 1e-9 ? null : def.wenigerIstBesser ? diff < 0 : diff > 0
  return { diff, prozent, besser }
}

// ---- Auslöser-Häufigkeit ----
export function ausloeserHaeufigkeit(person: string, tage: string[]): Record<AusloeserCode, number> {
  const set = new Set(tage)
  const r = Object.fromEntries(CODES.map((c) => [c, 0])) as Record<AusloeserCode, number>
  for (const a of alle('ausloeser')) if (a.person === person && set.has(datumVon(a.zeitpunkt))) r[a.code]++
  for (const d of tage) for (const c of tagHolen(person, d)?.codes ?? []) r[c]++
  return r
}
export function haeufigsterCode(h: Record<AusloeserCode, number>): AusloeserCode | null {
  let best: AusloeserCode | null = null
  for (const c of CODES) if (h[c] > 0 && (best == null || h[c] > h[best])) best = c
  return best
}

// ---- Strategie-Kennzahlen ----
export interface StrategieKennzahlen {
  tageMitEintrag: number
  pomodoros: number
  handyfrei_bloecke: number
  handyfrei_min: number
  handy_griffe: number
  ziele_anzahl: number
  ziele_erledigt: number
  ziele_geschickt: number
  checkin_gemacht: number
  angewendet: Record<'ja' | 'teilweise' | 'nein', number>
}
export function strategieKennzahlen(person: string, tage: string[]): StrategieKennzahlen {
  const r: StrategieKennzahlen = {
    tageMitEintrag: 0, pomodoros: 0, handyfrei_bloecke: 0, handyfrei_min: 0, handy_griffe: 0,
    ziele_anzahl: 0, ziele_erledigt: 0, ziele_geschickt: 0, checkin_gemacht: 0,
    angewendet: { ja: 0, teilweise: 0, nein: 0 },
  }
  for (const d of tage) {
    const tag = tagHolen(person, d)
    if (tagStatus(person, d) !== 'fehlt') r.tageMitEintrag++
    const s = strategieDesTages(person, d, tag)
    r.pomodoros += s.pomodoros
    r.handyfrei_bloecke += s.handyfrei_bloecke
    r.handyfrei_min += s.handyfrei_min
    r.handy_griffe += s.handy_griffe
    r.ziele_anzahl += s.ziele_anzahl
    r.ziele_erledigt += s.ziele_erledigt
    if (s.ziele_geschickt) r.ziele_geschickt++
    if (s.checkin_gemacht) r.checkin_gemacht++
    if (tag?.strategie_angewendet) r.angewendet[tag.strategie_angewendet]++
  }
  return r
}

export function wocheBereitsBegonnen(w: number): boolean {
  const t = tageDerWoche(w)
  return t.length > 0 && t[0] <= heute()
}

