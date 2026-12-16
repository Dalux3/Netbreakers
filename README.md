# SPIKE AWAKENING (Arbeitstitel)

Anime-Volleyball (6 gegen 6) für den Browser, Einzelspieler gegen KI-Teams. Vite, TypeScript, Three.js.
Alle Figuren, Hallen, Effekte und Sounds entstehen im Code.

## Starten
Voraussetzung: Node.js.

```bash
npm install
npm run dev          # Entwicklungsserver, Adresse steht in der Konsole
```

## Befehle
| Befehl | Zweck |
|---|---|
| `npm run typecheck` | TypeScript prüfen |
| `npm run test` | Vitest (Physik, Regeln, KI, Fähigkeiten, Ökonomie, Speichern) |
| `npm run build` | Produktions-Build nach `dist/` |
| `npm run smoke` | Build + Browser-Test mit Playwright, Screenshots in `smoke/` |
| `npm run sim -- 20` | Bot-gegen-Bot-Simulation, 20 Matches je Paarung |
| `npm run package` | Build + `release/spike-awakening.zip` |

Beim ersten Mal für den Smoke-Test: `npx playwright install chromium`.
`SMOKE_CINE=all npm run smoke` macht Screenshots aller 24 Inszenierungen.
Der Smoke-Test startet Chromium mit GPU-Flags für Windows (`--use-angle=d3d11`).

## Steuerung
| Aktion | PC | Handy |
|---|---|---|
| Laufen | WASD | Joystick links |
| Annahme / Zuspiel / Schlag | Leertaste, Linksklick | HIT |
| Springen (Angriff, Block) | Shift, Rechtsklick | JUMP |
| Zielen | Maus auf dem gegnerischen Feld | Joystick-Richtung |
| Fähigkeiten | 1–4 | runde Knöpfe |
| Spieler wechseln | Q, Tab | ⇄ |
| Pause | Esc | Pause-Knopf |

Tasten in Settings umbelegen. Beim Block vor dem Absprung seitlich steuern. Beim Angriff antippen für einen Lob, halten für den harten Schlag. Am goldenen Randziel kann der Ball von den Händen ins Aus prallen.

Standard-Gamepad im Match mit linkem Stick zum Laufen und rechtem zum Zielen, A für HIT, B für JUMP, X für Wechsel, LB/RB/LT/RT für die vier Fähigkeiten und Start für Pause.

## Neue Spieloptionen
- Quick Match → Daily Challenge für einen festen Tagesgegner und eine tägliche Siegprämie.
- Career oder Quick Match → Pause zwischen Punkten für Wechsel und Auszeiten.
- Settings → Difficulty, Reduce flashes & shake und High contrast teams.
- `node --import tsx scripts/career.ts` prüft Spielzeiten und Kaufkraft. `node scripts/profile.mjs` nach dem Build vergleicht Renderpfade.
- `node scripts/check-release.mjs release/check` prüft die nach `release/check` entpackte Release-ZIP lokal in Chromium.

## Debug
`DEBUG = true` in `src/config.ts` setzen, dann `F1` (Menü), `H` (Hitboxen), `T` (Thumbnail-Szene).
Die Thumbnail-Szene geht auch ohne Debug über `?thumb` in der Adresse.
Vor dem Packen wieder auf `false` stellen.

## Eigene Sounds
`public/audio/<id>.mp3` ablegen und die `<id>` in `public/audio/manifest.json` eintragen, z. B. `["boom","whistle"]`.
Die IDs stehen in `src/audio/Synth.ts` (`SOUNDS`).

## Upload zu CrazyGames
1. `DEBUG = false` prüfen, dann `npm run package`.
2. Das ZIP `release/spike-awakening.zip` enthält `index.html` im Wurzelverzeichnis, alle Pfade sind relativ.
3. Im CrazyGames Developer Portal (developer.crazygames.com) ein neues HTML5-Spiel anlegen und den Inhalt des ZIPs hochladen.
   Falls das Portal einzelne Dateien statt eines ZIPs verlangt: ZIP entpacken und den Inhalt hochladen.
4. Thumbnails: `npm run smoke` erzeugt `smoke/thumb-1920x1080.png`, `smoke/thumb-800x1200.png`, `smoke/thumb-800x800.png`.
5. Im Vorschaumodus des Portals testen (Desktop und Handy), erst dann einreichen.

Diese Anleitung wurde nicht mit einem echten Upload geprüft.
Das Spiel enthält **keine Werbung und kein CrazyGames-SDK**. Das ist Phase 12 in `docs/ROADMAP.md`.
Die Oberfläche nutzt lokale Systemschriften. Die Prüfliste steht in [docs/RELEASE.md](docs/RELEASE.md).

## Dokumente
`docs/GAME_DESIGN.md` (was), `docs/ROADMAP.md` (Reihenfolge), `docs/REPORT.md` (Stand und Test-Checkliste),
`docs/DECISIONS.md`, `docs/KNOWN_ISSUES.md`, `docs/CHANGELOG.md`.
