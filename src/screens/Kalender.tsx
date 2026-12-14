import { CONFIG } from '../config'
import { alleTage, formatTagMonat, istWochenende, kalenderTage, heute, istErfassbar, istStrategieWoche, tageDerWoche, WOCHEN, wochentag } from '../lib/datum'
import { tagStatus } from '../lib/berechnung'
import { reflexionHolen, useDaten } from '../lib/store'
import { gehe } from '../lib/navigation'
import { Karte, Kopf, Seite, cx } from '../components/ui'

const WT = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So']

export default function Kalender({ person }: { person: string }) {
  useDaten()
  const h = heute()
  const tage = kalenderTage()
  const leer = wochentag(tage[0])
  const zaehl = { vollstaendig: 0, teilweise: 0, fehlt: 0 }
  for (const d of alleTage()) if (d < h) zaehl[tagStatus(person, d)]++

  return (
    <>
      <Kopf titel="Kalender" unter={`${formatTagMonat(CONFIG.startDatum)} – ${formatTagMonat(CONFIG.endDatum)}`} />
      <Seite>
        <Karte>
          <div className="grid grid-cols-7 gap-1.5 text-center">
            {WT.map((t) => (
              <div key={t} className="pb-1 text-xs font-medium text-stone-500">{t}</div>
            ))}
            {Array.from({ length: leer }, (_, i) => <div key={'l' + i} />)}
            {tage.map((d) => {
              const s = tagStatus(person, d)
              const ok = istErfassbar(d)
              const zukunft = d > h
              if (CONFIG.nurWerktage && istWochenende(d))
                return (
                  <div key={d} className="flex aspect-square min-h-11 items-center justify-center rounded-xl text-sm tabular-nums text-stone-300 dark:text-stone-700">
                    {Number(d.slice(8))}
                  </div>
                )
              return (
                <button
                  key={d}
                  disabled={!ok}
                  onClick={() => gehe(`tag/${d}`)}
                  aria-label={`${d}: ${zukunft ? 'Zukunft' : s}`}
                  className={cx(
                    'relative flex aspect-square min-h-11 flex-col items-center justify-center rounded-xl text-sm font-semibold tabular-nums',
                    zukunft && 'text-stone-300 ring-1 ring-stone-200 dark:text-stone-700 dark:ring-stone-800',
                    !zukunft && s === 'vollstaendig' && 'bg-teal-600 text-white',
                    !zukunft && s === 'teilweise' && 'bg-amber-300 text-amber-950 dark:bg-amber-500',
                    !zukunft && s === 'fehlt' && (d === h ? 'bg-white ring-2 ring-teal-600 dark:bg-stone-900' : 'bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200'),
                  )}
                >
                  {Number(d.slice(8))}
                </button>
              )
            })}
          </div>
          <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-stone-600 dark:text-stone-400">
            <span><span className="mr-1 inline-block size-2.5 rounded-sm bg-teal-600" />vollständig ({zaehl.vollstaendig})</span>
            <span><span className="mr-1 inline-block size-2.5 rounded-sm bg-amber-300" />teilweise ({zaehl.teilweise})</span>
            <span><span className="mr-1 inline-block size-2.5 rounded-sm bg-red-200" />fehlt ({zaehl.fehlt})</span>
          </div>
          <p className="mt-2 text-xs text-stone-500">Tag antippen, um ihn auszufüllen oder zu bearbeiten. Zukünftige Tage sind gesperrt.</p>
        </Karte>
        <Karte titel="Wochenreflexionen">
          <ul className="space-y-1">
            {WOCHEN.map((w) => {
              const r = reflexionHolen(person, w)
              const t = tageDerWoche(w)
              const begonnen = t[0] <= h
              return (
                <li key={w}>
                  <button
                    disabled={!begonnen}
                    onClick={() => gehe(`woche/${w}`)}
                    className="flex min-h-12 w-full items-center justify-between rounded-xl px-2 text-left text-sm active:bg-stone-100 disabled:opacity-40 dark:active:bg-stone-800"
                  >
                    <span>
                      <b>Woche {w}</b> <span className="text-stone-500">{istStrategieWoche(w) ? 'mit Strategie' : 'Ausgangslage'}</span>
                    </span>
                    <span className={cx('text-xs', r?.kernaussage ? 'text-teal-700 dark:text-teal-400' : 'text-stone-500')}>
                      {r?.kernaussage ? '✓ ausgefüllt' : r ? 'begonnen' : 'offen'}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </Karte>
      </Seite>
    </>
  )
}
