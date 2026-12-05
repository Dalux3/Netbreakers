# Abschlussbericht – SPIKE AWAKENING (Stand M11.4 mit Aura-Überarbeitung, 2026-12-06)

Alle Meilensteine M0.1 bis M11.4 sind umgesetzt und abgehakt. Phase 12 (Werbung, SDK) wurde nicht begonnen.
Letzter Lauf: `typecheck` ohne Fehler, 61/61 Tests, `build` ok, `smoke` ok (0 Konsolenfehler, 0 UI-Probleme), Simulation 13/13 Ziele
(Simulationslauf vom 05.12.; die Aura-Überarbeitung ändert `src/sim` nicht).

**Wichtig:** Alle Prüfungen sind automatisch. Ein Mensch hat das Spiel noch nicht gespielt. Beginne mit der Checkliste unten.

## 1. Test-Checkliste (nach Wichtigkeit)
Start mit `npm run dev`. Für den allerersten Start den Browser-Speicher leeren oder ein privates Fenster nehmen.

### Kritisch
- [ ] **Erste 60 Sekunden:** Tutorial startet ohne Menü. Sind die Hinweise verständlich? Wird der erste Power Spike sicher ein Punkt mit Inszenierung?
- [ ] **Grundgefühl PC:** Annahme, Zuspiel, Angriff, Lob (antippen), Block, Aufschlag mit Kraftleiste. Fühlen sich die Timing-Fenster fair an?
- [ ] **Automatischer Spielerwechsel:** Weisst du immer, wen du steuerst? Springt die Auswahl störend?
- [ ] **Echtes Handy:** Joystick, HIT, JUMP, Fähigkeiten, Wechsel; hoch und quer; ruckelt es?
- [ ] **Speichern:** Match gewinnen, etwas kaufen, Seite neu laden. Ist alles noch da?

### Wichtig
- [ ] **Aura-Look:** Gefallen Posen, Flammen, Augen-Einblendung, Schnitte und schräge Kameras? Verdeckt etwas den Ball so lange, dass du nicht reagieren kannst? Ist das Blitzen angenehm?
- [ ] **Schwierigkeit:** Liga 1 Team 1 bis Boss. Zu leicht, zu schwer? Dauer ungefähr 15 Minuten?
- [ ] **Ton:** Musik im Menü, im Match, bei Satzball; Ballgeräusche; Pfiff; Publikum; Lautstärkeregler.
- [ ] **Inszenierungen:** Im Training (Pause → Abilities) alle vier Slots durchprobieren, besonders die fünf Ultimates. Zu lang, zu hell, unlesbar?
- [ ] **Gegner-Fähigkeiten:** Reicht die Warnung, um mit einer Abwehr-Fähigkeit zu reagieren?
- [ ] **Karriere-Ablauf:** Münzen, Sterne, Freischaltungen (Slot 3, Slot 2, Tiers), Loadout ausrüsten, Training kaufen.

### Danach
- [ ] Highlight-Replay erscheint nach starken Punkten und lässt sich antippen.
- [ ] Pause mit Esc, Tab wechseln und zurück, Match verlassen.
- [ ] Quick Match mit anderer Satzlänge, Kosmetik, Erfolge, alle Settings inkl. Reset.
- [ ] Hallen 2–5 und der Abspann nach dem letzten Boss (Debug-Menü: `DEBUG = true`, «Unlock everything», Gegner wählen; der Abspann kommt nur beim ersten Sieg über «The Immortals»).
- [ ] Thumbnails über `?thumb` ansehen: gefallen sie dir?
- [ ] `npm run package` und Upload in die CrazyGames-Vorschau.

## 2. Was fertig ist
- **Simulation:** deterministische Ballphysik mit Vorhersage, Regeln, 6 gegen 6 mit Rollen und Formationen, Timing-System, Block, Aufschlag.
- **KI:** Team- und Spielerlogik, Zielwahl, Schwierigkeit je Liga, menschliche Fehler, Fähigkeiteneinsatz.
- **24 Fähigkeiten** mit eigener Wirkung und Inszenierung, Stufen 1–5, Cooldowns, Spirit, Tier-Konter, Kurzversion, Gegner-Warnung.
- **Karriere:** 5 Ligen, 25 Teams, Bosse, Freischaltungen, Münzen, Sterne, Team-Training, Loadout, Abspann.
- **Modi und Extras:** Tutorial, Quick Match, Training Ground mit Übungen, Highlight-Replay, 10 Trikots, 10 Frisuren, 6 Auren, 5 Bälle, 25 Erfolge.
- **Darstellung und Ton:** 5 Hallen mit Publikum, kantige Toon-Figuren mit Spitzfrisuren und Ausdrücken, prozedurale Animationen mit Aura-Haltungen,
  Flammen-Auren, Augen-Einblendungen, generative Musik und Sounds.
- **Release:** Thumbnail-Szene, Fehler-Handler, Auto-Qualität, `release/spike-awakening.zip`, README mit Upload-Anleitung.

## 3. Abweichungen vom Design und vom Arbeitsmodus
- Commits sind teils über mehrere Meilensteine gebündelt; M5.1 und die Spielwirkungen aller Fähigkeiten wurden vorgezogen.
- Fähigkeiten-Vorschau ist 2D-Canvas statt 3D-Mini-Cinematic.
- Block hat keinen eigenen Tastendruck; der Sprungzeitpunkt zählt.
- Neu: Ermüdung in langen Ballwechseln.
- Eine zu schwache Abwehr-Fähigkeit behält die PERFECT-Chance, statt sicher zu scheitern (§7.1).
- Zielhilfe läuft die letzten Schritte automatisch; das Tutorial hilft zusätzlich.
- Satzbonus bei Münzen nur ohne Satzverlust (Auslegung von §10.2).
- Eigene Sounds brauchen einen Eintrag in `public/audio/manifest.json`.
- Sprache nur Englisch; Daily Challenge, Online, Hard Mode sind wie geplant «später».

Begründungen: `DECISIONS.md`.

## 4. Bekannte Probleme
Vollständig in `KNOWN_ISSUES.md`. Die wichtigsten: Spielgefühl, echtes Handy, Ton und Spielzeiten sind ungeprüft.
Einzelne grosse Inszenierungen sind hell oder werden kurz verdeckt.

## 5. Gemessene Performance
Playwright mit Chromium auf Intel-Grafik (integriert, Direct3D 11). Die Handy-Zeilen sind **Viewports auf diesem Rechner, kein echtes Gerät**.
60 FPS ist hier die Bildschirm-Obergrenze.

| Szene | FPS | Draw Calls | Qualität |
|---|---|---|---|
| Match 1920×1080 | 60 | 68 | high |
| School Gym / City / Rooftop / Grand / Temple (1280×720) | 60 | 72 / 67 / 68 / 63 / 73 | high |
| Höchstwert in den 24 Inszenierungen | – | 87 | high |
| Handy hoch 390×844 | 60 | 57 | medium |
| Handy quer 844×390 | 60 | 57 | medium |
| Klein 360×640 | 60 | 57 | medium |
| Gross 2560×1440 (kurz nach Matchstart) | 47 | 71 | high |

Bei 2560×1440 mit Qualität «High»: alter Stand 45,5–45,9 FPS, neuer Stand 44,3–47,8 FPS (je zwei Läufe im Match).
Die Aura-Überarbeitung kostet dort also nichts Messbares.

Budget (§18): unter 200 Draw Calls Desktop, unter 120 Handy: eingehalten.
Download: 206 KB übertragen (ohne Google Fonts), Build 746 KB JavaScript (206 KB gzip) und 14 KB CSS; Budget 10 MB.
Ladezeit bis zur Oberfläche: 0,4 bis 3,2 s in drei Läufen vom lokalen Server ohne Netzbremse (Budget 4 s). Über das Internet nicht gemessen.

## 6. Bot-Simulation (§9.6)
`npm run sim -- 20`, 792 Matches ohne Grafik.

#### Ziele (§9.6)
| Kennzahl | Wert | Ziel | ok |
|---|---|---|---|
| Liga 2 schlägt Liga 1 | 95 % | ≥ 80 % | ja |
| Liga 3 schlägt Liga 2 | 89 % | ≥ 80 % | ja |
| Liga 4 schlägt Liga 3 | 95 % | ≥ 80 % | ja |
| Liga 5 schlägt Liga 4 | 98 % | ≥ 80 % | ja |
| Boss Liga 1 schlägt eigene Liga | 85 % | ≥ 65 % | ja |
| Boss Liga 2 schlägt eigene Liga | 89 % | ≥ 65 % | ja |
| Boss Liga 3 schlägt eigene Liga | 73 % | ≥ 65 % | ja |
| Boss Liga 4 schlägt eigene Liga | 89 % | ≥ 65 % | ja |
| Boss Liga 5 schlägt eigene Liga | 76 % | ≥ 65 % | ja |
| Kontakte je Ballwechsel | 7.41 | 3–8 | ja |
| Punkte durch Fehler | 26 % | 20–45 % | ja |
| Hängende Matches / Ballwechsel | 0 | 0 | ja |
| Jede Fähigkeit wird eingesetzt | 24/24 | 24/24 | ja |

#### Paarungen
| Paarung | Siegquote |
|---|---|
| L2 Harbor Sharks vs L1 Pinecrest Pandas | 95 % |
| L2 Sunvale Comets vs L1 Maple Hornets | 100 % |
| L2 Granite Golems vs L1 Brookside Badgers | 95 % |
| L2 Velvet Vipers vs L1 Lakeview Otters | 90 % |
| L3 Neon Phantoms vs L2 Harbor Sharks | 90 % |
| L3 Crimson Tides vs L2 Sunvale Comets | 75 % |
| L3 Jade Tigers vs L2 Granite Golems | 90 % |
| L3 Frost Giants vs L2 Velvet Vipers | 100 % |
| L4 Eclipse Order vs L3 Neon Phantoms | 100 % |
| L4 Storm Riders vs L3 Crimson Tides | 95 % |
| L4 Golden Lions vs L3 Jade Tigers | 95 % |
| L4 Shadow Monks vs L3 Frost Giants | 90 % |
| L5 Void Walkers vs L4 Eclipse Order | 100 % |
| L5 Solar Kings vs L4 Storm Riders | 90 % |
| L5 Mythic Stags vs L4 Golden Lions | 100 % |
| L5 Astral Knights vs L4 Shadow Monks | 100 % |
| Boss Ironwood Rhinos vs Pinecrest Pandas | 100 % |
| Boss Ironwood Rhinos vs Maple Hornets | 70 % |
| Boss Ironwood Rhinos vs Brookside Badgers | 90 % |
| Boss Ironwood Rhinos vs Lakeview Otters | 80 % |
| Boss Northgate Wolves vs Harbor Sharks | 95 % |
| Boss Northgate Wolves vs Sunvale Comets | 90 % |
| Boss Northgate Wolves vs Granite Golems | 90 % |
| Boss Northgate Wolves vs Velvet Vipers | 80 % |
| Boss Skyreach Titans vs Neon Phantoms | 75 % |
| Boss Skyreach Titans vs Crimson Tides | 85 % |
| Boss Skyreach Titans vs Jade Tigers | 70 % |
| Boss Skyreach Titans vs Frost Giants | 60 % |
| Boss Dragon Gate Academy vs Eclipse Order | 100 % |
| Boss Dragon Gate Academy vs Storm Riders | 85 % |
| Boss Dragon Gate Academy vs Golden Lions | 95 % |
| Boss Dragon Gate Academy vs Shadow Monks | 75 % |
| Boss The Immortals vs Void Walkers | 90 % |
| Boss The Immortals vs Solar Kings | 95 % |
| Boss The Immortals vs Mythic Stags | 55 % |
| Boss The Immortals vs Astral Knights | 65 % |
| Ø Match-Dauer (Spielminuten) | 4.8 |

#### Fähigkeiten (3 Probematches je Fähigkeit)
| Fähigkeit | Einsätze | Punkte |
|---|---|---|
| powerSpike | 22 | 9 |
| jumpFloat | 11 | 2 |
| quickSet | 23 | 13 |
| rollingDig | 21 | 0 |
| wallUp | 12 | 0 |
| thunderServe | 9 | 5 |
| spiralShot | 19 | 10 |
| feintStrike | 17 | 12 |
| mirrorStep | 15 | 0 |
| ironPalms | 26 | 0 |
| meteorServe | 19 | 7 |
| phantomSpike | 16 | 7 |
| gravitySet | 27 | 15 |
| guardianAura | 11 | 0 |
| skyFortress | 14 | 0 |
| dragonSpike | 11 | 6 |
| stormServe | 6 | 1 |
| timeStopSet | 12 | 12 |
| absoluteReceive | 10 | 0 |
| deadSerious | 7 | 1 |
| heavenlyAscent | 6 | 6 |
| blackHole | 7 | 1 |
| awakenedSpirit | 6 | 1 |
| thousandPalms | 2 | 0 |

Reine Abwehr-Fähigkeiten stehen bei 0 Punkten, weil die Spalte nur direkte Angriffspunkte zählt.

### Wirkung der Abwehr-Fähigkeiten
Anteil abgewehrter Dragon Spikes (Tier 4), je 150 Matches zwischen gleich starken Teams. Ohne Abwehr-Fähigkeit: 18 %.

| Rolling Dig | Wall Up | Mirror Step | Iron Palms | Guardian Aura | Sky Fortress | Absolute Receive | Thousand Palms |
|---|---|---|---|---|---|---|---|
| 21 % | 20 % | 21 % | 19 % | 27 % | 28 % | 54 % | 33 % |

Die Messung hat vor dem Abschluss zwei Fehler gezeigt, beide behoben: Eine schwache Abwehr-Fähigkeit senkte die Chance
unter den Wert ohne Fähigkeit, und Thousand Palms schützte beim ersten Kontakt nicht.
Die Fähigkeiten der unteren Tiers helfen gegen einen Tier-4-Angriff nur wenig. Gegen schwächere Angriffe wurde nicht einzeln gemessen.
Das Messskript war einmalig und liegt nicht im Repo.
