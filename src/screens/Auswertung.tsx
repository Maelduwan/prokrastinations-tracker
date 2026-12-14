import { useState, useSyncExternalStore } from 'react'
import { AUSLOESER_CODES, CODES, PERSONEN, personById, STRATEGIEN } from '../config'
import { alleTage, formatKurz, istStrategieWoche, strategieStart, tageDerWoche, WOCHEN } from '../lib/datum'
import { ausloeserHaeufigkeit, kennzahlen, KENNZAHLEN, tageswert, type KennzahlDef, type KennzahlId } from '../lib/berechnung'
import { balkenDiagramm, FARBEN_DUNKEL, FARBEN_HELL, linienDiagramm } from '../lib/diagramme'
import { diffText, wert, zahl } from '../lib/format'
import { useDaten } from '../lib/store'
import { strategieSpalten, tageMitStrategie, tageOhneStrategie } from '../lib/strategieWerte'
import { Karte, KleinButton, Kopf, Seite, cx } from '../components/ui'

function useDunkel() {
  return useSyncExternalStore(
    (f) => {
      const m = matchMedia('(prefers-color-scheme: dark)')
      m.addEventListener('change', f)
      return () => m.removeEventListener('change', f)
    },
    () => matchMedia('(prefers-color-scheme: dark)').matches,
  )
}

export function Svg({ svg, label }: { svg: string; label: string }) {
  return <div role="img" aria-label={label} className="[&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: svg }} />
}


function Diff({ def, a, b }: { def: KennzahlDef; a: number | null; b: number | null }) {
  const d = diffText(def, a, b)
  return (
    <span className={cx('whitespace-nowrap', d.besser === true && 'text-green-700 dark:text-green-400', d.besser === false && 'text-red-700 dark:text-red-400')}>
      {d.besser === true ? '▲ ' : d.besser === false ? '▼ ' : ''}
      {d.text}
    </span>
  )
}

const th = 'px-2 py-1.5 text-left font-medium text-stone-500 dark:text-stone-400'
const td = 'px-2 py-1.5 tabular-nums whitespace-nowrap'

export default function Auswertung({ person }: { person: string }) {
  useDaten()
  const dunkel = useDunkel()
  const farben = dunkel ? FARBEN_DUNKEL : FARBEN_HELL
  const [kz, setKz] = useState<KennzahlId>('quote')
  const [skala, setSkala] = useState<'tage' | 'wochen'>('wochen')
  const [pid, setPid] = useState(person)
  const def = KENNZAHLEN.find((k) => k.id === kz)!
  const tage = alleTage()
  const w1 = tageOhneStrategie()
  const ws = tageMitStrategie()
  const letzteWoche = tageDerWoche(WOCHEN[WOCHEN.length - 1])
  const p = personById(pid)
  const startIdx = tage.indexOf(strategieStart())

  const linie = linienDiagramm({
    breite: 380,
    hoehe: 250,
    schrift: 11,
    farben,
    xLabels: skala === 'tage' ? tage.map(formatKurz) : WOCHEN.map((w) => `Woche ${w}`),
    labelJede: skala === 'tage' ? 7 : 1,
    serien: PERSONEN.map((x) => ({
      name: x.vorname,
      farbe: x.farbe,
      werte: skala === 'tage' ? tage.map((d) => tageswert(x.id, d, kz)) : WOCHEN.map((w) => kennzahlen(x.id, tageDerWoche(w))[kz]),
    })),
    yMax: def.max,
    einheit: def.einheit === '/10' ? '' : def.einheit,
    markierungVor: skala === 'tage' ? startIdx : WOCHEN.findIndex(istStrategieWoche),
    markierungText: 'Strategie',
  })

  const h1 = ausloeserHaeufigkeit(pid, w1)
  const h2 = ausloeserHaeufigkeit(pid, ws)
  const wochenStrat = WOCHEN.filter(istStrategieWoche).length
  const balken = balkenDiagramm({
    breite: 380,
    hoehe: 220,
    schrift: 11,
    farben,
    kategorien: [...CODES],
    serien: [
      { name: 'Woche 1', farbe: '#a8a29e', werte: CODES.map((c) => h1[c]) },
      { name: 'Wochen 2–4 (Ø pro Woche)', farbe: p.farbe, werte: CODES.map((c) => h2[c] / wochenStrat) },
    ],
    einheit: 'pro Woche',
  })

  return (
    <>
      <Kopf titel="Auswertung" unter="Durchschnitt pro Tag" />
      <Seite>
        <Karte titel="Verlauf">
          <div className="-mx-1 mb-3 flex gap-1.5 overflow-x-auto px-1 pb-1">
            {KENNZAHLEN.map((k) => (
              <KleinButton key={k.id} aktiv={k.id === kz} onClick={() => setKz(k.id)} className="shrink-0 whitespace-nowrap">
                {k.titel}
              </KleinButton>
            ))}
          </div>
          <div className="mb-2 flex gap-1.5">
            <KleinButton aktiv={skala === 'wochen'} onClick={() => setSkala('wochen')} className="flex-1">Wochen</KleinButton>
            <KleinButton aktiv={skala === 'tage'} onClick={() => setSkala('tage')} className="flex-1">Tage</KleinButton>
          </div>
          <Svg svg={linie} label={`${def.titel} pro ${skala === 'tage' ? 'Tag' : 'Woche'}, eine Linie pro Person`} />
          <div className="-mx-4 mt-3 overflow-x-auto px-4">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-stone-200 dark:border-stone-800">
                  <th className={th}>{def.kurz}</th>
                  {WOCHEN.map((w) => <th key={w} className={th}>W{w}</th>)}
                  <th className={th}>W1 → W2–4</th>
                  <th className={th}>W1 → W4</th>
                </tr>
              </thead>
              <tbody>
                {PERSONEN.map((x) => {
                  const a = kennzahlen(x.id, w1)[kz]
                  return (
                    <tr key={x.id} className="border-b border-stone-100 dark:border-stone-800/60">
                      <td className={cx(td, 'font-medium')}>
                        <span className="mr-1.5 inline-block size-2 rounded-full" style={{ background: x.farbe }} />
                        {x.vorname}
                      </td>
                      {WOCHEN.map((w) => <td key={w} className={td}>{wert(def, kennzahlen(x.id, tageDerWoche(w))[kz])}</td>)}
                      <td className={td}><Diff def={def} a={a} b={kennzahlen(x.id, ws)[kz]} /></td>
                      <td className={td}><Diff def={def} a={a} b={kennzahlen(x.id, letzteWoche)[kz]} /></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-xs text-stone-500">
            Grün = besser, rot = schlechter. Bei Startverzögerung, aufgeschobener Zeit, Bildschirmzeit und Stress ist weniger besser. Pp. = Prozentpunkte.
          </p>
        </Karte>

        <div className="grid grid-cols-3 gap-1.5">
          {PERSONEN.map((x) => (
            <KleinButton key={x.id} aktiv={x.id === pid} onClick={() => setPid(x.id)}>{x.vorname}</KleinButton>
          ))}
        </div>

        <Karte titel={`Kennzahlen ${p.vorname} pro Woche`}>
          <div className="-mx-4 overflow-x-auto px-4">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-stone-200 dark:border-stone-800">
                  <th className={th}></th>
                  {WOCHEN.map((w) => <th key={w} className={th}>W{w}</th>)}
                  <th className={th}>Ø W2–4</th>
                  <th className={th}>Veränderung</th>
                </tr>
              </thead>
              <tbody>
                {KENNZAHLEN.map((k) => {
                  const a = kennzahlen(pid, w1)[k.id]
                  const b = kennzahlen(pid, ws)[k.id]
                  return (
                    <tr key={k.id} className="border-b border-stone-100 dark:border-stone-800/60">
                      <td className={cx(td, 'font-medium')}>{k.kurz}</td>
                      {WOCHEN.map((w) => <td key={w} className={td}>{wert(k, kennzahlen(pid, tageDerWoche(w))[k.id])}</td>)}
                      <td className={td}>{wert(k, b)}</td>
                      <td className={td}><Diff def={k} a={a} b={b} /></td>
                    </tr>
                  )
                })}
                <tr>
                  <td className={cx(td, 'font-medium')}>Tage erfasst</td>
                  {WOCHEN.map((w) => {
                    const k = kennzahlen(pid, tageDerWoche(w))
                    return <td key={w} className={td}>{k.tageMitEintrag}/{k.tage}</td>
                  })}
                  <td className={td} colSpan={2}></td>
                </tr>
              </tbody>
            </table>
          </div>
        </Karte>

        <Karte titel={`Auslöser ${p.vorname}`}>
          <Svg svg={balken} label="Auslöser-Häufigkeit pro Woche, Woche 1 und Wochen 2–4" />
          <table className="mt-3 w-full text-sm">
            <thead>
              <tr className="border-b border-stone-200 dark:border-stone-800">
                <th className={th}>Code</th>
                <th className={th}>Woche 1</th>
                <th className={th}>Wochen 2–4</th>
                <th className={th}>Ø pro Woche</th>
              </tr>
            </thead>
            <tbody>
              {AUSLOESER_CODES.map((c) => (
                <tr key={c.code} className="border-b border-stone-100 dark:border-stone-800/60">
                  <td className={td} title={c.text}><b>{c.code}</b> <span className="text-xs text-stone-500">{c.text}</span></td>
                  <td className={td}>{h1[c.code]}</td>
                  <td className={td}>{h2[c.code]}</td>
                  <td className={td}>{zahl(h2[c.code] / wochenStrat)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Karte>

        <Karte titel={`Strategie-Werte ${p.vorname}`} rechts={<span className="text-xs text-stone-500">{STRATEGIEN[p.strategie].titel}</span>}>
          <StrategieTabelle person={pid} />
        </Karte>
      </Seite>
    </>
  )
}

function StrategieTabelle({ person }: { person: string }) {
  const sp = strategieSpalten(person)
  const wochen = WOCHEN.filter(istStrategieWoche)
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="border-b border-stone-200 dark:border-stone-800">
          <th className={th}></th>
          {wochen.map((w) => <th key={w} className={th}>W{w}</th>)}
        </tr>
      </thead>
      <tbody>
        {sp.map((s) => (
          <tr key={s.titel} className="border-b border-stone-100 dark:border-stone-800/60">
            <td className={cx(td, 'font-medium')}>{s.titel}</td>
            {wochen.map((w) => <td key={w} className={td}>{s.wert(w)}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
