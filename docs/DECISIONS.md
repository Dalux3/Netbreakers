# Entscheidungen

Datum, Entscheidung, Grund.

## 2026-12-05
- **Reihenfolge:** M5.1 (AbilitySystem) und alle 24 Spielwirkungen wurden zusammen mit der Simulation gebaut, weil Kontakte, KI und Balancing davon abhängen. M5.x/M7.x gelten erst mit Inszenierung als erledigt.
- **Gebündelte Commits:** Eng verzahnte Meilensteine werden gemeinsam geprüft und committet (Commit-Titel nennt alle).
- **Projektwurzel:** Der Repo-Ordner ist die Projektwurzel (kein Unterordner `spike-awakening/`); die Planungsdateien liegen unter `docs/`.
- **Tests:** `npm run test` startet Vitest über `scripts/test.mjs`, weil Vitest bei klein geschriebenem Laufwerksbuchstaben abbricht.
- **Ermüdung:** Nach 6 Kontakten wird die Annahme schwerer und KI-Aussetzer werden häufiger. Ohne das waren Liga-5-Ballwechsel im Schnitt 16 Kontakte lang und liefen in die 60-s-Grenze.
- **Fähigkeiten im Team:** Eine scharfgestellte Fähigkeit wirkt beim nächsten passenden Kontakt des Teams (durch den automatischen Spielerwechsel ist das praktisch immer der gesteuerte Spieler).
