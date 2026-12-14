// Ben: Pomodoro-Timer. Der Zustand liegt im localStorage (Endzeitpunkt statt Countdown),
// darum läuft der Timer auch weiter, wenn die App geschlossen oder das Handy gesperrt wird.
import { useEffect, useState } from 'react'
import { CONFIG } from '../config'
import { jetzt, heute } from '../lib/datum'
import { ereignisAendern, ereignisNeu, useDaten } from '../lib/store'
import { ereignisseDesTages, strategieDesTages } from '../lib/berechnung'
import { melde } from '../lib/meldung'
import { Karte, KleinButton, cx } from '../components/ui'

type Phase = 'bereit' | 'arbeit' | 'pause' | 'lange_pause'
interface TimerZustand {
  phase: Phase
  endet: number // ms (bezogen auf jetzt())
  runde: number // abgeschlossene Pomodoros im aktuellen 4er-Zyklus
}
const P = CONFIG.pomodoro
const key = (person: string) => `pomodoro_${person}`

function lesen(person: string): TimerZustand {
  try {
    const z = JSON.parse(localStorage.getItem(key(person)) || 'null')
    if (z && z.phase) return z
  } catch {
    /* leer */
  }
  return { phase: 'bereit', endet: 0, runde: 0 }
}
function schreiben(person: string, z: TimerZustand) {
  localStorage.setItem(key(person), JSON.stringify(z))
}

// ---- Ton + Vibration ----
let audio: AudioContext | null = null
function tonFreischalten() {
  try {
    audio ??= new AudioContext()
    if (audio.state === 'suspended') void audio.resume()
  } catch {
    /* ohne Ton */
  }
}
function signal() {
  try {
    navigator.vibrate?.([400, 150, 400, 150, 400])
  } catch {
    /* nicht überall */
  }
  if (!audio) return
  const t0 = audio.currentTime
  for (let i = 0; i < 3; i++) {
    const o = audio.createOscillator()
    const g = audio.createGain()
    o.frequency.value = 880
    g.gain.setValueAtTime(0.0001, t0 + i * 0.35)
    g.gain.exponentialRampToValueAtTime(0.3, t0 + i * 0.35 + 0.02)
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + i * 0.35 + 0.25)
    o.connect(g).connect(audio.destination)
    o.start(t0 + i * 0.35)
    o.stop(t0 + i * 0.35 + 0.3)
  }
}

/** Abgelaufene Phasen nachholen (auch wenn die App lange zu war) */
function fortschreiben(person: string, z: TimerZustand): { z: TimerZustand; klingeln: boolean } {
  let klingeln = false
  const now = jetzt().getTime()
  while (z.phase !== 'bereit' && now >= z.endet) {
    if (now - z.endet < 120000) klingeln = true
    if (z.phase === 'arbeit') {
      ereignisNeu(person, 'pomodoro_fertig', new Date(z.endet).toISOString(), P.arbeitMin)
      const runde = z.runde + 1
      const lang = runde >= P.rundenBisLangePause
      z = {
        phase: lang ? 'lange_pause' : 'pause',
        endet: z.endet + (lang ? P.langePauseMin : P.kurzePauseMin) * 60000,
        runde: lang ? 0 : runde,
      }
      melde('Pomodoro geschafft ✓ – Pause!')
    } else {
      z = { ...z, phase: 'bereit', endet: 0 }
    }
  }
  return { z, klingeln }
}

const mmss = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000))
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

export function PomodoroSchnell({ person }: { person: string }) {
  useDaten()
  const [z, setZ] = useState(() => lesen(person))
  const [, tick] = useState(0)

  useEffect(() => {
    const pruefen = () => {
      const alt = lesen(person)
      const { z: neu, klingeln } = fortschreiben(person, alt)
      if (neu !== alt) schreiben(person, neu)
      if (klingeln) signal()
      setZ(neu)
      tick((t) => t + 1)
    }
    pruefen()
    const iv = setInterval(pruefen, 1000)
    document.addEventListener('visibilitychange', pruefen)
    return () => {
      clearInterval(iv)
      document.removeEventListener('visibilitychange', pruefen)
    }
  }, [person])

  // Restzeit im Tab-Titel
  useEffect(() => {
    const rest = z.phase === 'bereit' ? '' : mmss(z.endet - jetzt().getTime())
    document.title = rest ? `${rest} · Tracker` : 'Prokrastinations-Tracker'
    return () => {
      document.title = 'Prokrastinations-Tracker'
    }
  })

  const setzen = (n: TimerZustand) => {
    schreiben(person, n)
    setZ(n)
  }
  const starten = () => {
    tonFreischalten()
    setzen({ phase: 'arbeit', endet: jetzt().getTime() + P.arbeitMin * 60000, runde: z.runde })
  }
  const abbrechen = () => setzen({ ...z, phase: 'bereit', endet: 0 })
  const plusEins = () => {
    ereignisNeu(person, 'pomodoro_manuell', jetzt().toISOString(), P.arbeitMin)
    melde('+1 Pomodoro gezählt')
  }
  const minusEins = () => {
    const letzte = ereignisseDesTages(person, heute()).filter((e) => e.typ === 'pomodoro_manuell').pop()
    if (letzte) {
      ereignisAendern(letzte.id, { geloescht: true })
      melde('Manuellen Pomodoro entfernt')
    }
  }

  const s = strategieDesTages(person, heute())
  const rest = z.endet - jetzt().getTime()
  const gesamt = (z.phase === 'arbeit' ? P.arbeitMin : z.phase === 'pause' ? P.kurzePauseMin : P.langePauseMin) * 60000
  const anteil = z.phase === 'bereit' ? 0 : 1 - rest / gesamt
  const phasenText = {
    bereit: z.runde ? `Bereit für Runde ${z.runde + 1} von ${P.rundenBisLangePause}` : 'Bereit',
    arbeit: `Arbeiten – Runde ${z.runde + 1} von ${P.rundenBisLangePause}`,
    pause: 'Kurze Pause',
    lange_pause: 'Lange Pause',
  }[z.phase]

  return (
    <Karte titel="Pomodoro" rechts={<span className="text-sm text-stone-500 dark:text-stone-400">Heute: <b className="text-stone-900 dark:text-stone-100">{s.pomodoros}</b></span>}>
      <div className="flex items-center gap-4">
        <div className="relative grid size-28 shrink-0 place-items-center">
          <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90">
            <circle cx="50" cy="50" r="44" fill="none" strokeWidth="8" className="stroke-stone-200 dark:stroke-stone-800" />
            <circle
              cx="50" cy="50" r="44" fill="none" strokeWidth="8" strokeLinecap="round"
              className={z.phase === 'arbeit' ? 'stroke-teal-600' : 'stroke-amber-500'}
              strokeDasharray={`${anteil * 276.5} 276.5`}
            />
          </svg>
          <span className="text-2xl font-semibold tabular-nums">{z.phase === 'bereit' ? mmss(P.arbeitMin * 60000) : mmss(rest)}</span>
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <p className={cx('text-sm font-medium', z.phase !== 'arbeit' && z.phase !== 'bereit' && 'text-amber-700 dark:text-amber-400')}>{phasenText}</p>
          {z.phase === 'bereit' ? (
            <KleinButton aktiv onClick={starten} className="w-full text-base">▶ Pomodoro starten</KleinButton>
          ) : z.phase === 'arbeit' ? (
            <KleinButton onClick={abbrechen} className="w-full">Abbrechen (zählt nicht)</KleinButton>
          ) : (
            <KleinButton onClick={abbrechen} className="w-full">Pause überspringen</KleinButton>
          )}
        </div>
      </div>
      <div className="mt-3 flex gap-2">
        <KleinButton onClick={plusEins} className="flex-1">+1 Pomodoro (ohne Timer)</KleinButton>
        <KleinButton onClick={minusEins} className="px-3" aria-label="Letzten manuellen Pomodoro entfernen">−1</KleinButton>
      </div>
      <p className="mt-2 text-xs text-stone-500 dark:text-stone-400">
        Der Timer läuft auch bei geschlossener App weiter. Ton und Vibration kommen nur, wenn die App offen ist (iPhone: kein Vibrieren).
      </p>
    </Karte>
  )
}
