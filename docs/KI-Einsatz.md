# Wie die App mit KI entstanden ist

Die App wurde mit KI programmiert. Wir haben festgelegt, was sie können muss, die KI hat den Code geschrieben, und wir haben das Ergebnis geprüft, eingerichtet und vier Wochen lang benutzt.

## Ablauf

| Schritt | Wer | Was |
|---|---|---|
| 1. Anforderungen | Gruppe | Festgelegt, was erfasst werden soll (aus dem geplanten Word-Protokoll) und was die App können muss: im Hintergrund speichern, einfach eintragen, Export für die Auswertung, Tage nachtragen. |
| 2. Prompt | Maël mit Claude (Chat) | Aus den Anforderungen einen ausführlichen Prompt erarbeitet: [Prompt_Tracking-App.md](Prompt_Tracking-App.md). |
| 3. Programmieren | Claude Code (Anthropic) | Den Prompt umgesetzt: Code, Datenbank-Schema und Testdaten. |
| 4. Einrichten | Maël | Datenbank bei Supabase angelegt, Zugangscode festgelegt, App bei Netlify veröffentlicht. |
| 5. Prüfen | Maël mit Claude Code | Die App im Browser getestet, den Zugriffsschutz der Datenbank geprüft (ohne Code kein Zugriff) und den PDF-Bericht mit Testdaten kontrolliert. Gefundene Fehler wurden behoben, z. B. beim Seitenumbruch im PDF-Bericht. |
| 6. Einsatz | Ben, Joscha, Maël | Vom 2. bis 29. November 2026 benutzt. |

## Was die KI gemacht hat und was nicht

- **KI:** den gesamten Quellcode in `src/`, das Datenbank-Schema in `supabase/` und die Dokumentation.
- **Gruppe:** die Idee, die Anforderungen, die Wahl der Strategien und der Auslöser-Codes, das Einrichten und Veröffentlichen, das Testen und alle erfassten Daten.
- Die Auswertung und Interpretation der Daten in der VA stammen nicht aus der App. Die App liefert nur die Zahlen, Tabellen und Diagramme.

## Werkzeuge

- **Claude Code** (Anthropic): Programmieren, Testen, Dokumentieren
- **Supabase:** gemeinsame Datenbank
- **Netlify:** Veröffentlichung unter https://prokrastination-va-tracker.netlify.app
