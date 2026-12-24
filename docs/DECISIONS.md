# Entscheidungen

## 23.12.2026 · Saison neben der Tour

Die Saison hat einen eigenen Spielplan. Die bisherige Tour bleibt der Weg zur Weltmeisterschaft. Dadurch bleiben Sterne und offene Pokalrunden erhalten. Resultate und Saisonwerte liegen im vorhandenen Zahlenverzeichnis des Spielstands. Ein festes Kreissystem erzeugt pro Spieltag zwei weitere Resultate aus Saison, Liga und Runde. Nur das eigene Spiel läuft in der vollständigen Simulation. Hilfsspiele und Neuaufrufe verändern den Tabellenstand nicht.

Highlights halten höchstens drei kurze Ausschnitte im Arbeitsspeicher. Das Aussehen der damaligen Aufstellung wird pro Szene festgehalten. Der Libero ersetzt eine Mittelblockposition und belegt keinen regulären Wechsel. Die Story besteht aus kurzen Kapiteln, Rückspielen und Tabellenzielen. Im Transferfenster stammen die Angebote aus dem bereits trainierbaren Kaderpool.

## 23.12.2026 · Bedienung und Messung

Die Menügruppen behalten die bisherigen Speicherstände und Unterseiten. Die Navigation nutzt die tatsächlich sichtbaren Bedienelemente. Für Abwehrvergleiche spielen beide Seiten dieselben Seeds. Die kleine Stichprobe im Standardbericht reicht für einzelne Fähigkeiten nicht aus. Deshalb zeigt erst der separate [Vergleich](../smoke/defense.md) die Punktdifferenzen mit Unsicherheitsbereich.

## 2026-12-21

- Dauerhafte Vereinsdaten ergänzen den bisherigen Stand über die Standardwerte des SaveManagers. Erholung läuft anhand gespeicherter Zeitstempel auch offline weiter. Ein Ausfall dauert drei Minuten. Ohne passende Reserve übernimmt ein anderer gesunder Spieler, bei Personalmangel hilft ein Junior aus. Die gespeicherte Startaufstellung bleibt erhalten.
- Fitness bezeichnet die Energie im laufenden Satz. Belastung bleibt über das Match hinaus. Übungen geben direkt einen Punkt und 15 XP. Übersteigt ein Spiel die nächste 50-XP-Schwelle, wächst ein positionsabhängiger Wert. Last 100 löst eine Verletzung aus. Das ist eine Spielmechanik.
- Jede Scoutkarte reserviert einen noch freien Platz im Pool. Seltene Spieler bleiben teurer im Direktkauf. Das Verkaufsangebot für neue Spieler bleibt unter den Kartenkosten. Eigene Entwicklung erhöht das Angebot. Der Grundkader ist geschützt.
- Arcade-Partien haben separate Rekorde. Einmalige Prämien verhindern wiederholte grosse Auszahlungen für einzelne Ballwechsel. Lokales Duell und Coach geben keine Siegprämie. Das lokale Duell teilt die Tastatur und verwendet die Seitenkamera.
- Die Verteidigung verschiebt sich anhand der letzten abgeschlossenen Angriffe des Menschen. Der Headless-Vergleich zwischen KI-Teams verwendet keine beobachtete Spielhistorie aus dem Benutzerprofil.
- Für den Vereinstest nach dem Build `node scripts/check-club.mjs` ausführen. Er verwendet einen eigenen Browserkontext und schaut unter anderem nach Kauf, Speicherung, Verkauf, Aufstellung und Spielvarianten.

## 2026-12-20

- Die Blockwirkung folgt dem Abstand zur Handmitte und der Zeit zum Sprungscheitel. Schnelle Angriffe mindern den Bonus. Beide Teams verwenden dieselbe Berechnung.
- Der letzte Angriff oder Block des Punktgewinners verankert die Kamera. Die Wiederholung verwendet aufgezeichnete Ball- und Spielerpositionen bis zum Punkt. Ein Kameraschnitt trennt die Zeitlupe am Netz von der freien Sichtachse zur Landung. Die Armkorrektur ist rein visuell.
- Nach dem Build prüft `node scripts/check-replay.mjs` Angriff, Block, Überspringen, Hochformat und Kameraoptionen in Chromium. Optional erzeugt `--video` mit lokalem FFmpeg eine stumme Vorschau.

- Ein perfektes Zuspiel vergrössert das Timingfenster des anschliessenden Angriffs um 22 %. Der Tempoansatz steigt um 12 %, die Streuung sinkt um 20 %. Bei knappem Zuspiel sinken Fenster und Tempo um 8 % bzw. 11 %. Nur der unmittelbar folgende Angriff eines Mitspielers profitiert. Die Bogenhöhe von Lobs bleibt davon unabhängig.
- Bei normalem Smash bestimmen Qualität, Höhe und Netzentfernung die Verkürzung des Ziels. Die Flugbahnberechnung prüft weiter die Netzhöhe. Die tatsächliche Geschwindigkeit hängt damit auch vom Winkel ab. Beide Mannschaften nutzen dasselbe Modell.
- Nach der Umstellung lag Skyreach in 48 Vergleichen bei 31 Siegen (64,6 %). Der Boss der dritten Liga reagiert näher am Niveau der nächsten Liga. Die Schwelle bleibt bei 65 %, der Bericht zeigt eine Nachkommastelle.
- Die Pokale öffnen sich nach dem ersten Sieg der jeweiligen Liga. Ein Pokalsieg zählt unabhängig von Ligasternen. Für die WM braucht man 25 Ligagegner und fünf Pokale. Ein WM-Sieg löscht nur die fünf WM-Runden, die Titelanzahl bleibt erhalten. Gespeicherte Turnierdaten werden über die Standardwerte ergänzt.

- Die frühere Zählung übersprang alle Spieler im Blockplan, selbst wenn der dritte Bot nur mitlief. Die zusätzliche Messung in `scripts/spacing.ts` zählt pro Mannschaft alle 100 ms einen engen Pulk, wenn ein Spieler mindestens zwei Mitspieler im Umkreis von 1,5 m hat. Nur Paare gleichzeitig springender Blocker sind ausgenommen. In zwölf Botspielen mit denselben Startwerten sank der Anteil von 3,79 % auf 1,26 %. Stichproben mit zwei springenden Blockern am Netz lagen bei 4,30 % bzw. 4,12 %.

- Das schnellere Aufschlagfenster gilt für den Menschen nach dem Tutorial. Die Goldzone wächst mit dem Serve-Wert des Aufschlägers. Eine Berührung der Netzkante mit Überflug bleibt spielbar. Eine zweite Ballberührung des aufschlagenden Teams ist gesperrt.
- Drei gültige Sprungaufschläge oder 1600 Spielmünzen schalten den Sprung frei. Ein vorhandener Jump Float enthält den Sprungaufschlag. Weitere Fähigkeiten brauchen je nach Stufe 4 bis 12 Einsätze im Training oder 1400 bis 8500 Spielmünzen. Alte Spielstände erhalten für neue Felder Standardwerte.
- Ein Scout-Pack kostet 320 Spielmünzen und enthält genau ein neues Mitglied. Die Ziehungsgewichte entsprechen dem Kehrwert der Kaufpreise. Bei vollständigem Kader ist der Kauf gesperrt.
- In Karriere und Hallen-Schnellspiel verlieren die eigenen Spieler pro Ballwechsel Energie. Sprünge, Kontakte, lange Ballwechsel und fachfremde Rollen belasten zusätzlich. Unter 50 % sinken die Spielwerte, unter 30 % erscheint ein Hinweis bei verfügbarer Reserve. Bei 0 % übernimmt vor dem Aufschlag nach Möglichkeit eine Reserve mit mehr als 25 % Energie. Wechselpaare und das Limit von sechs Wechseln pro Satz bleiben erhalten. Ace bleibt als Kapitän auf dem Feld. Ein neuer Einsatz startet mit frischer Mannschaft.
- Auf Sand laufen die Spieler mit 86 % Höchstgeschwindigkeit, 65 % Beschleunigungsfaktor und 86 % Sprunghöhe. Ein Spieler blockt, der andere verteidigt. Für alle vier Spieler, Ballprognose und Linien gelten dieselben Beach-Masse.

- Nur absichernde Bots korrigieren ihre Laufrichtung anhand der Positionen und Geschwindigkeiten im eigenen Team. Ein kurzer Vorblick von 0,1 Sekunden lässt Zeit zum Ausweichen. Ein harter Mindestabstand würde gemeinsame Blocks und Rettungsaktionen behindern.
- Vergleich mit `node --import tsx scripts/spacing.ts` über zwölf Botspiele mit gleichen Startwerten. Alle 100 ms wird pro Team im Ballwechsel geprüft, ob ein Spieler mindestens zwei Mitspieler innerhalb von 1,2 m hat. Paare im gemeinsamen Blockplan zählen dabei nicht. Der Anteil sank von 664/37 552 (1,77 %) auf 191/37 570 (0,51 %). Die Stichproben mit mindestens zwei gleichzeitig springenden Blockern am Netz stiegen von 1519 auf 1641.

- [FIVB-Regeln 2025–2028](https://www.fivb.com/wp-content/uploads/2025/01/FIVB-Volleyball_Rules2025_2028-EN.pdf), insbesondere 7.6, 9.1, 9.2, 12.2 und 14.4. Aufschlaggewinn aus der Annahme verschiebt alle sechs Positionen im Uhrzeigersinn. Die Aufschlagmannschaft stellt sich freiwillig in dieser Reihenfolge auf, damit der Wechsel sichtbar ist. Nach dem Schlag dürfen die Spieler ihre taktischen Positionen einnehmen.
- Ein Spieler kann nach dem eigenen Block den ersten Kontakt machen. Die Simulation bildet eine zusammenhängende Annahme als eine Aktion ab. Ungültige Folgekontakte bekommen kein neues Eingabefenster. Erreicht ein unzulässiger Kontakt dennoch die Schlagberechnung, geht der Punkt an die Gegenseite.
- Die Leistungsstufen bestimmen das Grundtempo. Treffhöhe, Sprung, Ziel, Spielerwerte und der nötige Abstand zum Netz beeinflussen die tatsächlich erreichbare Geschwindigkeit.
- Das Feld bleibt 18 × 9 Meter gross. Die Kameraposition und der Bildwinkel vergrössern die Darstellung im Querformat. Im Hochformat bleibt die Feldbreite erhalten. Die natürliche Haarfarbe bleibt auch bei vollem Spirit sichtbar.

## 2026-12-18

- Die Kamera folgt der Ballhöhe und weicht bei tiefen Annahmen zurück. Bei eigener Steuerung berücksichtigt sie auch den Spieler an der Grundlinie. Im Hochformat bleibt die volle Feldbreite wichtiger als zusätzlicher Zoom.
- Der Boden behält sein Glanzlicht. Ein kurzer, weicher Schatten ersetzt die aus Einzelteilen zusammengesetzte Spiegelung, weil die zweite Silhouette im Spiel wie ein weiterer Spieler aussah.
- Ein Blockpunkt bleibt in Farbe. Der Text am Rand benennt die punktende Seite. Satz- und Spielende haben auf der Tafel Vorrang vor Effekten und Serien.
- Auto darf nach einer Herabstufung frühestens nach 30 Sekunden Wartezeit und 15 stabilen Sekunden wieder eine Stufe aufsteigen. Die vom Gerät vorgeschlagene Startstufe bleibt die Obergrenze.
- Die kleine Simulationsstichprobe behält Seeds, Umfang und Kennzahlen. Ihr Zeitbudget steigt von 120 auf 240 Sekunden. Die Laufzeit wird ausgegeben. Ob der frühere Fehlschlag durch das Zeitbudget entstand, ist mangels Fehlerprotokoll offen.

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

## 2026-12-07
- **Balltempo statt Zeitlupe:** Der Ball bekommt einen Zeitfaktor (`BallState.pace`). Flugbahn und Vorhersage bleiben gleich, Spieler laufen normal schnell.
- **Kein Libero:** Mit «5 + du selbst» gibt es keinen siebten Platz. FIVB 19 macht den Libero freiwillig. Damit entfallen seine Sonderregeln.
- **Positionsfehler werden verhindert statt gepfiffen:** Annehmende Spieler bleiben bis zum Aufschlag an ihrem Platz. Ein Pfiff würde Einsteiger nur verwirren.
- **Hinterfeld-Verstösse werden gepfiffen**, mit Klartext (`BACK-ROW ATTACK`, `BACK-ROW BLOCK`). Die HUD zeigt «BACK ROW».
- **Satz bis 15 bleibt Standard:** Kurze Matches passen zum Browser. Das offizielle Format ist eine Einstellung.
- **Aushilfe nur bei Distanz:** Steht der Spieler richtig und drückt nicht, fällt der Ball. Sonst spielte sich das Spiel selbst.
- **Eigener Charakter trainiert gegen Münzen, Mitspieler auf der Bank:** Er steht immer auf dem Feld und käme sonst nie zum Training.

## 2026-12-16

- **Daily Challenge** in Quick Match. Ein kurzer Satz mit wechselndem Tempo, Gegner und festem Kader gibt täglich einen neuen Anlass zum Spielen. Der UTC-Tag bestimmt Seed und ersten Aufschlag. Nur der erste Sieg pro Tag bringt 100 Münzen. Keine Sterne und kein Banktraining. Die lokale Uhr ist kein manipulationssicherer Zeitgeber. Es gibt keine Online-Rangliste.
- **Spielstand 4** trennt den Startbildschirm vom Bezahlstatus. Version 3 kennt nur „Tutorial verlassen“. Bei mindestens einem verbuchten Match und gesetztem Tutorial-Flag nehmen wir an, dass die Belohnung schon gezahlt wurde. Käufe und bisheriger Fortschritt bleiben erhalten.
- **Revanche** wendet die aktuelle Formateinstellung auf die ursprüngliche Auswahl an. So bleibt z. B. eine kurze Partie bis 7 erhalten, wenn man das offizielle Format wieder ausschaltet.
- **Hilfen** ändern sich nach zwei und vier deutlichen Ergebnissen pro Serie. Einfluss auf Mensch-Matches über Balltempo und Zeitfenster. Bot-Vergleiche, Tagesaufgabe und Training haben eigene Vorgaben.
- **Einstiegsliga** im kurzen Karriereformat bis 8. Drei Durchgänge mit Startkader und fünf Antritten dauerten zuvor 30,15 / 26,08 / 26,80 Simulationsminuten. Jetzt 13,81 / 12,17 / 20,38. Enthalten sind Pausen der Simulation. Wiederholungen, Menüs, Ladezeit und reale Fehlversuche fehlen. Quick Match startet weiter bei 15.
- **Transfermarkt** mit Titan für 5900 und Zero für 10500. Das Modell in `scripts/career.ts` setzt vier PERFECT und einen Fähigkeitspunkt je benötigtem Gewinnsatz an. Es prüft zwei komplette Folgen über 25 Gegner, ohne Käufe. Ohne Niederlagen sinkt die grösste Lücke zwischen neuen Kaufoptionen von drei auf zwei Spiele. Bei einer Niederlage pro Gegner bleiben bis zu fünf Spiele. Trainings- und Fähigkeitskäufe stehen zusätzlich zur Verfügung.
- **Abwehr** bietet gegen Tier 4 auch ohne PERFECT je nach Schutzstufe 16 / 29 / 58 Prozent Grundchance, sofern die Figur den Ball erreicht. Die bisherige PERFECT-Chance bleibt als Untergrenze. Thousand Palms wartete auf einen seltenen Tier-3-Angriff bei voller Spirit-Leiste. Jetzt reagiert die KI auch auf normale Spikes und Satzball.
- **Regeln** nach [FIVB 2025–2028](https://www.fivb.com/wp-content/uploads/2025/01/FIVB-Volleyball_Rules2025_2028-EN-v05.pdf), Abschnitte 10–12, 15, 18 und 19. Das offizielle Format pfeift nach acht Simulationssekunden und wertet einen Sprung mit Vorwärtsimpuls an der Netzgrenze als Netzberührung. Das ist eine Näherung ohne Hand- und Netzkollisionen. Kurzes Format mit Auto-Aufschlag. Zwei Auszeiten und sechs paarweise Wechsel je Satz in Karriere und Quick Match. Die normale Pause bleibt unbegrenzt. Wer eingewechselt wird, trainiert im selben Match nicht. Die eigene Figur bleibt im Spiel.
- **Seitenwechsel** sind auf Hallentafel und Anzeige sichtbar. Koordinaten bleiben relativ zum eigenen Team, damit Eingaben und Blickrichtung stabil bleiben. Libero bleibt optional ausgelassen. Die Rettung über den Aussenraum (10.1.2) entfällt, da Spieler die Mittellinie nicht überqueren und die Kamera die gegnerische Freizone nicht zuverlässig zeigt. Solche Bälle bleiben aus.
- **Darstellung** mit lokalen Systemschriften. Damit blockiert keine externe Schriftanfrage den Start. Der reduzierte Modus deaktiviert Inszenierungen, Fotoblitze, Bildschirmblitze und Kamerastösse. Er ersetzt keine medizinische Prüfung.
- **Build** trennt Three.js vom Spiel für unabhängiges Browser-Caching. Beide Teile werden beim Start benötigt. Das Debug-Menü wird per Build-Konstante entfernt. Die Debug-Auswahl löst die Fähigkeit beim nächsten passenden Kontakt aus, damit der echte Effekt mit korrekter Ballphysik entsteht.

## 2026-12-17

- Die Simulation führt je Team den letzten Kontakt und übergibt die Schützennummer an die Ansicht. So bleiben direkte Treffer, abgefälschte Bälle und Fehler auch nach einem Spielerwechsel unterscheidbar.
- Die Combo gehört dem gesteuerten Spieler über automatische Wechsel hinweg. Sonst würden KI-Kontakte das eigene Timing bewerten. ON FIRE gehört der Mannschaft und endet spätestens beim Satzwechsel.
- 900 aktive Simulationstakte für Awakening verhindern, dass eine Pause oder ein Replay den Bonus verbraucht. Bei ausgerüstetem Ultimate bleibt dessen Ladung separat verfügbar. Ohne Ultimate lädt Spirit nach dem Bonus wieder von vorn.
- Der Geschwindigkeitsrekord gilt pro Match und für das eigene Team. Die Wertung für den Team-MVP bleibt bei Auswechslungen am Namen hängen, weil die Platznummer neu vergeben wird.
- Für die Erstgewinnkiste dient der vorhandene Sternestand als Beleg. Der Bonus ist schon vor der Animation im lokalen Guthaben, damit ein sofortiges Rematch nichts kostet. XP stammen aus der gespeicherten Bilanz. Bestehende Profile profitieren ohne Migration.
- Die Seltenheit ordnet bestehende Preisklassen ein. Signaturen würdigen passende PERFECT-Kontakte. So bekommen Transfers einen wiedererkennbaren Moment ohne zusätzliche Stärke neben ihren Werten.
- Ein wiederverwendetes 3D-Studio rendert Karten und MVP-Posen in einen begrenzten Bildcache. Die Spielansicht teilt Geometrie zwischen Kader, Bank und Offiziellen. Vereinfachte Gelenkspiegelungen brauchen einen zusätzlichen Zeichenaufruf.
- Für Earthsplitter öffnet sich eine gezackte Fuge mit animierten Platten, Licht und Wolken. So bleibt das Feld für die Ballphysik intakt. Dragon Spike führt einen beweglichen Kiefer bei der Freigabe am Ball entlang.

## 23.12.2026 · UX-Runde: Abweichungen vom Auftrag

- Keine deutsche Sprache. `CLAUDE.md` legt englische Spieltexte fest; eine Übersetzung aller Menüs ist ein eigener Auftrag.
- Hinweise stehen auch auf dem Handy oben. Unten verdeckten sie im Hochformat die gesteuerte Figur und den Zielring.
- Keine Änderung an der Team-KI für den Mindestabstand. Die Überlappung entstand in der Tutorial-Aufstellung und ist dort behoben; im Match hält die Absicherung bereits mindestens 1,95 m Abstand. Die Balance bleibt unverändert.
- Keine eigene Perfect/Late-Anzeige für die ersten drei Matches: die bestehenden Timing-Popups (PERFECT, GOOD, OK, EARLY, LATE) und die km/h-Anzeige erfüllen das dauerhaft.
- Die Automatik-Hilfe nach fünf Fehlern hilft beim Laufen, drückt aber nie selbst. So besteht auch dann kein wahlloses Drücken.
- Ein Sammel-Commit statt eines Commits je Paket, weil die Pakete dieselben Dateien ändern.

## 24.12.2026 · Kisten, Maus, Training

- Kisten sind auf ausdrücklichen Wunsch zurück, nachdem die früheren Packs entfernt wurden. Bezahlt wird nur mit Spielmünzen, die Chancen stehen auf jeder Kiste und ein Test prüft sie. Jeder Spieler bleibt direkt kaufbar. Vor einer Veröffentlichung die Regeln der Plattform zu Zufallskäufen prüfen.
- Das Ergebnis einer Kiste wird vor der Animation gespeichert. Neuladen ändert nichts.
- Der Shop steht wieder im Hauptmenü. Der Wegfall am 21.12. hat dazu geführt, dass er nicht gefunden wurde.
- Mit der Maus läuft die Figur selbst. Sonst bräuchte die empfohlene Bedienung doch die Tastatur.
- Der Input hört auf mousedown statt pointerdown, weil pointerdown eine zweite Maustaste nicht meldet, solange die erste gehalten wird.
- Die KI schlägt weiterhin nach dem alten Modell auf. Die neue Kraftregel gilt nur für Menschen, damit die Liga-Balance gleich bleibt.
- Die Kulisse trägt ihre Farben in den Eckpunkten. So kostet eine ganze Szenerie zwei Zeichenaufrufe.

## 21.12.2026 · Übersicht vor neuen Funktionen

- Der Menüpunkt «Shop» entfällt, weil er nur den Team-Reiter «Shop» öffnete. Zwei Namen für einen Ort verwirrten mehr, als die Abkürzung half. Die Karriere-Karte behält ihren Knopf «Shop» für das Münzziel.
- Hilfe-Banner gelten als gelesen, sobald sie einmal angezeigt wurden. Wer sie braucht, öffnet sie über ⓘ. Das Durchklicken war eine Pflicht, die Spieler beim zweiten Besuch störte.
- Neue Ideen stehen nur als Vorschläge in der Roadmap. Das Spiel enthält schon mehr Systeme, als ein erster Spieltest verarbeiten kann.

## 21.12.2026 · Feature-Stopp

- Die neueste Review-Vorgabe ersetzt den früheren Pack-Wunsch. Für einen Transfer sieht der Spieler Position, Werte und Preis. Die Migration erstattet bezahlte Restkarten. Den alten Text bewahrt der Browser als separate Sicherung auf.
- Die Tests benötigen Zugriff auf die Simulation. Nur der Modus smoke exportiert diesen Zugang. Für den Release prüft ein separates Skript das sichtbare Verhalten und gespeicherte Einstellungen.
- Dieselben Seeds mit Seitenwechsel reduzieren den Einfluss des Aufschlagrechts. Die Vergleichsgruppe ohne ausgerüstete Fähigkeit hilft, defensive Effekte zu beurteilen. Der Abstand der Punktdifferenzen ist eine Stichprobe. Einzeltests prüfen die jeweilige Mechanik.
- Für den regulären Vergleich hat jede Paarung 24 Spiele. Der eigene Endboss-Bericht verwendet 96 je Endboss-Paarung. Dieser Lauf verfehlt die Vorgabe für Kontakte. Er bleibt mit seinen Originalwerten neben der gleich gewichteten Serie dokumentiert.
- Keine Veröffentlichung oder freie Weiterverwendung ohne Lizenzentscheidung des Rechteinhabers. Die Datei LICENSE räumt keine zusätzlichen Nutzungsrechte ein.

## Einstieg und Darstellung

- Drei reproduzierbare Zuspiele nutzen die echten Kontaktfenster. Die KI wartet bis zum freien Punkt. Ein Durchgang endet nach fünf Fehlversuchen pro Aufgabe. Die normale Rotation bleibt im eigentlichen Match aktiv.
- Dead Serious Spike heisst im Spiel Earthsplitter Spike. Der Speicher- und Effekt-Schlüssel deadSerious bleibt für alte Käufe erhalten. Kein neues Speicherformat.
- Die drei Siege zum Öffnen der erweiterten Kaderaktionen zählen aus totals.wins. Bestehende Zuweisungen bleiben erhalten. Taktik, Wechsel und Übungen bleiben in der Pause erreichbar.
- Kurze Sätze gehen standardmässig bis acht mit zwei Punkten Abstand und Obergrenze 14. Offizielles Format und Karriere bleiben wählbar.
- Die drei nahen Zuschauerreihen sind instanziert, weiter hinten liegt ein gebackenes Publikum. Lichtreflexe im Parkett sind ebenfalls gebacken.
