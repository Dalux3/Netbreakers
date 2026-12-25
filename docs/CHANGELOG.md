# Changelog – SPIKE AWAKENING

## 25.12.2026 · Zielen im Tutorial, Aufschlag ohne Fehlklick

- Der gezielte Smash (halten = zielen, nochmals drücken = Smash) ist jetzt der dritte Tutorial-Schritt, mit Maus, Tasten und Touch. Vorher war er im Tutorial abgeschaltet.
- Ein kurzer Klick (unter 0,2 s) löst beim Aufschlag nichts mehr aus.

## 24.12.2026 · Tutorial als Ballwechsel

- Das Tutorial ist ein durchgehender Ballwechsel mit einem Ball: Der Gegner schlägt auf, du nimmst an, stellst zu und schmetterst. Vorher waren es drei lose Übungen, der Ball tauchte jedes Mal neu in der Luft auf.
- Nach einem Fehler beginnt der Versuch beim letzten Kontakt, nicht von vorn.
- Texte stehen oben links neben der Flugbahn, im Hochformat unten über dem Stick. Das Tastenschild steht unter der Figur, erscheint nur im richtigen Moment und zeigt die richtige Taste. Überflüssige Marken sind ausgeblendet.

## 24.12.2026 · Eingabe-Umschaltung

- Maus oder Tastatur blenden die Handy-Tasten sofort aus und steuern das Spiel, auch wenn das Gerät keine Maus meldet. Eine Berührung blendet sie wieder ein. Laptops mit Touchscreen und Maus starten im Maus-Modus.
- Links schlägt und rechts springt überall auf dem Spielfeld, in jedem Modus. Auch Tippen aufs Feld schlägt. Eine Maus, die der Browser als Berührung meldet, wird erkannt.
- Mausklicks auf die Handy-Tasten schalten nicht mehr in den Touch-Modus zurück.
- Tutorial mit der Maus: Die Figur läuft in allen drei Übungen selbst in den Ring. Beim Schmettern blieb sie bisher stehen. Texte passen zum Gerät.
- `node scripts/check-input.mjs` spielt das Tutorial mit echter Maus und prüft das Umschalten.

## 24.12.2026 · Musik

- Drei neue Stücke mit Akkorden, Melodien und Songaufbau: «Locker Room» (Lo-fi, 84 BPM, Menü), «Locked In» (Drum and Bass, 172 BPM) und «Last Light» (Melodic House, 126 BPM). Die Match-Stücke wechseln sich ab.
- Neuer Klang: eigenes Schlagzeug, E-Piano, Flächen, Bass, Raumhall und Echo, weiterhin ohne Audiodateien.
- Satzball und lange Ballwechsel verdichten das laufende Stück auf der nächsten Eins, statt ein anderes zu starten.
- Beim Zielen, in der Pause und vor dem Satzball-Aufschlag klingt die Musik dumpf und reisst danach auf.
- `node scripts/check-music.mjs` rendert alle Stücke und prüft Pegel und Übersteuerung, mit `--wav <ordner>` als Hörprobe.

## 24.12.2026 · Steuerung, Training, Shop, Umgebung

- Steuerung: antippen = Pass, halten = zielen in Zeitlupe, nochmals schlagen = Smash. Maus ist voreingestellt und empfohlen, die Figur läuft dabei selbst. Touch-Tasten erscheinen nur bei echter Berührung.
- Aufschlag: Haltedauer bestimmt Härte und Weite. Zu kurz geht ins Netz, zu lang ins Aus. Beide Zonen stehen auf der Kraftleiste.
- Techniken: Aimed Smash, Soft Tip, Power Smash, Jump Serve und Float Serve als Tastenkombination, mit Vorführung und drei geführten Versuchen.
- Kader: zwei Gesichter antippen tauscht, mit Undo. Auch die Auswechslung in der Pause läuft über Gesichter.
- Gym: Spieler per Gesicht wählen. Aktive Übungen (Heben, Reagieren, Aufladen) geben +1 oder +2, der bezahlte Trainer +1 nach dem nächsten Match.
- Shop im Hauptmenü: Spieler direkt kaufen, Kisten mit Laufband-Animation und sichtbaren Chancen, 3D-Vorschau für Spieler, Trikots, Frisuren, Auren und Bälle vor dem Kauf.
- Rundgänge zeigen beim ersten Besuch auf die echten Knöpfe, später über «Show me how».
- Replay: 5 s, Grossaufnahme mit Aura und Fokuslinien vor Schlag und Block, Netz sichtbar.
- Umgebung: Strand mit Wellen, Booten, Inseln, Bar, Rettungsturm, Schirmen und Publikum. Requisiten und Rückseiten für alle Hallen.
- `check-replay` sucht in mehreren Matches nach einem Blockpunkt und scheitert nicht mehr zufällig.
- Behoben: Glatzen bei breiten Köpfen, Oberschenkel in der Hose, umbrechender Punktestand im Punkt-Banner.

## 24.12.2026 · Figuren, Schlag, Replay, Hallen

- Figuren: kantige, facettierte Körper, Kopf mit Kiefer, Wangenknochen und Augenhöhlen, Keilnase, glattere Arme.
- Unterscheidbarkeit: zwölf Gesichter (Form, Augen, Brauen, Bart, Brille, Narbe, Bemalung), deutlichere Haarfarben, keine doppelte Frisur im Team.
- Schlag und Aufschlag: Ausholen, Streckung im Treffmoment, Durchschwung zur Gegenhüfte.
- Replay: 7 s statt 2,85 s. Fehler behoben: die Punktpause hat das Replay nach gut einer Sekunde abgeschnitten.
- Hintergrund: kantiges Publikum, Geländer und Treppen, Dachträger und Sprossenwände, Seiten- und Rückwände in den grossen Hallen.

## 23.12.2026 · Einsteigerfreundlichkeit (UX-Runde)

- Tutorial neu: drei geführte Übungen in Zeitlupe. Ein Schritt zählt nur mit richtiger Aktion zur richtigen Zeit; der Angriff muss in der Goldzone landen. Nach fünf Fehlern eine Vorführung, danach Hilfe beim Laufen. Karten zwischen den Schritten, kein Punktestand, Fortschritt wird gespeichert, Abschlussbildschirm mit Schwierigkeitswahl.
- Handy: HIT 96 px, JUMP 72 px, Fähigkeiten im Bogen darüber, schwebender Joystick, Linkshänder-Anordnung, Vibration, HIT/JUMP-Texte schon vor der ersten Berührung.
- Match: Hinweise ab 16 px, Aufschlag-Zeichen mit «SERVE», Taste über der Figur, Punktpause 1,2 s mit Stand und Aufschlagrecht, Tipp nach drei verlorenen Ballwechseln, Pause beim Tab-Wechsel.
- Menü: vier grosse Knöpfe (Play, Career, Team, Settings). Training und How to Play liegen unter Play. Kader: Bestätigung beim Tausch, Bank-Training unter «More».
- Settings: Publikum-Lautstärke, Kamerawackeln, Textgrösse, Linkshänder, Vibration, «Replay tutorial», «Saved ✓».
- Neuer Erstsitzungs-Test `npm run ux`, Bericht in `smoke/ux-report.md`.

## Kader und Spielervergleich

- Nahaufnahmen in Aufstellung, Reserve und Shop. Gesamtwerte mit einer Nachkommastelle.
- Direkter Vergleich auf der gewählten Position mit sechs Balkenpaaren, Differenzen und Positionsabzügen aus der Spiellogik. Die Auswahl allein ändert den Kader nicht.

## 23.12.2026 · Saison und Mannschaft

- Fünf Ligastufen mit Spielplan, KI-Ergebnissen, Auf- und Abstieg, Topscorer, Preisgeld und saisonaler Verpflichtung. Drei Steuerungsrollen teilen den Fortschritt.
- Taktiken, Libero, Spielerprofile, perfekte Kombinationen, Matchballkamera, Highlights und erweiterter Bericht.
- Lokales Zusammenspiel, Legend Matches, King of the Court, Beach Tour, Draft-Gegenauswahl und zwei neue Trainingswertungen.
- Clubstudio, Wappen, Schuhe, Jubel, Album, Netzschwingung, Sandspuren und animierte Banden mit erfundenen Namen.

## 23.12.2026 · Spieltest

- Team in Squad, Training und Collection gegliedert. Die Tour zeigt Fortschritt und Gegner auf einer Karte. Im Gym stehen die Übungen vor dem Sprungaufschlag.
- Pfeiltasten und Standard-Gamepad für Menüs. Club-Test mit simuliertem Controller erweitert.
- Ausweichtrikots, hellerer Dachplatz, mehr Kameraplatz am Rand. Ligastufen angepasst. Neuer Abwehrvergleich mit `npm run defense`.

## 2026-12-21 – Übersicht (Phase 11c, Stufe 1)

- Hauptmenü hat 6 statt 7 Punkte. «Shop» war eine Abkürzung zum Team-Reiter «Shop» und entfällt. Eine Zeile unter dem Titel nennt das nächste Karrierespiel.
- Hilfe-Banner erscheinen beim ersten Besuch einer Seite und sind danach als ⓘ eingeklappt. Vorher blieb «Next / Skip» bei jedem Besuch stehen, bis man es durchgeklickt hatte.
- Kader: doppelte Erklärtexte entfernt, die Regeln stehen im Banner. Karriere: Der WM-Block erscheint erst nach der Qualifikation.
- Roadmap neu gegliedert: Stand auf einen Blick, Phasen 11b und 11c, priorisierte Vorschläge A–E. Smoke- und Club-Skripte folgen dem neuen Menü.

## 2026-12-21 – Stabilisierung

- Speicherformat 5 sichert die Originaldaten vor einer Reparatur. Neuere und unbekannte Versionen bleiben schreibgeschützt. Je ungenutzter Scoutkarte werden einmalig 320 Münzen gutgeschrieben.
- Im Shop gibt es nur noch Direktkäufe. In der Karriere stehen das nächste Spiel und die Gegner über der Tourkarte.
- Die Dachträger der Turnhalle verdeckten bei steilem Blickwinkel die Spieler. Die Unterseiten sind nun wie das Dach ausgerichtet. Die Touch-Tasten liegen im Hochformat an den Seiten.
- Die Startphase wärmt Shader und Szene vor dem ersten Ballwechsel auf. Browser-Zoom, Fokusmarkierung und reduzierte Bewegung ergänzt.
- Der Testzugriff ist an den Smoke-Build gebunden. ESLint, Prettier und eine CI-Konfiguration ergänzen die lokalen Prüfungen. Die nächsten Schritte stehen im [Spieltestprotokoll](PLAYTEST.md).

## 2026-12-21 – Road to Glory und Vereinsentwicklung

- Der Karrierebildschirm zeigt das nächste Ziel, eine Tourkarte mit 25 Begegnungen und fünf Pokalzweigen sowie den Weg durch die fünf WM-Runden. Kurze Einführungen sind überspringbar und wieder aufrufbar.
- Gold markiert die gesteuerte Figur, Mint das Laufziel. Der Coach berücksichtigt Tastenbelegung und Kontaktfenster. Angriffskarte und Timing-Daten sind nach dem Match ausklappbar.
- Scoutkarten lassen sich speichern oder sofort ziehen. Der Shop zeigt Wahrscheinlichkeiten, Positionsfilter und direkte Verpflichtungen. Verpflichtete Reserven lassen sich nach Bestätigung verkaufen.
- Spieler sammeln XP, trainieren einzeln und entwickeln Marktwert und Zusammenspiel. Belastung, Erholung, automatische Vertretung und zeitlich begrenzte Verletzungen ergänzen die Energie im Match. Drei Aufstellungen, Kapitän und Beachpartner sind wählbar.
- Vereinsgelände mit drei Ausbauten, Wochenziel, Sponsorangeboten, 75 Tourabzeichen, Gegnerbilanz und Spielhistorie.
- Vier Trainingsaufgaben über je zehn Ballwechsel für Zielaufschläge, Tempo, Zuspiel und Ballwechselrekorde.
- Zwölf Spielvarianten unter Quick Match, darunter eigener Pokal, Draft, lokales Duell, Aufholjagd und Bossserie.
- Individuelle Gesichtsproportionen, Irisfarben, Hände, Ohren, Nasen und natürlichere Haarfarben in Spiel und Porträt.

## 2026-12-20 – Block und Wiederholung

- Mittige Blocks im Sprungmaximum prallen häufiger direkt und steiler ins gegnerische Feld. Ein zweiter Blocker muss rechtzeitig mitspringen.
- Die Wiederholung fährt aus tiefer Perspektive zum entscheidenden Kontakt und zeigt die Landung aus Bodennähe. Tippen, Klicken, Schlag oder Sprung überspringt sie. Bei ruhiger Kamera und ausgeschalteten Inszenierungen entfällt sie.

## 2026-12-20 – Angriff und Meisterschaft

- Das Zuspiel beeinflusst Timing, Tempo und Präzision des direkten Angriffs. Ein hoher, perfekt getroffener Smash landet steiler. Ein knapper Treffer trägt bei weniger Tempo weiter nach hinten.
- Der Karrierepfad verbindet 25 Ligaspiele mit 15 Pokalspielen und fünf WM-Runden. Gewonnene Runden bleiben gespeichert. Nach dem ersten Titel beginnt die Titelverteidigung.
- Crown Stadium, Hallendach, Parkettmaserung, Sandspuren, Netzdetails, Ballnähte und Rotation. Angriffe und Landungen haben eine angepasste Körperbewegung.

## 2026-12-20 – Block und Felddeckung

- In der Halle übernehmen die beiden Vorderfeldspieler mit dem kürzesten Anlauf den Block. Der dritte deckt kurze Bälle ab. Auf Sand bleibt es bei einem Blocker.
- Die Absicherung berücksichtigt die verbleibende Flugzeit und lässt für Annahme und Angriff mehr Platz. Wenn die Zeit knapp wird, bleibt der direkte Rettungsweg frei.

## 2026-12-20 – Training, Kader und Sunset Beach

- Aufschläge laden nach dem Tutorial schneller. Frühe und späte Treffer sind riskanter. Ein im Netz hängen bleibender Aufschlag beendet den Ballwechsel unmittelbar.
- Team → Gym enthält kostenlose Timingübungen, Ausdauer, Erholung und Sprungaufschläge. In Team → Loadout starten Übungen für noch nicht gelernte Fähigkeiten. Fortschritt wird nach jedem gewerteten Einsatz gespeichert.
- Der Aufstellungsplan zeigt alle sechs Positionen und die Bank. Fachrollen, Erschöpfung, Erholung, Auswechslungen und Scout-Packs greifen ineinander.
- Quick Match → Play beach startet ein 2 gegen 2 auf Sand mit eigener Aufschlagreihenfolge, angepasster Bewegung und Blockabwehr.

## 2026-12-20 – Raumaufteilung im Ballwechsel

- Absichernde Bots weichen Mitspielern auf kreuzenden Laufwegen aus. Der Zuspieler lässt dem Mittelblocker bei der Annahme mehr Platz.
- Wer zum Ball oder zum Block geht, behält seinen Anlauf. Ist der Mensch zu weit weg, übernimmt der nächste eingeteilte Helfer direkt.

## 2026-12-20 – Aufschlag, Rotation und freie Sicht

- Bei Aufschlagwechsel rücken beide Aufstellungen vor dem nächsten Ball gut erkennbar in ihre Positionen. Nur die Mannschaft, die das Aufschlagrecht gewinnt, rotiert. Der Aufschläger wird mit Nummer und Namen angezeigt.
- Das Tutorial und das freie Training folgen dem gewonnenen Ballwechsel. Nur die beiden ausdrücklich gewählten Wiederholungsübungen behalten eine vorgegebene Aufschlagseite.
- Die Kontaktzählung bleibt beim blossen Überqueren des Netzes erhalten. Ein Block zählt weiterhin nicht als einer der drei Mannschaftskontakte.
- Gutes Timing erhöht beim Aufschlag das Tempo. Die goldene Zone berücksichtigt die Eingabehilfe.
- Kleinere Hinweise direkt unter dem Spielstand, weniger Treffer- und Partikeleffekte, unveränderte Haarfarbe beim Awakening und etwas grösserer Bildausschnitt des Felds im Querformat.

## 2026-12-18 – Kamera, Lesbarkeit und Messungen

- Näherer Bildausschnitt im Ballwechsel, weiche Bodenschatten, Blockbanner mit eindeutiger Seite und phasenabhängige Hallentafel.
- Auto kann sich nach einer vorübergehenden Lastspitze wieder erholen. Feste Qualitätsstufen bleiben unverändert.
- Separate Bildzeitmessung in fünf Hallen. Der Smoke-Test protokolliert Lauf, letzten Schritt und Fehler unter `smoke/run-*.json`. Die kontrollierte Bildserie prüft zusätzlich Gegenblock und geöffnete Kiste.

## 2026-12-07 – Rückmeldung nach dem ersten Spielen
- Leichter: langsamerer Ball und breitere Zeitfenster in den ersten Ligen, Mitspieler übernehmen weit entfernte Bälle, schwächere Liga-1/2-Gegner.
- Tutorial mit vier Lektionen (Serve, Defend, Attack, Block) und neuer Bildschirm «How to Play».
- Neue Figuren mit Muskeldefinition, Publikum in jeder Halle, mehr Effekte bei Kontakten und Einschlägen.
- Kader mit Transfermarkt, Einzelwerten je Spieler und Training auf der Bank. Spielstand-Version 3.
- Regeln nach FIVB 2025–2028: Rotation, Hinterfeld-Angriff und -Block, Aufschlagwechsel je Satz, kein 21er-Deckel, Antenne/unter dem Netz, Format «Official».

## [Unveröffentlicht]
- Planung: CLAUDE.md, GAME_DESIGN.md, ROADMAP.md
- M0.1 Setup: Vite, TS strict, Three.js, Vitest, Playwright, Scripts.
- M0.2 Grundsysteme: config, EventBus, Rng, Loop (60 Hz), TimeScale, Input, PlatformSDK No-op.
- M1.1 Ballphysik (Schwerkraft, Widerstand, Magnus, Netz, Antennen) und BallPredictor.
- M1.2 Regeln: Punkte, Sätze, Berührungen, Aufschlag-Rotation.
- M1.3 Spieler, Rollen, Formationen, Commands.
- M1.4 Kontakte mit Timing-Fenstern: Annahme, Zuspiel, Angriff/Lob, Block, Aufschlag.
- M2.1 TeamBrain, PlayerBrain, TargetPicker, KI-Fähigkeiteneinsatz.
- M2.2 Schwierigkeits-Parameter je Liga, menschliche Fehler, Ermüdung in langen Ballwechseln.
- M2.3 Headless-Simulation (`npm run sim`), alle Ziele aus §9.6 erreicht.
- M5.1 AbilitySystem: Slots, Cooldowns, Spirit, Tier-Konter, 24 Wirkungen (vorgezogen).
- M3.1–M3.4 Darstellung: Renderer, School Gym, Broadcast-Kamera, instanzierte Block-Figuren mit Outline und Rim-Light, prozedurale Animationen, Ball, Schatten, Landemarker.
- M4.1–M4.3 Steuerung PC und Handy, Zielhilfe, automatischer und manueller Spielerwechsel.
- M4.4–M4.5 Juice (Timing-Labels, Hit-Stop, Partikel, Banner) und synthetisches Audio.
- M5.2–M5.3 CinematicPlayer, Effekt-Bausteine, Tier-1-Inszenierungen.
- M6.1–M6.4 Tutorial, Liga 1 mit Boss, Pre-Match und Ergebnis, Münzen, Training, Loadout, Speichern, Hauptmenü, Settings.
  Zwischenstand Vertical Slice: ein kompletter Weg vom ersten Start über das Tutorial in die Karriere ist spielbar.
- M7.1–M7.5 Inszenierungen für Tier 2–5, Kurzversion ab der 3. Nutzung, Fähigkeiten-Karten mit Vorschau.
- M8.1–M8.3 Ligen 2–5, fünf Hallen mit Publikum, Freischaltungen, Abspann, Balancing nach §9.6.
- M9.1–M9.3 Quick Match, Training Ground, Highlight-Replay, Kosmetik, 25 Erfolge.
- M10.1 Inszenierungs-Durchgang: Nahaufnahme ohne verdeckendes Netz, weniger Überstrahlen, Kameras für Black Hole und Awakened Spirit, weniger Draw Calls.
- M10.2 Handy-Durchgang: Menü im Querformat vollständig sichtbar, Skalierung auf grossen Bildschirmen, Auto-Qualität.
- M10.3 Musik (Menü, Match, Spannung) und Sounds; Publikum schwillt in langen Ballwechseln an und ist nach Ultimates wieder zu hören.
- M11.1 Thumbnail-Szene in drei Formaten.
- M11.2 Fehler-Handler mit Präfix `[Spike]`, Wiederherstellung ins Menü.
- M11.3 `DEBUG = false`, Grösse und Ladezeit gemessen.
- M11.4 `npm run package`, README, REPORT.
- Aura-Überarbeitung: scharfkantige Figuren mit Spitzfrisuren und neuen Augen, extremere und schneller einschnappende Posen,
  Aura-Haltungen vor Fähigkeiten, gezackte Flammen-Auren, Augen-Einblendung, Augenblitz, Trefferstern, Schnitt-Streifen,
  Zackenringe, verästelte Blitze, Splitter statt Würfelpartikel, schräge Kameras, neuer Fähigkeiten-Schriftzug.
- Fix: Abwehr-Fähigkeiten verschlechtern die Abwehr nicht mehr; Thousand Palms wirkt ab dem ersten Kontakt.

## 2026-12-16 – Tutorial und Darstellung
- Einmalige Belohnung, getrennt vom Überspringen. Spielstand v4, Starterfähigkeiten auch vor dem ersten Neuladen.
- Erster Power Spike gegen Gegenangriffe abgesichert. Revanche verwendet aktuelles Format und ursprüngliche Kurzauswahl.
- Auto-Qualität reagiert früher auf langsame Frames, limitiert Renderfläche und gibt alte Postprocessing-Pässe frei.

## 2026-12-16 – Match, Karriere und Release

- Neue Tagesaufgabe in Quick Match. Gegner, Kader, Tempo und Aufschlag für den Tag festgelegt. Bestwert und Tagesgewinn werden lokal gespeichert.
- Easy, Normal und Hard, adaptive Hilfe, Blockrichtung beim Absprung, Randziel für Block-Aus, Timing- und Wechselanzeige. Zusätzliche Rückmeldung bei langen Ballwechseln und Aufholjagden.
- Neue Hallelemente mit Live-Tafel, Offiziellen, Bank und Fanblöcken. Einlauf für Bosse. Überarbeitete Kamera, Animationen, Körperdetails und Inszenierungen.
- Liga 1 im kurzen Karriereformat bis acht. Angepasste Preise für Titan und Zero. Neue Simulation der Spielzeit und Kaufkraft in `scripts/career.ts`.
- Auszeiten und Wechsel über Pause. Offizielles Format mit Aufschlagfrist, angenäherter Netzregel und ohne Punktedeckel. Stärkere Abwehr gegen Tier 4, frühere Nutzung von Thousand Palms.
- Gamepad, Tastaturbelegung, Kontrastoption und reduzierte Effekte. Platz für lange Teamnamen. Audiopegel und Kompression angepasst.
- Lokale Schriftarten, Three.js als eigener Chunk, kein DebugMenu im Release-Build. Browserprüfung um Bankwechsel und Tagesaufgabe erweitert.

## 2026-12-17 – Punkte, Serien und Rivalen

- Korrekte Zuordnung von Angriff, Block und missglückter gegnerischer Annahme. Neuer Bildausschnitt für Aufschlag, Angriff, Hochformat und Jubel. Die Hallentafel zeigt Namen und Matchball.
- Vier Trefferstufen, Ballverformung, Leuchtspur, Einschlagspuren, neue Klänge, PERFECT-Serie, ON FIRE und 15 Sekunden Awakening. Unterschiedliche Reaktionen auf gewonnene und verlorene Punkte.
- Neue Körperproportionen, Hände, Haarbewegung und Mimik. Dunklere Tribüne, Feldlicht und Spiegelungen. Neue Inszenierung für Dragon Spike und Earthsplitter.
- Team-MVP, XP, Erstgewinnkiste, Transferporträts, Signaturzüge, Kaufanimation, Sparziel und Boss-Szenen.
- Neue Regressionstests und zwei lokale Browserprüfungen für inszenierte Spielsituationen und Web-Audio.

## Einstieg, Spielgefühl und Darstellung
- Intro, drei geführte Übungen, ein freier Ballwechsel, Spielerhinweise und Aufschlaghilfe.
- Trefferbilder, Fähigkeitsanzeigen, Mannschaftsmenü, Tourkarte, Zuschauer und Touch-Steuerung überarbeitet. Quick Match startet mit acht Punkten.
