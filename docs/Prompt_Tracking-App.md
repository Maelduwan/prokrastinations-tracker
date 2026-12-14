# Prompt: Tracking-App für das Selbstexperiment Prokrastination

*Diesen ganzen Text in das KI-Tool kopieren (z. B. Claude, Lovable, Bolt). Werte in [eckigen Klammern] bei Bedarf anpassen.*

---

Baue mir eine mobile Web-App (auf Deutsch, Schweizer Schreibweise mit ss statt ß), mit der drei Lernende während eines Selbstexperiments zu Prokrastination täglich ihre Werte erfassen. Die App ersetzt ein 6-seitiges Word-Protokoll. Ziel: **abends maximal 1 Minute pro Person**, tagsüber Auslöser in 5 Sekunden festhalten, und am Ende eine automatische Auswertung.

## Kontext
- Personen: **Ben Lyoth**, **Joscha Tschanz**, **Maël Duwan**
- Zeitraum: **Montag, 2. November 2026 bis [Sonntag, 29. November 2026]**, also 4 Wochen. Wochen beginnen am Montag. Start- und Enddatum sollen in einer Konfigurationsdatei änderbar sein.
- Woche 1 (2.–8.11.) = Ausgangslage ohne Strategie. Wochen 2–4 = jede Person wendet ihre Strategie an:
  - Ben: **Pomodoro-Technik** (25 Min. arbeiten, 5 Min. Pause, nach 4 Runden 15–30 Min. Pause)
  - Joscha: **Handyverzicht** (Handy während der Arbeitszeit weglegen)
  - Maël: **Accountability** (morgens Tagesziele an die Gruppe schicken, abends Erledigtes melden)
- Die Daten müssen für alle drei auf ihren eigenen Handys gemeinsam gespeichert werden (gemeinsame Datenbank, z. B. Supabase). Kein Login mit E-Mail/Passwort nötig: beim ersten Öffnen wählt man seinen Namen und gibt einen gemeinsamen Zugangscode ein; danach merkt sich die App die Person auf dem Gerät.

## Screen 1: Start
- Oben: Name der Person, aktuelle Woche («Woche 2 von 4 – Strategie: Pomodoro») und ob der heutige Eintrag schon gemacht ist (✓).
- Drei grosse Buttons:
  1. **«Auslöser jetzt erfassen»** (tagsüber)
  2. **«Tageseintrag»** (abends)
  3. **«Wochenreflexion»** (nur sonntags hervorgehoben)
- Klein darunter: «Auswertung» und «Person wechseln».

## Screen 2: Auslöser jetzt erfassen (in 5 Sekunden)
Wird in dem Moment benutzt, in dem man merkt, dass man aufschiebt. Datum und Uhrzeit automatisch.
- **Auslöser-Code** als grosse Auswahl-Chips (genau einer):
  - A – Aufgabe langweilig / unangenehm
  - B – Aufgabe unklar / überfordernd
  - C – Handy / Social Media
  - D – Müdigkeit / wenig Energie
  - E – Perfektionismus, Angst es nicht gut zu machen
  - F – Ablenkung durch Umfeld (Leute, Lärm, Games)
  - G – Anderes
- Optional, einzeilig: «Was hätte ich tun sollen?», «Was mache ich stattdessen?», «Wie fühle ich mich?» (alle freiwillig, einklappbar)
- Button «Speichern» → kurze Bestätigung, zurück zum Start.

## Screen 3: Tageseintrag (abends, ca. 1 Minute)
Ein Eintrag pro Person und Tag. Ist für den Tag schon einer vorhanden, wird er zum Bearbeiten geöffnet (kein Duplikat). Datum ist vorausgefüllt mit heute, kann aber auf gestern geändert werden (falls man es vergessen hat).
Felder, alle mit grossen, daumenfreundlichen Bedienelementen (Plus/Minus-Stepper bzw. Slider statt Tastatur):
- **Geplante Aufgaben** (Anzahl, 0–10)
- **Erledigte Aufgaben** (Anzahl, 0 bis geplante Anzahl) → App zeigt die Erledigungsquote in % an
- **Startverzögerung** in Minuten (Differenz zwischen geplantem und tatsächlichem Beginn der wichtigsten Aufgabe; Stepper in 5er-Schritten)
- **Aufgeschobene Zeit** in Minuten, geschätzt (Stepper in 15er-Schritten)
- **Bildschirmzeit Handy** in Minuten (Zahlenfeld, mit Hinweis «aus iOS Bildschirmzeit / Android Digital Wellbeing»)
- **Stress** 1–10 (Slider; 1 = gar nicht, 10 = sehr stark)
- **Fokus** 1–10 (Slider)
- **Auslöser heute**: zeigt automatisch die Codes an, die heute über Screen 2 erfasst wurden; zusätzlich kann man fehlende Codes hier noch antippen.
- **Notiz** (optional, ein Satz)
- **Nur ab Woche 2**, je nach Person automatisch eingeblendet:
  - Alle: «Strategie angewendet?» → ja / teilweise / nein
  - Ben (Pomodoro): «Anzahl abgeschlossener Pomodoros» (Zahl)
  - Joscha (Handyverzicht): «Arbeitsblöcke ohne Handy» (Zahl) und «Wie oft trotzdem zum Handy gegriffen?» (Zahl)
  - Maël (Accountability): «Ziele morgens geschickt?» (ja/nein) und «Check-in abends gemacht?» (ja/nein)

## Screen 4: Wochenreflexion (sonntags)
Pro Person und Woche einmal. Fünf Textfelder (mehrzeilig):
1. Was hat diese Woche gut funktioniert?
2. Wann und warum habe ich trotzdem aufgeschoben? (darunter automatisch der häufigste Auslöser-Code der Woche anzeigen)
3. Wie gut konnte ich meine Strategie einhalten? (Slider 1–10, ab Woche 2) Was hat es schwierig gemacht?
4. Was ist mir an mir selbst aufgefallen?
5. Was ändere ich nächste Woche (im Rahmen der Strategie)?
Dazu: **Kernaussage in einem Satz**, **Dateiname der Sprachmemo** (die Sprachmemo wird separat mit dem Handy aufgenommen) und **Zitat-Idee für den Podcast**.

## Screen 5: Auswertung (für alle sichtbar)
- **Übersicht pro Person und Woche** (Tabelle): Durchschnitt pro Tag von Erledigungsquote, Startverzögerung, aufgeschobener Zeit, Bildschirmzeit, Stress, Fokus; Anzahl Tage mit Eintrag.
- **Vergleich Woche 1 → Woche 4** pro Person, mit Veränderung in Prozent bzw. Minuten (grün = besser, rot = schlechter; bei Startverzögerung, aufgeschobener Zeit, Bildschirmzeit und Stress ist weniger besser).
- **Verlauf**: einfaches Liniendiagramm pro Kennzahl über die 4 Wochen, eine Linie pro Person, mit Markierung, wo Woche 2 (Strategiebeginn) anfängt.
- **Häufigkeit der Auslöser**: Tabelle Codes A–G × Personen + Total, zusätzlich als Balkendiagramm; getrennt nach Woche 1 und Wochen 2–4.
- **Strategie-Werte** pro Person und Woche (Pomodoros, handyfreie Blöcke, Accountability-Quote).
- **Fehlende Einträge**: Liste der Tage, an denen jemand keinen Tageseintrag gemacht hat.

## Export (wichtig für den Anhang der Arbeit)
- Button **«CSV exportieren»** mit drei Dateien: Tageseinträge, Auslöser-Einträge, Wochenreflexionen. Spaltennamen auf Deutsch, Datum im Format TT.MM.JJJJ, Uhrzeit HH:MM, Semikolon als Trennzeichen (für Excel Schweiz).
- Die Auswertungsseite soll sich sauber **drucken bzw. als PDF speichern** lassen (Druck-CSS).

## Design
- Mobile-first, funktioniert auf iPhone und Android im Browser, als **PWA** zum Home-Bildschirm hinzufügbar (eigenes Icon, Name «Prokrastinations-Tracker»).
- Schlicht und ruhig, gut lesbar, grosse Touch-Flächen (mindestens 44 px), heller und dunkler Modus.
- Kein unnötiges Tippen: Werte des Vortags nicht übernehmen, aber sinnvolle Startwerte (z. B. Slider auf 5).
- Kurze Bestätigungen statt Pop-ups.

## Technik
- [React + Vite + Tailwind] mit [Supabase] als Datenbank (oder einem vergleichbaren, kostenlosen Dienst). Bitte die Datenbanktabellen inkl. SQL anlegen und erklären, wie ich das Projekt einrichte.
- Tabellen (Vorschlag): `tageseintraege` (person, datum, geplant, erledigt, startverzoegerung_min, aufgeschoben_min, handy_min, stress, fokus, codes, notiz, strategie_angewendet, strategie_werte als JSON, erstellt_am, geaendert_am; eindeutig pro person + datum), `ausloeser` (person, zeitpunkt, code, sollte_tun, stattdessen, gefuehl), `wochenreflexionen` (person, woche, fragen 1–5, strategie_einhaltung, kernaussage, sprachmemo_datei, zitat_idee).
- Personen, Strategien, Auslöser-Codes, Zeitraum und Zugangscode zentral in einer Konfigurationsdatei.
- Es werden keine sensiblen Daten gespeichert (nur Vornamen und Tageswerte). Trotzdem: Zugriff nur mit Zugangscode, keine öffentliche Liste.
- Beim Testen bitte Beispieldaten für eine Woche erzeugen können, die sich mit einem Klick wieder löschen lassen.

Erkläre mir am Schluss in einfachen Schritten, wie ich die App veröffentliche (z. B. über Vercel oder Netlify) und den Link mit Ben und Joscha teile.
