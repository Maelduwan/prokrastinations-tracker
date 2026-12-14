import { useState } from 'react'
import { PERSONEN, STRATEGIEN, CONFIG } from '../config'
import { anmelden } from '../lib/sitzung'
import { codePruefen, datenbankKonfiguriert } from '../lib/sync'
import { cx, Hinweis } from '../components/ui'

export default function Anmeldung() {
  const [person, setPerson] = useState<string | null>(null)
  const [code, setCode] = useState('')
  const [fehler, setFehler] = useState('')
  const [offline, setOffline] = useState(false)
  const [prueft, setPrueft] = useState(false)

  const los = async (trotzdem = false) => {
    if (!person || !code.trim()) return
    if (trotzdem) return anmelden(person, code.trim())
    setPrueft(true)
    setFehler('')
    const r = await codePruefen(code)
    setPrueft(false)
    if (r === 'ok') anmelden(person, code.trim())
    else if (r === 'offline') {
      setOffline(true)
      setFehler('Keine Verbindung: Der Code kann gerade nicht geprüft werden.')
    } else setFehler('Dieser Zugangscode stimmt nicht.')
  }

  return (
    <main className="safe-oben safe-unten mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 px-5 py-8">
      <div>
        <img src="/favicon.svg" alt="" className="mb-4 size-14" />
        <h1 className="text-2xl font-semibold">Prokrastinations-Tracker</h1>
        <p className="mt-1 text-stone-500 dark:text-stone-400">{CONFIG.titel}</p>
      </div>
      <div className="space-y-2">
        <p className="text-sm font-medium text-stone-700 dark:text-stone-300">Wer bist du?</p>
        {PERSONEN.map((p) => (
          <button
            key={p.id}
            onClick={() => setPerson(p.id)}
            className={cx(
              'flex min-h-16 w-full items-center gap-3 rounded-2xl px-4 text-left ring-1 transition',
              person === p.id ? 'bg-teal-50 ring-2 ring-teal-600 dark:bg-teal-950' : 'bg-white ring-stone-200 dark:bg-stone-900 dark:ring-stone-800',
            )}
          >
            <span className="size-3 rounded-full" style={{ background: p.farbe }} />
            <span>
              <span className="block font-semibold">{p.name}</span>
              <span className="block text-sm text-stone-500 dark:text-stone-400">{STRATEGIEN[p.strategie].titel}</span>
            </span>
          </button>
        ))}
      </div>
      <form
        className="space-y-2"
        onSubmit={(e) => {
          e.preventDefault()
          void los()
        }}
      >
        <label className="block text-sm font-medium text-stone-700 dark:text-stone-300" htmlFor="code">
          Gemeinsamer Zugangscode
        </label>
        <input
          id="code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          autoCapitalize="off"
          autoCorrect="off"
          autoComplete="off"
          className="w-full rounded-xl bg-white px-4 py-3 text-lg outline-none ring-1 ring-stone-200 focus:ring-2 focus:ring-teal-600 dark:bg-stone-900 dark:ring-stone-700"
        />
        {fehler && <p className="text-sm text-red-700 dark:text-red-400">{fehler}</p>}
        <button
          type="submit"
          disabled={!person || !code.trim() || prueft}
          className="min-h-14 w-full rounded-2xl bg-teal-700 text-lg font-semibold text-white disabled:opacity-40 dark:bg-teal-600"
        >
          {prueft ? 'Wird geprüft …' : 'Los geht’s'}
        </button>
        {offline && (
          <button type="button" onClick={() => void los(true)} className="min-h-11 w-full text-sm text-stone-600 underline dark:text-stone-400">
            Trotzdem fortfahren (wird später geprüft)
          </button>
        )}
      </form>
      {!datenbankKonfiguriert && (
        <Hinweis ton="warn">
          Keine gemeinsame Datenbank eingerichtet: Die Daten bleiben nur auf diesem Gerät. Zugangscode im Testbetrieb: siehe Datei .env
          (Standard «demo»).
        </Hinweis>
      )}
    </main>
  )
}
