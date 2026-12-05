# SPIKE AWAKENING – Roadmap

Arbeitsweise siehe `CLAUDE.md`: jeder Meilenstein → typecheck/test/build/smoke grün → abhaken → committen.
**Durchgehend bis M11.4 arbeiten, ohne anzuhalten.** Phase 12 erst auf Anweisung von Samuel.

## Phase 0 – Fundament
- [x] **M0.1 Setup** – Vite + TS strict + Three.js + Vitest + Playwright, Ordner, Scripts `dev/build/test/typecheck/smoke/sim`.
- [x] **M0.2 Grundsysteme** – config (DEBUG, FEATURES), EventBus, Rng, Loop mit festem 60-Hz-Sim-Schritt, TimeScale, Input, PlatformSDK No-op, Debug-Overlay F1.

## Phase 1 – Simulation (ohne Grafik)
- [ ] **M1.1 Ballphysik + BallPredictor** (§4) – Tests: Vorhersage = tatsächliche Flugbahn, Netz/Antenne/Aus.
- [ ] **M1.2 Regeln + MatchState** (§3) – 3 Berührungen, Doppelberührung, Punkte, Satz/Match, Aufschlag-Rotation. Tests.
- [ ] **M1.3 Spieler, Rollen, Formationen** (§3.1) – Bewegung, Laufwege, Kontakt-Hitboxen, Commands.
- [ ] **M1.4 Kontakte + Timing-System** (§5.2, §5.3) – Annahme, Zuspiel, Angriff, Block, Aufschlag mit Timing-Qualität.

## Phase 2 – KI
- [ ] **M2.1 TeamBrain + PlayerBrain** (§6.1, §6.2) – Aufgabenverteilung, Annahme, Zuspiel-Wahl, Angriffsziel (TargetPicker), Block, Abwehrstellung.
- [ ] **M2.2 Schwierigkeits-Parameter** (§6.3, §6.4) – menschliche Fehler, Variation.
- [ ] **M2.3 Headless-Simulation** (§9.6) – `npm run sim`, Kennzahlen prüfen, KI tunen bis Ziele erreicht.

## Phase 3 – Darstellung
- [ ] **M3.1 Renderer, Halle School Gym, Kamera Broadcast** (§11, §12).
- [ ] **M3.2 Block-Figuren-Rig** (§12) – Körper, Frisuren, Gesichter-Ausdrücke, Trikots + Nummern, Toon-Material, Outline, Rim-Light.
- [ ] **M3.3 Prozedurale Animationen** (§12) – alle Grundbewegungen, an Sim-Zustand gekoppelt.
- [ ] **M3.4 Ball-Darstellung, Schatten, Landemarker** (§4).

## Phase 4 – Spielbar
- [ ] **M4.1 Steuerung PC** (§5.1) + gesteuerter Spieler-Ring.
- [ ] **M4.2 Steuerung Handy** (§5.1) – Joystick, Buttons, Hoch-/Querformat.
- [ ] **M4.3 Spielerwechsel** auto + manuell (§5.4).
- [ ] **M4.4 Juice-Grundlagen** (§13) – Timing-Labels, Hit-Stop, Partikel, Punktanzeige, Banner.
- [ ] **M4.5 Audio-Grundlage** (§14).

## Phase 5 – Fähigkeiten-Fundament
- [ ] **M5.1 AbilitySystem** (§7.1) – Slots, Cooldowns in Ballwechseln, Spirit-Leiste, Tier-Konter, KI-Einsatz. Tests.
- [ ] **M5.2 CinematicPlayer + Effekt-Bausteine** (§7.3) – Phasen, TimeScale, CameraDirector, SpeedLines, ImpactFrame, Aura, Shockwave, Trail, Particles, Lightning, Afterimage, ColorGrade, Letterbox, Fähigkeiten-Schriftzug.
- [ ] **M5.3 Tier-1-Fähigkeiten** (5) mit Inszenierung.

## Phase 6 – Vertical Slice
- [ ] **M6.1 Tutorial-Match / erste 60 Sekunden** (§15.1).
- [ ] **M6.2 Liga 1 komplett** (§8) inkl. Boss, Pre-Match-Screen, Ergebnis-Screen.
- [ ] **M6.3 Münzen, Training, Loadout-Screen** (§10).
- [ ] **M6.4 Speichern** (§17) + Hauptmenü + Settings (§15). Zwischenstand in `CHANGELOG.md`, dann weiter.

## Phase 7 – Fähigkeiten komplett
- [ ] **M7.1 Tier 2** (5) · **M7.2 Tier 3** (5) · **M7.3 Tier 4** (4) · **M7.4 Tier 5 / Ultimates** (5) – jede mit voller Inszenierung, Kurzversion, Sim-Test.
- [ ] **M7.5 Fähigkeiten-Karten mit Mini-Vorschau** (§15).

## Phase 8 – Karriere komplett
- [ ] **M8.1 Ligen 2–5** (§8) mit Teams, Logos, Kapitänen, Loadouts.
- [ ] **M8.2 Hallen 2–5** (§11) mit Publikum.
- [ ] **M8.3 Freischaltungen + Balancing** (§10) – Simulations-Check der Ligen-Kurve (§9.6).

## Phase 9 – Modi und Extras
- [ ] **M9.1 Quick Match + Training Ground** (§9).
- [ ] **M9.2 Highlight-Replay** (§13).
- [ ] **M9.3 Kosmetik + Achievements** (§19).

## Phase 10 – Polish
- [ ] **M10.1 Inszenierungs-Durchgang** – alle Fähigkeiten auf «professionell» prüfen (Screenshots im Smoke-Test bei Release-Phase), Timing, Kamera, Lesbarkeit.
- [ ] **M10.2 Handy-Durchgang** – Touch, Layouts, Performance, Auto-Qualität.
- [ ] **M10.3 Musik komplett + Sound-Durchgang.**

## Phase 11 – Release-Kandidat (ohne Werbung)
- [ ] **M11.1 Thumbnail-Szene** (1920×1080, 800×1200, 800×800): Spieler im Dead-Serious-Spike-Moment, Aura, Speedlines.
- [ ] **M11.2 Fehler-Handler** (window.onerror, unhandledrejection), Präfix `[Spike]`, Spiel friert nie ein.
- [ ] **M11.3 Ladezeit & Grösse** (§18), `DEBUG = false`.
- [ ] **M11.4 Build-ZIP** (`npm run package` → `release/spike-awakening.zip`), README mit Upload-Anleitung, `docs/REPORT.md`. **ENDE – hier aufhören.**

## Phase 12 – Nach Freigabe durch CrazyGames (nur auf Anweisung)
- [ ] **M12.1 CrazyGames-SDK v3** in PlatformSDK, Speichern über SDK.
- [ ] **M12.2 Werbe-Buttons** (§16) aktivieren.

## Später
Online-Multiplayer (Bots füllen auf), Daily Challenge, Hard-Mode-Karriere, Deutsch.