import { personById, STRATEGIEN } from '../config'
import { formatTagMonat, heute, istNachtraeglich, istStrategieWoche, tageDerWoche, WOCHEN, wocheVon, imZeitraum, ANZAHL_WOCHEN } from '../lib/datum'
import { reflexionAendern, reflexionHolen, useDaten } from '../lib/store'
import { ausloeserHaeufigkeit, haeufigsterCode, wocheBereitsBegonnen } from '../lib/berechnung'
import { gehe } from '../lib/navigation'
import type { Wochenreflexion as R } from '../lib/types'
import { Feld, Hinweis, Karte, Kopf, Seite, Slider, TextFeld, cx } from '../components/ui'
import { codeText } from './AusloeserErfassen'

export default function Wochenreflexion({ person, woche }: { person: string; woche?: number }) {
  useDaten()
  const p = personById(person)
  const h = heute()
  const aktuell = imZeitraum(h) ? wocheVon(h) : h > tageDerWoche(ANZAHL_WOCHEN).at(-1)! ? ANZAHL_WOCHEN : 1
  const w = woche && WOCHEN.includes(woche) ? woche : aktuell
  const tage = tageDerWoche(w)
  const r = reflexionHolen(person, w)
  const nach = istNachtraeglich(tage[tage.length - 1])
  const setze = (patch: Partial<R>) => reflexionAendern(person, w, patch, nach)
  const haeufig = haeufigsterCode(ausloeserHaeufigkeit(person, tage))
  const begonnen = wocheBereitsBegonnen(w)

  return (
    <>
      <Kopf titel={`Wochenreflexion Woche ${w}`} unter={`${formatTagMonat(tage[0])} – ${formatTagMonat(tage[tage.length - 1])}${istStrategieWoche(w) ? ` · ${STRATEGIEN[p.strategie].titel}` : ' · Ausgangslage'}`} />
      <Seite>
        <div className="grid grid-cols-4 gap-2">
          {WOCHEN.map((x) => (
            <button
              key={x}
              disabled={!wocheBereitsBegonnen(x)}
              onClick={() => gehe(`woche/${x}`)}
              className={cx(
                'min-h-11 rounded-xl text-sm font-medium ring-1 disabled:opacity-30',
                x === w ? 'bg-teal-700 text-white ring-teal-700 dark:bg-teal-600' : 'bg-white ring-stone-200 dark:bg-stone-900 dark:ring-stone-800',
              )}
            >
              W{x}
              {reflexionHolen(person, x)?.kernaussage ? ' ✓' : ''}
            </button>
          ))}
        </div>
        {!begonnen ? (
          <Hinweis ton="warn">Diese Woche hat noch nicht begonnen.</Hinweis>
        ) : (
          <>
            <Karte titel="1. Was hat diese Woche gut funktioniert?">
              <TextFeld wert={r?.antwort_gut ?? ''} onSpeichern={(v) => setze({ antwort_gut: v })} mehrzeilig />
            </Karte>
            <Karte titel="2. Wann und warum habe ich trotzdem aufgeschoben?">
              <TextFeld wert={r?.antwort_aufgeschoben ?? ''} onSpeichern={(v) => setze({ antwort_aufgeschoben: v })} mehrzeilig />
              <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">
                Häufigster Auslöser dieser Woche: {haeufig ? <b>{haeufig} – {codeText(haeufig)}</b> : 'noch keine erfasst'}
              </p>
            </Karte>
            {istStrategieWoche(w) && (
              <Karte titel="3. Wie gut konnte ich meine Strategie einhalten?">
                <div className="space-y-4">
                  <Slider label="Einhaltung" wert={r?.strategie_einhaltung ?? null} onChange={(v) => setze({ strategie_einhaltung: v })} links="1 = gar nicht" rechts="10 = vollständig" />
                  <TextFeld label="Was hat es schwierig gemacht?" wert={r?.antwort_schwierig ?? ''} onSpeichern={(v) => setze({ antwort_schwierig: v })} mehrzeilig />
                </div>
              </Karte>
            )}
            <Karte titel={`${istStrategieWoche(w) ? 4 : 3}. Was ist mir an mir selbst aufgefallen?`}>
              <TextFeld wert={r?.antwort_aufgefallen ?? ''} onSpeichern={(v) => setze({ antwort_aufgefallen: v })} mehrzeilig />
            </Karte>
            <Karte titel={`${istStrategieWoche(w) ? 5 : 4}. Was ändere ich nächste Woche (im Rahmen der Strategie)?`}>
              <div className="space-y-4">
                <TextFeld wert={r?.antwort_aendern ?? ''} onSpeichern={(v) => setze({ antwort_aendern: v })} mehrzeilig />
                <TextFeld label="Kernaussage in einem Satz" wert={r?.kernaussage ?? ''} onSpeichern={(v) => setze({ kernaussage: v })} />
                <TextFeld
                  label="Dateiname der Sprachmemo"
                  wert={r?.sprachmemo_datei ?? ''}
                  onSpeichern={(v) => setze({ sprachmemo_datei: v })}
                  placeholder={`z. B. W${w}_${p.vorname}.m4a`}
                  hinweis="Die Sprachmemo wird separat mit dem Handy aufgenommen."
                />
                <TextFeld label="Zitat-Idee für den Podcast" wert={r?.zitat_idee ?? ''} onSpeichern={(v) => setze({ zitat_idee: v })} />
              </div>
            </Karte>
            <Feld label="">
              <p className="text-center text-xs text-stone-500">Alles wird automatisch gespeichert.</p>
            </Feld>
          </>
        )}
      </Seite>
    </>
  )
}
