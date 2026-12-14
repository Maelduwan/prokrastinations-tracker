// Hintergrund-Abgleich mit der gemeinsamen Datenbank (Supabase).
// Ablauf: lokale Änderungen hochladen («push»), danach alles von den anderen holen («pull»).
// Klappt es nicht (offline, Fehler), wird automatisch später erneut versucht.
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import {
  alle, alsGesichertMarkieren, anzahlUngesichert, beiAenderung, holen, lokalEntfernen,
  statusSetzen, status, uebernehmen, ungesichert,
} from './store'
import { schluessel, TABELLEN, type Tabelle, type Tabellen } from './types'

const URL = import.meta.env.VITE_SUPABASE_URL as string | undefined
const KEY = import.meta.env.VITE_SUPABASE_KEY as string | undefined
export const datenbankKonfiguriert = !!(URL && KEY && !URL.includes('DEIN-PROJEKT'))

const KONFLIKT: Record<Tabelle, string> = {
  tageseintraege: 'person,datum',
  ausloeser: 'id',
  strategie_ereignisse: 'id',
  wochenreflexionen: 'person,woche',
}

let client: SupabaseClient | null = null

function neuerClient(code: string) {
  return createClient(URL!, KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { 'x-zugangscode': code } },
  })
}

/** Prüft den Zugangscode bei der Datenbank. «offline» = konnte nicht geprüft werden. */
export async function codePruefen(code: string): Promise<'ok' | 'falsch' | 'offline'> {
  if (!datenbankKonfiguriert) {
    const lokal = (import.meta.env.VITE_ZUGANGSCODE_LOKAL as string | undefined) || 'demo'
    return code.trim() === lokal ? 'ok' : 'falsch'
  }
  try {
    const { data, error } = await neuerClient(code.trim()).rpc('zugang_ok')
    if (error) return error.message.includes('fetch') ? 'offline' : 'falsch'
    return data === true ? 'ok' : 'falsch'
  } catch {
    return 'offline'
  }
}

/** Datensatz → Zeile für die Datenbank (ohne lokale Hilfsfelder) */
function zeile(r: object): Record<string, unknown> {
  const z: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(r)) if (!k.startsWith('_')) z[k] = v
  return z
}

async function hochladen() {
  for (const t of TABELLEN) {
    const offen = ungesichert(t)
    for (let i = 0; i < offen.length; i += 200) {
      const stueck = offen.slice(i, i + 200)
      const { error } = await client!.from(t).upsert(stueck.map(zeile), { onConflict: KONFLIKT[t] })
      if (error) throw new Error(`${t}: ${error.message}`)
      await alsGesichertMarkieren(t, stueck)
    }
  }
}

// Postgres liefert «+00:00» statt «Z»; einheitlich machen, damit Vergleiche stimmen
const ZEITFELDER = ['erstellt_am', 'geaendert_am', 'zeitpunkt', 'nachgetragen_am']
function zeitNormal<R>(r: R): R {
  const z = { ...r } as Record<string, unknown>
  for (const f of ZEITFELDER) if (typeof z[f] === 'string') z[f] = new Date(z[f] as string).toISOString()
  return z as R
}

async function tabelleHolen<T extends Tabelle>(t: T): Promise<Tabellen[T][]> {
  const alleZeilen: Tabellen[T][] = []
  const seite = 1000
  for (let von = 0; ; von += seite) {
    const { data, error } = await client!.from(t).select('*').range(von, von + seite - 1)
    if (error) throw new Error(`${t}: ${error.message}`)
    alleZeilen.push(...(data as Tabellen[T][]).map(zeitNormal))
    if (!data || data.length < seite) break
  }
  return alleZeilen
}

async function herunterladen() {
  for (const t of TABELLEN) {
    const entfernt = await tabelleHolen(t)
    const neu: Tabellen[typeof t][] = []
    const vorhanden = new Set<string>()
    for (const r of entfernt) {
      const k = schluessel(t, r)
      vorhanden.add(k)
      const lokal = holen(t, k)
      // Lokale, noch nicht hochgeladene Änderung gewinnt, ausser die Datenbank ist neuer
      if (lokal?._dirty && lokal.geaendert_am >= r.geaendert_am) continue
      if (lokal && !lokal._dirty && lokal.geaendert_am === r.geaendert_am) continue
      neu.push({ ...r, _dirty: false, _v: (lokal?._v ?? 0) + 1 })
    }
    // Testdaten, die auf einem anderen Gerät gelöscht wurden, auch hier entfernen.
    // Echte Daten werden nie hart gelöscht (nur «geloescht = true»), daher bleibt hier nichts verloren.
    const weg = alle(t, true)
      .filter((r) => r.test && !r._dirty && !vorhanden.has(schluessel(t, r)))
      .map((r) => schluessel(t, r))
    await uebernehmen(t, neu, weg)
  }
}

// ---- Steuerung ----
let laeuft = false
let nochmal = false
let fehlversuche = 0
let timer: ReturnType<typeof setTimeout> | undefined

export async function synchronisieren(): Promise<void> {
  if (!client) return
  if (laeuft) {
    nochmal = true
    return
  }
  laeuft = true
  statusSetzen({ syncLaeuft: true })
  try {
    await hochladen()
    await herunterladen()
    await hochladen() // falls während des Holens etwas geändert wurde
    fehlversuche = 0
    statusSetzen({ syncFehler: '', letzterSync: new Date() })
  } catch (e) {
    fehlversuche++
    const msg = e instanceof Error ? e.message : String(e)
    statusSetzen({ syncFehler: navigator.onLine ? msg : '' })
    // Neuer Versuch mit wachsender Wartezeit (max. 1 Minute)
    planen(Math.min(60000, 2000 * 2 ** Math.min(fehlversuche, 5)))
  } finally {
    laeuft = false
    statusSetzen({ syncLaeuft: false })
    if (nochmal) {
      nochmal = false
      planen(300)
    }
  }
}

function planen(ms: number) {
  clearTimeout(timer)
  timer = setTimeout(() => void synchronisieren(), ms)
}

let gestartet = false
export function syncStarten(code: string) {
  if (!datenbankKonfiguriert) return
  client = neuerClient(code)
  // Jede lokale Änderung stösst nach kurzer Pause einen Abgleich an
  beiAenderung(() => planen(800))
  void synchronisieren()
  if (gestartet) return
  gestartet = true
  window.addEventListener('online', () => planen(200))
  window.addEventListener('focus', () => planen(200))
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') planen(200)
    else if (anzahlUngesichert() > 0) void synchronisieren() // beim Verlassen noch schnell hochladen
  })
  // Regelmässig die Einträge der anderen holen
  setInterval(() => {
    if (document.visibilityState === 'visible' && !status.syncLaeuft) void synchronisieren()
  }, 60000)
}

export function syncStoppen() {
  client = null
  clearTimeout(timer)
}

/** Löscht alle Testdaten auf dem Gerät und in der Datenbank. */
export async function testdatenLoeschen(): Promise<string | null> {
  if (client) {
    for (const t of TABELLEN) {
      const { error } = await client.from(t).delete().eq('test', true)
      if (error) return `Löschen in der Datenbank fehlgeschlagen (${error.message}). Bitte mit Internet erneut versuchen.`
    }
  }
  for (const t of TABELLEN) await lokalEntfernen(t, (r) => r.test)
  return null
}
