// Zentraler Datenspeicher im Arbeitsspeicher. Jede Änderung wird sofort
// in IndexedDB geschrieben und als «_dirty» für die Synchronisation markiert.
import { useSyncExternalStore } from 'react'
import { ablegen, allesLaden, entfernen } from './db'
import {
  schluessel, tagId, TABELLEN, wochenId,
  type Ausloeser, type EreignisTyp, type StrategieEreignis, type Tabelle, type Tabellen,
  type Tageseintrag, type Wochenreflexion,
} from './types'
import type { AusloeserCode } from '../config'

type Daten = { [T in Tabelle]: Map<string, Tabellen[T]> }
const daten: Daten = {
  tageseintraege: new Map(),
  ausloeser: new Map(),
  strategie_ereignisse: new Map(),
  wochenreflexionen: new Map(),
}

// ---- Beobachter (für React) ----
let version = 0
const beobachter = new Set<() => void>()
function melden() {
  version++
  beobachter.forEach((f) => f())
}
export function abonnieren(f: () => void) {
  beobachter.add(f)
  return () => beobachter.delete(f)
}
/** Rendert die Komponente neu, sobald sich Daten oder der Speicherstatus ändern. */
export function useDaten() {
  return useSyncExternalStore(abonnieren, () => version)
}

// ---- Speicherstatus ----
export const status = {
  geladen: false,
  schreibtLokal: 0, // laufende IndexedDB-Schreibvorgänge
  lokalerFehler: '' as string,
  syncLaeuft: false,
  syncFehler: '' as string,
  letzterSync: null as Date | null,
}
export function statusSetzen(p: Partial<typeof status>) {
  Object.assign(status, p)
  melden()
}

let syncAnstoss: () => void = () => {}
export function beiAenderung(f: () => void) {
  syncAnstoss = f
}

export async function laden() {
  for (const t of TABELLEN) {
    const m = await allesLaden(t)
    ;(daten as Record<Tabelle, Map<string, unknown>>)[t] = m
  }
  status.geladen = true
  melden()
}

// ---- Lesen ----
export function alle<T extends Tabelle>(tabelle: T, auchGeloeschte = false): Tabellen[T][] {
  const arr = [...daten[tabelle].values()] as Tabellen[T][]
  return auchGeloeschte ? arr : arr.filter((r) => !r.geloescht)
}
export function holen<T extends Tabelle>(tabelle: T, id: string): Tabellen[T] | undefined {
  return daten[tabelle].get(id) as Tabellen[T] | undefined
}
export function anzahlUngesichert(): number {
  let n = 0
  for (const t of TABELLEN) for (const r of daten[t].values()) if (r._dirty) n++
  return n
}
export function ungesichert<T extends Tabelle>(tabelle: T): Tabellen[T][] {
  return ([...daten[tabelle].values()] as Tabellen[T][]).filter((r) => r._dirty)
}

// ---- Schreiben ----
async function lokalSichern<T extends Tabelle>(tabelle: T, eintraege: [string, Tabellen[T]][]) {
  status.schreibtLokal++
  melden()
  try {
    await ablegen(tabelle, eintraege)
    status.lokalerFehler = ''
  } catch (e) {
    // Bleibt im Arbeitsspeicher und wird mit der nächsten Änderung erneut versucht
    status.lokalerFehler = 'Lokales Speichern fehlgeschlagen'
    console.error(e)
  } finally {
    status.schreibtLokal--
    melden()
  }
}

/** Legt einen Datensatz ab (Benutzeränderung): Zeitstempel, Version, Sync-Markierung. */
function speichern<T extends Tabelle>(tabelle: T, r: Tabellen[T]) {
  r.geaendert_am = new Date().toISOString()
  r._dirty = true
  r._v = (r._v ?? 0) + 1
  const k = schluessel(tabelle, r)
  ;(daten[tabelle] as Map<string, Tabellen[T]>).set(k, r)
  melden()
  void lokalSichern(tabelle, [[k, r]])
  syncAnstoss()
}

/** Übernimmt Datensätze aus der Datenbank (ohne neue Sync-Markierung). */
export async function uebernehmen<T extends Tabelle>(tabelle: T, rs: Tabellen[T][], loeschen: string[] = []) {
  const m = daten[tabelle] as Map<string, Tabellen[T]>
  const eintraege: [string, Tabellen[T]][] = rs.map((r) => [schluessel(tabelle, r), r])
  for (const [k, r] of eintraege) m.set(k, r)
  for (const k of loeschen) m.delete(k)
  if (eintraege.length || loeschen.length) melden()
  await lokalSichern(tabelle, eintraege)
  await entfernen(tabelle, loeschen)
}

/** Nach erfolgreichem Hochladen: Markierung entfernen, falls inzwischen nicht erneut geändert. */
export async function alsGesichertMarkieren<T extends Tabelle>(tabelle: T, hochgeladen: Tabellen[T][]) {
  const m = daten[tabelle] as Map<string, Tabellen[T]>
  const eintraege: [string, Tabellen[T]][] = []
  for (const r of hochgeladen) {
    const k = schluessel(tabelle, r)
    const aktuell = m.get(k)
    if (aktuell && aktuell._v === r._v) {
      const sauber = { ...aktuell, _dirty: false }
      m.set(k, sauber)
      eintraege.push([k, sauber])
    }
  }
  melden()
  await lokalSichern(tabelle, eintraege)
}

export async function lokalEntfernen(tabelle: Tabelle, filter: (r: Tabellen[Tabelle]) => boolean) {
  const m = daten[tabelle] as Map<string, Tabellen[Tabelle]>
  const keys = [...m.entries()].filter(([, r]) => filter(r)).map(([k]) => k)
  for (const k of keys) m.delete(k)
  melden()
  await entfernen(tabelle, keys)
}

const basis = (test = false) => {
  const n = new Date().toISOString()
  return { erstellt_am: n, geaendert_am: n, test, geloescht: false }
}
export const neueId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => ((Math.random() * 16) | 0).toString(16))

// ---- Tageseinträge ----
export function leererTag(person: string, datum: string, test = false): Tageseintrag {
  return {
    ...basis(test), person, datum,
    geplant: null, erledigt: null, startverzoegerung_min: null, aufgeschoben_min: null, handy_min: null,
    stress: null, fokus: null, codes: [], notiz: '', strategie_angewendet: null,
    strategie_werte: {}, tagesziele: [], nachgetragen: false, nachgetragen_am: null,
  }
}
export function tagHolen(person: string, datum: string): Tageseintrag | undefined {
  // Gelöschte Tage gelten überall als leer (Auswertung, Bericht, CSV, Eingabe)
  const t = holen('tageseintraege', tagId(person, datum))
  return t && !t.geloescht ? t : undefined
}

// Wird von berechnung.ts aufgerufen; wird nicht mehr gebraucht
export function setzeVollstaendigPruefung(_f: (t: Tageseintrag) => boolean) {}

export function tagAendern(person: string, datum: string, patch: Partial<Tageseintrag>) {
  const alt = tagHolen(person, datum)
  const neu: Tageseintrag = { ...(alt ?? leererTag(person, datum)), ...patch }
  speichern('tageseintraege', neu)
}

// ---- Auslöser ----
export function ausloeserNeu(person: string, zeitpunkt: string, code: AusloeserCode, _nachgetragen?: boolean): string {
  const r: Ausloeser = {
    ...basis(), id: neueId(), person, zeitpunkt, code,
    anderes_text: '', sollte_tun: '', stattdessen: '', gefuehl: '', nachgetragen: false,
  }
  speichern('ausloeser', r)
  return r.id
}
export function ausloeserAendern(id: string, patch: Partial<Ausloeser>) {
  const alt = holen('ausloeser', id)
  if (alt) speichern('ausloeser', { ...alt, ...patch })
}

// ---- Strategie-Ereignisse ----
export function ereignisNeu(person: string, typ: EreignisTyp, zeitpunkt: string, dauer_min: number | null, _nachgetragen = false): string {
  const r: StrategieEreignis = { ...basis(), id: neueId(), person, typ, zeitpunkt, dauer_min, nachgetragen: false }
  speichern('strategie_ereignisse', r)
  return r.id
}
export function ereignisAendern(id: string, patch: Partial<StrategieEreignis>) {
  const alt = holen('strategie_ereignisse', id)
  if (alt) speichern('strategie_ereignisse', { ...alt, ...patch })
}

// ---- Wochenreflexionen ----
export function reflexionHolen(person: string, woche: number): Wochenreflexion | undefined {
  return holen('wochenreflexionen', wochenId(person, woche))
}
export function reflexionAendern(person: string, woche: number, patch: Partial<Wochenreflexion>, _nachgetragen?: boolean) {
  const alt = reflexionHolen(person, woche)
  const neu: Wochenreflexion = {
    ...(alt ?? {
      ...basis(), person, woche, antwort_gut: '', antwort_aufgeschoben: '', strategie_einhaltung: null,
      antwort_schwierig: '', antwort_aufgefallen: '', antwort_aendern: '', kernaussage: '',
      sprachmemo_datei: '', zitat_idee: '', nachgetragen: false,
    }),
    ...patch,
  }
  speichern('wochenreflexionen', neu)
}

// ---- Testdaten ----
export async function testdatenAblegen(rs: { [T in Tabelle]?: Tabellen[T][] }) {
  for (const t of TABELLEN) {
    const liste = (rs[t] ?? []) as Tabellen[typeof t][]
    for (const r of liste) {
      r._dirty = true
      r._v = 1
    }
    await uebernehmen(t, liste)
  }
  syncAnstoss()
}
