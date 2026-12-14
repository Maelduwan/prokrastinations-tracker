# Funktionen der App

Diese Seite beschreibt, was die App erfasst und nach welchen Regeln sie auswertet.

## Ablauf eines Tages

1. **Tagsüber:** Wer merkt, dass er aufschiebt, öffnet die App und tippt **«Auslöser jetzt erfassen»**.
2. **Während der Arbeit (ab Woche 2):** Die eigene Strategie direkt in der App begleiten, z. B. den Pomodoro-Timer starten.
3. **Abends:** Den **Tageseintrag** ausfüllen. Ziel war höchstens eine Minute pro Person.
4. **Am Ende der Woche:** Die **Wochenreflexion** beantworten.

## Auslöser erfassen

Ein Auslöser ist der Grund, warum man gerade aufschiebt. Ein Tipp genügt, Datum und Uhrzeit setzt die App selbst.

| Code | Auslöser |
|---|---|
| A | Aufgabe langweilig / unangenehm |
| B | Aufgabe unklar / überfordernd |
| C | Handy / Social Media |
| D | Müdigkeit / wenig Energie |
| E | Perfektionismus, Angst es nicht gut zu machen |
| F | Ablenkung durch Umfeld (Leute, Lärm, Games) |
| G | Anderes |

Optional lässt sich festhalten, was man eigentlich tun sollte, was man stattdessen gemacht hat und wie man sich dabei fühlt. Wer tagsüber nicht dazu kam, kann Auslöser abends im Tageseintrag noch antippen (dann ohne Uhrzeit).

## Tageseintrag

| Feld | Eingabe |
|---|---|
| Geplante Aufgaben | Anzahl |
| Erledigte Aufgaben | Anzahl |
| Startverzögerung | Minuten, bis man mit der ersten Aufgabe angefangen hat |
| Aufgeschobene Zeit | geschätzte Minuten |
| Bildschirmzeit Handy | Minuten (aus der Bildschirmzeit-Anzeige des Handys) |
| Stress | Skala 1 bis 10 |
| Fokus | Skala 1 bis 10 |
| Strategie angewendet? | ja / teilweise / nein (erst ab Woche 2) |
| Notiz | ein Satz zum Tag (optional) |

Ein Tag gilt als **vollständig**, wenn alle Pflichtfelder ausgefüllt sind. Fehlt etwas, gilt er als **teilweise**, ohne jede Eingabe als **fehlend**. Die Startseite zeigt offene Tage an.

## Die drei Strategien in der App

**Pomodoro (Ben):** Ein Timer mit 25 Minuten Arbeit und 5 Minuten Pause, nach 4 Runden 20 Minuten Pause. Er läuft auch weiter, wenn das Handy gesperrt ist, und zählt fertige Pomodoros automatisch. Pomodoros ohne Timer lassen sich von Hand dazuzählen.

**Handyverzicht (Joscha):** Ein Knopf startet und beendet einen handyfreien Block. Die App zählt Blöcke und Minuten. Ein zweiter Zähler hält fest, wie oft man trotzdem zum Handy gegriffen hat.

**Accountability (Maël):** Eine Liste mit Tageszielen. Morgens hakt man ab, dass die Ziele an die Gruppe geschickt wurden, abends werden erledigte Ziele abgehakt und der Check-in bestätigt. Die Zahl der Ziele und der erledigten Ziele übernimmt die App als geplante und erledigte Aufgaben, sofern man im Tageseintrag nichts anderes einträgt.

## Wochenreflexion

1. Was hat diese Woche gut funktioniert?
2. Wann und warum habe ich trotzdem aufgeschoben?
3. Wie gut konnte ich meine Strategie einhalten? (Skala, erst ab Woche 2)
4. Was ist mir an mir selbst aufgefallen?
5. Was ändere ich nächste Woche?

Dazu kommen drei Felder für unser Produkt, den Videopodcast: eine Kernaussage in einem Satz, der Dateiname einer Sprachmemo und eine Zitat-Idee.

## Zeitraum und Wochen

- 2. bis 29. November 2026, Wochen beginnen am Montag.
- Woche 1 ist die Ausgangslage ohne Strategie, die Wochen 2 bis 4 sind die Strategie-Wochen.
- Erfasst und ausgewertet werden nur Werktage (Montag bis Freitag).

Diese Werte stehen in [`src/config.ts`](../src/config.ts) und lassen sich dort ändern.

## Auswertung in der App

Unter **Auswertung** sieht man pro Person einen Verlauf jeder Kennzahl, die Kennzahlen pro Woche, die häufigsten Auslöser und die Werte der Strategie.

Die sechs Kennzahlen:

| Kennzahl | Berechnung | Besser ist |
|---|---|---|
| Erledigungsquote | erledigte ÷ geplante Aufgaben, in % (höchstens 100 %) | mehr |
| Startverzögerung | Mittelwert in Minuten | weniger |
| Aufgeschobene Zeit | Mittelwert in Minuten | weniger |
| Bildschirmzeit Handy | Mittelwert in Minuten | weniger |
| Stress | Mittelwert (1 bis 10) | weniger |
| Fokus | Mittelwert (1 bis 10) | mehr |

Mittelwerte zählen nur Tage, an denen der Wert eingetragen wurde. Leere Felder werden nicht als 0 gerechnet.

## PDF-Bericht

Der Bericht ist für den Anhang der VA gedacht: A4, Kopfzeile «VA 2026/27 – Selbstexperiment Prokrastination», Seitenzahlen, nummerierte Tabellen und Abbildungen mit Quellenangabe «eigene Erhebung». Kapitel:

1. Zusammenfassung über alle vier Wochen
2. Zusammenfassung Woche 1 (Ausgangslage ohne Strategie)
3. Zusammenfassung Wochen 2 bis 4 (mit Strategie)
4. Je ein Kapitel pro Person und Strategie
5. Tagesprotokolle aller Tage

## Testmodus

Unter **Person wechseln → Testmodus** erzeugt die App erfundene Beispieldaten, mit denen sich Auswertung und Bericht vorab prüfen lassen. Solange Testdaten vorhanden sind, zeigt die App einen Hinweis, und der Bericht trägt auf dem Deckblatt einen roten Vermerk. Ein Klick löscht alle Testdaten wieder, echte Einträge bleiben dabei unberührt.
