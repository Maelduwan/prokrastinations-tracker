// Joscha: handyfreie Arbeitsblöcke starten/beenden und Griffe zum Handy zählen.
import { useEffect, useState } from 'react'
import { heute, jetzt, uhrzeitVon } from '../lib/datum'
import { alle, ereignisAendern, ereignisNeu, useDaten } from '../lib/store'
import { ereignisseDesTages, strategieDesTages } from '../lib/berechnung'
import { melde } from '../lib/meldung'
import { Karte, KleinButton } from '../components/ui'

export function laufenderBlock(person: string) {
  return alle('strategie_ereignisse').find((e) => e.person === person && e.typ === 'handyfrei_block' && e.dauer_min == null) ?? null
}

export function HandyfreiSchnell({ person }: { person: string }) {
  useDaten()
  const [, tick] = useState(0)
  useEffect(() => {
    const iv = setInterval(() => tick((t) => t + 1), 15000)
    return () => clearInterval(iv)
  }, [])

  const block = laufenderBlock(person)
  const s = strategieDesTages(person, heute())
  const seit = block ? Math.max(0, Math.round((jetzt().getTime() - new Date(block.zeitpunkt).getTime()) / 60000)) : 0

  const starten = () => {
    ereignisNeu(person, 'handyfrei_block', jetzt().toISOString(), null)
    melde('Handyfreier Block läuft – Handy weg!')
  }
  const beenden = () => {
    if (!block) return
    ereignisAendern(block.id, { dauer_min: Math.max(1, seit) })
    melde(`Block beendet: ${Math.max(1, seit)} Min. handyfrei ✓`)
  }
  const griff = () => {
    ereignisNeu(person, 'handy_griff', jetzt().toISOString(), null)
    melde('Griff zum Handy gezählt')
  }
  const griffZurueck = () => {
    const letzte = ereignisseDesTages(person, heute()).filter((e) => e.typ === 'handy_griff').pop()
    if (letzte) {
      ereignisAendern(letzte.id, { geloescht: true })
      melde('Letzten Griff entfernt')
    }
  }

  return (
    <Karte titel="Handyverzicht" rechts={<span className="text-sm text-stone-500 dark:text-stone-400">Heute: <b className="text-stone-900 dark:text-stone-100">{s.handyfrei_bloecke}</b> {s.handyfrei_bloecke === 1 ? 'Block' : 'Blöcke'}, <b className="text-stone-900 dark:text-stone-100">{s.handyfrei_min}</b> Min.</span>}>
      {block ? (
        <div className="space-y-2">
          <p className="text-sm">
            Handyfrei seit <b>{uhrzeitVon(block.zeitpunkt)}</b> · <b className="tabular-nums">{seit} Min.</b>
          </p>
          <KleinButton aktiv onClick={beenden} className="min-h-14 w-full text-base">■ Handyfreien Block beenden</KleinButton>
        </div>
      ) : (
        <KleinButton aktiv onClick={starten} className="min-h-14 w-full text-base">▶ Handyfreien Arbeitsblock starten</KleinButton>
      )}
      <div className="mt-3 flex gap-2">
        <KleinButton onClick={griff} className="min-h-14 flex-1 text-base">
          Trotzdem zum Handy gegriffen +1 <span className="ml-1 rounded-full bg-white/70 px-2 py-0.5 text-sm dark:bg-black/30">{s.handy_griffe}</span>
        </KleinButton>
        <KleinButton onClick={griffZurueck} className="min-h-14 px-3" aria-label="Letzten Griff entfernen">−1</KleinButton>
      </div>
    </Karte>
  )
}
