# CLAUDE.md – SPIKE AWAKENING (Arbeitstitel)

Anime-Volleyball-Spiel (6 gegen 6) für den Browser (CrazyGames), Einzelspieler gegen KI-Teams.
Diese Datei regelt, **wie** gearbeitet wird.
- **Was** gebaut wird: `docs/GAME_DESIGN.md` (§1–§20)
- **In welcher Reihenfolge**: `docs/ROADMAP.md`

## Arbeitsmodus: autonom, ohne Anhalten
Arbeite die Roadmap **Meilenstein für Meilenstein bis einschliesslich M11.4** ab, ohne Rückfragen und ohne anzuhalten.
Ich teste erst das fertige Spiel.

Pro Meilenstein:
1. Meilenstein in `ROADMAP.md` und verlinkte §-Abschnitte in `GAME_DESIGN.md` lesen.
2. **Nur diesen** Meilenstein umsetzen, Architektur so, dass spätere ohne Umbau passen.
3. Prüfen: `npm run typecheck`, `npm run test`, `npm run build`, `npm run smoke`. Alles grün.
4. Abhaken, `docs/CHANGELOG.md` ergänzen, committen (`feat(M4.2): spike timing`).
5. Weiter.

Wenn etwas schiefgeht, entscheidest du selbst und machst weiter:
- **Performance-Budget verfehlt:** Umsetzung vereinfachen (weniger Partikel, einfachere Outlines, Schatten aus), Spielgefühl erhalten.
- **Meilenstein nach 3 Versuchen nicht grün:** einfachste funktionierende Lösung, Problem in `docs/KNOWN_ISSUES.md`, weiter.
- **Design technisch nicht sinnvoll:** beste Alternative umsetzen, in `docs/DECISIONS.md` begründen, `GAME_DESIGN.md` anpassen.
- **Neue Sitzung / Kontext knapp:** `ROADMAP.md` (Häkchen), `CHANGELOG.md`, `DECISIONS.md` lesen und beim ersten offenen Meilenstein weitermachen.

**Abschluss (M11.4):** `docs/REPORT.md` mit: was fertig ist, Abweichungen vom Design, bekannte Probleme,
gemessene Performance, Ergebnisse der Bot-Simulation (§9.6), und eine **Test-Checkliste** für mich, nach Wichtigkeit sortiert.
Phase 12 (Werbung/SDK) machst du **nicht**, die kommt später auf meine Anweisung.

## Über mich
Informatik-Schüler. Code-Kommentare **Deutsch**, Namen im Code **Englisch**, alle Spieltexte **Englisch**.

## Tech-Stack (fest)
- **Vite + TypeScript (strict) + Three.js** (aktuelle Version). **Keine Physik-Engine**: eigene, deterministische Ballphysik (§4).
- **Vitest** für Logik: Ballphysik, Landepunkt-Vorhersage, Regeln/Punktezählung, KI-Entscheidungen, Fähigkeiten, Ökonomie.
- **Headless-Simulation:** `npm run sim` lässt Bot-gegen-Bot-Matches ohne Grafik laufen (§9.6). Muss in den Tests laufen.
- **Playwright** für `npm run smoke`: Build starten, Spiel laden, Debug-Hook `window.__debug.autoMatch()` spielt 1 Satz automatisch,
  prüft **0 Konsolenfehler**, misst FPS, Screenshots nach `smoke/` (Desktop 1920×1080, Handy 390×844 quer und hoch). Screenshots ansehen.
  Falls Playwright auf dem Gerät nicht installierbar ist: Smoke-Test anpassen statt weglassen, in `DECISIONS.md` notieren.

## Architektur-Regeln (wichtig für späteren Multiplayer)
- **Simulation strikt getrennt von Darstellung.** `src/sim/` enthält Ball, Spieler, Regeln, KI, Fähigkeiten-Logik –
  **ohne** Three.js, ohne DOM, mit festem Zeitschritt (60 Hz) und seedbarem Rng. `src/view/` liest nur den Zustand und zeichnet.
- Eingaben (Mensch oder KI) gehen als **Commands** in die Simulation (`MoveCommand`, `ActionCommand`, `AbilityCommand`).
- Fähigkeiten haben **zwei Teile**: Spielwirkung in `sim/abilities/`, Inszenierung (Animation/Effekte/Kamera) in `view/cinematics/`.
  Während einer Inszenierung pausiert/verlangsamt die Simulation kontrolliert über `TimeScale`.

## Feste Regeln
- **Keine externen Assets nötig.** Figuren, Halle, Effekte prozedural; Sounds per Web Audio API.
  Optionale Dateien überschreiben Platzhalter: `public/audio/<id>.mp3`.
- **Keine geschützten Inhalte:** nichts aus «Haikyu!!», «One Punch Man» oder anderen Animes/Spielen (Namen, Figuren,
  Teams, Trikots, Moves, Zitate), keine Roblox-Marke/Logos/Original-Avatare. Anime-*Stil* ja, Kopien nein.
- **Keine Werbung, kein CrazyGames-SDK** vor Phase 12. `src/platform/PlatformSDK.ts` ab M0.2 als No-op, `FEATURES.ads = false`.
- **Datengetrieben:** Fähigkeiten, Teams, Ligen, Hallen, Kosmetik, Balancing in `src/data/`.
- UI: Buttons mind. 48 px, Klickfläche = sichtbare Fläche, kein Überlappen von 360×640 bis 2560×1440.
- Speichern nur über `SaveManager` (localStorage mit try/catch, versioniert).
- Dateien < ~300 Zeilen. Kommunikation über `EventBus`.
- Debug-Menü (`F1`, nur bei `DEBUG = true`): FPS, Sim-Zustand, KI-Absichten als Linien/Labels anzeigen, Landepunkt-Vorhersage,
  Münzen geben, alle Fähigkeiten freischalten, Gegner wählen, Zeitlupe, Fähigkeit sofort auslösen, Hitboxen (`H`), Thumbnail-Szene (`T`).

## Ordnerstruktur
```
spike-awakening/
├── CLAUDE.md
├── docs/        GAME_DESIGN.md, ROADMAP.md, CHANGELOG.md, DECISIONS.md, KNOWN_ISSUES.md
├── public/audio/
├── smoke/  tests/  scripts/sim.ts
└── src/
    ├── main.ts, config.ts
    ├── core/       EventBus, Rng, Loop, TimeScale, Input (Tastatur/Maus/Touch), Pool
    ├── sim/        MatchState, Rules, Ball, BallPredictor, Player, Team, Formation, Commands
    │   ├── ai/         TeamBrain, PlayerBrain, Difficulty, TargetPicker
    │   └── abilities/  AbilitySystem, effects/ (je Fähigkeit eine Datei)
    ├── view/       Renderer, CameraDirector, Court/Arena, CharacterRig, Animations, ToonMaterials, Outline, BallView, LandingMarker
    │   └── cinematics/ CinematicPlayer, presets/, fx/ (SpeedLines, ImpactFrame, Aura, Shockwave, Trail, Particles, ScreenFX)
    ├── game/       Career, League, Economy, Training, Loadout, Unlocks, Achievements
    ├── audio/      AudioManager, Synth, Music
    ├── ui/         Hud, Menus, AbilityButtons, VirtualJoystick, Cards, Dialogs, Results
    ├── save/       SaveManager, migrations
    ├── platform/   PlatformSDK (No-op bis Phase 12)
    └── data/       abilities, teams, leagues, arenas, characters, cosmetics, balance, texts
```