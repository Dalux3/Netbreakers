# SPIKE AWAKENING (Arbeitstitel)

**Saison spielen** · Career → Season league → Play fixture. [Regeln, Taktiken und Steuerung](docs/CLUB_GUIDE.md)

Für den kompletten Saison-Browsertest zuerst `npm run build:smoke`, danach `npm run check:season`. Der Test nutzt ein separates Chromium-Profil.

[Spielanleitung](docs/CLUB_GUIDE.md) · [Spieltest](docs/PLAYTEST.md) · [GitHub Actions](https://github.com/Dalux3/Netbreakers/actions)

In den Menüs mit Pfeiltasten und Enter oder mit Steuerkreuz und A navigieren. Zurück mit Esc oder B. Die Mannschaft findest du unter Team → Squad, Übungen, Techniken und Fähigkeiten unter Team → Training, Spieler, Kisten und Kosmetik unter Shop.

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
| `npm ci --prefix tools/lint` | Formatierer und Linter separat installieren (Parser benötigt TypeScript 6, Spiel nutzt 7) |
| `npm run lint` / `npm run format` | ESLint mit Non-null-Verbot / Prettier |
| `npm run build:smoke` | Testversion mit Debug-Zugriff nur in `.smoke-dist/` |
| `npm run typecheck` | TypeScript prüfen |
| `npm run test` | Vitest (Physik, Regeln, KI, Fähigkeiten, Ökonomie, Speichern) |
| `npm run build` | Produktions-Build nach `dist/` |
| `npm run smoke` | Build + Browser-Test mit Playwright, Screenshots in `smoke/` |
| `npm run ux` | Erstsitzung auf Handy und Desktop: Tutorial mit Fehlern, erstes Match, Bericht in `smoke/ux-report.md` |
| `npm run sim` | 24 Spiele je Paarung, gleiche Seeds mit Seitenwechsel und 12 Proben pro Fähigkeit |
| `npm run sim -- 24 --boss` | Zusatzlauf mit 96 Spielen pro Endboss-Paarung in `smoke/sim-boss.md`. Die Gesamtdurchschnitte gewichten den Endboss entsprechend stärker. |
| `node scripts/store.mjs` | Nach dem Browserlauf Titelbilder und PNG-Icon ausserhalb des Spiel-ZIPs ablegen |
| `npm run package` | Build + `release/spike-awakening.zip` |

Beim ersten Mal für den Smoke-Test: `npx playwright install chromium`.
`SMOKE_CINE=all npm run smoke` macht Screenshots aller 24 Inszenierungen.
Der Smoke-Test startet Chromium mit GPU-Flags für Windows (`--use-angle=d3d11`).

## Steuerung
| Aktion | PC | Handy |
|---|---|---|
| Laufen | mit der Maus automatisch, WASD jederzeit | Joystick links |
| Annahme, Zuspiel, Pass | Linksklick oder Leertaste antippen | HIT antippen |
| Zielen und Smash | Linksklick halten, zielen, nochmals klicken | HIT halten, Stick zielt, nochmals HIT |
| Aufschlag | halten und loslassen: länger = härter und weiter | HIT halten |
| Springen (Angriff, Block) | Rechtsklick, Shift | JUMP |
| Zielen | Maus auf dem gegnerischen Feld | Joystick-Richtung |
| Fähigkeiten | 1–4 | runde Knöpfe |
| Spieler wechseln | Mausrad-Klick, Q, Tab | ⇄ |
| Pause | Esc | Pause-Knopf |

Tasten in Settings umbelegen. Beim Block vor dem Absprung seitlich steuern. Die Maus ist als Bedienung voreingestellt und empfohlen (Settings → Controls). Schwierigere Techniken wie Sprungaufschlag, Flatteraufschlag und Power Smash bringt der Trainer unter Team → Training → Techniques bei. Am goldenen Randziel kann der Ball von den Händen ins Aus prallen.

Standard-Gamepad im Match mit linkem Stick zum Laufen und rechtem zum Zielen, A für HIT, B für JUMP, X für Wechsel, LB/RB/LT/RT für die vier Fähigkeiten und Start für Pause.

## Neue Spieloptionen
- Quick Match → Daily Challenge für einen festen Tagesgegner und eine tägliche Siegprämie.
- Career oder Quick Match → Pause zwischen Punkten für Wechsel und Auszeiten.
- Settings → Difficulty, Reduce flashes & shake und High contrast teams.
- `node --import tsx scripts/career.ts` prüft Spielzeiten und Kaufkraft. `node scripts/profile.mjs` nach `npm run build:smoke` vergleicht Renderpfade.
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

## Stabilisierung
Vor einem externen Test [Spieltestprotokoll](docs/PLAYTEST.md) und [offene Punkte](docs/KNOWN_ISSUES.md) lesen. Aktuelle Regeln zu Käufen und Training stehen im [Vereinsleitfaden](docs/CLUB_GUIDE.md). Der Release enthält keinen Smoke-Zugang. Rekorde und Münzen werden weiterhin lokal gespeichert und sind keine verifizierten Online-Ranglisten.

Bei Reparatur oder Migration bleibt der ursprüngliche Text im selben Browserprofil unter `spike-awakening-save-backup` oder einem nummerierten Folgeschlüssel erhalten. Vor dem Wiederherstellen beide Werte exportieren. Bei fremder Version die passende neuere Spielversion verwenden. Beim Löschen der Browserdaten gehen auch lokale Sicherungen verloren.
