// PDF-Bericht für den Anhang (A4 hoch). Wird erst beim Export geladen (pdfmake ist gross).
import pdfMake from 'pdfmake/build/pdfmake'
import vfs from 'pdfmake/build/vfs_fonts'
import type { Content, ContentTable, TableCell, TDocumentDefinitions } from 'pdfmake/interfaces'
import { AUSLOESER_CODES, CODES, CONFIG, PERSONEN, STRATEGIEN, type Person } from '../config'
import {
  alleTage, ANZAHL_WOCHEN, formatDatum, formatKurz, formatLang, formatTagMonat, istStrategieWoche, jetzt, lokalesDatum,
  strategieStart, tageDerWoche, uhrzeit, WOCHEN, wocheVon,
} from './datum'
import {
  aufgabenDesTages, ausloeserDesTages, ausloeserHaeufigkeit, kennzahlen, kennzahlenGruppe, KENNZAHLEN, quote,
  strategieDesTages, tagStatus, tageswert, type KennzahlDef,
} from './berechnung'
import { balkenDiagramm, legendeSvg, linienDiagramm } from './diagramme'
import { diffText, wert, zahl } from './format'
import { alle, reflexionHolen, tagHolen } from './store'
import { strategieSpalten, tageMitStrategie, tageOhneStrategie } from './strategieWerte'

const RAND = 56
const BREITE = 595.28 - 2 * RAND
const GRAU = '#57534e'
const LINIE = '#d6d3d1'
const AKZENT = '#0f766e'
const GRUEN = '#15803d'
const ROT = '#b91c1c'

let nrTabelle = 0
let nrAbbildung = 0

const quelle = (): Content => ({ text: 'Quelle: eigene Erhebung', style: 'quelle' })

function tabelle(
  titel: string, kopf: string[], zeilen: TableCell[][], widths: (string | number)[],
  opts: { klein?: boolean; zusammen?: boolean; verschachtelt?: boolean } = {},
): Content {
  nrTabelle++
  const t: ContentTable = {
    table: {
      headerRows: 1,
      widths,
      body: [kopf.map((k) => ({ text: k, style: 'tabKopf', margin: opts.verschachtelt ? [4, 3, 4, 3] : undefined })), ...zeilen],
      // verschachtelt: jede Zeile enthält eine innere Tabelle und darf nicht über zwei Seiten laufen
      dontBreakRows: opts.verschachtelt,
    },
    layout: {
      hLineWidth: (i, node) => (i === 0 || i === 1 || i === node.table.body.length ? 0.8 : 0.4),
      vLineWidth: () => 0,
      hLineColor: (i) => (i <= 1 ? '#a8a29e' : LINIE),
      paddingTop: () => (opts.verschachtelt ? 0 : 3),
      paddingBottom: () => (opts.verschachtelt ? 0 : 3),
      paddingLeft: () => (opts.verschachtelt ? 0 : 4),
      paddingRight: () => (opts.verschachtelt ? 0 : 4),
    },
    style: opts.klein ? 'tabKlein' : 'tab',
  }
  return {
    stack: [t, { text: `Tabelle ${nrTabelle}: ${titel}`, style: 'beschriftung' }, quelle()],
    unbreakable: opts.zusammen ?? zeilen.length < 22,
    margin: [0, 6, 0, 14],
  }
}

function abbildung(titel: string, inhalt: Content): Content {
  nrAbbildung++
  return {
    stack: [inhalt, { text: `Abbildung ${nrAbbildung}: ${titel}`, style: 'beschriftung' }, quelle()],
    unbreakable: true,
    margin: [0, 6, 0, 14],
  }
}

const svg = (s: string, width: number): Content => ({ svg: s, width })
const kapitel = (text: string): Content => ({ text, style: 'h1', pageBreak: 'before' })
const abschnitt = (text: string): Content => ({ text, style: 'h2', headlineLevel: 1 })
const unterabschnitt = (text: string): Content => ({ text, style: 'h3', headlineLevel: 1 })
/** Zwischentitel und folgenden Inhalt auf derselben Seite halten */
const zusammen = (...teile: Content[]): Content => ({ stack: teile, unbreakable: true })
const absatz = (text: string | Content[]): Content => ({ text, style: 'absatz' })

function diffZelle(def: KennzahlDef, a: number | null, b: number | null): TableCell {
  const d = diffText(def, a, b)
  return { text: d.text, color: d.besser === true ? GRUEN : d.besser === false ? ROT : undefined }
}

// ---------- Diagramme ----------
function verlaufWochen(personen: Person[]): Content {
  const w = (BREITE - 14) / 2
  const panels = KENNZAHLEN.map((k) =>
    linienDiagramm({
      breite: w,
      hoehe: 140,
      schrift: 7.5,
      titel: k.titel + (k.einheit === '%' ? ' (%)' : k.einheit === 'Min.' ? ' (Min.)' : ' (1–10)'),
      xLabels: WOCHEN.map((x) => `Woche ${x}`),
      serien: personen.map((p) => ({ name: p.vorname, farbe: p.farbe, werte: WOCHEN.map((x) => kennzahlen(p.id, tageDerWoche(x))[k.id]) })),
      yMax: k.max,
      markierungVor: WOCHEN.findIndex(istStrategieWoche),
      legende: false,
    }),
  )
  const reihen: Content[] = []
  for (let i = 0; i < panels.length; i += 2)
    reihen.push({ columns: [svg(panels[i], w), svg(panels[i + 1], w)], columnGap: 14, margin: [0, 0, 0, 6] })
  return { stack: [svg(legendeSvg(personen.map((p) => ({ name: p.vorname, farbe: p.farbe })), BREITE, 8.5), BREITE), ...reihen] }
}

function verlaufTage(p: Person): Content {
  const tage = alleTage()
  const w = (BREITE - 14) / 2
  const panels = KENNZAHLEN.map((k) =>
    linienDiagramm({
      breite: w,
      hoehe: 116,
      schrift: 7.5,
      titel: k.titel + (k.einheit === '%' ? ' (%)' : k.einheit === 'Min.' ? ' (Min.)' : ' (1–10)'),
      xLabels: tage.map((d) => formatDatum(d).slice(0, 6)),
      labelJede: 7,
      serien: [{ name: p.vorname, farbe: p.farbe, werte: tage.map((d) => tageswert(p.id, d, k.id)) }],
      yMax: k.max,
      markierungVor: tage.indexOf(strategieStart()),
    }),
  )
  const reihen: Content[] = []
  for (let i = 0; i < panels.length; i += 2)
    reihen.push({ columns: [svg(panels[i], w), svg(panels[i + 1], w)], columnGap: 14, margin: [0, 0, 0, 6] })
  return { stack: reihen }
}

// ---------- Tabellen ----------
function kennzahlenTabelle(titel: string, tage: string[], mitGesamt: boolean): Content {
  const spalten = PERSONEN.map((p) => kennzahlen(p.id, tage))
  const gesamt = kennzahlenGruppe(PERSONEN.map((p) => p.id), tage)
  const zeilen: TableCell[][] = KENNZAHLEN.map((k) => [
    { text: k.titel, bold: true },
    ...spalten.map((s) => wert(k, s[k.id])),
    ...(mitGesamt ? [{ text: wert(k, gesamt[k.id]), bold: true }] : []),
  ])
  zeilen.push([
    { text: 'Tage mit Eintrag', bold: true },
    ...spalten.map((s) => `${s.tageMitEintrag} von ${s.tage}`),
    ...(mitGesamt ? [{ text: `${gesamt.tageMitEintrag} von ${gesamt.tage}`, bold: true }] : []),
  ])
  return tabelle(
    titel,
    ['Kennzahl (Ø pro Tag)', ...PERSONEN.map((p) => p.vorname), ...(mitGesamt ? ['Gruppe'] : [])],
    zeilen,
    ['*', ...PERSONEN.map(() => 70), ...(mitGesamt ? [70] : [])],
  )
}

function vergleichZeilen(pid: string): TableCell[][] {
  const w1 = tageOhneStrategie()
  const ws = tageMitStrategie()
  const w4 = tageDerWoche(ANZAHL_WOCHEN)
  const a = kennzahlen(pid, w1)
  const b = kennzahlen(pid, ws)
  const c = kennzahlen(pid, w4)
  return KENNZAHLEN.map((k) => [
    { text: k.titel, bold: true },
    wert(k, a[k.id]),
    wert(k, b[k.id]),
    diffZelle(k, a[k.id], b[k.id]),
    wert(k, c[k.id]),
    diffZelle(k, a[k.id], c[k.id]),
  ])
}
const VERGLEICH_KOPF = ['Kennzahl (Ø pro Tag)', 'Woche 1', 'Ø Wochen 2–4', 'Veränderung', `Woche ${ANZAHL_WOCHEN}`, `Veränderung W1 bis W${ANZAHL_WOCHEN}`]
const VERGLEICH_BREITEN: (string | number)[] = ['*', 52, 58, 82, 52, 82]

function ausloeserBalken(personen: Person[], tage: string[], titelZusatz: string): Content {
  const s = balkenDiagramm({
    breite: BREITE,
    hoehe: 190,
    schrift: 8.5,
    kategorien: [...CODES],
    serien: personen.map((p) => ({ name: p.vorname, farbe: p.farbe, werte: CODES.map((c) => ausloeserHaeufigkeit(p.id, tage)[c]) })),
    einheit: 'Anzahl',
    werteZeigen: true,
  })
  return abbildung(`Häufigkeit der Auslöser-Codes ${titelZusatz}`, svg(s, BREITE))
}

const codeLegende = (): Content => ({
  text: AUSLOESER_CODES.map((c) => `${c.code} = ${c.text}`).join('   ·   '),
  style: 'klein',
  margin: [0, -8, 0, 12],
})

function topCodes(pid: string, tage: string[], n = 3): string {
  const h = ausloeserHaeufigkeit(pid, tage)
  const liste = CODES.filter((c) => h[c] > 0).sort((a, b) => h[b] - h[a]).slice(0, n)
  return liste.length ? liste.map((c) => `${c} (${h[c]}×)`).join(', ') : 'keine erfasst'
}

function strategieTabelle(p: Person): Content {
  const sp = strategieSpalten(p.id)
  const wochen = WOCHEN.filter(istStrategieWoche)
  return tabelle(
    `Strategie-Werte ${p.vorname} (${STRATEGIEN[p.strategie].titel}) pro Woche`,
    ['Wert', ...wochen.map((w) => `Woche ${w}`)],
    sp.map((s) => [{ text: s.titel, bold: true }, ...wochen.map((w) => s.wert(w))]),
    ['*', ...wochen.map(() => 70)],
  )
}

// ---------- Kapitel ----------
function deckblatt(mitTest: boolean): Content[] {
  const n = jetzt()
  return [
    { text: CONFIG.kopfzeile.split('–')[0].trim(), style: 'klein', color: AKZENT, margin: [0, 90, 0, 6] },
    { text: CONFIG.titel, fontSize: 30, bold: true, lineHeight: 1.1 },
    { text: 'Bericht zur täglichen Erfassung', fontSize: 15, color: GRAU, margin: [0, 8, 0, 36] },
    { canvas: [{ type: 'line', x1: 0, y1: 0, x2: 80, y2: 0, lineWidth: 2, lineColor: AKZENT }], margin: [0, 0, 0, 28] },
    { text: 'Zeitraum', style: 'deckLabel' },
    { text: `${formatLang(CONFIG.startDatum)} bis ${formatLang(alleTage().at(-1)!)} (${ANZAHL_WOCHEN} Wochen)`, margin: [0, 0, 0, 4] },
    { text: `Woche 1: Ausgangslage ohne Strategie · Wochen ${CONFIG.strategieAbWoche}–${ANZAHL_WOCHEN}: mit Strategie`, style: 'klein', margin: [0, 0, 0, 22] },
    { text: 'Personen und Strategien', style: 'deckLabel' },
    {
      table: {
        widths: [110, '*'],
        body: PERSONEN.map((p) => [
          { text: p.name, bold: true },
          { stack: [{ text: STRATEGIEN[p.strategie].titel }, { text: STRATEGIEN[p.strategie].kurzregel, style: 'klein' }] },
        ]),
      },
      layout: 'noBorders',
      margin: [0, 2, 0, 22],
    },
    { text: 'Exportiert am', style: 'deckLabel' },
    { text: `${formatDatum(lokalesDatum(n))}, ${uhrzeit(n)} Uhr` },
    ...(mitTest
      ? [{ text: 'Achtung: Dieser Bericht enthält Testdaten (Beispieldaten aus dem Testmodus).', color: ROT, bold: true, margin: [0, 30, 0, 0] } as Content]
      : []),
  ]
}

function kapitelGesamt(): Content[] {
  const tage = alleTage()
  const ids = PERSONEN.map((p) => p.id)
  const haeuf = PERSONEN.map((p) => ausloeserHaeufigkeit(p.id, tage))
  const vollst = PERSONEN.map((p) => {
    const k = kennzahlen(p.id, tage)
    const ausl = alle('ausloeser').filter((a) => a.person === p.id && wocheVon(a.zeitpunkt.slice(0, 10)) > 0).length
    const refl = WOCHEN.filter((w) => reflexionHolen(p.id, w)).length
    return [{ text: p.vorname, bold: true }, `${k.tageMitEintrag} von ${k.tage}`, String(k.tageVollstaendig), String(k.tage - k.tageMitEintrag), String(ausl), `${refl} von ${ANZAHL_WOCHEN}`]
  })
  const g = kennzahlenGruppe(ids, tage)
  return [
    kapitel('1  Zusammenfassung über alle vier Wochen'),
    absatz(
      `Ben, Joscha und Maël haben vom ${formatTagMonat(CONFIG.startDatum)} bis ${formatTagMonat(alleTage().at(-1)!)} ${CONFIG.nurWerktage ? 'an jedem Werktag (Montag bis Freitag)' : 'täglich'} ihre Werte erfasst. ` +
        (CONFIG.nurWerktage ? 'Wochenenden wurden nicht ausgewertet. ' : '') +
        'In Woche 1 arbeiteten alle ohne Strategie (Ausgangslage), ab Woche 2 wandte jede Person ihre eigene Strategie an. ' +
        'Alle Kennzahlen sind Durchschnitte pro Tag über die Tage, an denen ein Wert erfasst wurde. Bei Startverzögerung, aufgeschobener Zeit, Bildschirmzeit und Stress ist ein tieferer Wert besser.',
    ),
    zusammen(abschnitt('Kennzahlen der Gruppe'), kennzahlenTabelle('Kennzahlen pro Person und gesamt, Durchschnitt pro Tag über alle vier Wochen', tage, true)),
    zusammen(abschnitt('Verlauf'), abbildung('Verlauf der Kennzahlen pro Woche und Person (Durchschnitt pro Tag; gestrichelt: Beginn der Strategie)', verlaufWochen(PERSONEN))),
    zusammen(abschnitt('Auslöser'), ausloeserBalken(PERSONEN, tage, 'pro Person über alle vier Wochen')),
    codeLegende(),
    tabelle(
      'Häufigkeit der Auslöser-Codes über alle vier Wochen',
      ['Code', 'Bedeutung', ...PERSONEN.map((p) => p.vorname), 'Gesamt'],
      AUSLOESER_CODES.map((c) => [
        { text: c.code, bold: true },
        c.text,
        ...haeuf.map((h) => String(h[c.code])),
        { text: String(haeuf.reduce((s, h) => s + h[c.code], 0)), bold: true },
      ]),
      [28, '*', 45, 45, 45, 45],
    ),
    zusammen(
      abschnitt('Vollständigkeit'),
      tabelle(
      'Vollständigkeit der Erfassung',
      ['Person', 'Tage mit Eintrag', 'davon vollständig', 'ohne Eintrag', 'Auslöser erfasst', 'Reflexionen'],
      [...vollst, [{ text: 'Gruppe', bold: true }, `${g.tageMitEintrag} von ${g.tage}`, String(g.tageVollstaendig), String(g.tage - g.tageMitEintrag), '', '']],
        ['*', 70, 66, 60, 60, 70],
      ),
    ),
  ]
}

function kapitelWoche1(): Content[] {
  const t = tageOhneStrategie()
  return [
    kapitel('2  Zusammenfassung Woche 1 (Ausgangslage ohne Strategie)'),
    absatz(`Woche 1 (${formatTagMonat(t[0])} bis ${formatTagMonat(t[t.length - 1])}) dient als Vergleichsbasis: Alle drei arbeiteten wie gewohnt, ohne Strategie.`),
    kennzahlenTabelle('Kennzahlen in Woche 1 pro Person, Durchschnitt pro Tag', t, true),
    tabelle(
      'Häufigste Auslöser pro Person in Woche 1',
      ['Person', 'Häufigste Auslöser (Anzahl)'],
      PERSONEN.map((p) => [{ text: p.vorname, bold: true }, topCodes(p.id, t)]),
      [80, '*'],
    ),
    ausloeserBalken(PERSONEN, t, 'in Woche 1 pro Person'),
    codeLegende(),
  ]
}

function kapitelStrategie(): Content[] {
  const wochen = WOCHEN.filter(istStrategieWoche)
  const zeilen: TableCell[][] = []
  for (const p of PERSONEN)
    for (const w of wochen) {
      const k = kennzahlen(p.id, tageDerWoche(w))
      zeilen.push([
        { text: w === wochen[0] ? p.vorname : '', bold: true },
        `W${w}`,
        ...KENNZAHLEN.map((d) => wert(d, k[d.id])),
        `${k.tageMitEintrag}/${k.tage}`,
      ])
    }
  return [
    kapitel(`3  Zusammenfassung Wochen ${wochen[0]}–${wochen[wochen.length - 1]} (mit Strategie)`),
    absatz('Ab Woche 2 wendete jede Person ihre Strategie an. Die Tabellen zeigen die Werte pro Woche und die Veränderung gegenüber der Ausgangslage in Woche 1.'),
    tabelle(
      'Kennzahlen pro Person und Woche (Durchschnitt pro Tag)',
      ['Person', 'Woche', ...KENNZAHLEN.map((k) => k.kurz + (k.einheit === '%' ? ' %' : k.einheit === 'Min.' ? ' Min.' : '')), 'Tage'],
      zeilen.map((z) => z.map((c, i) => (i >= 2 && typeof c === 'string' ? c.replace(' Min.', '').replace(' %', '') : c))),
      [42, 32, '*', '*', '*', '*', '*', '*', 34],
      { klein: true },
    ),
    ...PERSONEN.map((p, i) =>
      zusammen(
        ...(i === 0 ? [abschnitt('Vergleich zu Woche 1')] : []),
        unterabschnitt(`${p.name} (${STRATEGIEN[p.strategie].titel})`),
        tabelle(`Veränderung gegenüber Woche 1: ${p.vorname} (${STRATEGIEN[p.strategie].titel})`, VERGLEICH_KOPF, vergleichZeilen(p.id), VERGLEICH_BREITEN, { klein: true }),
      ),
    ),
    absatz('Grün = besser, rot = schlechter als in Woche 1. Pp. = Prozentpunkte.'),
    zusammen(abschnitt('Strategie-Werte'), strategieTabelle(PERSONEN[0])),
    ...PERSONEN.slice(1).map(strategieTabelle),
  ]
}

function kapitelPerson(p: Person, nr: number): Content[] {
  const w1 = tageOhneStrategie()
  const ws = tageMitStrategie()
  const h1 = ausloeserHaeufigkeit(p.id, w1)
  const h2 = ausloeserHaeufigkeit(p.id, ws)
  const nW = WOCHEN.filter(istStrategieWoche).length
  const balken = balkenDiagramm({
    breite: BREITE,
    hoehe: 170,
    schrift: 8.5,
    kategorien: [...CODES],
    serien: [
      { name: 'Woche 1', farbe: '#a8a29e', werte: CODES.map((c) => h1[c]) },
      { name: `Wochen 2–${ANZAHL_WOCHEN}, Ø pro Woche`, farbe: p.farbe, werte: CODES.map((c) => h2[c] / nW) },
    ],
    einheit: 'pro Woche',
    werteZeigen: true,
  })
  const reflexionen: Content[] = WOCHEN.flatMap((w) => {
    const r = reflexionHolen(p.id, w)
    if (!r) return [{ text: [{ text: `Woche ${w}: `, bold: true }, { text: 'keine Reflexion erfasst', italics: true, color: GRAU }], margin: [0, 0, 0, 8] } as Content]
    const fragen: [string, string][] = [
      ['Was hat gut funktioniert?', r.antwort_gut],
      ['Wann und warum trotzdem aufgeschoben?', r.antwort_aufgeschoben],
      ...(istStrategieWoche(w)
        ? ([
            ['Einhaltung der Strategie (1–10)', r.strategie_einhaltung == null ? '' : String(r.strategie_einhaltung)],
            ['Was hat es schwierig gemacht?', r.antwort_schwierig],
          ] as [string, string][])
        : []),
      ['Was ist mir an mir selbst aufgefallen?', r.antwort_aufgefallen],
      ['Was ändere ich nächste Woche?', r.antwort_aendern],
      ['Sprachmemo', r.sprachmemo_datei],
      ['Zitat-Idee für den Podcast', r.zitat_idee],
    ]
    return [
      {
        stack: [
          { text: `Woche ${w}${istStrategieWoche(w) ? '' : ' (Ausgangslage)'}`, style: 'h3', headlineLevel: 1 },
          r.kernaussage ? { text: `«${r.kernaussage}»`, italics: true, margin: [0, 0, 0, 4] } : { text: '' },
          {
            table: { widths: [175, '*'], body: fragen.filter(([, a]) => a).map(([f, a]) => [{ text: f, color: GRAU }, a]) },
            layout: 'noBorders',
            style: 'tab',
          },
        ],
        unbreakable: true,
        margin: [0, 8, 0, 0],
      } as Content,
    ]
  })
  return [
    kapitel(`4.${nr}  ${p.name}: ${STRATEGIEN[p.strategie].titel}`),
    {
      table: { widths: ['*'], body: [[{ stack: [{ text: STRATEGIEN[p.strategie].titel, bold: true }, { text: `Kurzregel: ${STRATEGIEN[p.strategie].kurzregel}` }], margin: [8, 6, 8, 6] }]] },
      layout: { hLineWidth: () => 0, vLineWidth: (i) => (i === 0 ? 3 : 0), vLineColor: () => p.farbe, fillColor: () => '#f5f5f4' },
      margin: [0, 0, 0, 12],
    },
    tabelle(`Kennzahlen ${p.vorname}: Woche 1 im Vergleich zu den Wochen mit Strategie`, VERGLEICH_KOPF, vergleichZeilen(p.id), VERGLEICH_BREITEN, { klein: true }),
    abbildung(`Tagesverlauf der Kennzahlen von ${p.vorname} (gestrichelt: Beginn der Strategie; Lücken: kein Wert)`, verlaufTage(p)),
    tabelle(
      `Auslöser ${p.vorname}: Woche 1 und Wochen mit Strategie`,
      ['Code', 'Bedeutung', 'Woche 1', `Wochen 2–${ANZAHL_WOCHEN}`, 'Ø pro Woche'],
      AUSLOESER_CODES.map((c) => [{ text: c.code, bold: true }, c.text, String(h1[c.code]), String(h2[c.code]), zahl(h2[c.code] / nW)]),
      [28, '*', 48, 58, 58],
      { klein: true },
    ),
    abbildung(`Auslöser von ${p.vorname} pro Woche (Woche 1 und Durchschnitt der Wochen 2–${ANZAHL_WOCHEN})`, svg(balken, BREITE)),
    strategieTabelle(p),
    zusammen(abschnitt('Wochenreflexionen'), reflexionen[0]),
    ...reflexionen.slice(1),
  ]
}

function kapitelProtokolle(): Content[] {
  const out: Content[] = [kapitel('5  Tagesprotokolle')]
  out.push(absatz('Jeder Tag jeder Person mit allen erfassten Werten. Auslöser mit Uhrzeit wurden tagsüber erfasst, Codes ohne Uhrzeit erst im Tageseintrag.'))
  const BREITEN: (number | string)[] = [60, 38, 36, 32, 34, 36, 34, 32, '*']
  // innere Tabelle: gleiche Spalten, abzüglich Innenabstand (je 4 pt links und rechts)
  const INNEN = BREITEN.map((b) => (typeof b === 'number' ? b - 8 : b))
  PERSONEN.forEach((p, i) => {
    const zeilen: TableCell[][] = []
    // Ein Tag = eine Zeile (Werte + Details), damit nichts über einen Seitenumbruch getrennt wird
    const zeile = (werte: TableCell[], details: Content[]) =>
      zeilen.push([
        {
          colSpan: 9,
          stack: [
            { table: { widths: INNEN, body: [werte] }, layout: { defaultBorder: false, paddingLeft: () => 4, paddingRight: () => 4, paddingTop: () => 3, paddingBottom: () => 2 } },
            ...(details.length ? [{ stack: details, color: '#44403c', margin: [64, 0, 4, 4] } as Content] : []),
          ],
        },
        '', '', '', '', '', '', '', '',
      ])
    for (const d of alleTage()) {
      const tag = tagHolen(p.id, d)
      const st = tagStatus(p.id, d)
      const w = wocheVon(d)
      const datumZelle: TableCell = { text: formatKurz(d), bold: true }
      if (st === 'fehlt') {
        zeile([datumZelle, { text: 'kein Eintrag', italics: true, color: GRAU, colSpan: 8 }, '', '', '', '', '', '', ''], [])
        continue
      }
      const a = aufgabenDesTages(tag, p.id)
      const q = quote(a.geplant, a.erledigt)
      const s = strategieDesTages(p.id, d, tag)
      let strat = ''
      if (istStrategieWoche(w)) {
        if (p.strategie === 'pomodoro') strat = `${s.pomodoros} Pomodoros`
        if (p.strategie === 'handyfrei') strat = `${s.handyfrei_bloecke} Blöcke / ${s.handyfrei_min} Min., ${s.handy_griffe} Griffe`
        if (p.strategie === 'accountability') strat = `Ziele ${s.ziele_erledigt}/${s.ziele_anzahl}${s.ziele_geschickt ? ', geschickt' : ''}${s.checkin_gemacht ? ', Check-in' : ''}`
        if (tag?.strategie_angewendet) strat += ` · angewendet: ${tag.strategie_angewendet}`
      }
      const n = (v: number | null | undefined) => (v == null ? '–' : String(v))
      const werte: TableCell[] = [
        datumZelle,
        a.geplant == null ? '–' : `${n(a.erledigt)}/${a.geplant}`,
        q == null ? '–' : `${Math.round(q)} %`,
        n(tag?.startverzoegerung_min),
        n(tag?.aufgeschoben_min),
        n(tag?.handy_min),
        n(tag?.stress),
        n(tag?.fokus),
        strat || (istStrategieWoche(w) ? '–' : 'Ausgangslage'),
      ]
      const details: Content[] = []
      const timed = ausloeserDesTages(p.id, d)
      const ohne = tag?.codes ?? []
      if (timed.length || ohne.length) {
        const teile = [
          ...timed.map((x) => {
            const extra = [x.code === 'G' ? x.anderes_text : '', x.sollte_tun && `sollte: ${x.sollte_tun}`, x.stattdessen && `stattdessen: ${x.stattdessen}`, x.gefuehl && `Gefühl: ${x.gefuehl}`]
              .filter(Boolean)
              .join('; ')
            return `${x.code} ${uhrzeit(new Date(x.zeitpunkt))}${extra ? ` (${extra})` : ''}`
          }),
          ...ohne.map((c) => `${c} (ohne Uhrzeit)`),
        ]
        details.push({ text: [{ text: 'Auslöser: ', bold: true }, teile.join(', ')] })
      }
      if (tag?.tagesziele.length) details.push({ text: [{ text: 'Tagesziele: ', bold: true }, tag.tagesziele.map((z) => `${z.text} (${z.erledigt ? 'erledigt' : 'offen'})`).join('; ')] })
      if (tag?.notiz) details.push({ text: [{ text: 'Notiz: ', bold: true }, tag.notiz] })
      zeile(werte, details)
    }
    out.push({ text: `5.${i + 1}  ${p.name}`, style: 'h2', pageBreak: i === 0 ? undefined : 'before' })
    out.push(
      tabelle(
        `Tagesprotokoll ${p.vorname}`,
        ['Datum', 'Erl./Gepl.', 'Quote', 'Start Min.', 'Aufg. Min.', 'Handy Min.', 'Stress', 'Fokus', 'Strategie'],
        zeilen,
        BREITEN,
        { klein: true, zusammen: false, verschachtelt: true },
      ),
    )
  })
  return out
}

export async function berichtErstellen(): Promise<Blob> {
  nrTabelle = 0
  nrAbbildung = 0
  const mitTest = alle('tageseintraege').some((t) => t.test)
  const doc: TDocumentDefinitions = {
    pageSize: 'A4',
    // Zwischentitel nie allein am Seitenende stehen lassen
    pageBreakBefore: (knoten, folgende) =>
      knoten.headlineLevel === 1 && folgende.length === 0,
    pageOrientation: 'portrait',
    pageMargins: [RAND, 66, RAND, 56],
    info: { title: `${CONFIG.titel} – Bericht`, author: PERSONEN.map((p) => p.name).join(', '), subject: CONFIG.kopfzeile },
    header: (seite) =>
      seite === 1
        ? null
        : {
            stack: [
              { text: CONFIG.kopfzeile, fontSize: 8.5, color: GRAU },
              { canvas: [{ type: 'line', x1: 0, y1: 4, x2: BREITE, y2: 4, lineWidth: 0.5, lineColor: LINIE }] },
            ],
            margin: [RAND, 30, RAND, 0],
          },
    footer: (seite, anzahl) =>
      seite === 1 ? null : { text: `Seite ${seite} von ${anzahl}`, alignment: 'right', fontSize: 8.5, color: GRAU, margin: [RAND, 20, RAND, 0] },
    content: [...deckblatt(mitTest), ...kapitelGesamt(), ...kapitelWoche1(), ...kapitelStrategie(), ...PERSONEN.flatMap((p, i) => kapitelPerson(p, i + 1)), ...kapitelProtokolle()],
    defaultStyle: { font: 'Roboto', fontSize: 11, lineHeight: 1.25, color: '#1c1917' },
    styles: {
      h1: { fontSize: 18, bold: true, margin: [0, 0, 0, 12], color: '#1c1917' },
      h2: { fontSize: 13, bold: true, margin: [0, 10, 0, 6], color: AKZENT },
      h3: { fontSize: 11, bold: true, margin: [0, 4, 0, 2] },
      absatz: { margin: [0, 0, 0, 10] },
      tab: { fontSize: 9, lineHeight: 1.15 },
      tabKlein: { fontSize: 8.5, lineHeight: 1.15 },
      tabKopf: { bold: true, fillColor: '#f5f5f4' },
      beschriftung: { fontSize: 9, italics: true, margin: [0, 5, 0, 0], color: '#44403c' },
      quelle: { fontSize: 8, color: GRAU },
      klein: { fontSize: 9, color: GRAU },
      deckLabel: { fontSize: 9, bold: true, color: AKZENT, margin: [0, 0, 0, 3] },
    },
  }
  const pdf = pdfMake.createPdf(doc, undefined, undefined, vfs as unknown as Record<string, string>)
  return new Promise((ok) => pdf.getBlob((b) => ok(b)))
}
