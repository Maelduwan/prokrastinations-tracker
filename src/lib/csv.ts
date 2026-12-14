// CSV-Export für Excel (Schweiz): Semikolon, UTF-8 mit BOM, Datum TT.MM.JJJJ, Uhrzeit HH:MM
import { AUSLOESER_CODES, PERSONEN, STRATEGIEN } from '../config'
import { alleTage, datumVon, formatDatum, istStrategieWoche, uhrzeitVon, wochentagKurz, wocheVon } from './datum'
import { aufgabenDesTages, quote, strategieDesTages, tagStatus } from './berechnung'
import { alle, reflexionHolen, tagHolen } from './store'

type Zelle = string | number | boolean | null | undefined

function feld(v: Zelle): string {
  if (v == null) return ''
  if (typeof v === 'boolean') return v ? 'ja' : 'nein'
  const s = String(v)
  return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}
function csv(kopf: string[], zeilen: Zelle[][]): string {
  return '﻿' + [kopf, ...zeilen].map((z) => z.map(feld).join(';')).join('\r\n') + '\r\n'
}
const codeText = (c: string) => AUSLOESER_CODES.find((x) => x.code === c)?.text ?? ''
const STATUS = { vollstaendig: 'vollständig', teilweise: 'teilweise', fehlt: 'kein Eintrag' }

export function csvTageseintraege(): string {
  const zeilen: Zelle[][] = []
  for (const p of PERSONEN)
    for (const d of alleTage()) {
      const t = tagHolen(p.id, d)
      const a = aufgabenDesTages(t, p.id)
      const q = quote(a.geplant, a.erledigt)
      const s = strategieDesTages(p.id, d, t)
      const w = wocheVon(d)
      const strat = istStrategieWoche(w)
      const codes = [
        ...alle('ausloeser').filter((x) => x.person === p.id && datumVon(x.zeitpunkt) === d).sort((x, y) => x.zeitpunkt.localeCompare(y.zeitpunkt)).map((x) => `${x.code} ${uhrzeitVon(x.zeitpunkt)}`),
        ...(t?.codes ?? []),
      ]
      zeilen.push([
        p.vorname, formatDatum(d), wochentagKurz(d), w, strat ? STRATEGIEN[p.strategie].titel : 'Ausgangslage', STATUS[tagStatus(p.id, d)],
        a.geplant, a.erledigt, q == null ? null : Math.round(q), t?.startverzoegerung_min, t?.aufgeschoben_min, t?.handy_min, t?.stress, t?.fokus,
        codes.join(', '), strat ? t?.strategie_angewendet : null,
        strat && p.strategie === 'pomodoro' ? s.pomodoros : null,
        strat && p.strategie === 'handyfrei' ? s.handyfrei_bloecke : null,
        strat && p.strategie === 'handyfrei' ? s.handyfrei_min : null,
        strat && p.strategie === 'handyfrei' ? s.handy_griffe : null,
        p.strategie === 'accountability' && s.ziele_anzahl ? s.ziele_anzahl : null,
        p.strategie === 'accountability' && s.ziele_anzahl ? s.ziele_erledigt : null,
        strat && p.strategie === 'accountability' ? s.ziele_geschickt : null,
        strat && p.strategie === 'accountability' ? s.checkin_gemacht : null,
        t?.tagesziele.map((z) => `${z.erledigt ? '[x]' : '[ ]'} ${z.text}`).join(' | '),
        t?.notiz,
        t?.test ? 'ja' : null,
      ])
    }
  return csv(
    [
      'Person', 'Datum', 'Wochentag', 'Woche', 'Phase', 'Status', 'Geplante Aufgaben', 'Erledigte Aufgaben', 'Erledigungsquote (%)',
      'Startverzögerung (Min.)', 'Aufgeschobene Zeit (Min.)', 'Bildschirmzeit Handy (Min.)', 'Stress (1–10)', 'Fokus (1–10)', 'Auslöser-Codes',
      'Strategie angewendet', 'Pomodoros', 'Handyfreie Blöcke', 'Handyfrei (Min.)', 'Griffe zum Handy', 'Tagesziele geplant', 'Tagesziele erledigt',
      'Ziele an Gruppe geschickt', 'Check-in gemacht', 'Tagesziele', 'Notiz', 'Testdaten',
    ],
    zeilen,
  )
}

export function csvAusloeser(): string {
  const zeilen: Zelle[][] = []
  const reihenfolge = (id: string) => PERSONEN.findIndex((p) => p.id === id)
  const mitZeit = alle('ausloeser').sort((a, b) => reihenfolge(a.person) - reihenfolge(b.person) || a.zeitpunkt.localeCompare(b.zeitpunkt))
  for (const a of mitZeit) {
    const d = datumVon(a.zeitpunkt)
    zeilen.push([
      PERSONEN[reihenfolge(a.person)]?.vorname, formatDatum(d), uhrzeitVon(a.zeitpunkt), wocheVon(d), a.code, codeText(a.code), a.anderes_text,
      a.sollte_tun, a.stattdessen, a.gefuehl, 'tagsüber erfasst', a.test ? 'ja' : null,
    ])
  }
  for (const t of alle('tageseintraege'))
    for (const c of t.codes)
      zeilen.push([PERSONEN[reihenfolge(t.person)]?.vorname, formatDatum(t.datum), '', wocheVon(t.datum), c, codeText(c), '', '', '', '', 'im Tageseintrag ergänzt', t.test ? 'ja' : null])
  return csv(
    ['Person', 'Datum', 'Uhrzeit', 'Woche', 'Code', 'Bedeutung', 'Anderes (Text)', 'Was hätte ich tun sollen?', 'Was mache ich stattdessen?', 'Wie fühle ich mich?', 'Quelle', 'Testdaten'],
    zeilen,
  )
}

export function csvWochenreflexionen(): string {
  const zeilen: Zelle[][] = []
  for (const p of PERSONEN)
    for (const w of [1, 2, 3, 4]) {
      const r = reflexionHolen(p.id, w)
      if (!r) continue
      zeilen.push([
        p.vorname, w, r.antwort_gut, r.antwort_aufgeschoben, r.strategie_einhaltung, r.antwort_schwierig, r.antwort_aufgefallen, r.antwort_aendern,
        r.kernaussage, r.sprachmemo_datei, r.zitat_idee, r.test ? 'ja' : null,
      ])
    }
  return csv(
    [
      'Person', 'Woche', '1. Was hat gut funktioniert?', '2. Wann und warum trotzdem aufgeschoben?', '3. Einhaltung Strategie (1–10)', '3. Was hat es schwierig gemacht?',
      '4. Was ist mir aufgefallen?', '5. Was ändere ich nächste Woche?', 'Kernaussage', 'Sprachmemo (Datei)', 'Zitat-Idee', 'Testdaten',
    ],
    zeilen,
  )
}

export function csvStrategieEreignisse(): string {
  const typText = { pomodoro_fertig: 'Pomodoro (Timer)', pomodoro_manuell: 'Pomodoro (manuell)', handyfrei_block: 'Handyfreier Block', handy_griff: 'Griff zum Handy' }
  const zeilen = alle('strategie_ereignisse')
    .sort((a, b) => a.person.localeCompare(b.person) || a.zeitpunkt.localeCompare(b.zeitpunkt))
    .map((e) => [PERSONEN.find((p) => p.id === e.person)?.vorname, formatDatum(datumVon(e.zeitpunkt)), uhrzeitVon(e.zeitpunkt), wocheVon(datumVon(e.zeitpunkt)), typText[e.typ], e.dauer_min, e.test ? 'ja' : null] as Zelle[])
  return csv(['Person', 'Datum', 'Uhrzeit', 'Woche', 'Ereignis', 'Dauer (Min.)', 'Testdaten'], zeilen)
}

export function herunterladen(name: string, inhalt: Blob | string, typ = 'text/csv;charset=utf-8') {
  const blob = typeof inhalt === 'string' ? new Blob([inhalt], { type: typ }) : inhalt
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60000)
}
