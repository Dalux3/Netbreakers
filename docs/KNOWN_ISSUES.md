# Offene Prüfungen · 16.12.2026

## Geräte und Spielgefühl

- Die Automatik wird in Chromium auf Intel-Grafik getestet. Feste hohe Qualität garantiert keine 60 FPS. Auf echter Mobilhardware stehen FPS, Daumenreichweite, Notch und thermische Drosselung aus.
- Die Eingaben im Match unterstützen Standard-Gamepads. Für die Menüs ist Maus oder Touch vorgesehen. Das Tutorial zeigt eine abweichende Tastenbelegung an. Teile der statischen Hilfe beschreiben weiterhin die Standardbelegung.
- Die reduzierte Darstellung ist kein Nachweis der Verträglichkeit für lichtempfindliche Spieler. Auch ohne Inszenierungen gibt es Bewegung und farbige Treffereffekte.
- Für Musik und Geräusche fehlt eine menschliche Hörprobe. Siehe [Release-Checkliste](RELEASE.md).
- Drei automatische Durchläufe bilden die reale Dauer einer Karriere mit Niederlagen, Einkäufen und Wiederholungen nicht ab. Marktpreise und neue Schwierigkeit sind noch nicht mit Spielern getestet.
- Plattformvorschau und Upload sind ausstehend. Der Browser-Test verwendet den lokalen Vite-Server.

## Bewusste Grenzen

- Version 3 unterscheidet einen übersprungenen Einstieg mit späterem Match nicht von einer abgeschlossenen Einführung. Bei v3 mit Tutorial-Flag und gespielten Matches gibt es keine erneute Auszahlung. Neue Spielstände unterscheiden die Fälle.
- Netzberührungen sind angenähert. Kein Libero, keine Rettung aus der gegnerischen Freizone. Der Seitenwechsel ist relativ zur mitwechselnden Spielperspektive dargestellt. Die freie Pause bleibt neben den Auszeiten erhalten.
- Die Bank zeigt bis zu vier Plätze mit vereinfachten Figuren. Training und Aufstellung werden im Team-Menü verwaltet.
- Der Tagesrekord ist lokal. Ein Profilwechsel oder ein verstelltes Gerätedatum kann den Tagesvergleich beeinflussen.
- Das Debug-Menü ist im normalen Build ausgeschlossen. Die Entwicklerauswahl bereitet den echten Effekt beim nächsten passenden Kontakt vor.
