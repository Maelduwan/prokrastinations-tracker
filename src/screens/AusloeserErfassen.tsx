import { useState } from 'react'
import { AUSLOESER_CODES, type AusloeserCode } from '../config'
import { formatLang, heute, istErfassbar, istNachtraeglich, jetzt, uhrzeit, uhrzeitVon, zeitpunktAus } from '../lib/datum'
import { ausloeserAendern, ausloeserNeu, holen, useDaten } from '../lib/store'
import { ausloeserDesTages } from '../lib/berechnung'
import { gehe, zurueck } from '../lib/navigation'
import { melde } from '../lib/meldung'
import { Feld, Hinweis, Karte, Klappe, KleinButton, Kopf, Seite, TextFeld, cx } from '../components/ui'

export function codeText(c: AusloeserCode) {
  return AUSLOESER_CODES.find((x) => x.code === c)!.text
}

export default function AusloeserErfassen({ person, datum: datumParam, id: idParam }: { person: string; datum?: string; id?: string }) {
  useDaten()
  const datum = datumParam || heute()
  const istHeute = datum === heute()
  const [id, setId] = useState<string | null>(idParam ?? null)
  const a = id ? holen('ausloeser', id) : undefined
  const [zeitManuell, setZeitManuell] = useState<string | null>(a ? uhrzeitVon(a.zeitpunkt) : istHeute ? null : '12:00')
  const zeitAnzeige = zeitManuell ?? uhrzeit(jetzt())

  if (!istErfassbar(datum))
    return (
      <>
        <Kopf titel="Auslöser erfassen" />
        <Seite>
          <Hinweis ton="warn">Für {formatLang(datum)} kann (noch) nichts erfasst werden: nur Tage im Zeitraum und nicht in der Zukunft.</Hinweis>
        </Seite>
      </>
    )

  const waehlen = (code: AusloeserCode) => {
    if (a) {
      ausloeserAendern(a.id, { code })
    } else {
      const zp = zeitManuell ? zeitpunktAus(datum, zeitManuell) : jetzt().toISOString()
      const neu = ausloeserNeu(person, zp, code, !istHeute && istNachtraeglich(datum))
      setId(neu)
      if (!zeitManuell) setZeitManuell(uhrzeit(jetzt()))
    }
    melde(`Auslöser ${code} gespeichert ✓`)
  }
  const zeitAendern = (z: string) => {
    setZeitManuell(z)
    if (a && z) ausloeserAendern(a.id, { zeitpunkt: zeitpunktAus(datum, z) })
  }
  const weiterer = () => {
    setId(null)
    setZeitManuell(istHeute ? null : zeitManuell)
  }
  const tagesliste = ausloeserDesTages(person, datum)

  return (
    <>
      <Kopf titel={a && idParam ? 'Auslöser bearbeiten' : 'Auslöser erfassen'} unter={formatLang(datum)} />
      <Seite>
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-white px-4 py-2 ring-1 ring-stone-200 dark:bg-stone-900 dark:ring-stone-800">
          <span className="text-sm text-stone-600 dark:text-stone-400">{istHeute && !zeitManuell ? 'Uhrzeit (automatisch)' : 'Uhrzeit'}</span>
          <input
            type="time"
            value={zeitAnzeige}
            onChange={(e) => zeitAendern(e.target.value)}
            className="min-h-11 rounded-lg bg-transparent px-2 text-lg font-semibold tabular-nums outline-none"
          />
        </div>

        <div className="grid gap-2" role="radiogroup" aria-label="Auslöser-Code">
          {AUSLOESER_CODES.map((c) => {
            const aktiv = a?.code === c.code
            return (
              <button
                key={c.code}
                role="radio"
                aria-checked={aktiv}
                onClick={() => waehlen(c.code)}
                className={cx(
                  'flex min-h-14 items-center gap-3 rounded-2xl px-3 text-left ring-1 transition active:scale-[0.99]',
                  aktiv ? 'bg-teal-700 text-white ring-teal-700 dark:bg-teal-600' : 'bg-white ring-stone-200 dark:bg-stone-900 dark:ring-stone-800',
                )}
              >
                <span className={cx('grid size-10 shrink-0 place-items-center rounded-xl text-lg font-bold', aktiv ? 'bg-white/20' : 'bg-stone-100 dark:bg-stone-800')}>
                  {c.code}
                </span>
                <span className="text-[15px] font-medium leading-snug">{c.text}</span>
              </button>
            )
          })}
        </div>

        {a && (
          <Karte>
            <p className="mb-3 text-sm text-teal-800 dark:text-teal-300">
              ✓ Gespeichert: <b>{a.code}</b> um {uhrzeitVon(a.zeitpunkt)}. Alles Weitere ist freiwillig.
            </p>
            <div className="space-y-3">
              {a.code === 'G' && (
                <TextFeld label="Was war es?" wert={a.anderes_text} onSpeichern={(v) => ausloeserAendern(a.id, { anderes_text: v })} placeholder="kurz beschreiben" />
              )}
              <Klappe titel="Mehr dazu (optional)" offen={!!(a.sollte_tun || a.stattdessen || a.gefuehl)}>
                <TextFeld label="Was hätte ich tun sollen?" wert={a.sollte_tun} onSpeichern={(v) => ausloeserAendern(a.id, { sollte_tun: v })} />
                <TextFeld label="Was mache ich stattdessen?" wert={a.stattdessen} onSpeichern={(v) => ausloeserAendern(a.id, { stattdessen: v })} />
                <TextFeld label="Wie fühle ich mich?" wert={a.gefuehl} onSpeichern={(v) => ausloeserAendern(a.id, { gefuehl: v })} />
              </Klappe>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <KleinButton onClick={weiterer}>Weiteren erfassen</KleinButton>
              <KleinButton aktiv onClick={zurueck}>Fertig</KleinButton>
            </div>
            <button
              className="mt-3 min-h-11 w-full text-sm text-red-700 dark:text-red-400"
              onClick={() => {
                ausloeserAendern(a.id, { geloescht: true })
                melde('Auslöser gelöscht')
                weiterer()
              }}
            >
              Diesen Auslöser löschen
            </button>
          </Karte>
        )}

        {tagesliste.length > 0 && (
          <Karte titel="Auslöser an diesem Tag">
            <ul className="divide-y divide-stone-100 dark:divide-stone-800">
              {tagesliste.map((x) => (
                <li key={x.id}>
                  <button
                    onClick={() => {
                      setId(x.id)
                      setZeitManuell(uhrzeitVon(x.zeitpunkt))
                      window.scrollTo(0, 0)
                    }}
                    className={cx('flex min-h-11 w-full items-center gap-3 py-1 text-left text-sm', x.id === id && 'font-semibold')}
                  >
                    <span className="w-12 tabular-nums text-stone-500">{uhrzeitVon(x.zeitpunkt)}</span>
                    <span className="grid size-7 place-items-center rounded-lg bg-stone-100 font-bold dark:bg-stone-800">{x.code}</span>
                    <span className="truncate">{x.code === 'G' && x.anderes_text ? x.anderes_text : codeText(x.code)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </Karte>
        )}
        {!istHeute && (
          <Feld label="">
            <KleinButton onClick={() => gehe(`tag/${datum}`)} className="w-full">Zum Tageseintrag dieses Tages</KleinButton>
          </Feld>
        )}
      </Seite>
    </>
  )
}
