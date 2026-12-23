# SPIKE AWAKENING · Saison-Erweiterung vom 23.12.2026

## Prüfstand

- Browserlauf ohne Konsolenfehler und UI-Beanstandungen. Desktop 60 FPS, Hallen 58,2–59,9 FPS bei hoher Qualität, simulierte Handyansichten 57,5–59,9 FPS. 91–137 Draw Calls. Einzelne Frames über 50 ms. Ladezeit lokal 1,97 s.

- TypeScript, ESLint, Prettier und 173 Tests in 23 Dateien bestanden.
- [Bot-Vergleich](../smoke/sim.md) mit 1 164 Spielen, 13 von 13 Zielen, 5,56 Kontakten je Ballwechsel, 27,9 Prozent Fehlerpunkten und keinem Hänger. Alle 24 Fähigkeiten eingesetzt. Die stärkere Liga gewann 90,6 / 82,3 / 90,6 / 94,8 Prozent der Duelle. Das erfüllt das technische Minimum von 80 Prozent. Der letzte Übergang bleibt deutlich über dem gewünschten Bereich. Der Lauf verwendet die Standardtaktik.
- Der Taktiktest zeigte eine zu grobe Flugzeitkorrektur bei Serve pressure. Die letzte Korrektur betrifft nur die Drucktaktiken. Für identische Ausgangslagen prüfen Regressionstests den Tempoeffekt, die Windrichtung, die Kombination und das Zuspiel.
- Club-Test mit Tastatur und simuliertem Gamepad, Saisonwahl, Taktik, Bericht, Arcade-Modi und sechs Trainingswettbewerben bestanden. Ein weiterer Chromium-Test bestätigte gleichzeitige gegenläufige Eingaben der beiden Koop-Spieler und das Loslassen.
- Der separate Saison-Test startete mit einem v4-Profil, simulierte im Browser eine vollständige Coach-Partie mit Libero und Serve pressure, öffnete ein Highlight und bestätigte nach dem Neuladen Spieltag zwei bei 375 Pixel Breite.
- Das entpackte Spiel-ZIP ist rund 270 KB gross. Offline-Test bestanden. Die Vorschau lieferte denselben Einstieg wie der Produktions-Build.

## Spieltest nach Priorität

1. Unter Career → Season league die ersten zwei Runden selbst spielen. Verständlichkeit der Steuerung, Tagesziel, Pausenmenü und Libero prüfen.
2. Unter Quick Match → Local Co-op zu zweit auf einer echten Tastatur spielen. Danach die Windbedingungen und drei Plätze der Beach Tour vergleichen.
3. Nach einem langen Spiel Highlights, zwei Feldkarten, Matchball-Ton und die Kamera am Netz prüfen. Auf dem Handy Bildrate und Erreichbarkeit der Tasten erfassen.
4. Den ersten Saisonwechsel mit einem Transfer durchspielen und die Schwierigkeit der höheren Ligen beurteilen.

[Anleitung](CLUB_GUIDE.md) · [Grenzen](KNOWN_ISSUES.md)

---

# SPIKE AWAKENING · Spieltest vom 23.12.2026

## Was jetzt zu prüfen ist

Im [Spieltest](PLAYTEST.md) besonders auf den Einstieg, den Weg zu den Reserven und das Timing am Feldrand achten. Die Menüs akzeptieren Pfeiltasten und Standard-Gamepads. Für die automatische Prüfung wird ein Gamepad simuliert. Hörprobe, echte Mobilhardware und physischer Controller bleiben offen.

## Lokale Messungen

- Die 159 bisherigen Tests und zwei neue Tests für Trikotwechsel und Controller-Eingaben liefen in getrennten Läufen erfolgreich. Typecheck, ESLint und Prettier bestanden.
- Die damalige Standardserie mit 1 164 Spielen und [Boss-Serie](../smoke/sim-boss.md) mit 1 452 Spielen erfüllen jeweils alle 13 Vorgaben. Die Serien teilen sich Seeds. Keine Hänger. Die stärkere Liga gewinnt 90,6 / 81,3 / 90,6 / 91,7 Prozent der Vergleiche. Drei Übergänge liegen leicht über dem angestrebten Korridor. Der Endboss gewinnt im erweiterten Lauf 71,9 Prozent gegen Liga 5.
- [Abwehrvergleich](../smoke/defense.md) mit 96 Spielen pro Variante. Wall Up erzielt 365 statt 289 Blocks. Der geschätzte Vorsprung von 0,14 Punkten pro Spiel ist nicht belastbar.
- Die erste Browserprüfung meldete zu kleine Schaltflächen. Unterseiten und Trainingsaktionen haben jetzt mindestens 48 Pixel Höhe. Die Trefferblende erhält die Teamfarben.

[CI-Verlauf auf GitHub](https://github.com/Dalux3/Netbreakers/actions)

---

# SPIKE AWAKENING · Stabilisierung vom 21.12.2026

## Freigabestand

159 Tests in 20 Dateien bestanden. TypeScript, ESLint und Prettier bestanden die lokalen Prüfungen. Der Release-Test lief mit einem leeren Browserprofil in einem Unterordner ohne externe Anfragen. Er prüft den fehlenden Debug-Zugriff, das Tutorial, Pause, Tastenumbelegung, Speicherung, Beach, Tagesaufgabe, reduzierte Bewegung und Tab-Fokus. Die Web-ZIP ist rund 260 KB gross.

Der Club-Test prüft die Position aller fünf Gegnerkarten bei 1366 × 768, Kauf und Verkauf, Aufstellungswechsel, den Abstand der Ergebnisknöpfe zum unteren Rand und den Zugang zu vier Übungen. Für den Rekordtest löst er zehn Ballwechsel über die Ereignisschnittstelle der echten Sitzung aus. Im Smoke-Test wird der erste Aufschlag per Tastatureingabe gespielt.

## Grafik und Laufzeit

Der schwarze Streifen war eine von oben sichtbare Trägerfläche auf 8,83 m Höhe. Die Träger sind nun wie die Decke von unten sichtbar. Die zweite Anzeigetafel rückt im Hochformat unter die Spielanzeige. Auf kurzen Hochformat-Displays bleibt nur der Spielstand im HUD sichtbar.

Der letzte vollständige Smoke-Lauf nach den Korrekturen meldete 0 Konsolenfehler und 0 UI-Probleme. Lokaler Start 1,134 s. Die fünf Hallen erreichten 59,8–60 FPS bei hoher Qualität und 123–135 Zeichenaufrufen. Aufwärmen 277–391 ms, danach ein Frame über 50 ms (Grand, 67 ms). Die emulierten Handys erreichten 57,5–59,9 FPS mit 107–116 Zeichenaufrufen und einzelnen Frames bis 100 ms. Die automatische Desktop-Qualität lag auf Medium. Die Tests liefen im letzten Durchgang in 60,56 s.

Vergleichslauf in Chromium auf Intel-Grafik vor dem abschliessenden Umbau von MatchFeedback und der Tastaturkorrektur, ohne parallele Bot-Simulation. Lokaler Start einschliesslich Aufwärmen 1,675 s. Smoke-Transfer 259 KB. Keine protokollierten Browser- oder UI-Fehler.

| Halle | Aufwärmen ab Sitzungsaufbau in ms | FPS am Messpunkt | Längster Frame danach in ms | Zeichenaufrufe |
|---|---:|---:|---:|---:|
| Gym | 373 | 59,9 | 67 | 129 |
| City | 458 | 59,4 | 50 | 123 |
| Rooftop | 517 | 54,5 | 83 | 106 |
| Grand | 394 | 60,0 | 67 | 127 |
| Temple | 477 | 59,9 | 33 | 123 |

Die Aufwärmzeit beginnt nach dem synchronen Aufbau der Sitzung. Das Sichtbarwerden des Ladebilds und die erste verdeckte Darstellung können weiterhin Arbeit verursachen. Die Handy-Messfenster enthalten den Szenenwechsel. Dort traten einzelne Frames bis 250 ms auf. Echte Mobilgeräte, Ton und die [drei Spieltests](PLAYTEST.md) sind offen. Es gibt keine Messung der Internet-Ladezeit.

## Simulation

In der [gleich gewichteten Hauptserie](../smoke/sim.md) wurden 1 164 Partien simuliert. Alle 13 Ziele wurden erreicht. Der Durchschnitt über die 36 regulären Paarungen lag bei 7,01 Kontakten und 27,0 % Fehlerpunkten. Es gab keine Hänger. Die Hauptserie enthält 24 Partien je Paarung und zusätzlich 300 separate Fähigkeits- und Kontrollpartien. Der Schwerpunktlauf verwendet die gleichen Seeds und erweitert die letzte Boss-Serie. Die beiden Gesamtzahlen dürfen nicht addiert werden.

Im [Endboss-Schwerpunkt](../smoke/sim-boss.md) wurden 1 452 Matches simuliert. Die Immortals gewannen 58 von 96 gegen Astral Knights und 72,7 % gegen ihre Liga. 12 von 13 Zielen erreicht. Die vierfache Gewichtung der letzten Boss-Paarungen ergab 8,10 Kontakte pro Ballwechsel bei einem Zielbereich von 3 bis 8. Die ersten beiden Gegner in Liga 2 und 3 wurden abgeschwächt. Die Unterschiede zwischen den Ligen bleiben gross. Der Vergleich derselben Tabellenplätze bildet den Übergang vom Boss zum ersten Gegner der nächsten Liga nur indirekt ab.

Die Abwehrtests prüfen Reichweite, Blockbreite, Rückprall, Positionswechsel und Annahmequalität. Im Vergleich mit leeren Slots erreichte Wall Up in zwölf Partien eine um einen Punkt schlechtere Gesamtpunktdifferenz. Das reicht nicht für eine verlässliche Aussage zur Spielstärke. Die Vergleichsläufe verwenden für beide Seiten dieselben Startbedingungen, die Abläufe können nach der ersten Aktivierung auseinanderlaufen.

## Nächster Schritt

Die [Release-Checkliste](RELEASE.md) und die [offenen Prüfungen](KNOWN_ISSUES.md) gelten vor Veröffentlichung. Die nachfolgenden älteren Berichte sind historische Momentaufnahmen. Ihre Verweise auf die veränderliche Simulationsdatei zeigen heute die jüngste Messung.

---

# SPIKE AWAKENING · Testbericht vom 20.12.2026

114 Tests in 13 Dateien bestanden. Die Tests in `tests/service.test.ts` prüfen beide Teams durch sechs Aufschlagwechsel, jeweils mit eigenem Folgepunkt. Sie prüfen ausserdem den Aufschlag im Tutorial, die Blockausnahme, die Zählung beim Überflug und die Geschwindigkeit nach dem Aufschlag. Bei einem festen Ziel mit Seed 42 ergaben sich 48,4 km/h für OK, 51,8 für GOOD und 53,8 für PERFECT. Dies sind Beispiele, keine garantierten Geschwindigkeiten.

In [504 simulierten Partien](../smoke/sim.md) wurden alle 13 Ziele erfüllt. Durchschnittlich gab es 6,73 Kontakte pro Ballwechsel, 27 % Fehlerpunkte und keine festgefahrenen Ballwechsel.

Der vollständige Chromium-Test endete nach 25 Ballwechseln mit 15 zu 10 und ohne protokollierte Browser- oder UI-Fehler. Der Desktop-Messpunkt lag bei 60 FPS mit mittlerer Qualität und 120 Zeichenaufrufen. Der Test lief vor der letzten Korrektur der Übung nach verlorenem Aufschlag und dem Textupdate der Spielhilfe. Die kontrollierte Bildserie in `scripts/showcase.mjs` prüft ausserdem die tatsächlichen Haarfarben im Awakening und den Wechsel der Steuerung zum nächsten Aufschläger.

---

# SPIKE AWAKENING · Testbericht vom 18.12.2026

Bei Blockpunkten zeigt das Banner die punktende Seite in voller Farbe. Der Boden hat weiche Kontaktschatten und Glanzlicht. Die Hallentafel unterscheidet Satzende, Spielende und aktives Awakening. Im Querformat steht die Kamera am Netz rund 20 % näher und schafft bei hohen Bällen und tiefen Annahmen wieder Platz.

Typecheck und Build erfolgreich. 109 Tests in zwölf Dateien bestanden mit zwei Workern in 123,14 Sekunden. Die Zeit gilt für die gesamte Suite. Es gibt keine Fehlermeldung, die den früheren Ausreisser erklärt. Beim Smoke-Test gab es keine Konsolen- oder UI-Fehler, 236 KB Transfer und 27 Ballwechsel. Ein Teil des Durchlaufs überschnitt sich mit automatischen Tests. Die Momentaufnahme auf dem Desktop ergab 59,8 FPS auf Low, drei der letzten 240 Einzelbilder dauerten über 50 ms.

## Separater Bildzeittest

Nach dem Build startet `node scripts/frame-check.mjs` ein eigenes Chromium-Profil. Gemessen wurde bei 1280 × 720 auf Intel-Grafik mit automatischer Qualität. Pro Halle gab es nach dem ersten Bild zwei Sekunden Vorlauf und danach fünf Sekunden Messzeit ohne Screenshots und ohne weitere parallele Projektprüfungen. Die Tabelle zeigt einen einzelnen Lauf. Die Qualitätsstufe bleibt beim Hallenwechsel erhalten.

| Halle | Qualität | FPS im Mittel | 95 % der Bilder bis ca. | Längstes Bild |
|---|---|---:|---:|---:|
| Gym | High → Medium | 50,0 | 17 ms | 533 ms |
| City | Medium | 58,4 | 17 ms | 50 ms |
| Rooftop | Medium | 53,9 | 33 ms | 84 ms |
| Grand | Medium | 48,8 | 33 ms | 117 ms |
| Temple | Medium | 55,2 | 33 ms | 50 ms |

Im ersten Zeitfenster wechselte die Qualitätsstufe. Der Lauf belegt einzelne lange Bilder, die Ursache bleibt offen. Die 60 FPS aus früheren Momentaufnahmen sind keine dauerhafte Zusage. Das Laufprotokoll liegt in `smoke/frames.log`. Die letzten 240 Bildzeiten des allgemeinen Smoke-Tests können sich zwischen Szenen überschneiden und enthalten auch Ladezeiten.

Die kontrollierte Serie mit `node scripts/showcase.mjs` enthält jetzt 18 Bilder. Sie prüft auch, dass der Gegenblock keinen Farbfilter setzt und die geöffnete Kiste deaktiviert ist. Der Offline-Audiotest lief erfolgreich. Eine Hörprobe, ein von Hand gespieltes Match und echte Mobilhardware stehen noch aus.

---

# SPIKE AWAKENING · Testbericht vom 17.12.2026

## Spielablauf

Der letzte erfolgreiche Kontakt bestimmt, auf wen die Kamera nach dem Punkt schwenkt. Ein PERFECT am Matchball erhält eine eigene Kamerafahrt mit Tonpause. Drei Punkte in Folge lösen ON FIRE aus. Mit vollem Spirit ändert sich für 15 Sekunden aktiver Ballwechselzeit auch die Spielstärke. Im Team-Menü zeigen 12 Transferkarten Porträts und Signaturen. Die erste Niederlage eines Karrieregegners bringt eine Kiste. Die Auszahlung erfolgt schon vor dem Öffnen.

## Geprüft unter Windows mit Intel-Grafik

- TypeScript und Produktionsbuild erfolgreich. 106 Tests in 11 Dateien. Die neun zusätzlichen Tests prüfen unter anderem Punktzuordnung, Serien, eine echte Spike-Berechnung, Reichweite, Bonuszeit, Signaturen und einmalige Auszahlung.
- 504 Bot-Partien, 13 von 13 Zielen erfüllt. 6,82 Kontakte pro Ballwechsel, 28 % Fehlerpunkte, 24 von 24 Fähigkeiten eingesetzt. [Simulation](../smoke/sim.md)
- Vollständiger Chromium-Lauf mit 21 Ballwechseln, Satzstand 6 zu 15, keine protokollierten Browser- oder UI-Fehler. Bei 1920 × 1080 wurden 59,0 FPS, 116 Zeichenaufrufe und 671 ms lokale Ladezeit gemessen. Die fünf Arenen lagen bei 1280 × 720 um 60 FPS. Die mobilen Ansichten liefen auf derselben PC-Grafik. Die Werte stammen aus dem Lauf vor der letzten Anpassung der Netzsichtbarkeit und der Schulterkamera für die Aufschlaghand.
- Für das Spielgefühl wurden gezielt Zustände im isolierten Browserprofil gesetzt. Dazu gehören alle vier Trefferstufen, Kamerapositionen, Kauf, Awakening, Ergebnis, Boss und zwei Spezialangriffe. Das Skript prüft zusätzlich, ob die Zahlung bei einem Kauf stimmt, die Kiste keine zweite Auszahlung erzeugt und das Netz nach einer Kameradurchfahrt wieder erscheint.
- Die entpackte Release-Datei lief lokal in einem Unterverzeichnis bei gesperrten externen Anfragen. Getestet wurden Tutorial, Touch, Pause, Kontrast, reduzierte Effekte, geänderte Taste nach Neuladen und die Tagesaufgabe.
- Sieben Klangtests bei 48 kHz. Die isolierten Signale für OK und Spike erreichten im 1,8-Sekunden-Fenster Effektivwerte von 0,018 und 0,049. Das Matchballsignal war zwischen 60 und 240 ms stumm und zwischen 320 und 440 ms wieder messbar. Zufällige Rauschanteile verändern die Messwerte.

## Reproduzieren

Nach `npm run build` erzeugt `node scripts/showcase.mjs` 16 Aufnahmen unter `smoke/show-*.png`. `node scripts/check-sound.mjs` rendert die Klangrezepte in einem OfflineAudioContext. Für das komplette Match und die Geräteansichten gibt es `npm run smoke`. Die [offenen Prüfungen](KNOWN_ISSUES.md) umfassen eine Hörprobe und Tests auf echten Smartphones und Controllern.

---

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
