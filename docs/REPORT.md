# SPIKE AWAKENING · Testbericht vom 16.12.2026

## Was sich beim Spielen ändert

Wer das Tutorial erneut öffnet, kann gefahrlos üben. Nur der erste Abschluss vergibt Münzen, Erfolge und Banktraining. Vor dem Rückspiel zeigt der Button das aktuell gewählte Format an. Die Position des Blocks hängt jetzt von der Bewegung beim Absprung ab. Die beiden Timingringe treffen sich im PERFECT-Fenster. Eine zweite Markierung zeigt die erwartete Übernahme an.

Über **Quick Match → Daily Challenge** beginnt ein kurzer Satz mit einer für den UTC-Tag festen Vorgabe. Der erste Sieg zahlt 100 Münzen. Weitere Versuche verbessern den lokalen Rekord. Der Kader für den Tag ist auch ohne Karrierefortschritt verfügbar.

In der Pause vor dem Aufschlag stehen Auszeiten und Wechsel zur Verfügung. Die eigene Figur bleibt immer im Spiel. Wer eingewechselt wurde, erhält nach dem Match kein zusätzliches Banktraining. Die kurze erste Liga endet ab acht Punkten mit zwei Punkten Vorsprung. Unter Settings lassen sich Schwierigkeit, Tastenbelegung, Kontrast und die Reduktion von Blitzen und Kamerabewegung einstellen.

## Entwicklung und Prüfung

- Ausgangspunkt `9afa184`. Installation, Typecheck, 81 Tests, Build und Browserlauf erfolgreich. Die Sandbox blockierte anfangs Unterprozesse. Nach der Ausführung mit den nötigen Rechten liefen sie durch. Ein Zwischenlauf brach beim Laden einer Seite ab. Die Produktion lädt inzwischen keine externen Schriftarten.
- Spielcode `60e702d`. Typecheck, **97 Tests in zehn Dateien** und Build erfolgreich. 32 vorgegebene Startsituationen mit verschiedenen Seeds prüfen den ersten menschlichen Power Spike im Tutorial. Vor der Korrektur konnte die KI bei Seed 1 direkt zurückschlagen.
- Die entpackte Release-ZIP lief mit blockiertem externem Netzwerk in einem Unterordner. Der Browser prüfte Tutorial, Touch-Pause, Wechsel zu Settings, Umbelegung von HIT auf V, Neuladen, Kontrastoption, reduzierte Effekte, Teamnamen und Tagesaufgabe. Testskript in `scripts/check-release.mjs`.
- Release ca. 220 KiB. Spielcode 200,31 kB und Three.js 585,44 kB, komprimiert 76,87 und 144,50 kB. Kein DebugMenu-Chunk. Keine Veröffentlichung, Werbung oder SDK.
- SHA-256 der Release-ZIP `e568bbc2356f536d9b31c47174cfd93371f212cfa0ba5601dc7c175cae768a83`.

## Rendering

Chromium, Intel Graphics über Direct3D 11. Das Skript `scripts/profile.mjs` testete die alte Fassung dreimal mit wechselnder Reihenfolge bei 1920 × 1080. Jede Probe dauerte 1,8 Sekunden. Ein anderer Browserlauf war zeitweise aktiv, und die Spielszenen änderten sich. Die Werte zeigen Trends, keine isolierten GPU-Zeiten.

| Variante | FPS je Probe | Median |
|---|---|---|
| High | 35 / 51 / 53 | 51 |
| Ohne Umrisse | 41 / 56 / 51 | 51 |
| Ohne Aktualisierung der Tribüne | 51 / 53 / 52 | 52 |
| Ohne Zeichnen der Partikel | 51 / 51 / 54 | 51 |
| Direkt ohne Postprocessing | 52 / 60 / 58 | 58 |
| Ohne Renderaufruf | 60 / 60 / 61 | 60 |

Die Dauer der Hauptthread-Aufgaben lag ohne Renderaufruf bei 106–201 ms pro Probe, mit High bei 436–718 ms. Der direkte Renderpfad spart die Bloom- und Ausgabepässe sowie das zusätzliche Renderziel. Welche davon wie teuer sind, lässt sich daraus nicht einzeln bestimmen. Die grobe JS-Heap-Messung zeigte keine Änderung auf ganze MB. Sie erfasst keine einzelnen GC-Pausen. Automatik reagiert jetzt schon bei anhaltend weniger als 57 FPS auf High. Mittlere und niedrige Stufen begrenzen die Pixelzahl stärker.

Der letzte Smoke-Test spielte einen Satz bis 12 zu 15 mit 27 Ballwechseln. Keine Konsolenfehler oder durch den Test erkannten UI-Probleme. Lokal 567 ms bis zur Oberfläche, 220 KiB übertragen. Einzelne Stichproben in Chromium, keine garantierten Mindestwerte. Alle Handyformate wurden am Desktop emuliert.

| Fenster | FPS | Draw Calls | Qualität |
|---|---:|---:|---|
| 1920 × 1080 | 59,06 | 127 | high |
| 390 × 844 | 60,01 | 98 | medium |
| 844 × 390 | 60,01 | 98 | medium |
| 360 × 640 | 60,00 | 101 | medium |
| 2560 × 1440 | 60,00 | 98 | medium |

## Karriere und Balance

504 KI-Matches, 13 von 13 Zielwerten erreicht. 6,74 Kontakte pro Ballwechsel, 27 % Fehlerpunkte, keine Hänger. Höhere Liga gegen tiefere 94–100 %, Bosse gegen eigene Liga 71–90 %. Alle 24 Fähigkeiten wurden verwendet. Thousand Palms wurde achtmal statt einmal ausgelöst. Die Spalte für Fähigkeitspunkte zählt keine geretteten Bälle. Vollständige Ergebnisse in [smoke/sim.md](../smoke/sim.md).

Die fünf Antritte in Liga 1 dauerten im Mittel 15,45 Simulationsminuten. In den drei Läufen lag die Spanne bei 12,17–20,38 Minuten. Das ist keine Messung an Menschen. Die [Entscheidungen](DECISIONS.md) erläutern auch die beiden Wirtschaftsmodelle und die vereinfachten Regeln.

## Was noch menschliches Feedback braucht

1. Mit neuem Profil Tutorial und ein Ligaspiel spielen. Ist klar, wer übernimmt und wann der Ball getroffen werden soll?
2. Auf einem Handy im Hoch- und Querformat aufschlagen, blocken und zielen. Sind alle Bewegungen mit den Daumen erreichbar?
3. Die Tagesaufgabe wiederholen, den Ton mit Kopfhörern prüfen und ein Match mit echtem Controller starten.

Die [Release-Checkliste](RELEASE.md) enthält die Hörprobe. [Offene Punkte](KNOWN_ISSUES.md) beschreiben die Grenzen des Tests. Für die nächste Runde sind ein Test auf tatsächlicher Mobilhardware, eine beobachtete Karriere mit Einkäufen und eine Hörprobe mit anschliessender Mix-Korrektur am wertvollsten.
