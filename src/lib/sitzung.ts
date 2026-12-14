// Merkt sich auf dem Gerät, wer die App benutzt (Person + Zugangscode).
import { useSyncExternalStore } from 'react'

const beob = new Set<() => void>()
const lies = (k: string) => {
  try {
    return localStorage.getItem(k)
  } catch {
    return null
  }
}

export function personId(): string | null {
  return lies('person')
}
export function zugangscode(): string | null {
  return lies('zugangscode')
}
export function anmelden(person: string, code: string) {
  localStorage.setItem('person', person)
  localStorage.setItem('zugangscode', code)
  beob.forEach((f) => f())
}
export function personWechseln(person: string) {
  localStorage.setItem('person', person)
  beob.forEach((f) => f())
}
export function abmelden() {
  localStorage.removeItem('person')
  beob.forEach((f) => f())
}
export function usePerson(): string | null {
  return useSyncExternalStore(
    (f) => {
      beob.add(f)
      return () => beob.delete(f)
    },
    personId,
  )
}
