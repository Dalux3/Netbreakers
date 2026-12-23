# SPIKE AWAKENING – Roadmap

Arbeitsweise siehe `CLAUDE.md`: jeder Meilenstein → typecheck/test/build/smoke grün → abhaken → committen.
**Durchgehend bis M11.4 arbeiten, ohne anzuhalten.** Phase 12 erst auf Anweisung von Samuel.

## Stand auf einen Blick (23.12.2026)
| Bereich | Stand |
|---|---|
| Phasen 0–11 (Spiel, Karriere, Release-Kandidat) | fertig |
| Phase 11b Stabilisierung | GitHub eingerichtet, Spieltests offen |
| Phase 11c Übersicht | Team, Karriere, Navigation und Gym überarbeitet. Längere Hilfetexte zentralisiert. |
| Saison-Erweiterung | Auf Nutzerwunsch vorgezogen. [Anleitung](CLUB_GUIDE.md), Saison, Taktik, Libero, Spielmodi und Analyse. |
| Phase 12 Werbung und SDK | **nicht begonnen**, nur auf Anweisung |
| Prüfwerte | Aktuelle Ergebnisse siehe [Prüfbericht](REPORT.md) |
| Offen vor jeder neuen Funktion | [drei Spieltests](PLAYTEST.md), Hörprobe, echtes Handy |

**Nach der beauftragten Saison-Erweiterung gilt bis zur Spieltest-Auswertung der Feature-Stopp.** Erlaubt sind Fehlerbehebung, Übersicht, Balancing und Dokumentation. Neue Spielmodi, Währungen oder Systeme stehen nur unter «Vorschläge» und werden erst nach den Spieltests gewählt.

## Phase 0 – Fundament
- [x] **M0.1 Setup** – Vite + TS strict + Three.js + Vitest + Playwright, Ordner, Scripts `dev/build/test/typecheck/smoke/sim`.
- [x] **M0.2 Grundsysteme** – config (DEBUG, FEATURES), EventBus, Rng, Loop mit festem 60-Hz-Sim-Schritt, TimeScale, Input, PlatformSDK No-op, Debug-Overlay F1.

## Phase 1 – Simulation (ohne Grafik)
- [x] **M1.1 Ballphysik + BallPredictor** (§4) – Tests: Vorhersage = tatsächliche Flugbahn, Netz/Antenne/Aus.
- [x] **M1.2 Regeln + MatchState** (§3) – 3 Berührungen, Doppelberührung, Punkte, Satz/Match, Aufschlag-Rotation. Tests.
- [x] **M1.3 Spieler, Rollen, Formationen** (§3.1) – Bewegung, Laufwege, Kontakt-Hitboxen, Commands.
- [x] **M1.4 Kontakte + Timing-System** (§5.2, §5.3) – Annahme, Zuspiel, Angriff, Block, Aufschlag mit Timing-Qualität.

## Phase 2 – KI
- [x] **M2.1 TeamBrain + PlayerBrain** (§6.1, §6.2) – Aufgabenverteilung, Annahme, Zuspiel-Wahl, Angriffsziel (TargetPicker), Block, Abwehrstellung.
- [x] **M2.2 Schwierigkeits-Parameter** (§6.3, §6.4) – menschliche Fehler, Variation.
- [x] **M2.3 Headless-Simulation** (§9.6) – `npm run sim`, Kennzahlen prüfen, KI tunen bis Ziele erreicht.

## Phase 3 – Darstellung
- [x] **M3.1 Renderer, Halle School Gym, Kamera Broadcast** (§11, §12).
- [x] **M3.2 Block-Figuren-Rig** (§12) – Körper, Frisuren, Gesichter-Ausdrücke, Trikots + Nummern, Toon-Material, Outline, Rim-Light.
- [x] **M3.3 Prozedurale Animationen** (§12) – alle Grundbewegungen, an Sim-Zustand gekoppelt.
- [x] **M3.4 Ball-Darstellung, Schatten, Landemarker** (§4).

## Phase 4 – Spielbar
- [x] **M4.1 Steuerung PC** (§5.1) + gesteuerter Spieler-Ring.
- [x] **M4.2 Steuerung Handy** (§5.1) – Joystick, Buttons, Hoch-/Querformat.
- [x] **M4.3 Spielerwechsel** auto + manuell (§5.4).
- [x] **M4.4 Juice-Grundlagen** (§13) – Timing-Labels, Hit-Stop, Partikel, Punktanzeige, Banner.
- [x] **M4.5 Audio-Grundlage** (§14).

## Phase 5 – Fähigkeiten-Fundament
- [x] **M5.1 AbilitySystem** (§7.1) – Slots, Cooldowns in Ballwechseln, Spirit-Leiste, Tier-Konter, KI-Einsatz. Tests.
- [x] **M5.2 CinematicPlayer + Effekt-Bausteine** (§7.3) – Phasen, TimeScale, CameraDirector, SpeedLines, ImpactFrame, Aura, Shockwave, Trail, Particles, Lightning, Afterimage, ColorGrade, Letterbox, Fähigkeiten-Schriftzug.
- [x] **M5.3 Tier-1-Fähigkeiten** (5) mit Inszenierung.

## Phase 6 – Vertical Slice
- [x] **M6.1 Tutorial-Match / erste 60 Sekunden** (§15.1).
- [x] **M6.2 Liga 1 komplett** (§8) inkl. Boss, Pre-Match-Screen, Ergebnis-Screen.
- [x] **M6.3 Münzen, Training, Loadout-Screen** (§10).
- [x] **M6.4 Speichern** (§17) + Hauptmenü + Settings (§15). Zwischenstand in `CHANGELOG.md`, dann weiter.

## Phase 7 – Fähigkeiten komplett
- [x] **M7.1 Tier 2** (5) · **M7.2 Tier 3** (5) · **M7.3 Tier 4** (4) · **M7.4 Tier 5 / Ultimates** (5) – jede mit voller Inszenierung, Kurzversion, Sim-Test.
- [x] **M7.5 Fähigkeiten-Karten mit Mini-Vorschau** (§15).

## Phase 8 – Karriere komplett
- [x] **M8.1 Ligen 2–5** (§8) mit Teams, Logos, Kapitänen, Loadouts.
- [x] **M8.2 Hallen 2–5** (§11) mit Publikum.
- [x] **M8.3 Freischaltungen + Balancing** (§10) – Simulations-Check der Ligen-Kurve (§9.6).

## Phase 9 – Modi und Extras
- [x] **M9.1 Quick Match + Training Ground** (§9).
- [x] **M9.2 Highlight-Replay** (§13).
- [x] **M9.3 Kosmetik + Achievements** (§19).

## Phase 10 – Polish
- [x] **M10.1 Inszenierungs-Durchgang** – alle Fähigkeiten auf «professionell» prüfen (Screenshots im Smoke-Test bei Release-Phase), Timing, Kamera, Lesbarkeit.
- [x] **M10.2 Handy-Durchgang** – Touch, Layouts, Performance, Auto-Qualität.
- [x] **M10.3 Musik komplett + Sound-Durchgang.**

## Phase 11 – Release-Kandidat (ohne Werbung)
- [x] **M11.1 Thumbnail-Szene** (1920×1080, 800×1200, 800×800): Spieler im Dead-Serious-Spike-Moment, Aura, Speedlines.
- [x] **M11.2 Fehler-Handler** (window.onerror, unhandledrejection), Präfix `[Spike]`, Spiel friert nie ein.
- [x] **M11.3 Ladezeit & Grösse** (§18), `DEBUG = false`.
- [x] **M11.4 Build-ZIP** (`npm run package` → `release/spike-awakening.zip`), README mit Upload-Anleitung, `docs/REPORT.md`. **ENDE – hier aufhören.**

## Phase 11b – Stabilisierung
- [x] **Speicher**: Sicherung vor jeder Reparatur, neuere Versionen schreibgeschützt, Listen geprüft.
- [x] **Release-Sicherheit**: Debug-Zugriff nur im Smoke-Build, Scout-Pack durch Direktkauf ersetzt (Rückerstattung per Migration).
- [x] **Darstellung und Start**: Hochformat ohne Balken, Shader-Warm-up, Hänger beim Hallenstart von 450 auf höchstens 233 ms.
- [x] **Werkzeuge**: ESLint ohne `!`, Prettier, CI-Datei, LICENSE, Manifest, Icon, Zoom, Fokus, reduzierte Bewegung.
- [x] **Remote** für Dalux3/Netbreakers eingerichtet. [CI-Läufe](https://github.com/Dalux3/Netbreakers/actions)
- [ ] **Drei Spieltests** nach [PLAYTEST.md](PLAYTEST.md) durchführen und auswerten.

## Phase 11c – Übersicht
Ziel: Wer das Spiel öffnet, sieht in 5 Sekunden, was er als Nächstes tun soll.
- [x] **Hauptmenü** von 7 auf 6 Punkte. «Shop» war nur eine Abkürzung zum Team-Reiter. Neue Zeile «Next match · Gegner».
- [x] **Hilfe-Banner** erscheinen nur beim ersten Besuch einer Seite. Danach bleibt ein ⓘ zum Nachlesen. Vorher klebte «Next / Skip» bei jedem Besuch.
- [x] **Doppelte Hilfetexte** im Kader entfernt (Text stand im Banner und im Fliesstext).
- [x] **Karriere**: Der Weltmeisterschafts-Block erscheint erst nach der Qualifikation. Vorher wiederholte er nur den Satz aus der Kopfzeile.
- [x] B1, B2, B3 und B5 umgesetzt. B4 teilweise umgesetzt. Ein Teil der kurzen und dynamischen Texte bleibt in den Ansichten.
- [x] C1, C2, C4 und C6 umgesetzt. Für C3 wurden die Ligastufen angepasst. C5 begonnen mit Figuren, Animation und Training. Die 300-Zeilen-Regel bleibt bestehen.
- [ ] Beim Spieltest Lesbarkeit am Rand, Bedienung und Schwierigkeit prüfen. Die Tabellen unten dokumentieren die ursprünglichen Vorschläge.

## Vorschläge
Nach Nutzen sortiert. «Bedingung» sagt, wann ein Punkt starten darf. Samuel wählt, ich setze um.

**A · Zuerst (blockiert alles andere)**
| # | Vorschlag | Nutzen | Aufwand | Bedingung |
|---|---|---|---|---|
| A1 | Drei Spieltests (PLAYTEST.md), davon einer auf echtem Handy | Spass, Verständlichkeit und Schwierigkeit sind bisher nur von Bots gemessen | 1 Abend | keine |
| A2 | Remote anlegen, CI einmal grün bekommen | schützt alle weiteren Änderungen | klein | GitHub-Konto |
| A3 | Hörprobe aller Sounds und Musik (Checkliste in RELEASE.md) | Ton wurde nie gehört | klein | keine |

**B · Übersicht (Phase 11c, nächste Stufe)**
| # | Vorschlag | Nutzen | Aufwand | Bedingung |
|---|---|---|---|---|
| B1 | Team-Menü von 6 auf 3 Bereiche: **Squad** (Kader + Shop), **Training** (Gym + Moves), **Collection** (Style + Awards) | halbiert die Wahl im grössten Menü | mittel | nach A1 |
| B2 | Karriere: «Tour map» und «Road to the World Title» zu einer Ansicht zusammenlegen | eine Karte statt zwei gleicher Inhalte | mittel | nach A1 |
| B3 | Menüs mit Pfeiltasten, Enter und Gamepad bedienbar | heute nur Maus und Touch | mittel | keine |
| B4 | Fest eingebaute Texte aus `ui/` nach `data/texts.ts` | Voraussetzung für Deutsch, weniger Streuung | mittel | keine |
| B5 | Gym: ein Kopf mit Auswahl und Last, Übungen darunter, Sprungaufschlag in eigenen Block | Gym zeigt heute Banner, Sprungaufschlag-Block und Hinweiszeile vor der ersten Übung | klein | nach A1 |

**C · Qualität und Balance**
| # | Vorschlag | Nutzen | Aufwand | Bedingung |
|---|---|---|---|---|
| C1 | Trikot-Kontrast: Heimteam heller als der Boden, Gegner nie Blau auf Blau | Spieler sind auf dem dunklen Boden schlecht zu trennen | klein | keine |
| C2 | Kamera lässt am Rand mehr Platz (unten rechts wird eine Figur abgeschnitten) | Lesbarkeit | klein | keine |
| C3 | Ligastufen glätten (Liga 2 schlägt Liga 1 zu 93 %, Ziel 80–90 %), Endboss gegen Liga 5 von 74 % prüfen | fairere Kurve | mittel | nach A1 |
| C4 | Wall Up und Abwehr-Fähigkeiten einzeln messen, Δ-Spalte nur mit 96+ Spielen werten | heute Rauschen von ±30 | klein | keine |
| C5 | Dateien über 300 Zeilen aufteilen (21 Stück, zuerst `muscles.ts`, `GameView.ts`, `Session.ts`) oder die Regel in CLAUDE.md auf 400 setzen | Regel und Realität passen wieder zusammen | gross | Entscheidung von Samuel |
| C6 | Tests für die Oberfläche (Menü, Team, Karriere) mit Playwright statt nur Bildern | UI-Änderungen werden prüfbar | mittel | keine |

**D · Spielgefühl (erst nach A1)**
| # | Vorschlag | Nutzen | Aufwand | Bedingung |
|---|---|---|---|---|
| D1 | Satzball und Matchball als eigener Moment (Musik tiefer, Kamera enger) | Spannung am Ende eines Satzes | mittel | A1 |
| D2 | Eigene Trikotfarben der Gegner je Liga, Hallenfarbe passend | Wiedererkennung der Gegner | mittel | A1 |

**E · Release**
| # | Vorschlag | Nutzen | Aufwand | Bedingung |
|---|---|---|---|---|
| E1 | CrazyGames-Vorschau mit dem ZIP, Titelbilder prüfen (`scripts/store.mjs`) | Upload-Bereitschaft | klein | A1–A3 |
| E2 | Lizenz und Namen klären (LICENSE sagt: keine Weitergabe ohne Entscheidung) | rechtliche Sicherheit | klein | Samuel |

**Nicht vorgeschlagen**: neue Währungen, neue Modi, Online-Spiel, Werbung. Das Spiel hat schon mehr Systeme (Münzen, Sterne, XP, Belastung, Pokale, Abzeichen), als ein Spieler in 20 Minuten versteht. Weglassen bringt mehr als Hinzufügen.

## Phase 12 – Nach Freigabe durch CrazyGames (nur auf Anweisung)
- [ ] **M12.1 CrazyGames-SDK v3** in PlatformSDK, Speichern über SDK.
- [ ] **M12.2 Werbe-Buttons** (§16) aktivieren.

## Später
Online-Multiplayer (Bots füllen auf), Hard-Mode-Karriere, Deutsch (setzt B4 voraus).

Weitere Änderungen siehe [Changelog](CHANGELOG.md), Entscheidungen in [DECISIONS.md](DECISIONS.md), offene Prüfungen in [KNOWN_ISSUES.md](KNOWN_ISSUES.md).
