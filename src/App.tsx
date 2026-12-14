import { useEffect, useState } from 'react'
import { laden, status, useDaten } from './lib/store'
import { dauerhaftAnfordern } from './lib/db'
import { syncStarten } from './lib/sync'
import { usePerson, zugangscode } from './lib/sitzung'
import { useRoute } from './lib/navigation'
import { Meldung } from './components/ui'
import Anmeldung from './screens/Anmeldung'
import Start from './screens/Start'
import AusloeserErfassen from './screens/AusloeserErfassen'
import Tageseintrag from './screens/Tageseintrag'
import Wochenreflexion from './screens/Wochenreflexion'
import Kalender from './screens/Kalender'
import Auswertung from './screens/Auswertung'
import Export from './screens/Export'
import Einstellungen from './screens/Einstellungen'

export default function App() {
  useDaten()
  const person = usePerson()
  const route = useRoute()
  const [fehler, setFehler] = useState('')

  useEffect(() => {
    laden().catch((e) => setFehler(String(e)))
    void dauerhaftAnfordern()
  }, [])

  useEffect(() => {
    const code = zugangscode()
    if (person && code) syncStarten(code)
  }, [person])

  // Seite beim Wechsel nach oben scrollen
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [route.join('/')])

  if (fehler)
    return (
      <div className="p-6 text-sm">
        <p className="font-semibold">Die lokale Datenbank konnte nicht geöffnet werden.</p>
        <p className="mt-2 text-stone-500">{fehler}</p>
        <p className="mt-2 text-stone-500">Tipp: Privates Surfen ausschalten oder einen anderen Browser verwenden.</p>
      </div>
    )
  if (!status.geladen) return null
  if (!person) return <Anmeldung />

  const [seite, a, b] = route
  let inhalt
  switch (seite) {
    case 'ausloeser':
      inhalt = <AusloeserErfassen key={`${a}-${b}`} person={person} datum={a} id={b} />
      break
    case 'tag':
      inhalt = <Tageseintrag key={a} person={person} datum={a} />
      break
    case 'woche':
      inhalt = <Wochenreflexion key={a} person={person} woche={a ? Number(a) : undefined} />
      break
    case 'kalender':
      inhalt = <Kalender person={person} />
      break
    case 'auswertung':
      inhalt = <Auswertung person={person} />
      break
    case 'export':
      inhalt = <Export />
      break
    case 'einstellungen':
      inhalt = <Einstellungen person={person} />
      break
    default:
      inhalt = <Start person={person} />
  }
  return (
    <>
      {inhalt}
      <Meldung />
    </>
  )
}
