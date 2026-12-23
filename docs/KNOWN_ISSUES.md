# Offene Prüfungen · 21.12.2026

## Geräte und Spielgefühl

- [Drei Spieltests](PLAYTEST.md) stehen aus. Bis zur Auswertung gilt ein Feature-Stopp. Die bisherigen automatischen Messungen ersetzen diese Tests nicht.
- Die Startphase umfasst jetzt Shader-Kompilierung und einen verdeckten Frame. Ladezeit und Wartezeit je Halle von den Messwerten während des Spiels trennen. Einzelne Hänger bleiben möglich.
- Die lokale Sicherung schützt vor fehlerhaftem Laden, nicht vor dem Leeren des Browserprofils. Zwei gleichzeitig schreibende Tabs werden über einen Vergleich vor dem Speichern erkannt, ohne atomare Transaktionsgarantie.

- Die Automatik wird in Chromium auf Intel-Grafik getestet. Feste hohe Qualität garantiert keine 60 FPS. Auf echter Mobilhardware stehen FPS, Daumenreichweite, Notch und thermische Drosselung aus.
- Die Eingaben im Match unterstützen Standard-Gamepads. Die Menüführung mit Pfeiltasten und simuliertem Standard-Gamepad wird im Club-Test geprüft. Ein physischer Controller steht noch aus. Das Tutorial zeigt eine abweichende Tastenbelegung an. Teile der statischen Hilfe beschreiben weiterhin die Standardbelegung.
- Die reduzierte Darstellung ist kein Nachweis der Verträglichkeit für lichtempfindliche Spieler. Auch ohne Inszenierungen gibt es Bewegung und farbige Treffereffekte.
- Für Musik und Geräusche fehlt eine menschliche Hörprobe. Siehe [Release-Checkliste](RELEASE.md).
- Drei automatische Durchläufe bilden die reale Dauer einer Karriere mit Niederlagen, Einkäufen und Wiederholungen nicht ab. Marktpreise und neue Schwierigkeit sind noch nicht mit Spielern getestet.
- Plattformvorschau und Upload sind ausstehend. Der Browser-Test verwendet den lokalen Vite-Server.

- Im Schwerpunktlauf mit vierfacher Endboss-Stichprobe liegt die Kontaktzahl bei 8,10 und damit über dem Zielbereich. Die Wirkung von Wall Up im ganzen Match bleibt offen. Einzeltests bestätigen die breitere Blockzone.
- Die vereinheitlichte Formatierung vergrössert die Zeilenzahl umfangreicher Dateien. Session gibt Wettbewerbe, Matchanalyse und Anzeigen an eigene Module ab. Weitere Aufteilung und Verlagerung statischer UI-Texte bleiben möglich.

## Bewusste Grenzen

- Der Körperbau beeinflusst die Silhouette. Die Kollisionsregeln bleiben von den optischen Proportionen unabhängig. Spiegelbilder verwenden vereinfachte Formen. Der Hallenriss ist ein zeitlich begrenzter Effekt.
- Die Porträts zeigen gerenderte 3D-Posen. Der Kameraausschnitt beim Jubel und die Trefferstufen wurden auch mit kontrolliert gesetzten Spielzuständen fotografiert. Diese Bilder belegen keine natürliche Häufigkeit der Szenen.

- Version 3 unterscheidet einen übersprungenen Einstieg mit späterem Match nicht von einer abgeschlossenen Einführung. Bei v3 mit Tutorial-Flag und gespielten Matches gibt es keine erneute Auszahlung. Neue Spielstände unterscheiden die Fälle.
- Netzberührungen sind angenähert. Kein Libero, keine Rettung aus der gegnerischen Freizone. Der Seitenwechsel ist relativ zur mitwechselnden Spielperspektive dargestellt. Die freie Pause bleibt neben den Auszeiten erhalten.
- Die Bank zeigt bis zu vier Plätze mit Spielermodellen in Standardfrisur. Die Namen auf der Tafel folgen dem aktuellen Kader. Training und Aufstellung werden im Team-Menü verwaltet.
- Der Tagesrekord ist lokal. Ein Profilwechsel oder ein verstelltes Gerätedatum kann den Tagesvergleich beeinflussen.
- Das Debug-Menü ist im normalen Build ausgeschlossen. Die Entwicklerauswahl bereitet den echten Effekt beim nächsten passenden Kontakt vor.
