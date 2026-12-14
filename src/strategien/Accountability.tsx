// Maël: Tagesziele (morgens) mit Haken «geschickt», abends abhaken und «Check-in gemacht».
import { useState } from 'react'
import { neueId, tagAendern, tagHolen, useDaten } from '../lib/store'
import { melde } from '../lib/meldung'
import { Haken, cx } from '../components/ui'

export function AccountabilityFelder({ person, datum }: { person: string; datum: string }) {
  useDaten()
  const tag = tagHolen(person, datum)
  const ziele = tag?.tagesziele ?? []
  const sw = tag?.strategie_werte ?? {}
  const [neu, setNeu] = useState('')

  const hinzufuegen = () => {
    const t = neu.trim()
    if (!t) return
    tagAendern(person, datum, { tagesziele: [...ziele, { id: neueId(), text: t, erledigt: false }] })
    setNeu('')
  }
  const umschalten = (id: string) =>
    tagAendern(person, datum, { tagesziele: ziele.map((z) => (z.id === id ? { ...z, erledigt: !z.erledigt } : z)) })
  const entfernen = (id: string) => tagAendern(person, datum, { tagesziele: ziele.filter((z) => z.id !== id) })
  const setzeSw = (p: object) => tagAendern(person, datum, { strategie_werte: { ...sw, ...p } })

  return (
    <div className="space-y-3">
      <div className="space-y-1.5">
        <p className="text-sm font-medium text-stone-700 dark:text-stone-300">Meine Tagesziele</p>
        {ziele.length === 0 && <p className="text-sm text-stone-500 dark:text-stone-400">Noch keine Ziele für diesen Tag.</p>}
        <ul className="space-y-1.5">
          {ziele.map((z) => (
            <li key={z.id} className="flex items-center gap-2">
              <button
                onClick={() => umschalten(z.id)}
                role="checkbox"
                aria-checked={z.erledigt}
                className="flex min-h-11 flex-1 items-center gap-3 rounded-xl bg-stone-50 px-3 text-left ring-1 ring-stone-200 dark:bg-stone-950 dark:ring-stone-800"
              >
                <span className={cx('grid size-6 shrink-0 place-items-center rounded-md border-2 text-sm text-white', z.erledigt ? 'border-teal-600 bg-teal-600' : 'border-stone-400')}>
                  {z.erledigt && '✓'}
                </span>
                <span className={cx('text-sm', z.erledigt && 'text-stone-400 line-through')}>{z.text}</span>
              </button>
              <button onClick={() => entfernen(z.id)} aria-label={`Ziel «${z.text}» entfernen`} className="grid size-11 place-items-center rounded-xl text-stone-400 active:bg-stone-200 dark:active:bg-stone-800">
                ×
              </button>
            </li>
          ))}
        </ul>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            hinzufuegen()
          }}
        >
          <input
            value={neu}
            onChange={(e) => setNeu(e.target.value)}
            onBlur={hinzufuegen}
            placeholder="Neues Ziel …"
            className="min-h-11 min-w-0 flex-1 rounded-xl bg-stone-50 px-3 outline-none ring-1 ring-stone-200 focus:ring-2 focus:ring-teal-600 dark:bg-stone-950 dark:ring-stone-700"
          />
          <button type="submit" className="min-h-11 rounded-xl bg-teal-700 px-4 text-sm font-medium text-white dark:bg-teal-600">
            Hinzufügen
          </button>
        </form>
      </div>
      <Haken
        an={!!sw.ziele_geschickt}
        onChange={(v) => {
          setzeSw({ ziele_geschickt: v })
          if (v) melde('Ziele an die Gruppe geschickt ✓')
        }}
      >
        Ziele an die Gruppe geschickt (morgens)
      </Haken>
      <Haken
        an={!!sw.checkin_gemacht}
        onChange={(v) => {
          setzeSw({ checkin_gemacht: v })
          if (v) melde('Check-in gemacht ✓')
        }}
      >
        Check-in an die Gruppe gemacht (abends)
      </Haken>
    </div>
  )
}
