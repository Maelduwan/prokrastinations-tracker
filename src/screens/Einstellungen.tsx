import { useState } from 'react'
import { CONFIG, PERSONEN, STRATEGIEN } from '../config'
import { differenzTage, formatDatum, heute, lokalesDatum, setzeSimTage, simTage } from '../lib/datum'
import { abmelden, personWechseln } from '../lib/sitzung'
import { alle, anzahlUngesichert, status, useDaten } from '../lib/store'
import { datenbankKonfiguriert, synchronisieren, testdatenLoeschen } from '../lib/sync'
import { testdatenErzeugen } from '../lib/testdaten'
import { gehe } from '../lib/navigation'
import { melde } from '../lib/meldung'
import { Hinweis, Karte, KleinButton, Kopf, Seite, cx } from '../components/ui'

export default function Einstellungen({ person }: { person: string }) {
  useDaten()
  const [frage, setFrage] = useState<'' | 'erzeugen' | 'loeschen'>('')
  const [arbeit, setArbeit] = useState(false)
  const [sim, setSim] = useState(heute())
  const anzahlTest = alle('tageseintraege', true).filter((t) => t.test).length

  const erzeugen = async () => {
    setArbeit(true)
    const n = await testdatenErzeugen()
    setArbeit(false)
    setFrage('')
    melde(`${n} Test-Tageseinträge erzeugt`)
  }
  const loeschen = async () => {
    setArbeit(true)
    const fehler = await testdatenLoeschen()
    setArbeit(false)
    setFrage('')
    melde(fehler ?? 'Testdaten gelöscht')
  }
  const simSetzen = (d: string) => {
    setSim(d)
    setzeSimTage(d ? differenzTage(lokalesDatum(new Date()), d) : 0)
    melde(d ? `Datum simuliert: ${formatDatum(d)}` : 'Echtes Datum')
  }

  return (
    <>
      <Kopf titel="Einstellungen" />
      <Seite>
        <Karte titel="Person wechseln">
          <div className="space-y-2">
            {PERSONEN.map((p) => (
              <button
                key={p.id}
                onClick={() => {
                  personWechseln(p.id)
                  melde(`Angemeldet als ${p.vorname}`)
                  gehe('')
                }}
                className={cx(
                  'flex min-h-14 w-full items-center gap-3 rounded-xl px-3 text-left ring-1',
                  p.id === person ? 'bg-teal-50 ring-2 ring-teal-600 dark:bg-teal-950' : 'ring-stone-200 dark:ring-stone-800',
                )}
              >
                <span className="size-3 rounded-full" style={{ background: p.farbe }} />
                <span className="font-medium">{p.name}</span>
                <span className="ml-auto text-xs text-stone-500">{STRATEGIEN[p.strategie].titel}</span>
              </button>
            ))}
          </div>
        </Karte>

        <Karte titel="Speichern & Synchronisation">
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
            <dt className="text-stone-500">Datenbank</dt>
            <dd>{datenbankKonfiguriert ? 'gemeinsam (Supabase)' : 'nur dieses Gerät'}</dd>
            <dt className="text-stone-500">Noch nicht übertragen</dt>
            <dd>{anzahlUngesichert()}</dd>
            <dt className="text-stone-500">Letzter Abgleich</dt>
            <dd>{status.letzterSync ? status.letzterSync.toLocaleTimeString('de-CH') : '–'}</dd>
          </dl>
          {status.syncFehler && <p className="mt-2 break-words text-xs text-red-700 dark:text-red-400">{status.syncFehler}</p>}
          {datenbankKonfiguriert && (
            <KleinButton className="mt-3 w-full" onClick={() => void synchronisieren()}>Jetzt synchronisieren</KleinButton>
          )}
        </Karte>

        <Karte titel="Testmodus">
          <div className="space-y-3">
            <p className="text-sm text-stone-600 dark:text-stone-400">
              Beispieldaten für alle drei Personen und alle vier Wochen, um Auswertung und PDF-Bericht vorab zu prüfen. Sie sind als Test markiert
              und lassen sich mit einem Klick wieder löschen{datenbankKonfiguriert ? ' (auch auf den Geräten der anderen)' : ''}.
            </p>
            {anzahlTest > 0 && <Hinweis ton="warn">{anzahlTest} Test-Tageseinträge vorhanden.</Hinweis>}
            {frage === 'erzeugen' ? (
              <div className="grid grid-cols-2 gap-2">
                <KleinButton onClick={() => setFrage('')}>Abbrechen</KleinButton>
                <KleinButton aktiv disabled={arbeit} onClick={() => void erzeugen()}>{arbeit ? '…' : 'Ja, erzeugen'}</KleinButton>
              </div>
            ) : (
              <KleinButton className="w-full" onClick={() => setFrage('erzeugen')} disabled={anzahlTest > 0}>Beispieldaten erzeugen</KleinButton>
            )}
            {frage === 'loeschen' ? (
              <div className="grid grid-cols-2 gap-2">
                <KleinButton onClick={() => setFrage('')}>Abbrechen</KleinButton>
                <KleinButton aktiv disabled={arbeit} onClick={() => void loeschen()} className="!bg-red-700">{arbeit ? '…' : 'Ja, löschen'}</KleinButton>
              </div>
            ) : (
              <KleinButton className="w-full" onClick={() => setFrage('loeschen')} disabled={anzahlTest === 0}>Alle Testdaten löschen</KleinButton>
            )}
            <div className="space-y-1.5 border-t border-stone-200 pt-3 dark:border-stone-800">
              <label className="text-sm font-medium" htmlFor="sim">Datum simulieren</label>
              <div className="flex gap-2">
                <input
                  id="sim"
                  type="date"
                  value={sim}
                  min={CONFIG.startDatum}
                  onChange={(e) => simSetzen(e.target.value)}
                  className="min-h-11 flex-1 rounded-xl bg-stone-50 px-3 ring-1 ring-stone-200 dark:bg-stone-950 dark:ring-stone-700"
                />
                <KleinButton onClick={() => simSetzen('')} disabled={simTage() === 0}>Zurücksetzen</KleinButton>
              </div>
              <p className="text-xs text-stone-500">Nur auf diesem Gerät. Damit lässt sich die App vor dem 2. November wie während des Experiments benutzen.</p>
            </div>
          </div>
        </Karte>

        <KleinButton className="w-full" onClick={abmelden}>Abmelden (Person auf diesem Gerät vergessen)</KleinButton>
      </Seite>
    </>
  )
}
