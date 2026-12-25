# SPIKE AWAKENING – Game Design Document

> Version 1.0 · 05.12.2026 · Arbeitstitel
> Alle Zahlen sind Startwerte in `src/data/balance.ts`. **[V1]** = erste Version, **[LATER]** = später.

---

## Nachtrag 20.12.2026

Unter Career zeigt der Pfad die Siege und Pokale jeder Liga. Viertelfinale, Halbfinale und Finale bleiben bis zum Sieg offen. Die Halbfinals ungerader Ligen finden im Sand statt. Ein Pokal bringt 250 Spielmünzen pro Ligastufe. Nach der Qualifikation folgen fünf WM-Spiele mit einem Beach-Achtelfinale und dem Finale im Crown Stadium. Der Weltmeister erhält 2500 Spielmünzen und kann seinen Titel gegen wechselnde Herausforderer verteidigen. Turnierformate sind fest, Endspiele gehen über zwei Gewinnsätze.

Der Einstieg behält die vier kurzen Lektionen und einen sofort spielbaren Power Spike. In der Halle zeigt der Aufstellungsplan die sechs Startplätze vor der ersten Rotation. Das Profil eines Spielers bleibt bei Positionswechseln erhalten. Für Ausdauer und Erholung trainiert der ganze Kader, die übrigen Übungen im Gym verbessern den gewählten Spieler. Bezahlte Trainer arbeiten nebenbei bis zum nächsten Match.

Im Trainingsmodus zählt die tatsächliche Auslösung einer Fähigkeit der eigenen Mannschaft. Bei speziellen Aufschlägen zählt nur ein auf das gegnerische Feld gerichteter erfolgreicher Versuch. Die vorhandenen Liga- und Slotfreigaben gelten weiter. Das Training bleibt kostenlos.

Sunset Beach ist eine kurze Variante im Schnellspiel. Ace spielt mit dem ersten weiteren Starter gegen zwei Gegner. Das Feld misst 8 × 16 m. Der Satz endet ab 11 Punkten mit zwei Punkten Abstand. Die beiden Spieler wechseln sich bei Aufschlaggewinn ab. Der Block zählt zum Limit von drei Kontakten, der Blocker darf direkt weiterspielen. Es gibt keine Hinterfeldbeschränkung. Die Fähigkeiten aus dem Hallenspiel stehen weiterhin zur Verfügung.

## Nachtrag 16.12.2026

Für den aktuellen Stand gelten zusätzlich die [Entscheidungen vom 16.12.](DECISIONS.md). Der kurze Einstieg in Liga 1 endet ab acht Punkten bei zwei Punkten Vorsprung. Tagesaufgabe, Controller, Tastenbelegung, automatische Hilfen, Wechsel, Auszeiten, Blockrichtung und die neuen Darstellungsoptionen sind umgesetzt. Die Abschnitte darunter dokumentieren den ursprünglichen Entwurf.

## §1 Überblick

| | |
|---|---|
| Genre | Anime-Volleyball, Arcade-Sport mit Spezialfähigkeiten |
| Modus | Einzelspieler gegen KI-Teams (Multiplayer später, Architektur vorbereitet) |
| Teams | 6 gegen 6 |
| Stil | Toon-Shading mit blockigen Roblox-ähnlichen Figuren (eigenes Design) |
| Plattform | Browser, Desktop + Handy, CrazyGames |
| Match-Dauer | 4–10 Minuten |

**Pitch:** Ein unbekanntes Schulteam kämpft sich durch fünf Ligen bis an die Spitze. Mit jedem Sieg schaltest du
spektakulärere Anime-Moves frei – vom einfachen Power-Spike bis zum «Earthsplitter Spike», der die Wolken teilt.

**Design-Säulen:**
1. **Ein Ballkontakt fühlt sich gut an.** Timing, Sound, Effekt – jeder Touch hat Feedback.
2. **Fähigkeiten sind Spektakel.** Jede sieht aus wie ein Anime-Höhepunkt, die späteren noch viel mehr.
3. **Faire, gute Bots.** Gegner gewinnen durch Können, nicht durch Schummeln.
4. **Sofort spielbar.** In 60 Sekunden hat man einen Punkt gemacht und eine Fähigkeit gesehen.

---

## §2 Entscheidungen (kurz begründet)
- **6 gegen 6:** echtes Volleyball-Gefühl, mehr Platz für Rollen und Teamfähigkeiten. Mit einfachen Blockfiguren auch auf dem Handy machbar.
- **Vereinfachte Regeln:** Keine Rotationsfehler, keine Netzberührung, keine Positionsfehler. Spieler haben **feste Rollen**,
  der Aufschlag wechselt reihum durch das Team. Volleyball soll sich anfühlen wie Volleyball, nicht wie ein Regelbuch.
- **Spielerwechsel automatisch + manuell:** Standard ist **automatisch** – du steuerst immer den Spieler, der als Nächstes
  den Ball spielen soll (wie bei Fussballspielen). Zusätzlich kann man **manuell** wechseln (Taste/Button). In den Einstellungen umstellbar.
- **Cooldowns in Ballwechseln statt Sekunden:** Ballwechsel sind kurz und Pausen dazwischen unterschiedlich lang. «3 Ballwechsel» ist fair und verständlich.

---

## §3 Regeln
- Zwei Teams à 6, Feld 18 × 9 m, Netzhöhe 2,43 m (im Spiel etwas höher dargestellt wirkt nicht; echte Masse verwenden).
- Rally-Point-System: jeder Ballwechsel gibt einen Punkt.
- Max. 3 Berührungen pro Seite, derselbe Spieler nicht zweimal hintereinander (Block zählt nicht als Berührung).
- Ball im Aus = Punkt für den Gegner. Ball berührt Boden im Feld = Punkt für Angreifer.
- **Satz:** bis 15 Punkte, 2 Punkte Vorsprung, kein Deckel (FIVB 6.2).
- **Match:** Liga 1–2: 1 Satz. Liga 3–5: Best of 3. Quick Match: einstellbar.
- **Format «Official»** (Einstellung): Sätze bis 25, Best of 5, Entscheidungssatz bis 15 (FIVB 6.3).
- Der erste Aufschlag wechselt je Satz, vor dem Entscheidungssatz wird gelost (FIVB 12.1).
- Aufschlag: Team, das den Punkt gemacht hat. Gewinnt es den Aufschlag zurück, rotiert es im Uhrzeigersinn (FIVB 7.6).
- Beim Aufschlag steht das annehmende Team in Rotationsordnung (FIVB 7.4); die Simulation hält es dort.
- Hinterfeldspieler greifen über Netzhöhe nur von hinter der 3-m-Linie an und dürfen nicht blocken (FIVB 13.2, 14.6).
- Ball ausserhalb der Antennen (auch darüber) oder unter dem Netz hindurch ist aus (FIVB 8.4).
- Nicht abgebildet: Libero, Auswechslungen, Auszeiten, Seitenwechsel, Netzberührung, Zurückspielen von ausserhalb der Antenne (10.1.2).
- Zwischen Punkten: 2 s Pause mit Punktanzeige, Wiederholung bei spektakulären Punkten (§13).

### §3.1 Rollen und Formation
| Rolle | Anzahl | Stärken |
|---|---|---|
| Setter (Zuspieler) | 1 | Zuspiel-Genauigkeit |
| Outside Hitter | 2 | Angriff, Annahme |
| Middle Blocker | 2 | Block, schneller Angriff |
| Opposite (Diagonal) | 1 | Angriff rechts und aus dem Hinterfeld |

Rotationsreihenfolge: S, OH, MB, OP, OH, MB. Der Libero ist nach FIVB 19 freiwillig und wird nicht eingesetzt.
Nach dem Aufschlag wechselt jeder innerhalb seiner Reihe auf den Stammplatz.

Formationen (`sim/Formation.ts`): **Serve Receive**, **Defense Base**, **Attack Approach**, **Block Ready**, **Serving**.
Spieler laufen bei Phasenwechseln automatisch an ihre Positionen.

---

## §4 Ballphysik (deterministisch, `sim/Ball.ts`)
- Fester Schritt 60 Hz. Kräfte: Schwerkraft 9,81, Luftwiderstand (linear, klein), **Magnus-Effekt** für Spin (Kurvenbälle).
- Ballradius 0,105 m. Kollision mit Boden, Netz (Band oben = Ball springt/rollt), Antennen, Spielern (Kugel-Hitbox pro Arm/Körper beim Kontakt).
- **BallPredictor:** simuliert die Flugbahn vorwärts (gleicher Code) und liefert Landepunkt, Zeit bis Landung, höchsten Punkt,
  «erreichbar ab Zeitpunkt X». Wird von KI, Spielerwechsel und Landemarker genutzt.
- **Landemarker:** Kreis auf dem Boden, wo der Ball landen wird (pulsiert, wird kleiner je näher). Fähigkeiten können ihn verfälschen (§7).

---

## §5 Steuerung

### §5.1 Grundprinzip
Man steuert immer **einen** Spieler, die anderen 5 macht die Team-KI (gleiche KI wie die Gegner).
Die meisten Aktionen sind **kontextabhängig** auf einer Taste – das Spiel weiss aus der Situation, ob Annahme, Zuspiel, Angriff oder Block gemeint ist.

| Aktion | PC | Handy |
|---|---|---|
| Laufen | mit der Maus automatisch, WASD jederzeit | Virtueller Joystick links |
| Aktion antippen (Annahme / Zuspiel / Pass) | Linksklick oder Leertaste | Grosser Button rechts |
| Aktion halten, dann nochmals (Zielen, Smash) | Linksklick oder Leertaste, Zeitlupe beim Zielen | Grosser Button rechts, Stick zielt |
| Aufschlag | halten: unter 42 % ins Netz, über 90 % ins Aus | Grosser Button rechts |
| Springen (Angriff / Block / Sprungaufschlag) | Rechtsklick oder Shift | Button rechts oben |
| Zielen | Maus-Position auf gegnerischem Feld | Joystick-Richtung beim Schlag |
| Fähigkeiten 1–4 | 1, 2, 3, 4 | 4 runde Buttons über dem Aktions-Button |
| Spieler wechseln (manuell) | Mausrad-Klick / Q / Tab | Wechsel-Button |
| Pause | Esc | Pause-Button |

### §5.2 Timing-System (Skill + Dopamin)
Jeder Ballkontakt hat ein **Timing-Fenster**. Ein Ring um den Spieler zieht sich zusammen:
- **PERFECT** (±50 ms): beste Wirkung, goldener Blitz, Sound + Mini-Zeitlupe.
- **GOOD** (±120 ms): normale Wirkung.
- **OK** (±200 ms): ungenau (Ball fliegt mit Fehler).
- **MISS**: kein Kontakt.
Fenster werden durch Team-Training (§10.3) etwas grösser.

### §5.3 Aktionen im Detail
- **Annahme (Bump):** zum Landemarker laufen, Aktion im Timing. Ergebnis: Ball fliegt Richtung Setter, Genauigkeit nach Timing + Stat «Reception».
- **Zuspiel (Set):** Als Setter wählt man mit Zielen, wohin gestellt wird: links (Outside), Mitte (Quick), rechts, hinten. Ohne Eingabe wählt die KI.
  Steuert man einen Angreifer, stellt der KI-Setter automatisch zu einem sinnvollen Angreifer – bevorzugt dem gesteuerten.
- **Angriff (Spike):** Anlauf automatisch, wenn Zuspiel kommt; Springen drücken, dann Aktion am höchsten Punkt (Timing). Zielen bestimmt die Richtung.
  Optional: Aktion **antippen** statt halten = Lob/Finte (weicher Ball über den Block).
- **Block:** Wenn der Gegner angreift, springen am Netz. Timing bestimmt, ob der Block den Ball zurückwirft, abfälscht oder verfehlt.
- **Aufschlag:** Zielen + Aktion halten = Kraftleiste, loslassen. Zu viel Kraft = Risiko Aus. Kürzer als 0,2 s gehalten = Fehlklick, kein Aufschlag. Sprung + Aufschlag = Sprungaufschlag (stärker, riskanter).

### §5.3a Einsteigerhilfe
- **Balltempo je Liga** 68 / 76 / 84 / 91 / 96 % (Tutorial 60 %): gleiche Flugbahn, mehr Zeit. Bot-Simulation läuft mit 100 %.
- **Zeitfenster je Liga** ×1,6 / 1,4 / 1,2 / 1,05 / 1,0 (mit Zielhilfe zusätzlich ×1,25).
- **Aushilfe:** Ist der gesteuerte Spieler zu weit vom Ball weg, übernimmt der nächste Mitspieler.

### §5.4 Automatischer Spielerwechsel
- Sobald der Ball die eigene Seite anfliegt: Wechsel zum Spieler mit der kürzesten Ankunftszeit am Kontaktpunkt (BallPredictor).
- Beim Zuspiel zum Setter, nach dem Zuspiel zum gewählten Angreifer, beim gegnerischen Angriff zum besten Blocker.
- Wechsel nie öfter als alle 0,4 s (kein Flackern). Gesteuerter Spieler hat einen leuchtenden Ring + Pfeil.
- Manueller Wechsel (Q/Tab): zum nächstbesten Spieler; hat für 1,5 s Vorrang vor dem Auto-Wechsel.

---

## §6 KI (`sim/ai/`) – das Herz für gute Bots

### §6.1 Aufbau
- **TeamBrain** (pro Team): kennt Phase, Formation, Ballvorhersage. Verteilt Aufgaben: wer nimmt an, wer stellt, wer greift an, wer blockt, wer sichert ab.
- **PlayerBrain** (pro Spieler): führt die Aufgabe aus: Laufziel, Zeitpunkt für Aktion, Zielpunkt.
- Mitspieler und Gegner nutzen **dieselbe KI** mit anderen Schwierigkeits-Parametern.

### §6.2 Entscheidungen
- **Annahme:** Spieler mit kürzester Ankunftszeit am Kontaktpunkt (Libero bevorzugt bei Gleichstand). Andere rufen «Mine!»-Sprechblasen nicht doppelt.
- **Zuspiel-Wahl:** Bewertet jeden Angreifer: Anlaufposition frei? Gegnerischer Block dort? Variiert, damit sie nicht vorhersehbar ist (Gewichtung + Zufall).
- **Angriffsziel (TargetPicker):** Rastert das gegnerische Feld (z.B. 12×6), bewertet jede Zelle nach Abstand zum nächsten Abwehrspieler,
  Block-Schatten und Risiko (Nähe zur Linie). Wählt die beste Zelle mit Zufallsstreuung nach Schwierigkeit.
- **Block-Lesen:** Blocker reagieren auf das Zuspiel mit Verzögerung (Schwierigkeit) und springen zum richtigen Zeitpunkt.
- **Abwehrstellung:** Verschiebt sich nach erwartetem Angriffswinkel (gegnerischer Angreifer + Block-Position).
- **Fähigkeiten-Einsatz:** Nutzt Fähigkeiten in passenden Situationen (z.B. Spike-Fähigkeit nur bei gutem Zuspiel, Abwehr-Fähigkeit wenn
  der Gegner eine starke Fähigkeit lädt, Ultimate bei Satzball). Schwache KI nutzt sie zufälliger.

### §6.3 Schwierigkeits-Parameter (`data/teams.ts`)
| Parameter | Liga 1 | Liga 3 | Liga 5 / Boss |
|---|---|---|---|
| Reaktionszeit | 450 ms | 280 ms | 150 ms |
| Timing-Genauigkeit (Anteil PERFECT/GOOD) | 15 % / 45 % | 35 % / 45 % | 60 % / 35 % |
| Ziel-Streuung Angriff | 2,5 m | 1,4 m | 0,6 m |
| Positionierungs-Fehler | 1,2 m | 0,6 m | 0,2 m |
| Block-Lesefehler | 40 % | 20 % | 8 % |
| Fähigkeiten-Intelligenz | zufällig | situativ | optimal + Konter |
| Stats (§10.3) | 2–4 | 8–11 | 16–20 |
Die KI **sieht nur, was ein Spieler sehen würde** – keine Kenntnis von Eingaben des Menschen im Voraus. Fehler entstehen über die Parameter, nicht über «absichtliches Verlieren».

### §6.4 Glaubwürdigkeit
- Bots machen menschliche Fehler: knapp daneben, zu spät gesprungen, Ball ins Netz.
- Variation: Gleiche Situationen führen nicht immer zur gleichen Entscheidung.
- Sprechblasen-Rufe: «Mine!», «Left!», «Block!», «Nice!» (kurz, nicht nervig).

---

## §7 Fähigkeiten

### §7.1 Grundsystem
- **Loadout mit 4 Slots:** Slot 1 **Angriff** (Spike/Serve), Slot 2 **Spielaufbau** (Set), Slot 3 **Abwehr** (Receive/Block), Slot 4 **Ultimate**.
  Slots 2–4 werden über die Karriere freigeschaltet (§10.1).
- Eine Fähigkeit wird **vor** der passenden Aktion aktiviert (Button leuchtet, wenn sie gerade einsetzbar ist) und wirkt beim nächsten passenden Kontakt.
  Sie gilt für den gerade gesteuerten Spieler.
- **Cooldown** in Ballwechseln (startet nach Einsatz). **Ultimates** brauchen zusätzlich die **Spirit-Leiste** auf 100 %
  (füllt sich durch PERFECT-Timings, Punkte, gute Abwehr).
- Jede Fähigkeit hat **Stufe 1–5** (Upgrades mit Münzen): weniger Cooldown, stärkere Wirkung, prachtvollere Effekte ab Stufe 3 und 5.
- **Tier-System für Konter:** Jede Fähigkeit hat einen Tier (1–5). Trifft eine Angriffs-Fähigkeit auf eine aktive Abwehr-Fähigkeit:
  Abwehr-Tier ≥ Angriffs-Tier → Abwehr gelingt sicher. Abwehr-Tier = Angriffs-Tier − 1 → 50 %. Sonst → die Fähigkeit hilft nicht, es bleibt nur die PERFECT-Chance wie ohne Fähigkeit.
  Ohne Abwehr-Fähigkeit ist ein Fähigkeiten-Angriff nur mit PERFECT-Timing und passendem Stat abzuwehren (Chance nach Tier).
- Gegnerische KI-Teams haben eigene Loadouts, Boss-Teams **Signatur-Fähigkeiten** (§8).

### §7.2 Fähigkeiten-Liste (24) [V1]
| Tier | Name | Slot | Wirkung | CD | Inszenierung (Kurzfassung) |
|---|---|---|---|---|---|
| 1 | Power Spike | Angriff | Spike +30 % Tempo | 2 | Orange Aura blitzt, Ball mit Feuerspur |
| 1 | Jump Float Serve | Angriff | Aufschlag flattert seitlich, Landemarker wackelt | 3 | Ball wirft Luftwirbel, Wackel-Spur |
| 1 | Quick Set | Spielaufbau | Schnelles Zuspiel, Block springt zu spät | 2 | Ball als blauer Strich, kurze Speedlines |
| 1 | Rolling Dig | Abwehr | +50 % Abwehr-Reichweite (Hechtsprung) | 2 | Staubwolke, Bewegungsunschärfe |
| 1 | Wall Up | Abwehr | Block +40 % breiter | 3 | Hände leuchten weiss |
| 2 | Thunder Serve | Angriff | Ball zickzackt einmal seitlich | 4 | Blitze, Donnerknall, Bildschirm-Flash |
| 2 | Spiral Shot | Angriff | Starker Kurvenball (Magnus ×3) | 3 | Wirbel-Spur, drehende Linien |
| 2 | Feint Strike | Angriff | Täuscht Spike an, weicher Ball hinter den Block | 3 | Zeitlupe beim Ausholen, dann «Psst»-Sound |
| 2 | Mirror Step | Abwehr | Teleport-Dash mit Nachbild zum Landepunkt | 4 | 3 Nachbilder, Glas-Klirren |
| 2 | Iron Palms | Abwehr | Geblockter Ball prallt mit doppeltem Tempo zurück | 4 | Metall-Glanz, Funken beim Block |
| 3 | Meteor Drop Serve | Angriff | Ball steigt hoch und fällt fast senkrecht mit hohem Tempo | 5 | Kamera folgt nach oben, Ball brennt beim Fall, Krater-Effekt |
| 3 | Phantom Spike | Angriff | Ball teilt sich in 3 Bilder, nur eins echt; Landemarker ×3 | 5 | Lila Aura, Geister-Bälle, Echo-Sound |
| 3 | Gravity Set | Spielaufbau | Ball schwebt 0,5 s am höchsten Punkt → Angriff automatisch PERFECT | 4 | Welt wird kurz still, Ringe um den Ball |
| 3 | Guardian Aura | Abwehr | Nächste Annahme garantiert GOOD (Tier 3) | 5 | Goldene Kuppel, Glocken-Ton |
| 3 | Sky Fortress | Abwehr | 3 Blocker springen synchron, Riesen-Schild-Wand | 5 | Durchsichtige Energie-Wand am Netz |
| 4 | Dragon Spike | Angriff | Spike ×2 Tempo, Abwehrspieler am Aufprall werden zurückgestossen | 6 | Drachenförmige Energie windet sich um den Spieler, Brüllen, Druckwelle |
| 4 | Storm Serve | Angriff | Zickzackt 2×, ×1,8 Tempo | 6 | Sturmwolken über der Halle, Blitzeinschläge |
| 4 | Time Stop Set | Spielaufbau | Welt grau, Spieler wählt frei Angreifer + Höhe; Gegner-Block reagiert nicht | 6 | Graustufen, Uhrenticken, Farbe kehrt mit Knall zurück |
| 4 | Absolute Receive | Abwehr | Kuppel in Zeitlupe: jeder Ball im grossen Radius wird angenommen (Tier 4) | 6 | Blaue Zeitlupen-Kuppel, Herzschlag-Sound |
| 5 | **Earthsplitter Spike** | Ultimate | Unblockbar, nur von Tier-5-Abwehr haltbar, ×3 Tempo | 8 + Spirit | Totale Stille, Kamera ganz nah ans Gesicht, ernster Blick, Hintergrund wird zu flachen Farbflächen; ein einziger Schlag – Schockwelle teilt die Wolken über dem Dach, Impact-Frame schwarz-weiss |
| 5 | Heavenly Ascent | Ultimate | Sprung 3× so hoch, Angriff von oben, kaum zu lesen | 8 + Spirit | Kamera fliegt mit durch Wolken, Lichtstrahl, Schlag von oben wie ein Komet |
| 5 | Black Hole Serve | Ultimate | Ball zieht alle Annahmespieler 2 m weg vom Landepunkt | 8 + Spirit | Raum krümmt sich, Licht wird eingesaugt, tiefer Bass |
| 5 | Awakened Spirit | Ultimate | Für 1 Ballwechsel: alle Aktionen des Teams PERFECT, +50 % Kraft | 10 + Spirit | Riesige Geistergestalt des Spielers erscheint hinter ihm, Augen leuchten, Aura in Spielerfarbe |
| 5 | Thousand Palms | Ultimate (Abwehr) | Tier-5-Abwehr für 1 Ballwechsel (hält alles) | 8 + Spirit | Hunderte leuchtende Hände-Nachbilder, Gong |

Namen und Ideen sind eigen. Inspiration «ernster einziger Schlag» ist erlaubt, Kopien von Namen, Posen oder Zitaten aus Animes nicht.

### §7.3 Inszenierung (`view/cinematics/`) – muss professionell aussehen
Jede Fähigkeit ist ein **Cinematic-Preset** (Daten), abgespielt vom `CinematicPlayer` in Phasen:
1. **Anticipation** (Ausholen): TimeScale 0,2–0,4, Kamera-Schnitt/Zoom, Aura baut sich auf, Hintergrund abgedunkelt, Name der Fähigkeit als grosser stylischer Schriftzug (schräg, mit Pinselstrich-Hintergrund).
2. **Release** (Schlag): Impact-Frame (1–3 Frames Inversion oder Schwarz-Weiss), Speedlines radial, Screenshake, Hit-Stop 80–150 ms.
3. **Travel** (Ball fliegt): Trail in Fähigkeitsfarbe, Partikel, ggf. Kamera folgt dem Ball.
4. **Impact** (Aufprall/Abwehr): Schockwelle am Boden, Staub, Lichtblitz, Sound.
5. **Aftermath**: Kamera zurück, Reaktionen der Spieler (Staunen, Jubel).

**Aura-Look:** hart, kantig, übertrieben. Ab Tier 2 Augenblitz; ab Tier 3 Augen-Einblendung (Cut-in), aufsteigende Gesteinssplitter,
Knisterblitze und Schnitt-Streifen beim Schlag. Kameras mit Schräglage (Dutch Angle) und Zoom-Ruck beim Treffer.
Vor dem Schlag nimmt der Spieler eine Haltung ein: Kraft sammeln, lässig oder reglos starren.

**Effekt-Bausteine** (wiederverwendbar): SpeedLines, ImpactFrame, Aura (gezackte Flamme mit harten Farbstufen), Shockwave (Zackenring), Trail (Ribbon),
Particles (instanziert), Lightning, Afterimage (Ghost-Kopien des Rigs), ColorGrade (Graustufen, Tönung), Vignette, CameraShake, Letterbox-Balken.

**Dauer-Budgets:** Tier 1–2: max. 1,2 s · Tier 3–4: max. 2,2 s · Ultimate: max. 4 s.
**Wiederholung:** Ab der 3. Nutzung im selben Match automatisch **Kurzversion** (ca. 40 %). Einstellung: Cinematics Full / Short / Off.
**Gegner-Fähigkeiten** werden gleich inszeniert – mit kurzer Warnung («ENEMY: DRAGON SPIKE!»), damit man reagieren kann (Abwehr-Fähigkeit aktivieren).

---

## §8 Karriere: Ligen und Gegner-Teams
5 Ligen à 4 Teams + 1 Boss-Team = **25 Gegner**. Ein Team besiegen schaltet das nächste frei. Boss besiegen = neue Liga + neue Halle.

| Liga | Halle (§11) | Teams | Boss + Signatur-Fähigkeit |
|---|---|---|---|
| 1 Schoolyard Cup | School Gym | Pinecrest Pandas, Maple Hornets, Brookside Badgers, Lakeview Otters | **Ironwood Rhinos** – Wall Up Lv 5 |
| 2 District League | City Sports Hall | Harbor Sharks, Sunvale Comets, Granite Golems, Velvet Vipers | **Northgate Wolves** – Thunder Serve |
| 3 Regional Open | Rooftop Night Court | Neon Phantoms, Crimson Tides, Jade Tigers, Frost Giants | **Skyreach Titans** – Sky Fortress |
| 4 National Arena | Grand Arena | Eclipse Order, Storm Riders, Golden Lions, Shadow Monks | **Dragon Gate Academy** – Dragon Spike |
| 5 Legends Circuit | Celestial Temple | Void Walkers, Solar Kings, Mythic Stags, Astral Knights | **The Immortals** – Awakened Spirit + Thousand Palms |

Jedes Team hat: Farben (Trikot primär/sekundär), Logo (prozedural: Form + Symbol), Kapitän mit Persönlichkeit und 2 Sätzen vor dem Match
(«You're cute. Let's see if you can receive THIS.»), Loadout, Schwierigkeits-Parameter (§6.3).
Keine Teamnamen, Tiere oder Farbkombinationen, die an bekannte Anime-Teams erinnern (z.B. keine Krähen/Katzen/Eulen/Füchse in Schwarz-Orange etc.).

---

## §9 Spielmodi
| Modus | Beschreibung | V |
|---|---|---|
| **Career** | Ligen-Leiter (§8), Hauptmodus | V1 |
| **Quick Match** | Freies Match gegen bereits freigeschaltete Teams, Satzlänge wählbar | V1 |
| **Training Ground** | Übungshalle: Fähigkeiten testen, Timing-Übungen, Tutorial | V1 |
| **Daily Challenge** | Jeden Tag ein Spezial-Match mit Regeländerung (z.B. «nur Ultimates», «Ball doppelt so schnell») | LATER |
| **Online** | Multiplayer, Bots ersetzen fehlende Spieler | LATER |

### §9.6 Bot-Simulation (Qualitätssicherung, `npm run sim`)
- Führt Matches **ohne Grafik** Bot gegen Bot aus (beide Teams KI), sehr schnell.
- Prüft automatisch: kein Match hängt fest (Timeout), Ballwechsel-Länge im Schnitt 3–8 Kontakte, Anteil Punkte durch Fehler 20–45 %,
  **höhere Liga schlägt tiefere Liga in ≥ 80 %** der Matches, Boss schlägt Teams der eigenen Liga in ≥ 65 %, jede Fähigkeit wird eingesetzt und wirkt.
- Ergebnisse als Tabelle in der Konsole und in `docs/REPORT.md`.

---

## §10 Fortschritt

### §10.1 Freischaltungen
| Wann | Was |
|---|---|
| Start | Slot 1, Power Spike, Rolling Dig (Slot 3 als Tutorial) |
| Liga 1, Team 2 besiegt | Slot 3 dauerhaft |
| Liga 1 Boss | Slot 2, Tier-2-Fähigkeiten im Shop |
| Liga 2 Boss | Tier 3 |
| Liga 3 Boss | Slot 4 (Ultimate), Tier 4 |
| Liga 4 Boss | Tier 5 |
| Liga 5 Boss | Abspann, «Legend»-Titel, goldene Kosmetik, Hard-Mode-Karriere [LATER] |

### §10.2 Münzen
- Sieg: `100 × Liga × (1 + 0,5 × gewonnene Sätze ohne Satzverlust)`, Niederlage: 25 % davon.
- Bonus: PERFECT-Kontakte (+2 je), Asse (+10), Fähigkeiten-Punkte (+5), Comeback-Sieg (+50 %).
- **Sterne pro Match** (1–3): Sieg / Sieg mit ≥ 5 Punkten Vorsprung / Sieg ohne Satzverlust + 10 PERFECT. Sterne schalten Kosmetik frei.

### §10.3 Kader, Shop und Training
Jeder Spieler hat 6 Werte, Stufe 1–20: Muscles (Schlagtempo, sichtbare Muskelmasse), Serve (Aufschlag), Jump (Sprunghöhe),
Speed (Laufen), Defense (Annahme + Timing-Fenster), Setting (Zuspiel).
- **Kader:** du selbst (immer auf dem Feld) und 7 Startspieler; 6 stehen auf dem Feld, der Rest sitzt auf der Bank.
- **Shop:** 12 kaufbare Spieler von 400 bis 12000 Münzen, teurer ist immer besser (`data/players.ts`).
- **Kisten:** Street 350, Arena 900, Champion 2200 Münzen. Chancen stehen auf jeder Kiste (`data/crates.ts`), Doppelte geben 35 % des Marktpreises zurück. Nur Spielmünzen, kein Echtgeld.
- **Aktives Training (Gym):** Spieler per Gesicht wählen, Übung selbst spielen, sofort +1, perfekt +2. Belastung 32 je Einheit, kostenlos.
- **Trainer (passiv):** kostet 60 % von `80 × 1,35^(Stufe-1)`, +1 nach dem nächsten Match, 2 Plätze (+1 je 20 Sterne, max. 4), für Feld und Bank.
- **Techniken:** Tastenkombinationen (`data/techniques.ts`). Der Trainer führt vor, danach drei geführte Versuche mit abnehmender Zeitlupe. Alternativ gegen Münzen.
Gegner haben feste Werte gemäss §6.3. Fähigkeiten-Upgrades: Stufe 2–5 kosten `150 × Tier × Stufe`.

### §10.4 Balancing-Ziele
- Liga 1 in ~15 Min., Liga 2 ~25 Min., Liga 3 ~40 Min., Liga 4 ~60 Min., Liga 5 ~90 Min. (Gesamt ~4 h).
- Nie mehr als 2 Matches ohne etwas Kaufbares.
- Ein guter Spieler kann Gegner auch mit etwas schwächerem Team schlagen (Können > Grinden), Grinden hilft aber immer.

---

## §11 Hallen (Arenen)
| Halle | Stimmung |
|---|---|
| School Gym | Holzboden, hohe Fenster, Basketballkörbe, Morgenlicht, Banner |
| City Sports Hall | Tribünen mit Publikum, Anzeigetafel, Flutlicht |
| Rooftop Night Court | Dachterrasse, Stadtlichter, Neon, Sternenhimmel |
| Grand Arena | Riesige Halle, Scheinwerfer, Konfetti-Kanonen, laute Menge |
| Celestial Temple | Plattform über den Wolken, Säulen, Sonnenuntergang, schwebende Steine |
Publikum in allen Hallen (auch School Gym): instanzierte runde Figuren, die bei Punkten aufspringen, die Arme hochreissen und fotografieren; Lautstärke steigt bei langen Ballwechseln.

---

## §12 Grafikstil: Toon + muskulöse Anime-Figuren
- **Figuren:** glatte, athletische Körper mit scharfer Muskeldefinition (Brust, Sixpack, Schultern, Bizeps, Waden) als Wölbungen plus
  Tuschelinien, enges ärmelloses Trikot, V-Form, spitze Stachelfrisuren. **Eigenes Design**, keine Figuren aus anderen Werken. Gesichter als einfache Anime-Augen/Mund-Texturen
  (prozedural auf Canvas gezeichnet, mehrere Ausdrücke: neutral, entschlossen, ernst, Aura-Blick, jubelnd, geschockt).
- **Unterscheidbarkeit:** Jeder Spieler hat Frisur (aus Voxel-/Box-Teilen: Stachelhaare, Pony, Zopf, Glatze mit Stirnband…), Haarfarbe, Grösse.
  Nummer vorne und hinten, Trikotfarben pro Team.
- **Shading:** Toon-Material mit 3 Lichtstufen (`MeshToonMaterial` + Gradient-Map), **Outline** per Inverted-Hull, Rim-Light für Lesbarkeit.
- **Animationen:** prozedural im Code (Keyframes für Gelenke): Idle (wippend, sprungbereit), Laufen, Seitschritt, Annahme (Bagger),
  Pritschen, Anlauf + Sprung + Schlag, Block, Hechtsprung, Aufschlag (normal/Sprung), Jubel (mehrere), Enttäuschung, Fähigkeiten-Posen.
  Übertrieben und knackig (Squash & Stretch beim Sprung/Landen).
- **Ball:** gut sichtbar (gelb-blau), Schatten am Boden immer sichtbar (wichtig für Lesbarkeit), Landemarker.
- **Kamera:** Standard leicht erhöht hinter der eigenen Grundlinie (Broadcast-Stil), folgt dem Ball sanft. Alternativ: Seitenkamera (Einstellung).
  CameraDirector übernimmt bei Fähigkeiten (§7.3) und Wiederholungen.
- **Post-FX (Qualität Hoch):** Bloom für Auren/Effekte, Vignette bei Ultimates.

---

## §13 Feedback und «Juice»
- Jeder Kontakt: Timing-Label (PERFECT/GOOD/OK), Ton mit passender Tonhöhe, kleiner Partikel-Puff.
- Spike-Treffer: Hit-Stop 60 ms, Kamera-Ruck, Ball-Trail. Ass/Punkt: Zeitlupe des Bodenkontakts, Staubring.
- **Highlight-Replay** bei perfektem Abschluss, Fähigkeit, langem Ballwechsel (> 10 Kontakte), Blockpunkt oder Matchgewinn mit aufgezeichnetem Abschluss. 5 s: Anlauf, Grossaufnahme des Gesichts fast im Stillstand (Aura, Fokuslinien), Kontakt mit Impact-Frame, Gegenschuss zur Landung. Das Netz bleibt sichtbar. Überspringbar mit Tipp, Klick, Schlag oder Sprung. Entfällt bei Calm oder Cinematics Off.
- Punktestand-Anzeige wie TV-Einblendung, «SET POINT!», «MATCH POINT!»-Banner, Spirit-Leiste glüht wenn voll.
- Spieler reagieren: Abklatschen nach Punkten, Kopf schütteln nach Fehlern.

---

## §14 Audio
- Web-Audio-Synth (Platzhalter, per Datei überschreibbar): Ballkontakte (Bump/Set/Spike unterschiedlich), Sprung, Landung, Pfiff,
  Publikum (Rauschen + Jubel-Swells), jede Fähigkeit eigener Sound (Aufbau + Knall), Ultimate-Stille + Bass-Drop, UI-Klicks.
- Musik: komponierte Stücke aus `src/data/songs.ts`, live per Web Audio gespielt. Lo-fi im Menü, zwei treibende Stücke im Match. Satzball und lange Ballwechsel verdichten das Stück, beim Zielen wird es dumpf.
- Sprechblasen-Rufe statt Sprachaufnahmen (Platzhalter).

---

## §15 UI und Menüs
- Stil: Anime-Sportschau – schräge Kanten, kräftige Farben, Pinselstrich-Elemente, Font «Bebas Neue»/«Bangers» für Titel, «Nunito» für Text (Google Fonts mit Fallback).
- **Hauptmenü:** Animierte Szene (eigenes Team wärmt sich auf), Buttons: Career, Quick Match, Training, Team (Roster/Shop/You/Loadout/Kosmetik), Shop, How to Play, Settings.
- **Career:** Liga-Karte mit Teams als Karten (Logo, Schwierigkeit in Sternen, Signatur-Fähigkeit), Pre-Match-Screen mit Kapitäns-Spruch.
- **Loadout:** 4 Slots, Fähigkeiten-Karten mit Animation-Vorschau (Mini-Cinematic im Kartenfenster), Tier-Rahmen (grau/grün/blau/lila/gold).
- **HUD:** Punktestand oben Mitte, Satzanzeige, Spirit-Leiste, Fähigkeiten-Buttons mit Cooldown-Zahl (Ballwechsel), gesteuerter Spieler + Rolle.
- **Ergebnis-Screen:** Sieg/Niederlage-Animation, Statistik (Asse, Blocks, PERFECT, Fähigkeiten), Münzen zählen hoch, Sterne.
- **Settings:** Musik/Effekte, Qualität, Kamera (Broadcast/Seite), Spielerwechsel (Auto/Manuell/Beides), Cinematics (Full/Short/Off), Zielhilfe, Sprache, Reset.

### §15.1 Erste 60 Sekunden [V1]
- Erster Start: kein Menü, direkt **Tutorial-Match** in der School Gym gegen das schwächste Team.
- Vier Lektionen ohne Punktezählung: **Serve → Defend → Attack → Block**, jede mit Tastenhinweis und Zeitlupe im richtigen Moment.
  Wiederholt bis zum Erfolg, höchstens 6 Ballwechsel. Der erste Spike mit **Power Spike** wird garantiert ein Punkt.
- Danach ein kurzer Satz bis 7 und Menü mit Belohnung. Jederzeit neu startbar über **How to Play**.

---

## §16 Plattform und Werbung
- Bis Phase 12: **keine Werbung, kein SDK.** `PlatformSDK` No-op.
- Vorgemerkt (ab Phase 12, freiwillig): doppelte Münzen nach Match, Fähigkeit für ein Match leihen (höherer Tier ausprobieren),
  Revanche mit +1 Punkt Vorsprung nach Niederlage. Midgame-Ads nur zwischen Matches.

## §17 Speichern
- Versioniertes JSON, Migrationen, Autosave nach jedem Match/Kauf/Einstellung. Kein Speichern mitten im Match.

## §18 Performance (harte Grenzen)
| | Desktop | Handy |
|---|---|---|
| FPS | 60 | ≥ 30 |
| Draw Calls im Match | < 200 | < 120 |
| Initialer Download | < 10 MB | < 10 MB |
| Ladezeit | < 4 s | < 7 s |
- Figuren: geteilte Geometrien, Material-Instanzen pro Team. Publikum instanziert. Partikel gepoolt.
- Qualitätsstufen mit Auto-Erkennung (Outline, Bloom, Schatten, Publikumsdichte).

## §19 Umfang Version 1
Alle 5 Ligen (25 Gegner), alle 24 Fähigkeiten mit Inszenierung, 5 Hallen, Career + Quick Match + Training, Training & Upgrades,
Kosmetik (10 Trikots, 10 Frisuren, 6 Aura-Farben, 5 Bälle), Achievements (25), Highlight-Replay.

## §20 Offene Annahmen
(Claude Code ergänzt hier, was es selbst entschieden hat. Begründungen in `DECISIONS.md`.)
- Ab 6 Kontakten setzt Ermüdung ein: Annahme wird schwerer, KI-Aussetzer werden häufiger.
- Eine scharfgestellte Fähigkeit wirkt beim nächsten passenden Kontakt des Teams.
- Block-Qualität ergibt sich aus dem Sprungzeitpunkt (ergänzt §5.3).
- Fähigkeiten-Vorschau in den Karten ist eine 2D-Canvas-Animation (ergänzt §15).
- Satzbonus bei den Münzen nur ohne Satzverlust (ergänzt §10.2).
- Eigene Sounds müssen in `public/audio/manifest.json` eingetragen sein (ergänzt §14).
- Zielhilfe führt den zuständigen Spieler ohne Eingabe die letzten Schritte (ergänzt §5).
- Sprache: nur Englisch.
- Zu schwache Abwehr-Fähigkeit behält die PERFECT-Chance wie ohne Fähigkeit (ändert §7.1).

## Ergänzung vom 17.12.2026

- Ab zwei eigenen PERFECT-Kontakten erscheint die Serie. Pro Stufe steigt der Ton um einen Halbton, bis maximal eine Oktave. Ein schwächerer eigener Kontakt, Fehlschlag oder Gegenpunkt setzt sie zurück. Drei Punkte des Teams in Folge aktivieren ON FIRE.
- 100 Spirit aktivieren Awakening für 15 Sekunden Ballwechselzeit. Spike-Grundtempo ×1,22 und Annahmereichweite ×1,30. Bei ausgerüstetem Ultimate gibt erst der Verbrauch der Ladung die nächste Aufladung frei.
- Ein erfolgreicher Kontakt zählt 0,25 MVP-Punkte, ein perfekter stattdessen 2. Ein direkter Block bringt 2 zusätzlich und ein zugeordneter Punkt 5. Bei Gleichstand entscheiden die zugeordneten Punkte. Ein reiner Regelfehler erhält keinen Schützen.
- Pro gewertetem Match gibt es 20 XP, pro Sieg 30 weitere und pro PERFECT einen XP. 100 XP ergeben eine Stufe. Ein neuer Karrieresieg gegen ein Team ohne Stern bringt einmalig 25 Münzen pro Ligastufe zusätzlich. Das bezahlte Tutorial zählt als erstes Karrierespiel. Trainingswiederholungen und Tagesaufgaben behalten ihre eigenen Regeln.
- Graue, blaue, violette und goldene Transferkarten beginnen bei 400, 650, 1600 und 5000 Münzen. Jeder Transfer zeigt bei einem zu seiner Spezialität passenden PERFECT seinen eigenen Signaturzug.
