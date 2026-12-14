// Datums-Hilfen. Ein Tag wird überall als Text «JJJJ-MM-TT» geführt (lokale Zeit).
// Rechnen mit Tagen läuft über UTC, damit die Zeitumstellung nichts verschiebt.
import { CONFIG } from '../config'

const WOCHENTAGE = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag']
const WT_KURZ = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So']
const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember']

const zwei = (n: number) => String(n).padStart(2, '0')
const utc = (d: string) => new Date(d + 'T00:00:00Z')
const ausUtc = (x: Date) => `${x.getUTCFullYear()}-${zwei(x.getUTCMonth() + 1)}-${zwei(x.getUTCDate())}`

// Testmodus: «heute» lässt sich um ganze Tage verschieben, um die App vor dem Start zu prüfen.
const SIM_KEY = 'sim_tage'
export function simTage(): number {
  try {
    return Number(localStorage.getItem(SIM_KEY) || 0) || 0
  } catch {
    return 0
  }
}
export function setzeSimTage(n: number) {
  try {
    if (n) localStorage.setItem(SIM_KEY, String(n))
    else localStorage.removeItem(SIM_KEY)
  } catch {
    /* ohne Speicher kein Simulieren */
  }
}

/** Aktueller Zeitpunkt (im Testmodus verschoben). */
export function jetzt(): Date {
  return new Date(Date.now() + simTage() * 86400000)
}
export function lokalesDatum(x: Date): string {
  return `${x.getFullYear()}-${zwei(x.getMonth() + 1)}-${zwei(x.getDate())}`
}
export function heute(): string {
  return lokalesDatum(jetzt())
}
export function uhrzeit(x: Date): string {
  return `${zwei(x.getHours())}:${zwei(x.getMinutes())}`
}
/** Lokales Datum + Uhrzeit «HH:MM» → ISO-Zeitstempel */
export function zeitpunktAus(datum: string, hhmm: string): string {
  return new Date(`${datum}T${hhmm}:00`).toISOString()
}
export function datumVon(iso: string): string {
  return lokalesDatum(new Date(iso))
}
export function uhrzeitVon(iso: string): string {
  return uhrzeit(new Date(iso))
}

export function plusTage(d: string, n: number): string {
  const x = utc(d)
  x.setUTCDate(x.getUTCDate() + n)
  return ausUtc(x)
}
export function differenzTage(von: string, bis: string): number {
  return Math.round((utc(bis).getTime() - utc(von).getTime()) / 86400000)
}
/** 0 = Montag … 6 = Sonntag */
export function wochentag(d: string): number {
  return (utc(d).getUTCDay() + 6) % 7
}

export function formatDatum(d: string): string {
  const [j, m, t] = d.split('-')
  return `${t}.${m}.${j}`
}
export function formatKurz(d: string): string {
  const [, m, t] = d.split('-')
  return `${WT_KURZ[wochentag(d)]} ${t}.${m}.`
}
export function formatLang(d: string): string {
  const x = utc(d)
  return `${WOCHENTAGE[wochentag(d)]}, ${x.getUTCDate()}. ${MONATE[x.getUTCMonth()]} ${x.getUTCFullYear()}`
}
export function formatTagMonat(d: string): string {
  const x = utc(d)
  return `${x.getUTCDate()}. ${MONATE[x.getUTCMonth()]}`
}
export function formatZeitstempel(iso: string): string {
  const x = new Date(iso)
  return `${formatDatum(lokalesDatum(x))}, ${uhrzeit(x)}`
}
export const wochentagKurz = (d: string) => WT_KURZ[wochentag(d)]

// --- Zeitraum des Experiments ---
export const ANZAHL_TAGE = differenzTage(CONFIG.startDatum, CONFIG.endDatum) + 1
export const ANZAHL_WOCHEN = Math.ceil(ANZAHL_TAGE / 7)
export const WOCHEN = Array.from({ length: ANZAHL_WOCHEN }, (_, i) => i + 1)

/** Alle Kalendertage im Zeitraum, auch Wochenenden (für die Kalenderansicht) */
export function kalenderTage(): string[] {
  return Array.from({ length: ANZAHL_TAGE }, (_, i) => plusTage(CONFIG.startDatum, i))
}
export function istWochenende(d: string): boolean {
  return wochentag(d) > 4
}
/** Die ausgewerteten Tage: bei nurWerktage nur Montag bis Freitag */
export function alleTage(): string[] {
  return kalenderTage().filter((d) => !CONFIG.nurWerktage || !istWochenende(d))
}
export function imZeitraum(d: string): boolean {
  return d >= CONFIG.startDatum && d <= CONFIG.endDatum
}
/** Woche 1 … n, 0 ausserhalb des Zeitraums */
export function wocheVon(d: string): number {
  if (!imZeitraum(d)) return 0
  return Math.floor(differenzTage(CONFIG.startDatum, d) / 7) + 1
}
export function tageDerWoche(w: number): string[] {
  return alleTage().filter((d) => wocheVon(d) === w)
}
export function istStrategieWoche(w: number): boolean {
  return w >= CONFIG.strategieAbWoche
}
export const strategieStart = () => plusTage(CONFIG.startDatum, (CONFIG.strategieAbWoche - 1) * 7)

/** Darf dieser Tag (noch) ausgefüllt werden? Nur im Zeitraum und nicht in der Zukunft. */
export function istErfassbar(d: string): boolean {
  return imZeitraum(d) && d <= heute() && !(CONFIG.nurWerktage && istWochenende(d))
}

/** Gilt eine Erfassung für diesen Tag jetzt als nachträglich? */
export function istNachtraeglich(d: string): boolean {
  const grenze = new Date(`${plusTage(d, 1)}T${zwei(CONFIG.nachtragenAbStundeFolgetag)}:00:00`)
  return jetzt().getTime() > grenze.getTime()
}
