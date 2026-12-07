# Bekannte Probleme

## Nicht geprüft
- **Spielgefühl** wurde nie von einem Menschen getestet. Timing-Fenster, Laufwege und Schwierigkeit sind nur per Bot-Simulation abgestimmt.
- **Echtes Handy:** Touch und FPS wurden nur in Chromium mit Handy-Viewport auf einem Desktop-Grafikchip geprüft.
- **Audio** wurde nie gehört, nur fehlerfrei ausgeführt.
- **Spielzeiten aus §10.4** (Liga 1 in ~15 Min. usw.) sind nicht gemessen.
- **Tutorial-Garantie** (erster Power Spike ist ein Punkt) hat keinen eigenen Test.
- **Neue Schwierigkeit** (Balltempo, Zeitfenster, Aushilfe, Gegner) ist nicht von einem Menschen erprobt; Zahlen in `data/balance.ts` unter `ease`.
- **Preise und Werte im Shop** sind geschätzt, nicht über eine Karriere durchgespielt.
- **Upload zu CrazyGames** wurde nicht ausprobiert.

## Offen
- FIVB-Regeln ohne Umsetzung: Libero, Auswechslungen, Auszeiten, Seitenwechsel, Netzberührung, Zurückspielen aus dem Aussenraum (10.1.2).
- Der Aufschlag wird nach 8 Sekunden automatisch ausgeführt statt als Fehler gewertet.
- Ein Rematch behält das Match-Format, mit dem das Match begonnen wurde.
- Das Tutorial lässt sich wiederholen und gibt jedes Mal Münzen und Bank-Training.
- Abwehr-Fähigkeiten der Tiers 1–3 helfen gegen Tier-4-Angriffe nur wenig (siehe `REPORT.md` §6).
- Thousand Palms setzt die KI selten ein.
- 1920×1080 mit Qualität «High» erreicht auf Intel-Onboard-Grafik nur etwa 44–54 FPS (alter Stand im selben Vergleich 52–59).
- 2560×1440 mit fest eingestellter Qualität «High» läuft auf Intel-Onboard-Grafik mit etwa 44–48 FPS (vor der Aura-Überarbeitung gleich). «Auto» stuft nach einigen Sekunden herunter.
- Die Kosmetik-Aurafarbe färbt die Flamme der eigenen Mannschaft; die Farbe der Fähigkeit zeigt sich dann in Einblendung, Aussenaura und Effekten.
- Impact-Frames, Schnitte und Blitze sind kontrastreich. Es gibt keine eigene Einstellung gegen Blitzlicht, nur Cinematics «Off».
- Heavenly Ascent: Die Kamera folgt dem Ball; Mitspieler können kurz die Sicht verdecken.
- Thousand Palms und Awakened Spirit sind aus der weiten Kamera hell und wenig detailreich.
- Bei 360 px Breite werden lange Teamnamen im Punktestand gekürzt.
- Im Hochformat wirkt das Feld klein.
- Der Build erzeugt eine kleine `DebugMenu`-Datei (2,6 KB), die bei `DEBUG = false` nie geladen wird.
- Debug-Menü: «Trigger ability» spielt nur die Inszenierung, ohne Spielwirkung.
- Das JavaScript liegt in einem Stück (rund 770 KB, 215 KB gzip).
