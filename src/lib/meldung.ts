// Kurze Bestätigungen am unteren Rand (statt Pop-ups)
import { useSyncExternalStore } from 'react'

let text = ''
let timer: ReturnType<typeof setTimeout> | undefined
const beob = new Set<() => void>()

export function melde(t: string) {
  text = t
  beob.forEach((f) => f())
  clearTimeout(timer)
  timer = setTimeout(() => {
    text = ''
    beob.forEach((f) => f())
  }, 1800)
}
export function useMeldung() {
  return useSyncExternalStore(
    (f) => {
      beob.add(f)
      return () => beob.delete(f)
    },
    () => text,
  )
}
