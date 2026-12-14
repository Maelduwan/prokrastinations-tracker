// Mini-Router über den Teil nach «#», damit der Zurück-Knopf des Handys funktioniert.
import { useSyncExternalStore } from 'react'

function lesen() {
  return location.hash.replace(/^#\/?/, '')
}
export function useRoute(): string[] {
  const h = useSyncExternalStore(
    (f) => {
      window.addEventListener('hashchange', f)
      return () => window.removeEventListener('hashchange', f)
    },
    lesen,
  )
  return h ? h.split('/').map(decodeURIComponent) : []
}
export function gehe(pfad: string) {
  location.hash = '#/' + pfad
}
export function zurueck() {
  if (history.length > 1) history.back()
  else gehe('')
}
