// Lokale Ablage auf dem Gerät (IndexedDB). Hier landet jede Eingabe zuerst,
// erst danach wird sie im Hintergrund mit der gemeinsamen Datenbank abgeglichen.
import { openDB, type IDBPDatabase } from 'idb'
import { TABELLEN, type Tabelle, type Tabellen } from './types'

let dbPromise: Promise<IDBPDatabase> | null = null

function db() {
  if (!dbPromise) {
    dbPromise = openDB('prokrastinations-tracker', 1, {
      upgrade(d) {
        for (const t of TABELLEN) if (!d.objectStoreNames.contains(t)) d.createObjectStore(t)
      },
    })
  }
  return dbPromise
}

export async function allesLaden<T extends Tabelle>(tabelle: T): Promise<Map<string, Tabellen[T]>> {
  const d = await db()
  const tx = d.transaction(tabelle)
  const map = new Map<string, Tabellen[T]>()
  let cursor = await tx.store.openCursor()
  while (cursor) {
    map.set(String(cursor.key), cursor.value)
    cursor = await cursor.continue()
  }
  return map
}

export async function ablegen<T extends Tabelle>(tabelle: T, eintraege: [string, Tabellen[T]][]) {
  if (!eintraege.length) return
  const d = await db()
  const tx = d.transaction(tabelle, 'readwrite')
  for (const [k, v] of eintraege) tx.store.put(v, k)
  await tx.done
}

export async function entfernen(tabelle: Tabelle, keys: string[]) {
  if (!keys.length) return
  const d = await db()
  const tx = d.transaction(tabelle, 'readwrite')
  for (const k of keys) tx.store.delete(k)
  await tx.done
}

/** Browser bitten, die Daten nicht automatisch zu löschen (z. B. bei wenig Speicher). */
export async function dauerhaftAnfordern() {
  try {
    if (navigator.storage?.persist && !(await navigator.storage.persisted())) await navigator.storage.persist()
  } catch {
    /* nicht überall verfügbar */
  }
}
