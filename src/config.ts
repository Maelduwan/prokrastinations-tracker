// Zentrale Konfiguration: Personen, Strategien, Auslöser-Codes, Zeitraum.
// Nach einer Änderung muss die App neu veröffentlicht werden (npm run build, dann den Ordner dist bei Netlify hochladen).
// Der Zugangscode steht absichtlich NICHT hier, weil diese Datei im Browser lesbar ist:
// Mit Supabase liegt er in der Datenbank (supabase/schema.sql), ohne Datenbank in .env.

export type StrategieTyp = 'pomodoro' | 'handyfrei' | 'accountability'

export interface Person {
  id: string
  vorname: string
  name: string
  strategie: StrategieTyp
  farbe: string // Linienfarbe in Diagrammen
}

export interface Strategie {
  typ: StrategieTyp
  titel: string
  kurzregel: string
}

export const CONFIG = {
  titel: 'Selbstexperiment Prokrastination',
  kopfzeile: 'VA 2026/27 – Selbstexperiment Prokrastination',

  // Zeitraum (jeweils inklusive). Wochen beginnen am Montag.
  startDatum: '2026-11-02',
  endDatum: '2026-11-29',
  // Ab dieser Woche wird die Strategie angewendet (Woche 1 = Ausgangslage)
  strategieAbWoche: 2,

  // Nur Montag bis Freitag erfassen und auswerten (Wochenenden zählen nicht)
  nurWerktage: true,

  // Ein Tageseintrag gilt als «nachgetragen», wenn er erst nach dieser
  // Uhrzeit am Folgetag ausgefüllt wird (so zählt 00:30 noch zum Vorabend).
  nachtragenAbStundeFolgetag: 4,

  pomodoro: { arbeitMin: 25, kurzePauseMin: 5, langePauseMin: 20, rundenBisLangePause: 4 },
} as const

export const PERSONEN: Person[] = [
  { id: 'ben', vorname: 'Ben', name: 'Ben Lyoth', strategie: 'pomodoro', farbe: '#2f6fd6' },
  { id: 'joscha', vorname: 'Joscha', name: 'Joscha Tschanz', strategie: 'handyfrei', farbe: '#d9822b' },
  { id: 'mael', vorname: 'Maël', name: 'Maël Duwan', strategie: 'accountability', farbe: '#15957f' },
]

export const STRATEGIEN: Record<StrategieTyp, Strategie> = {
  pomodoro: {
    typ: 'pomodoro',
    titel: 'Pomodoro-Technik',
    kurzregel: '25 Min. arbeiten, 5 Min. Pause, nach 4 Runden 15–30 Min. Pause.',
  },
  handyfrei: {
    typ: 'handyfrei',
    titel: 'Handyverzicht',
    kurzregel: 'Handy während der Arbeitszeit weglegen.',
  },
  accountability: {
    typ: 'accountability',
    titel: 'Accountability',
    kurzregel: 'Morgens Tagesziele an die Gruppe schicken, abends Erledigtes melden.',
  },
}

export const AUSLOESER_CODES = [
  { code: 'A', text: 'Aufgabe langweilig / unangenehm' },
  { code: 'B', text: 'Aufgabe unklar / überfordernd' },
  { code: 'C', text: 'Handy / Social Media' },
  { code: 'D', text: 'Müdigkeit / wenig Energie' },
  { code: 'E', text: 'Perfektionismus, Angst es nicht gut zu machen' },
  { code: 'F', text: 'Ablenkung durch Umfeld (Leute, Lärm, Games)' },
  { code: 'G', text: 'Anderes' },
] as const

export type AusloeserCode = (typeof AUSLOESER_CODES)[number]['code']
export const CODES: AusloeserCode[] = AUSLOESER_CODES.map((c) => c.code)

export function personById(id: string): Person {
  const p = PERSONEN.find((x) => x.id === id)
  if (!p) throw new Error(`Unbekannte Person: ${id}`)
  return p
}
