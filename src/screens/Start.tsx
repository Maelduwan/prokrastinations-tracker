import { CONFIG, personById, STRATEGIEN } from '../config'
import {
  ANZAHL_WOCHEN, formatDatum, formatKurz, formatLang, heute, imZeitraum, istStrategieWoche, simTage, wochentag, wocheVon,
} from '../lib/datum'
import { offeneTage, tagStatus, type TagStatus } from '../lib/berechnung'
import { alle, reflexionHolen, useDaten } from '../lib/store'
import { gehe } from '../lib/navigation'
import { GrossButton, Hinweis, Karte, StatusAnzeige, cx } from '../components/ui'
import { PomodoroSchnell } from '../strategien/Pomodoro'
import { HandyfreiSchnell } from '../strategien/Handyfrei'
import { AccountabilityFelder } from '../strategien/Accountability'

export const STATUS_TEXT: Record<TagStatus, string> = { vollstaendig: '✓ vollständig', teilweise: 'teilweise', fehlt: 'offen' }

export function StatusPunkt({ s }: { s: TagStatus }) {
  return (
    <span
      className={cx(
        'shrink-0 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium',
        s === 'vollstaendig' && 'bg-teal-100 text-teal-800 dark:bg-teal-900 dark:text-teal-100',
        s === 'teilweise' && 'bg-amber-100 text-amber-900 dark:bg-amber-900 dark:text-amber-100',
        s === 'fehlt' && 'bg-stone-200 text-stone-700 dark:bg-stone-800 dark:text-stone-300',
      )}
    >
      {STATUS_TEXT[s]}
    </span>
  )
}

export default function Start({ person }: { person: string }) {
  useDaten()
  const p = personById(person)
  const strategie = STRATEGIEN[p.strategie]
  const h = heute()
  const w = wocheVon(h)
  const laeuft = imZeitraum(h)
  const vorher = h < CONFIG.startDatum
  const mitStrategie = laeuft && istStrategieWoche(w)
  const offen = offeneTage(person)
  const sonntag = wochentag(h) === 6
  const testdaten = alle('tageseintraege').some((t) => t.test) || alle('ausloeser').some((a) => a.test)
  // Reflexion der letzten abgeschlossenen Woche noch offen?
  const reflexionWoche = laeuft ? (sonntag ? w : w - 1) : vorher ? 0 : ANZAHL_WOCHEN
  const reflexionOffen = reflexionWoche >= 1 && !reflexionHolen(person, reflexionWoche)?.kernaussage

  let wochenText = ''
  if (vorher) wochenText = `Start am ${formatLang(CONFIG.startDatum)}`
  else if (!laeuft) wochenText = 'Experiment abgeschlossen – Einträge weiterhin möglich'
  else if (mitStrategie) wochenText = `Woche ${w} von ${ANZAHL_WOCHEN} – Strategie: ${strategie.titel}`
  else wochenText = `Woche ${w} von ${ANZAHL_WOCHEN} – Ausgangslage (ohne Strategie)`

  return (
    <>
      <header className="safe-oben mx-auto max-w-xl px-4 pt-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold">Hallo {p.vorname}</h1>
            <p className="text-sm text-stone-600 dark:text-stone-400">{wochenText}</p>
          </div>
          <div className="pt-1">
            <StatusAnzeige />
          </div>
        </div>
      </header>
      <main className="safe-unten mx-auto max-w-xl space-y-4 px-4 pt-4">
        {simTage() !== 0 && <Hinweis ton="warn">Testmodus: Das Datum ist simuliert ({formatDatum(h)}).</Hinweis>}
        {testdaten && (
          <Hinweis ton="warn">
            Es sind Testdaten vorhanden. Vor dem echten Start in den <button className="font-semibold underline" onClick={() => gehe('einstellungen')}>Einstellungen</button> löschen.
          </Hinweis>
        )}

        {laeuft && (
          <div className="flex items-center justify-between rounded-2xl bg-white px-4 py-3 ring-1 ring-stone-200 dark:bg-stone-900 dark:ring-stone-800">
            <div>
              <p className="text-xs text-stone-500 dark:text-stone-400">Heute</p>
              <p className="font-medium">{formatLang(h)}</p>
            </div>
            <StatusPunkt s={tagStatus(person, h)} />
          </div>
        )}

        {offen.length > 0 && (
          <Karte titel={`${offen.length} ${offen.length === 1 ? 'Tag' : 'Tage'} offen – jetzt ausfüllen`}>
            <div className="flex flex-wrap gap-2">
              {offen.map((d) => (
                <button
                  key={d}
                  onClick={() => gehe(`tag/${d}`)}
                  className={cx(
                    'min-h-11 rounded-xl px-3 text-sm font-medium ring-1',
                    tagStatus(person, d) === 'teilweise'
                      ? 'bg-amber-50 ring-amber-300 dark:bg-amber-950 dark:ring-amber-800'
                      : 'bg-stone-50 ring-stone-300 dark:bg-stone-900 dark:ring-stone-700',
                  )}
                >
                  {formatKurz(d)}
                </button>
              ))}
            </div>
          </Karte>
        )}

        {mitStrategie && p.strategie === 'pomodoro' && <PomodoroSchnell person={person} />}
        {mitStrategie && p.strategie === 'handyfrei' && <HandyfreiSchnell person={person} />}
        {mitStrategie && p.strategie === 'accountability' && (
          <Karte titel="Accountability">
            <AccountabilityFelder person={person} datum={h} />
          </Karte>
        )}

        <div className="space-y-3">
          <GrossButton onClick={() => gehe('ausloeser')} disabled={!laeuft} unter="Tagsüber, in 5 Sekunden">
            Auslöser jetzt erfassen
          </GrossButton>
          <GrossButton onClick={() => gehe(`tag/${h}`)} disabled={!laeuft} art="zweit" unter="Abends, ca. 1 Minute">
            Tageseintrag
          </GrossButton>
          <GrossButton
            onClick={() => gehe(reflexionWoche >= 1 ? `woche/${reflexionWoche}` : 'woche')}
            disabled={vorher}
            art="zweit"
            hervor={(sonntag && laeuft) || reflexionOffen}
            unter={reflexionOffen ? `Woche ${reflexionWoche} ist noch offen` : sonntag ? 'Heute ist Sonntag' : 'Einmal pro Woche, sonntags'}
          >
            Wochenreflexion
          </GrossButton>
        </div>

        {vorher && (
          <Hinweis>
            Das Experiment hat noch nicht begonnen. Zum Ausprobieren in den Einstellungen den Testmodus nutzen (Datum simulieren, Beispieldaten).
          </Hinweis>
        )}

        <nav className="grid grid-cols-2 gap-2 pt-2 text-sm">
          {[
            ['Kalender', 'kalender'],
            ['Auswertung', 'auswertung'],
            ['Export', 'export'],
            ['Person wechseln', 'einstellungen'],
          ].map(([t, z]) => (
            <button key={z} onClick={() => gehe(z)} className="min-h-12 rounded-xl px-3 text-stone-700 ring-1 ring-stone-200 active:bg-stone-200 dark:text-stone-300 dark:ring-stone-800 dark:active:bg-stone-800">
              {t}
            </button>
          ))}
        </nav>
      </main>
    </>
  )
}
