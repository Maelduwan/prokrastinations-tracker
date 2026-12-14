# Technik, Datenspeicherung und Datenschutz

## Aufbau in Kürze

Die App ist eine Web-App, die man auf dem Handy zum Home-Bildschirm hinzufügen kann (eine sogenannte PWA). Sie braucht keinen App Store und funktioniert auf iPhone und Android.

| Teil | Werkzeug | Aufgabe |
|---|---|---|
| Oberfläche | React 19, TypeScript, Tailwind CSS | Bildschirme und Eingaben |
| Speicher auf dem Handy | IndexedDB (Browser-Datenbank) | Jede Eingabe wird sofort lokal gesichert |
| Gemeinsame Datenbank | Supabase (PostgreSQL) | Daten aller drei Personen an einem Ort |
| PDF-Bericht | pdfmake | Bericht direkt im Browser erzeugen |
| Veröffentlichung | Netlify | Stellt die fertige App unter einem Link bereit |
| Bauen | Vite | Macht aus dem Quellcode die fertige App im Ordner `dist` |

Der Quellcode umfasst rund 4000 Zeilen in `src/`.

## Wie die Daten gespeichert werden

Die wichtigste Anforderung war, dass keine Eingabe verloren geht, auch bei schlechtem Empfang:

1. **Sofort lokal:** Jede Eingabe landet ohne Speichern-Knopf in der Browser-Datenbank des Handys.
2. **Im Hintergrund übertragen:** Knapp eine Sekunde nach einer Änderung schickt die App sie an Supabase. Zusätzlich gleicht sie beim Öffnen, bei wiederkehrendem Internet und jede Minute ab.
3. **Ohne Internet:** Die Änderung bleibt als «noch nicht übertragen» markiert. Oben steht «Offline, wird später übertragen». Sobald wieder Netz da ist, holt die App den Abgleich nach. Klappt es nicht, versucht sie es in wachsenden Abständen erneut.
4. **Konflikte:** Wurde derselbe Eintrag auf zwei Geräten geändert, gilt die neuere Änderung.
5. **Löschen:** Echte Einträge werden nur als gelöscht markiert, nicht endgültig entfernt.

Den Stand zeigt die App oben rechts an: «Gespeichert ✓», «Wird synchronisiert …» oder «Offline».

Der Code dazu: [`src/lib/store.ts`](../src/lib/store.ts), [`src/lib/db.ts`](../src/lib/db.ts) und [`src/lib/sync.ts`](../src/lib/sync.ts).

## Zugriffsschutz

- Es gibt kein Login mit E-Mail und Passwort. Beim ersten Öffnen wählt man seinen Namen und gibt einen gemeinsamen **Zugangscode** ein. Die App merkt sich danach die Person auf dem Gerät.
- Der Zugangscode steht **nicht** im Quellcode, sondern nur in der Datenbank, in einem Bereich, der von aussen nicht abrufbar ist.
- Die Datenbank prüft bei jeder Anfrage selbst, ob der richtige Code mitgeschickt wurde (Row Level Security). Ohne Code kann niemand Daten lesen oder schreiben, auch wer die Adresse der Datenbank kennt.
- Das haben wir vor dem Start getestet: Ohne Code oder mit falschem Code liefert die Datenbank keine Daten und lehnt Schreibversuche ab.

Die Regeln stehen in [`supabase/schema.sql`](../supabase/schema.sql).

## Datenschutz

- Gespeichert werden nur die Werte aus dem Selbstexperiment, jeweils mit einem Kürzel für die Person (`ben`, `joscha`, `mael`). E-Mail-Adressen, Standorte oder Gerätedaten erfasst die App nicht.
- Die App lädt keine Inhalte von fremden Servern und enthält keine Werbung und kein Tracking. Schriften und Programmteile sind in der App selbst enthalten.
- Die echten Daten sind nicht in diesem Repository. Sie liegen in der Datenbank der Gruppe und als Export im Anhang der VA.
- Geheime Werte (Datenbank-Adresse und -Schlüssel) stehen in einer Datei `.env`, die nicht ins Repository hochgeladen wird. Die Vorlage dafür ist `.env.example`.

## Grenzen

- **Ton und Vibration beim Pomodoro-Timer** gibt es nur, solange die App offen ist. iPhones vibrieren im Browser gar nicht.
- **iPhone:** Safari und die App auf dem Home-Bildschirm haben getrennte Speicher. Die Daten gehen nicht verloren, erscheinen aber erst nach dem Abgleich im jeweils anderen.
- **Supabase (Gratisversion)** pausiert ein Projekt nach rund einer Woche ohne Zugriffe. Es lässt sich im Supabase-Dashboard mit einem Klick wieder starten.
- **Selbstauskunft:** Alle Werte sind eigene Angaben und Schätzungen (z. B. aufgeschobene Zeit). Die App kann nicht prüfen, ob sie stimmen.
