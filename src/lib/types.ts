import type { AusloeserCode } from '../config'

/** Felder, die jeder Datensatz hat. Felder mit «_» bleiben nur auf dem Gerät. */
export interface Basis {
  erstellt_am: string
  geaendert_am: string
  test: boolean
  geloescht: boolean
  _dirty?: boolean // noch nicht mit der Datenbank abgeglichen
  _v?: number // lokale Versionsnummer, steigt bei jeder Änderung
}

export type Angewendet = 'ja' | 'teilweise' | 'nein'

/** Vom Menschen überschriebene Strategie-Werte. Fehlt ein Feld, wird es aus den Ereignissen berechnet. */
export interface StrategieWerte {
  pomodoros?: number
  handyfrei_bloecke?: number
  handyfrei_min?: number
  handy_griffe?: number
  ziele_geschickt?: boolean
  checkin_gemacht?: boolean
}

export interface Ziel {
  id: string
  text: string
  erledigt: boolean
}

export interface Tageseintrag extends Basis {
  person: string
  datum: string
  geplant: number | null
  erledigt: number | null
  startverzoegerung_min: number | null
  aufgeschoben_min: number | null
  handy_min: number | null
  stress: number | null
  fokus: number | null
  codes: AusloeserCode[] // Auslöser, die erst im Tageseintrag (ohne Uhrzeit) angetippt wurden
  notiz: string
  strategie_angewendet: Angewendet | null
  strategie_werte: StrategieWerte
  tagesziele: Ziel[]
  nachgetragen: boolean
  nachgetragen_am: string | null
}

export interface Ausloeser extends Basis {
  id: string
  person: string
  zeitpunkt: string
  code: AusloeserCode
  anderes_text: string
  sollte_tun: string
  stattdessen: string
  gefuehl: string
  nachgetragen: boolean
}

export type EreignisTyp = 'pomodoro_fertig' | 'pomodoro_manuell' | 'handyfrei_block' | 'handy_griff'

export interface StrategieEreignis extends Basis {
  id: string
  person: string
  zeitpunkt: string // bei handyfrei_block: Beginn des Blocks
  typ: EreignisTyp
  dauer_min: number | null // handyfrei_block: null = läuft noch
  nachgetragen: boolean
}

export interface Wochenreflexion extends Basis {
  person: string
  woche: number
  antwort_gut: string
  antwort_aufgeschoben: string
  strategie_einhaltung: number | null
  antwort_schwierig: string
  antwort_aufgefallen: string
  antwort_aendern: string
  kernaussage: string
  sprachmemo_datei: string
  zitat_idee: string
  nachgetragen: boolean
}

export interface Tabellen {
  tageseintraege: Tageseintrag
  ausloeser: Ausloeser
  strategie_ereignisse: StrategieEreignis
  wochenreflexionen: Wochenreflexion
}
export type Tabelle = keyof Tabellen
export const TABELLEN: Tabelle[] = ['tageseintraege', 'ausloeser', 'strategie_ereignisse', 'wochenreflexionen']

/** Lokaler Schlüssel eines Datensatzes */
export function schluessel<T extends Tabelle>(tabelle: T, r: Tabellen[T]): string {
  if (tabelle === 'tageseintraege') return tagId((r as Tageseintrag).person, (r as Tageseintrag).datum)
  if (tabelle === 'wochenreflexionen') return wochenId((r as Wochenreflexion).person, (r as Wochenreflexion).woche)
  return (r as Ausloeser | StrategieEreignis).id
}
export const tagId = (person: string, datum: string) => `${person}|${datum}`
export const wochenId = (person: string, woche: number) => `${person}|${woche}`
