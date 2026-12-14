// Strategie-Werte pro Woche als Tabellenspalten (für App und PDF)
import { personById } from '../config'
import { istStrategieWoche, tageDerWoche, WOCHEN } from './datum'
import { strategieKennzahlen } from './berechnung'
import { reflexionHolen } from './store'
import { zahl } from './format'

export const tageOhneStrategie = () => WOCHEN.filter((w) => !istStrategieWoche(w)).flatMap(tageDerWoche)
export const tageMitStrategie = () => WOCHEN.filter(istStrategieWoche).flatMap(tageDerWoche)

export function strategieSpalten(person: string): { titel: string; wert: (w: number) => string }[] {
  const p = personById(person)
  const sk = (w: number) => strategieKennzahlen(person, tageDerWoche(w))
  const proTag = (n: number, t: number) => (t ? zahl(n / t) : '–')
  const basis = [
    { titel: 'Angewendet (ja/teilw./nein)', wert: (w: number) => { const a = sk(w).angewendet; return `${a.ja}/${a.teilweise}/${a.nein}` } },
    { titel: 'Einhaltung (1–10)', wert: (w: number) => { const r = reflexionHolen(person, w)?.strategie_einhaltung; return r == null ? '–' : String(r) } },
  ]
  if (p.strategie === 'pomodoro')
    return [
      { titel: 'Pomodoros', wert: (w) => String(sk(w).pomodoros) },
      { titel: 'Ø pro Tag', wert: (w) => proTag(sk(w).pomodoros, sk(w).tageMitEintrag) },
      ...basis,
    ]
  if (p.strategie === 'handyfrei')
    return [
      { titel: 'Handyfreie Blöcke', wert: (w) => String(sk(w).handyfrei_bloecke) },
      { titel: 'Min. handyfrei', wert: (w) => String(sk(w).handyfrei_min) },
      { titel: 'Griffe zum Handy', wert: (w) => String(sk(w).handy_griffe) },
      { titel: 'Griffe Ø pro Tag', wert: (w) => proTag(sk(w).handy_griffe, sk(w).tageMitEintrag) },
      ...basis,
    ]
  return [
    { titel: 'Ziele geplant', wert: (w) => String(sk(w).ziele_anzahl) },
    { titel: 'Ziele erledigt', wert: (w) => String(sk(w).ziele_erledigt) },
    { titel: 'Accountability-Quote', wert: (w) => (sk(w).ziele_anzahl ? `${zahl((sk(w).ziele_erledigt / sk(w).ziele_anzahl) * 100, 0)} %` : '–') },
    { titel: 'Tage Ziele geschickt', wert: (w) => String(sk(w).ziele_geschickt) },
    { titel: 'Tage Check-in', wert: (w) => String(sk(w).checkin_gemacht) },
    ...basis,
  ]
}

