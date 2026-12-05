# Entscheidungen

Datum, Entscheidung, Grund.

## 2026-12-05
- **Reihenfolge:** M5.1 (AbilitySystem) und alle 24 Spielwirkungen wurden zusammen mit der Simulation gebaut, weil Kontakte, KI und Balancing davon abhängen. M5.x/M7.x gelten erst mit Inszenierung als erledigt.
- **Gebündelte Commits:** Eng verzahnte Meilensteine werden gemeinsam geprüft und committet (Commit-Titel nennt alle).
- **Projektwurzel:** Der Repo-Ordner ist die Projektwurzel (kein Unterordner `spike-awakening/`); die Planungsdateien liegen unter `docs/`.
- **Tests:** `npm run test` startet Vitest über `scripts/test.mjs`, weil Vitest bei klein geschriebenem Laufwerksbuchstaben abbricht.
- **Ermüdung:** Nach 6 Kontakten wird die Annahme schwerer und KI-Aussetzer werden häufiger. Ohne das waren Liga-5-Ballwechsel im Schnitt 16 Kontakte lang und liefen in die 60-s-Grenze.
- **Fähigkeiten im Team:** Eine scharfgestellte Fähigkeit wirkt beim nächsten passenden Kontakt des Teams (durch den automatischen Spielerwechsel ist das praktisch immer der gesteuerte Spieler).
- **Fähigkeiten-Vorschau (§15):** Die Mini-Cinematics in den Karten sind 2D-Canvas-Animationen. 24 zusätzliche 3D-Szenen wären im Menü zu teuer.
- **Block (§5.3):** Die Qualität ergibt sich aus dem Zeitpunkt des Sprungs; es gibt keinen zweiten Tastendruck.
- **Zielhilfe:** Mit eingeschalteter Hilfe läuft der zuständige Spieler ohne Eingabe die letzten Schritte selbst.
- **Tutorial (§15.1):** Grössere Hilfe, automatisches Zuspiel, Power Spike wird selbst scharfgestellt; der erste damit ausgeführte Spike ist sicher ein Punkt.
- **Münzformel (§10.2):** Der Satzbonus (0,5 je gewonnenem Satz) zählt nur, wenn kein Satz verloren ging.
- **Sprechblasen:** Rufe entstehen nur in der Darstellung, die Simulation kennt sie nicht.
- **Eigene Sounds:** Nur IDs aus `public/audio/manifest.json` werden geladen. Blindes Probieren hätte 404-Fehler in der Konsole erzeugt.
- **Replays:** Im Tutorial und im Training ausgeschaltet.
- **Nahaufnahmen:** Netz und andere Spieler werden kurz ausgeblendet, sonst verdecken sie das Gesicht.
- **Tier-Konter (§7.1):** «Sonst scheitert die Abwehr» machte eine schwache Abwehr-Fähigkeit schlechter als keine (gemessen 7 % statt 18 %). Jetzt bleibt immer die PERFECT-Chance wie ohne Fähigkeit.
- **Automatische Annahme:** Absolute Receive und Thousand Palms nehmen Bälle, die ins Aus fliegen, nicht an.
- **Smoke-Test:** Chromium läuft mit GPU-Flags (d3d11), sonst wird per Software gerendert und die FPS sagen nichts aus.

## 2026-12-06
- **Aura-Look (Wunsch nach schärferen, kantigeren, krasseren Animationen):** Abgerundete Boxen wurden zu scharfkantigen, die Fresnel-Blase
  zu einer gezackten Flamme, Kugeln, Ringe und Wolken zu Facetten. §7.3 und §12 sind angepasst.
- **Blitzlicht:** Der Impact-Frame wechselt genau einmal zwischen Inversion und Schwarz-Weiss, es gibt kein Stroboskop. Cinematics «Off» schaltet alles ab.
