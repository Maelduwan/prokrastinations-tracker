import { useState } from 'react'
import { heute } from '../lib/datum'
import { csvAusloeser, csvStrategieEreignisse, csvTageseintraege, csvWochenreflexionen, herunterladen } from '../lib/csv'
import { alle, useDaten } from '../lib/store'
import { gehe } from '../lib/navigation'
import { melde } from '../lib/meldung'
import { GrossButton, Hinweis, Karte, KleinButton, Kopf, Seite } from '../components/ui'

export default function Export() {
  useDaten()
  const [laeuft, setLaeuft] = useState(false)
  const [fehler, setFehler] = useState('')
  const mitTest = alle('tageseintraege').some((t) => t.test)
  const d = heute()

  const pdf = async () => {
    setLaeuft(true)
    setFehler('')
    try {
      const { berichtErstellen } = await import('../lib/bericht')
      const blob = await berichtErstellen()
      herunterladen(`Bericht_Selbstexperiment_Prokrastination_${d}.pdf`, blob)
      melde('PDF-Bericht erstellt ✓')
    } catch (e) {
      console.error(e)
      setFehler(`Der Bericht konnte nicht erstellt werden: ${e instanceof Error ? e.message : String(e)}`)
    } finally {
      setLaeuft(false)
    }
  }
  const csv = (name: string, f: () => string) => {
    herunterladen(`${name}_${d}.csv`, f())
    melde(`${name}.csv exportiert ✓`)
  }

  return (
    <>
      <Kopf titel="Export" unter="Für den Anhang der Arbeit" />
      <Seite>
        {mitTest && (
          <Hinweis ton="warn">
            Es sind Testdaten vorhanden. Sie erscheinen im Export (im PDF mit Hinweis auf dem Deckblatt). Für den echten Bericht zuerst in den{' '}
            <button className="font-semibold underline" onClick={() => gehe('einstellungen')}>Einstellungen</button> löschen.
          </Hinweis>
        )}
        <Karte titel="PDF-Bericht">
          <p className="mb-3 text-sm text-stone-600 dark:text-stone-400">
            A4, mit Deckblatt, Zusammenfassungen (gesamt, Woche 1, Wochen 2–4), je einem Kapitel pro Person und allen Tagesprotokollen. Tabellen und
            Abbildungen sind nummeriert und mit «Quelle: eigene Erhebung» beschriftet.
          </p>
          <GrossButton onClick={() => void pdf()} disabled={laeuft} unter={laeuft ? 'Wird erstellt …' : 'Dauert ein paar Sekunden'}>
            Bericht als PDF exportieren
          </GrossButton>
          {fehler && <p className="mt-2 text-sm text-red-700 dark:text-red-400">{fehler}</p>}
        </Karte>
        <Karte titel="CSV für Excel">
          <p className="mb-3 text-sm text-stone-600 dark:text-stone-400">Semikolon-getrennt, deutsche Spaltennamen, Datum TT.MM.JJJJ, Uhrzeit HH:MM.</p>
          <div className="grid gap-2">
            <KleinButton onClick={() => csv('Tageseintraege', csvTageseintraege)}>Tageseinträge (CSV)</KleinButton>
            <KleinButton onClick={() => csv('Ausloeser', csvAusloeser)}>Auslöser (CSV)</KleinButton>
            <KleinButton onClick={() => csv('Wochenreflexionen', csvWochenreflexionen)}>Wochenreflexionen (CSV)</KleinButton>
            <KleinButton onClick={() => csv('Strategie-Ereignisse', csvStrategieEreignisse)}>Strategie-Ereignisse (CSV)</KleinButton>
          </div>
        </Karte>
        <Hinweis>
          Ablage: Exporte bitte im Projektordner unter «05_Selbstexperiment/Auswertung» speichern. Am besten am Computer exportieren; der Bericht enthält die Daten
          aller drei Personen, sofern sie synchronisiert sind.
        </Hinweis>
      </Seite>
    </>
  )
}
