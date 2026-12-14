import { AUSLOESER_CODES, personById, STRATEGIEN, type AusloeserCode } from '../config'
import { formatLang, istErfassbar, istStrategieWoche, uhrzeitVon, wocheVon } from '../lib/datum'
import { tagAendern, tagHolen, useDaten } from '../lib/store'
import { aufgabenDesTages, ausloeserDesTages, fehlendeFelder, quote, strategieDesTages, tagStatus } from '../lib/berechnung'
import { gehe, zurueck } from '../lib/navigation'
import { melde } from '../lib/meldung'
import type { StrategieWerte, Tageseintrag as Tag } from '../lib/types'
import { Feld, Hinweis, Karte, KleinButton, Kopf, Segment, Seite, Slider, Stepper, TextFeld, cx } from '../components/ui'
import { AccountabilityFelder } from '../strategien/Accountability'
import { StatusPunkt } from './Start'
import { codeText } from './AusloeserErfassen'

export default function Tageseintrag({ person, datum }: { person: string; datum: string }) {
  useDaten()
  const p = personById(person)
  if (!datum || !istErfassbar(datum))
    return (
      <>
        <Kopf titel="Tageseintrag" />
        <Seite>
          <Hinweis ton="warn">
            {datum ? `${formatLang(datum)} kann nicht ausgefüllt werden` : 'Kein Datum gewählt'}: nur Tage im Zeitraum und nicht in der Zukunft.
          </Hinweis>
        </Seite>
      </>
    )

  const tag = tagHolen(person, datum)
  const w = wocheVon(datum)
  const mitStrategie = istStrategieWoche(w)
  const setze = (patch: Partial<Tag>) => tagAendern(person, datum, patch)
  const a = aufgabenDesTages(tag, person)
  const q = quote(a.geplant, a.erledigt)
  const timed = ausloeserDesTages(person, datum)
  const codes = tag?.codes ?? []
  const fehlend = fehlendeFelder(tag, person, datum)
  const s = strategieDesTages(person, datum, tag)
  const sw = tag?.strategie_werte ?? {}
  const setzeSw = (patch: StrategieWerte) => setze({ strategie_werte: { ...sw, ...patch } })
  const ohneOverride = (k: keyof StrategieWerte) => {
    const rest = { ...sw }
    delete rest[k]
    setze({ strategie_werte: rest })
  }
  const autoHinweis = (k: keyof StrategieWerte, text: string) =>
    sw[k] != null ? (
      <button className="text-xs text-teal-700 underline dark:text-teal-400" onClick={() => ohneOverride(k)}>
        angepasst · zurück auf automatisch
      </button>
    ) : (
      <span className="text-xs text-stone-500">{text}</span>
    )

  return (
    <>
      <Kopf titel="Tageseintrag" unter={`${formatLang(datum)} · Woche ${w}`} />
      <Seite>
        <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
          <StatusPunkt s={tagStatus(person, datum)} />
        </div>

        <Karte titel="Aufgaben">
          <div className="space-y-4">
            <Stepper
              label="Geplante Aufgaben"
              wert={a.geplant}
              min={0}
              max={10}
              onChange={(v) => setze({ geplant: v, ...(a.erledigt != null && a.erledigt > v ? { erledigt: v } : {}) })}
              rechts={a.automatisch && tag?.geplant == null ? <span className="text-xs text-teal-700 dark:text-teal-400">aus Tageszielen</span> : undefined}
            />
            <Stepper
              label="Erledigte Aufgaben"
              wert={a.erledigt}
              min={0}
              max={a.geplant ?? 10}
              onChange={(v) => setze({ erledigt: v })}
              rechts={a.automatisch && tag?.erledigt == null ? <span className="text-xs text-teal-700 dark:text-teal-400">aus Tageszielen</span> : undefined}
            />
            <div className="flex items-center justify-between rounded-xl bg-stone-100 px-3 py-2 dark:bg-stone-800">
              <span className="text-sm">Erledigungsquote</span>
              <span className="text-xl font-semibold tabular-nums">{q == null ? '–' : `${Math.round(q)} %`}</span>
            </div>
            {p.strategie === 'accountability' && (tag?.geplant != null || tag?.erledigt != null) && (tag?.tagesziele.length ?? 0) > 0 && (
              <button className="text-xs text-teal-700 underline dark:text-teal-400" onClick={() => setze({ geplant: null, erledigt: null })}>
                Wieder aus den Tageszielen übernehmen
              </button>
            )}
          </div>
        </Karte>

        <Karte titel="Zeit">
          <div className="space-y-4">
            <Stepper
              label="Startverzögerung"
              einheit="Min."
              schritt={5}
              max={600}
              wert={tag?.startverzoegerung_min ?? null}
              onChange={(v) => setze({ startverzoegerung_min: v })}
              hinweis="Differenz zwischen geplantem und tatsächlichem Beginn der wichtigsten Aufgabe"
            />
            <Stepper
              label="Aufgeschobene Zeit (geschätzt)"
              einheit="Min."
              schritt={15}
              max={900}
              wert={tag?.aufgeschoben_min ?? null}
              onChange={(v) => setze({ aufgeschoben_min: v })}
            />
            <Stepper
              label="Bildschirmzeit Handy"
              einheit="Min."
              schritt={15}
              max={1440}
              wert={tag?.handy_min ?? null}
              onChange={(v) => setze({ handy_min: v })}
              hinweis="Aus iOS Bildschirmzeit / Android Digital Wellbeing (Zahl antippen zum Eintippen)"
            />
          </div>
        </Karte>

        <Karte titel="Befinden">
          <div className="space-y-5">
            <Slider label="Stress" wert={tag?.stress ?? null} onChange={(v) => setze({ stress: v })} />
            <Slider label="Fokus" wert={tag?.fokus ?? null} onChange={(v) => setze({ fokus: v })} />
          </div>
        </Karte>

        <Karte titel="Auslöser heute" rechts={<button className="min-h-11 text-sm text-teal-700 dark:text-teal-400" onClick={() => gehe(`ausloeser/${datum}`)}>+ mit Uhrzeit</button>}>
          {timed.length > 0 ? (
            <ul className="mb-3 space-y-1">
              {timed.map((x) => (
                <li key={x.id}>
                  <button onClick={() => gehe(`ausloeser/${datum}/${x.id}`)} className="flex min-h-10 w-full items-center gap-3 text-left text-sm">
                    <span className="w-12 tabular-nums text-stone-500">{uhrzeitVon(x.zeitpunkt)}</span>
                    <span className="grid size-7 place-items-center rounded-lg bg-stone-100 font-bold dark:bg-stone-800">{x.code}</span>
                    <span className="truncate">{x.code === 'G' && x.anderes_text ? x.anderes_text : codeText(x.code)}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mb-3 text-sm text-stone-500 dark:text-stone-400">Tagsüber noch keine Auslöser erfasst.</p>
          )}
          <Feld label="Fehlende noch antippen (ohne Uhrzeit)">
            <div className="flex flex-wrap gap-2">
              {AUSLOESER_CODES.map((c) => {
                const an = codes.includes(c.code)
                return (
                  <button
                    key={c.code}
                    title={c.text}
                    aria-pressed={an}
                    onClick={() => setze({ codes: an ? codes.filter((x) => x !== c.code) : ([...codes, c.code] as AusloeserCode[]) })}
                    className={cx(
                      'grid size-12 place-items-center rounded-xl text-lg font-bold ring-1',
                      an ? 'bg-teal-700 text-white ring-teal-700 dark:bg-teal-600' : 'bg-white ring-stone-200 dark:bg-stone-900 dark:ring-stone-700',
                    )}
                  >
                    {c.code}
                  </button>
                )
              })}
            </div>
          </Feld>
          <p className="mt-2 text-xs text-stone-500 dark:text-stone-400">
            {AUSLOESER_CODES.map((c) => `${c.code} ${c.text}`).join(' · ')}
          </p>
        </Karte>

        {mitStrategie && (
          <Karte titel={`Strategie: ${STRATEGIEN[p.strategie].titel}`}>
            <div className="space-y-4">
              <p className="text-xs text-stone-500 dark:text-stone-400">Bereits ausgefüllt – nur kontrollieren.</p>
              {p.strategie === 'pomodoro' && (
                <Stepper
                  label="Pomodoros"
                  wert={s.pomodoros}
                  max={30}
                  onChange={(v) => setzeSw({ pomodoros: v })}
                  rechts={autoHinweis('pomodoros', `aus Timer: ${s.pomodorosAusTimer}`)}
                />
              )}
              {p.strategie === 'handyfrei' && (
                <>
                  <Stepper label="Handyfreie Blöcke" wert={s.handyfrei_bloecke} max={30} onChange={(v) => setzeSw({ handyfrei_bloecke: v })} rechts={autoHinweis('handyfrei_bloecke', 'automatisch')} />
                  <Stepper label="Dauer handyfrei gesamt" einheit="Min." schritt={15} max={1440} wert={s.handyfrei_min} onChange={(v) => setzeSw({ handyfrei_min: v })} rechts={autoHinweis('handyfrei_min', 'automatisch')} />
                  <Stepper label="Trotzdem zum Handy gegriffen" wert={s.handy_griffe} max={100} onChange={(v) => setzeSw({ handy_griffe: v })} rechts={autoHinweis('handy_griffe', 'automatisch')} />
                  {s.laufenderBlock && <Hinweis ton="warn">Ein handyfreier Block läuft noch (Startseite).</Hinweis>}
                </>
              )}
              {p.strategie === 'accountability' && <AccountabilityFelder person={person} datum={datum} />}
              <Feld label="Strategie angewendet?">
                <Segment
                  optionen={[
                    { wert: 'ja', text: 'ja' },
                    { wert: 'teilweise', text: 'teilweise' },
                    { wert: 'nein', text: 'nein' },
                  ]}
                  wert={tag?.strategie_angewendet ?? null}
                  onChange={(v) => setze({ strategie_angewendet: v })}
                />
              </Feld>
            </div>
          </Karte>
        )}

        <Karte titel="Notiz (optional)">
          <TextFeld wert={tag?.notiz ?? ''} onSpeichern={(v) => setze({ notiz: v })} placeholder="Ein Satz zum Tag …" mehrzeilig />
        </Karte>

        {fehlend.length > 0 && (
          <Hinweis>
            Noch offen: {fehlend.join(' · ')}
            <br />
            Alles bisher Eingegebene ist bereits gespeichert.
          </Hinweis>
        )}
        <KleinButton
          aktiv
          className="min-h-14 w-full text-base"
          onClick={() => {
            melde(fehlend.length ? 'Gespeichert – später weiter ausfüllen' : 'Tageseintrag vollständig ✓')
            zurueck()
          }}
        >
          Fertig
        </KleinButton>
      </Seite>
    </>
  )
}
