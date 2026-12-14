// Diagramme als SVG-Text. Dieselben Funktionen zeichnen in der App und im PDF,
// dadurch sind die Diagramme im Bericht Vektorgrafiken (scharf in jeder Grösse).

export interface Farben {
  text: string
  textLeise: string
  gitter: string
  achse: string
  markierung: string
}
export const FARBEN_HELL: Farben = { text: '#1c1917', textLeise: '#57534e', gitter: '#e7e5e4', achse: '#a8a29e', markierung: '#78716c' }
export const FARBEN_DUNKEL: Farben = { text: '#f5f5f4', textLeise: '#a8a29e', gitter: '#292524', achse: '#57534e', markierung: '#a8a29e' }

export interface Serie {
  name: string
  farbe: string
  werte: (number | null)[]
}

const SCHRIFT = 'Roboto, Helvetica, Arial, sans-serif'
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const r1 = (n: number) => Math.round(n * 10) / 10

function schoeneSkala(max: number): { max: number; schritt: number } {
  if (max <= 0) return { max: 1, schritt: 0.25 }
  const roh = max / 4
  const p = 10 ** Math.floor(Math.log10(roh))
  const schritt = [1, 2, 2.5, 5, 10].map((f) => f * p).find((s) => s >= roh) ?? 10 * p
  return { max: Math.ceil(max / schritt) * schritt, schritt }
}
// Dezimalpunkt wie in den Tabellen (Schweizer Schreibweise)
const zahl = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1))

function legende(serien: { name: string; farbe: string }[], x: number, y: number, f: Farben, gr: number): string {
  let out = ''
  let cx = x
  for (const s of serien) {
    out += `<rect x="${cx}" y="${y - gr * 0.75}" width="${gr * 1.4}" height="${gr * 0.75}" rx="2" fill="${s.farbe}"/>`
    out += `<text x="${cx + gr * 1.9}" y="${y}" font-size="${gr}" fill="${f.text}" font-family="${SCHRIFT}">${esc(s.name)}</text>`
    cx += gr * 2.6 + s.name.length * gr * 0.58
  }
  return out
}

export interface LinienOptionen {
  breite?: number
  hoehe?: number
  titel?: string
  xLabels: string[]
  labelJede?: number // nur jede n-te x-Beschriftung zeigen
  serien: Serie[]
  yMax?: number
  einheit?: string
  markierungVor?: number // senkrechte Linie vor diesem Punkt (Strategiebeginn)
  markierungText?: string
  baender?: { von: number; bis: number; text: string }[] // z. B. Wochen
  farben?: Farben
  schrift?: number
  legende?: boolean
}

export function linienDiagramm(o: LinienOptionen): string {
  const B = o.breite ?? 640
  const H = o.hoehe ?? 300
  const f = o.farben ?? FARBEN_HELL
  const gr = o.schrift ?? 12
  const n = o.xLabels.length
  const zeigeLegende = (o.legende ?? true) && o.serien.length > 1
  const oben = (o.titel ? gr * 2 : gr * 0.8) + (zeigeLegende ? gr * 1.8 : 0)
  const links = gr * 3.6
  // Platz für die halbe Breite der letzten x-Beschriftung, damit sie nicht abgeschnitten wird
  const letzte = o.xLabels.length ? o.xLabels[o.xLabels.length - 1 - ((o.xLabels.length - 1) % (o.labelJede ?? 1))] : ''
  const rechts = Math.max(gr * 1.2, (letzte.length * gr * 0.85 * 0.56) / 2 + 2)
  const unten = gr * (o.baender ? 3.6 : 2.2)
  const pw = B - links - rechts
  const ph = H - oben - unten
  const alle = o.serien.flatMap((s) => s.werte).filter((v): v is number => v != null)
  const sk = schoeneSkala(o.yMax ?? Math.max(1, ...alle))
  const X = (i: number) => links + (n <= 1 ? pw / 2 : (i / (n - 1)) * pw)
  const Y = (v: number) => oben + ph - (v / sk.max) * ph

  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${B} ${H}" width="${B}" height="${H}" font-family="${SCHRIFT}">`
  if (o.titel) s += `<text x="0" y="${gr * 1.1}" font-size="${gr * 1.1}" font-weight="bold" fill="${f.text}">${esc(o.titel)}</text>`
  if (zeigeLegende) s += legende(o.serien, links, (o.titel ? gr * 2 : gr * 0.8) + gr * 1.1, f, gr * 0.95)

  // Bänder (Wochen) als leichte Trennlinien mit Beschriftung
  for (const b of o.baender ?? []) {
    const x1 = X(b.von) - (n > 1 ? pw / (n - 1) / 2 : 0)
    const x2 = X(b.bis) + (n > 1 ? pw / (n - 1) / 2 : 0)
    s += `<line x1="${r1(Math.max(links, x1))}" x2="${r1(Math.max(links, x1))}" y1="${oben}" y2="${oben + ph + gr * 2.6}" stroke="${f.gitter}" stroke-width="1"/>`
    s += `<text x="${r1((Math.max(links, x1) + Math.min(B - rechts, x2)) / 2)}" y="${oben + ph + gr * 3.2}" font-size="${gr * 0.9}" text-anchor="middle" fill="${f.textLeise}">${esc(b.text)}</text>`
  }
  // Raster + y-Achse
  for (let v = 0; v <= sk.max + 1e-9; v += sk.schritt) {
    const y = r1(Y(v))
    s += `<line x1="${links}" x2="${B - rechts}" y1="${y}" y2="${y}" stroke="${v === 0 ? f.achse : f.gitter}" stroke-width="1"/>`
    s += `<text x="${links - gr * 0.5}" y="${y + gr * 0.35}" font-size="${gr * 0.9}" text-anchor="end" fill="${f.textLeise}">${zahl(r1(v))}</text>`
  }
  if (o.einheit) s += `<text x="${links - gr * 0.5}" y="${oben - gr * 0.6}" font-size="${gr * 0.85}" text-anchor="end" fill="${f.textLeise}">${esc(o.einheit)}</text>`
  // x-Beschriftung
  const jede = o.labelJede ?? 1
  o.xLabels.forEach((l, i) => {
    if (i % jede !== 0) return
    s += `<text x="${r1(X(i))}" y="${oben + ph + gr * 1.35}" font-size="${gr * 0.85}" text-anchor="middle" fill="${f.textLeise}">${esc(l)}</text>`
  })
  // Strategiebeginn
  if (o.markierungVor != null && o.markierungVor > 0 && o.markierungVor < n) {
    const x = r1((X(o.markierungVor - 1) + X(o.markierungVor)) / 2)
    s += `<line x1="${x}" x2="${x}" y1="${oben - gr * 0.3}" y2="${oben + ph}" stroke="${f.markierung}" stroke-width="1.5" stroke-dasharray="5 4"/>`
    if (o.markierungText) s += `<text x="${x + gr * 0.4}" y="${oben + gr * 0.6}" font-size="${gr * 0.85}" fill="${f.textLeise}">${esc(o.markierungText)}</text>`
  }
  // Linien (Lücken bei fehlenden Tagen)
  for (const se of o.serien) {
    let pfad = ''
    let offen = false
    se.werte.forEach((v, i) => {
      if (v == null) {
        offen = false
        return
      }
      pfad += `${offen ? 'L' : 'M'}${r1(X(i))} ${r1(Y(v))} `
      offen = true
    })
    if (pfad) s += `<path d="${pfad.trim()}" fill="none" stroke="${se.farbe}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`
    se.werte.forEach((v, i) => {
      if (v == null) return
      s += `<circle cx="${r1(X(i))}" cy="${r1(Y(v))}" r="${n > 10 ? 2.6 : 4}" fill="${se.farbe}" stroke="${f === FARBEN_DUNKEL ? '#1c1917' : '#ffffff'}" stroke-width="1.2"><title>${esc(`${se.name}, ${o.xLabels[i]}: ${zahl(r1(v))}${o.einheit ? ' ' + o.einheit : ''}`)}</title></circle>`
    })
  }
  return s + '</svg>'
}

export interface BalkenOptionen {
  breite?: number
  hoehe?: number
  titel?: string
  kategorien: string[]
  serien: Serie[]
  einheit?: string
  werteZeigen?: boolean
  farben?: Farben
  schrift?: number
}

/** Gruppierte Säulen (z. B. Auslöser A–G, je Gruppe eine Säule pro Serie) */
export function balkenDiagramm(o: BalkenOptionen): string {
  const B = o.breite ?? 640
  const H = o.hoehe ?? 260
  const f = o.farben ?? FARBEN_HELL
  const gr = o.schrift ?? 12
  const zeigeLegende = o.serien.length > 1
  const oben = (o.titel ? gr * 2 : gr * 0.8) + (zeigeLegende ? gr * 1.8 : 0) + (o.werteZeigen ? gr : 0)
  const links = gr * 3.2
  const rechts = gr * 0.6
  const unten = gr * 2
  const pw = B - links - rechts
  const ph = H - oben - unten
  const alle = o.serien.flatMap((s) => s.werte).filter((v): v is number => v != null)
  const sk = schoeneSkala(Math.max(1, ...alle))
  const Y = (v: number) => oben + ph - (v / sk.max) * ph
  const gruppe = pw / o.kategorien.length
  const innen = gruppe * 0.72
  const bw = Math.max(2, (innen - (o.serien.length - 1) * 2) / o.serien.length)

  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${B} ${H}" width="${B}" height="${H}" font-family="${SCHRIFT}">`
  if (o.titel) s += `<text x="0" y="${gr * 1.1}" font-size="${gr * 1.1}" font-weight="bold" fill="${f.text}">${esc(o.titel)}</text>`
  if (zeigeLegende) s += legende(o.serien, links, (o.titel ? gr * 2 : gr * 0.8) + gr * 1.1, f, gr * 0.95)
  for (let v = 0; v <= sk.max + 1e-9; v += sk.schritt) {
    const y = r1(Y(v))
    s += `<line x1="${links}" x2="${B - rechts}" y1="${y}" y2="${y}" stroke="${v === 0 ? f.achse : f.gitter}" stroke-width="1"/>`
    s += `<text x="${links - gr * 0.5}" y="${y + gr * 0.35}" font-size="${gr * 0.9}" text-anchor="end" fill="${f.textLeise}">${zahl(r1(v))}</text>`
  }
  if (o.einheit) s += `<text x="${links - gr * 0.5}" y="${oben - gr * 0.6 - (o.werteZeigen ? gr : 0)}" font-size="${gr * 0.85}" text-anchor="end" fill="${f.textLeise}">${esc(o.einheit)}</text>`
  o.kategorien.forEach((k, ki) => {
    const gx = links + ki * gruppe + (gruppe - innen) / 2
    s += `<text x="${r1(links + ki * gruppe + gruppe / 2)}" y="${oben + ph + gr * 1.35}" font-size="${gr}" text-anchor="middle" font-weight="bold" fill="${f.text}">${esc(k)}</text>`
    o.serien.forEach((se, si) => {
      const v = se.werte[ki] ?? 0
      const x = r1(gx + si * (bw + 2))
      const h = (v / sk.max) * ph
      if (h > 0.5) {
        const y = oben + ph - h
        const rr = Math.min(4, bw / 2, h)
        // oben abgerundet, unten an der Grundlinie gerade
        s += `<path d="M${x} ${r1(oben + ph)} V${r1(y + rr)} Q${x} ${r1(y)} ${r1(x + rr)} ${r1(y)} H${r1(x + bw - rr)} Q${r1(x + bw)} ${r1(y)} ${r1(x + bw)} ${r1(y + rr)} V${r1(oben + ph)} Z" fill="${se.farbe}"><title>${esc(`${se.name}, ${k}: ${zahl(r1(v))}`)}</title></path>`
      }
      if (o.werteZeigen && v > 0)
        s += `<text x="${r1(x + bw / 2)}" y="${r1(Y(v) - gr * 0.3)}" font-size="${gr * 0.75}" text-anchor="middle" fill="${f.textLeise}">${zahl(r1(v))}</text>`
    })
  })
  return s + '</svg>'
}

/** Nur die Legende als eigenes SVG (für Kleinmehrfach-Diagramme im Bericht) */
export function legendeSvg(serien: { name: string; farbe: string }[], breite = 480, schrift = 9, f: Farben = FARBEN_HELL): string {
  const H = schrift * 1.6
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${breite} ${H}" width="${breite}" height="${H}" font-family="${SCHRIFT}">${legende(serien, 0, schrift * 1.15, f, schrift)}</svg>`
}
