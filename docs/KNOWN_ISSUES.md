# Bekannte Probleme

## Nicht geprüft
- **Spielgefühl** wurde nie von einem Menschen getestet. Timing-Fenster, Laufwege und Schwierigkeit sind nur per Bot-Simulation abgestimmt.
- **Echtes Handy:** Touch und FPS wurden nur in Chromium mit Handy-Viewport auf einem Desktop-Grafikchip geprüft.
- **Audio** wurde nie gehört, nur fehlerfrei ausgeführt.
- **Spielzeiten aus §10.4** (Liga 1 in ~15 Min. usw.) sind nicht gemessen.
- **Tutorial-Garantie** (erster Power Spike ist ein Punkt) hat keinen eigenen Test.
- **Upload zu CrazyGames** wurde nicht ausprobiert.

## Offen
- Abwehr-Fähigkeiten der Tiers 1–3 helfen gegen Tier-4-Angriffe nur wenig (siehe `REPORT.md` §6).
- Thousand Palms setzt die KI selten ein.
- 2560×1440 mit fest eingestellter Qualität «High» läuft auf Intel-Onboard-Grafik mit etwa 44–48 FPS (vor der Aura-Überarbeitung gleich). «Auto» stuft nach einigen Sekunden herunter.
- Die Kosmetik-Aurafarbe färbt die Flamme der eigenen Mannschaft; die Farbe der Fähigkeit zeigt sich dann in Einblendung, Aussenaura und Effekten.
- Impact-Frames, Schnitte und Blitze sind kontrastreich. Es gibt keine eigene Einstellung gegen Blitzlicht, nur Cinematics «Off».
- Heavenly Ascent: Die Kamera folgt dem Ball; Mitspieler können kurz die Sicht verdecken.
- Thousand Palms und Awakened Spirit sind aus der weiten Kamera hell und wenig detailreich.
- Bei 360 px Breite werden lange Teamnamen im Punktestand gekürzt.
- Im Hochformat wirkt das Feld klein.
- Der Build erzeugt eine kleine `DebugMenu`-Datei (2,6 KB), die bei `DEBUG = false` nie geladen wird.
- Debug-Menü: «Trigger ability» spielt nur die Inszenierung, ohne Spielwirkung.
- Das JavaScript liegt in einem Stück (746 KB, 206 KB gzip).
