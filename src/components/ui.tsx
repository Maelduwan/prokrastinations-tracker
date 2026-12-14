import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { anzahlUngesichert, status, useDaten } from '../lib/store'
import { datenbankKonfiguriert } from '../lib/sync'
import { zurueck } from '../lib/navigation'
import { useMeldung } from '../lib/meldung'

const cx = (...k: (string | false | null | undefined)[]) => k.filter(Boolean).join(' ')

// ---------- Online-Status ----------
function useOnline() {
  return useSyncExternalStore(
    (f) => {
      window.addEventListener('online', f)
      window.addEventListener('offline', f)
      return () => {
        window.removeEventListener('online', f)
        window.removeEventListener('offline', f)
      }
    },
    () => navigator.onLine,
  )
}

/** Kleine Anzeige oben: Gespeichert ✓ / Wird synchronisiert … / Offline … */
export function StatusAnzeige() {
  useDaten()
  const online = useOnline()
  const offen = anzahlUngesichert()
  let text = 'Gespeichert ✓'
  let ton = 'ok'
  if (status.lokalerFehler) {
    text = 'Speichern fehlgeschlagen!'
    ton = 'fehler'
  } else if (status.schreibtLokal > 0) {
    text = 'Wird gespeichert …'
    ton = 'laeuft'
  } else if (!datenbankKonfiguriert) {
    text = 'Gespeichert ✓ · lokal'
  } else if (offen > 0 && !online) {
    text = 'Offline, wird später übertragen'
    ton = 'offline'
  } else if (offen > 0 && status.syncFehler) {
    text = 'Übertragung wird wiederholt …'
    ton = 'offline'
  } else if (offen > 0 || status.syncLaeuft) {
    text = 'Wird synchronisiert …'
    ton = 'laeuft'
  }
  return (
    <span
      title={status.syncFehler || undefined}
      className={cx(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap',
        ton === 'ok' && 'bg-teal-50 text-teal-800 dark:bg-teal-950 dark:text-teal-200',
        ton === 'laeuft' && 'bg-stone-200 text-stone-700 dark:bg-stone-800 dark:text-stone-300',
        ton === 'offline' && 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200',
        ton === 'fehler' && 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200',
      )}
    >
      <span
        className={cx(
          'size-1.5 rounded-full',
          ton === 'ok' && 'bg-teal-600',
          ton === 'laeuft' && 'bg-stone-500 animate-pulse',
          ton === 'offline' && 'bg-amber-500',
          ton === 'fehler' && 'bg-red-600',
        )}
      />
      {text}
    </span>
  )
}

export function Kopf({ titel, unter, zurueckZu }: { titel: string; unter?: ReactNode; zurueckZu?: boolean }) {
  return (
    <header className="safe-oben sticky top-0 z-20 border-b border-stone-200 bg-stone-100/90 backdrop-blur dark:border-stone-800 dark:bg-stone-950/90">
      <div className="mx-auto flex max-w-xl items-center gap-2 px-3 py-2">
        {zurueckZu !== false && (
          <button
            onClick={zurueck}
            aria-label="Zurück"
            className="-ml-1 grid size-11 shrink-0 place-items-center rounded-full text-2xl text-stone-600 active:bg-stone-200 dark:text-stone-300 dark:active:bg-stone-800"
          >
            ‹
          </button>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="text-lg font-semibold leading-tight">{titel}</h1>
          {unter && <div className="text-xs leading-snug text-stone-500 dark:text-stone-400">{unter}</div>}
        </div>
        <div className="shrink-0">
          <StatusAnzeige />
        </div>
      </div>
    </header>
  )
}

export function Seite({ children }: { children: ReactNode }) {
  return <main className="safe-unten mx-auto max-w-xl space-y-4 px-4 pt-4">{children}</main>
}

export function Karte({ titel, children, className, rechts }: { titel?: ReactNode; children: ReactNode; className?: string; rechts?: ReactNode }) {
  return (
    <section className={cx('rounded-2xl bg-white p-4 shadow-sm ring-1 ring-stone-200 dark:bg-stone-900 dark:ring-stone-800', className)}>
      {titel && (
        <div className="mb-3 flex items-baseline justify-between gap-2">
          <h2 className="text-base font-semibold">{titel}</h2>
          {rechts}
        </div>
      )}
      {children}
    </section>
  )
}

export function GrossButton({ children, onClick, art = 'haupt', unter, hervor, disabled }: {
  children: ReactNode; onClick: () => void; art?: 'haupt' | 'zweit'; unter?: ReactNode; hervor?: boolean; disabled?: boolean
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={cx(
        'flex min-h-16 w-full flex-col items-start justify-center rounded-2xl px-5 py-3 text-left transition active:scale-[0.99] disabled:opacity-50',
        art === 'haupt' && 'bg-teal-700 text-white shadow-sm active:bg-teal-800 dark:bg-teal-600',
        art === 'zweit' && 'bg-white text-stone-900 ring-1 ring-stone-200 active:bg-stone-50 dark:bg-stone-900 dark:text-stone-100 dark:ring-stone-800',
        hervor && 'ring-2 ring-amber-400 dark:ring-amber-500',
      )}
    >
      <span className="text-lg font-semibold">{children}</span>
      {unter && <span className={cx('text-sm', art === 'haupt' ? 'text-teal-50/90' : 'text-stone-500 dark:text-stone-400')}>{unter}</span>}
    </button>
  )
}

export function KleinButton({ children, onClick, aktiv, className, disabled }: { children: ReactNode; onClick: () => void; aktiv?: boolean; className?: string; disabled?: boolean }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={cx(
        'min-h-11 rounded-xl px-4 text-sm font-medium transition disabled:opacity-40',
        aktiv
          ? 'bg-teal-700 text-white dark:bg-teal-600'
          : 'bg-stone-200/70 text-stone-800 active:bg-stone-300 dark:bg-stone-800 dark:text-stone-200 dark:active:bg-stone-700',
        className,
      )}
    >
      {children}
    </button>
  )
}

export function Feld({ label, hinweis, children, rechts }: { label: ReactNode; hinweis?: ReactNode; children: ReactNode; rechts?: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-sm font-medium text-stone-700 dark:text-stone-300">{label}</span>
        {rechts}
      </div>
      {children}
      {hinweis && <p className="text-xs text-stone-500 dark:text-stone-400">{hinweis}</p>}
    </div>
  )
}

// ---------- Stepper ----------
export function Stepper({ label, wert, onChange, min = 0, max = 999, schritt = 1, standard = 0, einheit, hinweis, rechts }: {
  label: ReactNode; wert: number | null; onChange: (v: number) => void; min?: number; max?: number; schritt?: number
  standard?: number; einheit?: string; hinweis?: ReactNode; rechts?: ReactNode
}) {
  const [text, setText] = useState<string | null>(null)
  const gesetzt = wert != null
  const basis = wert ?? standard
  const klemmen = (v: number) => Math.max(min, Math.min(max, v))
  const plus = () => onChange(klemmen(gesetzt || standard === min ? Math.floor(basis / schritt) * schritt + schritt : basis))
  const minus = () => onChange(klemmen(gesetzt ? Math.ceil(basis / schritt) * schritt - schritt : Math.min(basis, min)))
  const knopf =
    'grid size-14 shrink-0 place-items-center rounded-2xl bg-stone-200/80 text-3xl font-light text-stone-800 active:bg-stone-300 disabled:opacity-30 dark:bg-stone-800 dark:text-stone-100 dark:active:bg-stone-700'
  return (
    <Feld label={label} hinweis={hinweis} rechts={rechts ?? (!gesetzt && <span className="text-xs text-amber-700 dark:text-amber-400">offen</span>)}>
      <div className="flex items-center gap-3">
        <button className={knopf} onClick={minus} disabled={gesetzt && basis <= min} aria-label="weniger">−</button>
        <label className="flex min-w-0 flex-1 items-baseline justify-center gap-1">
          <input
            inputMode="numeric"
            pattern="[0-9]*"
            className={cx(
              'w-full min-w-0 bg-transparent text-center text-3xl font-semibold tabular-nums outline-none',
              !gesetzt && 'text-stone-300 dark:text-stone-600',
            )}
            value={text ?? (gesetzt ? String(wert) : '')}
            placeholder={String(standard)}
            onFocus={() => setText(gesetzt ? String(wert) : '')}
            onChange={(e) => {
              const t = e.target.value.replace(/[^0-9]/g, '')
              setText(t)
              if (t !== '') onChange(klemmen(parseInt(t, 10)))
            }}
            onBlur={() => setText(null)}
            aria-label={typeof label === 'string' ? label : undefined}
          />
          {einheit && <span className="shrink-0 text-sm text-stone-500">{einheit}</span>}
        </label>
        <button className={knopf} onClick={plus} disabled={basis >= max && gesetzt} aria-label="mehr">+</button>
      </div>
    </Feld>
  )
}

// ---------- Slider 1–10 (eigener Slider, damit Antippen auch auf dem iPhone funktioniert) ----------
export function Slider({ label, wert, onChange, min = 1, max = 10, standard = 5, links, rechts }: {
  label: ReactNode; wert: number | null; onChange: (v: number) => void; min?: number; max?: number; standard?: number; links?: string; rechts?: string
}) {
  const spur = useRef<HTMLDivElement>(null)
  const gesetzt = wert != null
  const v = wert ?? standard
  const anteil = (v - min) / (max - min)
  const ausPosition = (x: number) => {
    const r = spur.current!.getBoundingClientRect()
    const a = Math.max(0, Math.min(1, (x - r.left) / r.width))
    return Math.round(min + a * (max - min))
  }
  const setzen = (n: number) => {
    if (n !== wert) onChange(n)
  }
  return (
    <Feld
      label={label}
      rechts={
        <span className={cx('text-2xl font-semibold tabular-nums', !gesetzt && 'text-stone-300 dark:text-stone-600')}>
          {v}
          <span className="text-sm font-normal text-stone-400">/{max}</span>
        </span>
      }
    >
      <div
        ref={spur}
        role="slider"
        tabIndex={0}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={wert ?? undefined}
        aria-label={typeof label === 'string' ? label : undefined}
        className="relative h-12 cursor-pointer touch-pan-y select-none outline-none"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          setzen(ausPosition(e.clientX))
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) setzen(ausPosition(e.clientX))
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight' || e.key === 'ArrowUp') setzen(Math.min(max, v + 1))
          if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') setzen(Math.max(min, v - 1))
        }}
      >
        <div className="absolute inset-x-3.5 top-1/2 h-2 -translate-y-1/2 rounded-full bg-stone-200 dark:bg-stone-700">
          {gesetzt && <div className="h-full rounded-full bg-teal-600" style={{ width: `${anteil * 100}%` }} />}
        </div>
        <div className="absolute inset-x-3.5 top-1/2">
          <div
            className={cx(
              'absolute size-8 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] shadow',
              gesetzt ? 'border-white bg-teal-600 dark:border-stone-900' : 'border-stone-300 bg-white dark:border-stone-600 dark:bg-stone-800',
            )}
            style={{ left: `${anteil * 100}%` }}
          />
        </div>
      </div>
      <div className="flex justify-between text-xs text-stone-500 dark:text-stone-400">
        <span>{links ?? `${min} = gar nicht`}</span>
        {!gesetzt && <span className="text-amber-700 dark:text-amber-400">antippen zum Setzen</span>}
        <span>{rechts ?? `${max} = sehr stark`}</span>
      </div>
    </Feld>
  )
}

// ---------- Auswahl ----------
export function Segment<T extends string>({ optionen, wert, onChange }: { optionen: { wert: T; text: string }[]; wert: T | null; onChange: (v: T) => void }) {
  return (
    <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${optionen.length}, minmax(0, 1fr))` }}>
      {optionen.map((o) => (
        <KleinButton key={o.wert} aktiv={wert === o.wert} onClick={() => onChange(o.wert)} className="min-h-12 text-base">
          {o.text}
        </KleinButton>
      ))}
    </div>
  )
}

export function Haken({ an, onChange, children }: { an: boolean; onChange: (v: boolean) => void; children: ReactNode }) {
  return (
    <button
      onClick={() => onChange(!an)}
      className={cx(
        'flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left ring-1 transition',
        an ? 'bg-teal-50 ring-teal-600 dark:bg-teal-950 dark:ring-teal-600' : 'bg-white ring-stone-200 dark:bg-stone-900 dark:ring-stone-700',
      )}
      role="checkbox"
      aria-checked={an}
    >
      <span className={cx('grid size-6 shrink-0 place-items-center rounded-md border-2 text-sm text-white', an ? 'border-teal-600 bg-teal-600' : 'border-stone-400')}>
        {an && '✓'}
      </span>
      <span className="text-sm font-medium">{children}</span>
    </button>
  )
}

export function Klappe({ titel, children, offen: start = false }: { titel: ReactNode; children: ReactNode; offen?: boolean }) {
  const [offen, setOffen] = useState(start)
  return (
    <div className="rounded-xl ring-1 ring-stone-200 dark:ring-stone-800">
      <button onClick={() => setOffen(!offen)} className="flex min-h-12 w-full items-center justify-between px-3 text-left text-sm font-medium">
        {titel}
        <span className={cx('text-stone-400 transition', offen && 'rotate-90')}>›</span>
      </button>
      {offen && <div className="space-y-3 px-3 pb-3">{children}</div>}
    </div>
  )
}

// ---------- Textfeld mit automatischem Speichern ----------
export function TextFeld({ label, wert, onSpeichern, mehrzeilig, placeholder, hinweis }: {
  label?: ReactNode; wert: string; onSpeichern: (v: string) => void; mehrzeilig?: boolean; placeholder?: string; hinweis?: ReactNode
}) {
  const [lokal, setLokal] = useState(wert)
  const r = useRef({ lokal: wert, gespeichert: wert, speichern: onSpeichern, timer: undefined as ReturnType<typeof setTimeout> | undefined, fokus: false })
  r.current.speichern = onSpeichern

  // Änderungen von aussen (z. B. Sync) übernehmen, solange man nicht gerade tippt
  useEffect(() => {
    if (!r.current.fokus && wert !== r.current.lokal) {
      r.current.lokal = wert
      r.current.gespeichert = wert
      setLokal(wert)
    }
  }, [wert])

  useEffect(() => {
    const jetztSichern = () => {
      clearTimeout(r.current.timer)
      if (r.current.lokal !== r.current.gespeichert) {
        r.current.gespeichert = r.current.lokal
        r.current.speichern(r.current.lokal)
      }
    }
    const weg = () => document.visibilityState === 'hidden' && jetztSichern()
    window.addEventListener('pagehide', jetztSichern)
    document.addEventListener('visibilitychange', weg)
    return () => {
      jetztSichern()
      window.removeEventListener('pagehide', jetztSichern)
      document.removeEventListener('visibilitychange', weg)
    }
  }, [])

  const aendern = (v: string) => {
    setLokal(v)
    r.current.lokal = v
    clearTimeout(r.current.timer)
    // spätestens 0,6 Sekunden nach dem letzten Tastendruck speichern
    r.current.timer = setTimeout(() => {
      r.current.gespeichert = v
      r.current.speichern(v)
    }, 600)
  }
  const props = {
    value: lokal,
    placeholder,
    onChange: (e: { target: { value: string } }) => aendern(e.target.value),
    onFocus: () => (r.current.fokus = true),
    onBlur: () => {
      r.current.fokus = false
      clearTimeout(r.current.timer)
      if (r.current.lokal !== r.current.gespeichert) {
        r.current.gespeichert = r.current.lokal
        r.current.speichern(r.current.lokal)
      }
    },
    className:
      'w-full rounded-xl bg-stone-50 px-3 py-3 text-base outline-none ring-1 ring-stone-200 placeholder:text-stone-400 focus:ring-2 focus:ring-teal-600 dark:bg-stone-950 dark:ring-stone-700 dark:placeholder:text-stone-600',
  }
  const feld = mehrzeilig ? <textarea rows={3} {...props} /> : <input type="text" {...props} />
  return label ? <Feld label={label} hinweis={hinweis}>{feld}</Feld> : feld
}

export function Meldung() {
  const t = useMeldung()
  return (
    <div
      aria-live="polite"
      className={cx(
        'pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4 transition-all duration-200',
        t ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0',
      )}
    >
      <div className="rounded-full bg-stone-900 px-4 py-2.5 text-sm font-medium text-white shadow-lg dark:bg-stone-100 dark:text-stone-900">{t}</div>
    </div>
  )
}

export function Hinweis({ children, ton = 'info' }: { children: ReactNode; ton?: 'info' | 'warn' }) {
  return (
    <div
      className={cx(
        'rounded-xl px-3 py-2.5 text-sm',
        ton === 'info' && 'bg-stone-200/60 text-stone-700 dark:bg-stone-800/60 dark:text-stone-300',
        ton === 'warn' && 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200',
      )}
    >
      {children}
    </div>
  )
}

export { cx }
