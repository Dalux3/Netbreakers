# SPIKE AWAKENING · Prüfung vor dem Upload

## Build und Dateien

- [ ] `npm ci --prefix tools/lint` und `npm run lint` ausführen. Die Testversion in `.smoke-dist/` bleibt lokal. Mit `node scripts/check-club.mjs` nach dem Smoke-Lauf den Karriereweg, Kader und die Herausforderungen prüfen.
- [ ] [Spieltests](PLAYTEST.md) dokumentieren und Rechte an Quelltext, Schriftarten, Ton und Grafiken vor einer Veröffentlichung prüfen.

- [ ] Abhängigkeiten mit `npm ci` einrichten. Bei Bedarf Chromium mit `npx playwright install chromium` installieren.
- [ ] `npm run typecheck`, `npm run test`, `npm run sim`, `npm run smoke` ausführen. Für alle Kameraeinstellungen unter PowerShell vorher `$env:SMOKE_CINE='all'` setzen.
- [ ] `npm run package` erstellt `release/spike-awakening.zip`. Nur diese ZIP ist für den Webplayer gedacht. Die Projekt-ZIP enthält den Quelltext.
- [ ] index.html im Stamm, relative Assets und audio/manifest.json, kein DebugMenu, keine Werbung und kein Plattform-SDK prüfen.
- [ ] ZIP in einem Unterordner über HTTP testen. Browserkonsole und Netzwerk auf Fehler prüfen. Ohne Internetverbindung dürfen keine Schriften fehlen.
- [ ] In der Plattformvorschau Fokuswechsel, Audio nach erstem Klick, Vollbild, Touch und Speicherung nach erneutem Laden prüfen. Kein automatischer Upload.

## Spiel und Eingaben

- [ ] Mit neuem Profil Tutorial abbrechen, abschliessen und erneut spielen. Die Belohnung darf nur einmal erscheinen. Bestehendes Profil vorher sichern.
- [ ] Liga 1 mit Einkauf und Training spielen. Am Satzanfang über Pause einen Spieler wechseln. Zum Test der Aufschlagfrist das offizielle Format wählen.
- [ ] Tagesaufgabe gewinnen, erneut starten und Bestwert nach Neuladen prüfen. Beim zweiten Sieg keine weiteren Münzen.
- [ ] Hoch- und Querformat auf echten Smartphones testen, einschliesslich Kameraausschnitt und Gestenleiste. Mit Controller linken und rechten Stick, A/B/X, Schultertasten und Start testen.
- [ ] Hoher Kontrast und reduzierte Effekte vor einem Boss-Match prüfen. Auf schwacher Hardware Auto-Qualität beobachten.

## Hörprobe

1. Leise beginnen. Menü öffnen und Lautstärkeregler einzeln bis null ziehen.
2. Mit geschlossenen Augen Annahme, Zuspiel, Spike und Block unterscheiden.
3. Bei langen Rallyes sollen Ballkontakte trotz Publikum und Musik hörbar bleiben.
4. Nach einer Ultimate sollen Musik und Publikum weich zurückkehren. Auf Knacken und zu laute Bassspitzen achten.
5. Browser-Tab wechseln. Ton soll pausieren und beim Zurückkehren nur einmal laufen.
