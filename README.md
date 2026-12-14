# Prokrastinations-Tracker

Web-App für das Selbstexperiment unserer Vertiefungsarbeit (VA 2026/27) zum Thema «Prokrastination im Arbeitsumfeld».

**Gruppe:** Ben Lyoth, Joscha Tschanz, Maël Duwan
**Einsatz:** 2. bis 29. November 2026
**Veröffentlichte App:** https://prokrastination-va-tracker.netlify.app (Zugangscode auf Anfrage bei der Gruppe)

## Worum es geht

Im Selbstexperiment haben wir vier Wochen lang festgehalten, wie oft und warum wir Aufgaben aufschieben. Woche 1 war die Ausgangslage ohne Strategie. In den Wochen 2 bis 4 hat jede Person eine Strategie gegen das Aufschieben ausprobiert:

| Person | Strategie | Regel |
|---|---|---|
| Ben Lyoth | Pomodoro-Technik | 25 Min. arbeiten, 5 Min. Pause, nach 4 Runden eine längere Pause |
| Joscha Tschanz | Handyverzicht | Handy während der Arbeitszeit weglegen |
| Maël Duwan | Accountability | Morgens Tagesziele an die Gruppe schicken, abends Erledigtes melden |

Ursprünglich war ein sechsseitiges Word-Protokoll pro Tag geplant. Das war zu aufwendig, um es vier Wochen lang jeden Abend auszufüllen. Deshalb haben wir diese App gebaut: Sie läuft auf dem Handy, das Erfassen dauert abends rund eine Minute und die Auswertung entsteht am Schluss automatisch.

## Was die App kann

- **Auslöser erfassen:** Wer merkt, dass er gerade aufschiebt, tippt in wenigen Sekunden den Grund an (Codes A bis G, z. B. «Aufgabe unklar / überfordernd» oder «Handy / Social Media»). Datum und Uhrzeit werden automatisch gespeichert.
- **Tageseintrag am Abend:** geplante und erledigte Aufgaben, Startverzögerung, aufgeschobene Zeit, Bildschirmzeit, Stress und Fokus (je 1 bis 10), ab Woche 2 zusätzlich, ob die Strategie angewendet wurde.
- **Strategie-Werkzeuge:** ein Pomodoro-Timer (Ben), ein Zähler für handyfreie Blöcke (Joscha) und eine Liste mit Tageszielen (Maël).
- **Wochenreflexion:** fünf Fragen am Ende jeder Woche (in Woche 1 vier), dazu eine Kernaussage und Ideen für unseren Videopodcast.
- **Nur Werktage:** Erfasst und ausgewertet werden Montag bis Freitag.
- **Kalender:** zeigt pro Tag, ob der Eintrag vollständig, teilweise oder gar nicht ausgefüllt ist.
- **Auswertung:** ein PDF-Bericht mit Tabellen und Diagrammen. Dieser Bericht liegt der VA im Anhang bei.
- **Speichern ohne Knopf:** Jede Eingabe liegt sofort auf dem Handy und wird im Hintergrund in die gemeinsame Datenbank übertragen, auch wenn zwischendurch kein Internet da ist.

Ausführlicher: [docs/Funktionen.md](docs/Funktionen.md)

## Für Lehrpersonen: wo was steht

| Was | Wo |
|---|---|
| Alle Funktionen und Regeln der App | [docs/Funktionen.md](docs/Funktionen.md) |
| Wie die App mit KI entstanden ist | [docs/KI-Einsatz.md](docs/KI-Einsatz.md) |
| Prompt mit unseren Anforderungen an die App | [docs/Prompt_Tracking-App.md](docs/Prompt_Tracking-App.md) |
| Technik, Datenspeicherung und Datenschutz | [docs/Technik.md](docs/Technik.md) |

Die echten Daten aus dem Selbstexperiment sind absichtlich **nicht** in diesem Repository. Sie enthalten persönliche Angaben der Gruppe und liegen als PDF-Bericht im Anhang der VA.

## App selbst ausprobieren

Die veröffentlichte App (Link oben) ist mit unserer echten Datenbank verbunden und braucht deshalb den Zugangscode der Gruppe.

Zum gefahrlosen Ausprobieren lässt sich die App auf dem eigenen Computer starten. Sie speichert dann nur im Browser, ist mit keiner Datenbank verbunden, und der Zugangscode lautet `demo`.

Voraussetzung: [Node.js](https://nodejs.org) ab Version 20.19.

```bash
npm install
npm run dev
```

Danach die angezeigte Adresse (z. B. `http://localhost:5173`) öffnen. Unter **Person wechseln → Testmodus → Beispieldaten erzeugen** füllt sich die App mit erfundenen Daten. So lassen sich Kalender, Auswertung und PDF-Bericht ansehen.

## Ordner

| Datei / Ordner | Inhalt |
|---|---|
| `src/` | Quellcode der App (React und TypeScript) |
| `src/config.ts` | Personen, Strategien, Auslöser-Codes und Zeitraum an einem Ort |
| `supabase/schema.sql` | Datenbanktabellen und Zugriffsschutz |
| `public/` | App-Symbole |
| `docs/` | Dokumentation für Lehrpersonen und Gruppe |
| `.env.example` | Vorlage für die Datenbank-Verbindung (die echte `.env` ist nicht im Repo) |
