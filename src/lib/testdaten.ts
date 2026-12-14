// Testmodus: plausible Beispieldaten für alle vier Wochen (alle mit test = true),
// damit sich Auswertung und PDF-Bericht vorab prüfen lassen.
import { CODES, PERSONEN, type AusloeserCode } from '../config'
import { alleTage, istStrategieWoche, plusTage, wocheVon, zeitpunktAus } from './datum'
import { leererTag, neueId, reflexionHolen, tagHolen, testdatenAblegen } from './store'
import type { Ausloeser, StrategieEreignis, Tageseintrag, Wochenreflexion } from './types'

function zufall(seed: number) {
  let s = seed
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296
    return s / 4294967296
  }
}

export async function testdatenErzeugen() {
  const rnd = zufall(20261102)
  const r = (a: number, b: number) => Math.round(a + rnd() * (b - a))
  const wahl = <T,>(xs: readonly T[]) => xs[Math.floor(rnd() * xs.length)]
  const hhmm = (h: number, m: number) => `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
  const jetztIso = new Date().toISOString()

  const tage: Tageseintrag[] = []
  const ausloeser: Ausloeser[] = []
  const ereignisse: StrategieEreignis[] = []
  const reflexionen: Wochenreflexion[] = []
  const basis = { erstellt_am: jetztIso, geaendert_am: jetztIso, test: true, geloescht: false }

  PERSONEN.forEach((p, pi) => {
    const lieblings: AusloeserCode[] = [['C', 'A', 'D'], ['C', 'F', 'A'], ['B', 'E', 'D']][pi] as AusloeserCode[]
    for (const d of alleTage()) {
      const w = wocheVon(d)
      const strat = istStrategieWoche(w)
      if (rnd() < 0.07) continue // ab und zu fehlt ein Tag
      const echt = tagHolen(p.id, d)
      if (echt && !echt.test) continue // echte Einträge nie überschreiben
      const besser = strat ? 0.08 + (w - 2) * 0.05 : 0 // Wirkung der Strategie, wächst leicht
      const t = leererTag(p.id, d, true)
      t.geplant = r(3, 7)
      t.erledigt = Math.min(t.geplant, Math.round(t.geplant * Math.min(1, 0.4 + besser * 1.5 + rnd() * 0.4)))
      t.startverzoegerung_min = Math.max(0, Math.round((r(15, 60) * (1 - besser)) / 5) * 5)
      t.aufgeschoben_min = Math.max(0, Math.round((r(45, 150) * (1 - besser)) / 15) * 15)
      t.handy_min = Math.max(30, Math.round((r(150, 300) * (1 - (p.strategie === 'handyfrei' ? besser * 1.3 : besser * 0.5))) / 5) * 5)
      t.stress = Math.max(1, Math.min(10, r(4, 8) - (strat ? r(0, 2) : 0)))
      t.fokus = Math.max(1, Math.min(10, r(3, 6) + (strat ? r(1, 3) : 0)))
      t.notiz = rnd() < 0.3 ? wahl(['Lange in der Bibliothek gewesen.', 'Viel abgelenkt durch den Gruppenchat.', 'Guter Start am Morgen.', 'Müde nach dem Training.']) : ''
      if (rnd() < 0.15) {
        t.nachgetragen = true
        t.nachgetragen_am = new Date(`${plusTage(d, r(1, 3))}T19:30:00`).toISOString()
      }
      if (strat) {
        t.strategie_angewendet = wahl(['ja', 'ja', 'ja', 'teilweise', 'nein'] as const)
        if (p.strategie === 'accountability') {
          const n = t.geplant
          t.tagesziele = Array.from({ length: n }, (_, i) => ({ id: neueId(), text: `Ziel ${i + 1}`, erledigt: i < (t.erledigt ?? 0) }))
          t.geplant = null
          t.erledigt = null
          t.strategie_werte = { ziele_geschickt: rnd() < 0.85, checkin_gemacht: rnd() < 0.75 }
        }
        if (p.strategie === 'pomodoro') {
          const n = r(2, 8)
          for (let i = 0; i < n; i++)
            ereignisse.push({ ...basis, id: neueId(), person: p.id, typ: i % 4 === 3 ? 'pomodoro_manuell' : 'pomodoro_fertig', zeitpunkt: zeitpunktAus(d, hhmm(9 + i, 25)), dauer_min: 25, nachgetragen: false })
        }
        if (p.strategie === 'handyfrei') {
          const n = r(1, 4)
          for (let i = 0; i < n; i++)
            ereignisse.push({ ...basis, id: neueId(), person: p.id, typ: 'handyfrei_block', zeitpunkt: zeitpunktAus(d, hhmm(8 + i * 2, 15)), dauer_min: r(30, 110), nachgetragen: false })
          const g = r(0, 5)
          for (let i = 0; i < g; i++)
            ereignisse.push({ ...basis, id: neueId(), person: p.id, typ: 'handy_griff', zeitpunkt: zeitpunktAus(d, hhmm(9 + i, 40)), dauer_min: null, nachgetragen: false })
        }
      }
      tage.push(t)
      const nA = Math.max(0, r(1, 4) - (strat ? r(0, 2) : 0))
      for (let i = 0; i < nA; i++) {
        const code = rnd() < 0.65 ? wahl(lieblings) : wahl(CODES)
        ausloeser.push({
          ...basis, id: neueId(), person: p.id, zeitpunkt: zeitpunktAus(d, hhmm(r(8, 21), r(0, 59))), code,
          anderes_text: code === 'G' ? 'Spontaner Besuch' : '', sollte_tun: i === 0 && rnd() < 0.4 ? 'Mathe-Aufgaben lösen' : '',
          stattdessen: i === 0 && rnd() < 0.4 ? 'Videos geschaut' : '', gefuehl: i === 0 && rnd() < 0.3 ? 'unruhig' : '', nachgetragen: false,
        })
      }
    }
    for (const w of [1, 2, 3, 4]) {
      const echt = reflexionHolen(p.id, w)
      if (echt && !echt.test) continue
      reflexionen.push({
        ...basis, person: p.id, woche: w,
        antwort_gut: w === 1 ? 'Ich habe meine Muster genauer beobachtet.' : 'Die Strategie hat mir geholfen, schneller anzufangen.',
        antwort_aufgeschoben: 'Vor allem am Abend, wenn ich müde war.',
        strategie_einhaltung: istStrategieWoche(w) ? r(5, 9) : null,
        antwort_schwierig: istStrategieWoche(w) ? 'Unterbrechungen durch andere.' : '',
        antwort_aufgefallen: 'Ich schiebe vor allem unklare Aufgaben auf.',
        antwort_aendern: 'Aufgaben am Vorabend kleiner aufteilen.',
        kernaussage: w === 1 ? 'Ohne Plan verliere ich viel Zeit am Handy.' : `Woche ${w}: Die Strategie wirkt, wenn ich sie früh am Tag starte.`,
        sprachmemo_datei: `W${w}_${p.vorname}.m4a`,
        zitat_idee: '«Anfangen ist das Schwierigste.»',
        nachgetragen: false,
      })
    }
  })

  await testdatenAblegen({ tageseintraege: tage, ausloeser, strategie_ereignisse: ereignisse, wochenreflexionen: reflexionen })
  return tage.length
}
