# Abschlussbericht – SPIKE AWAKENING (Stand nach der ersten Rückmeldung, 2026-12-07)

Alle Meilensteine M0.1 bis M11.4 sind umgesetzt und abgehakt. Phase 12 (Werbung, SDK) wurde nicht begonnen.
Letzter Lauf: `typecheck` ohne Fehler, 81/81 Tests, `build` ok, `smoke` ok (0 Konsolenfehler, 0 UI-Probleme), Simulation 13/13 Ziele.

**Wichtig:** Alle Prüfungen sind automatisch. Ein Mensch hat das Spiel noch nicht gespielt. Beginne mit der Checkliste unten.

## 0. Neu seit der ersten Rückmeldung
- **Leichter:** langsamerer Ball und breitere Zeitfenster in den ersten Ligen, Mitspieler helfen aus (§5.3a).
- **Tutorial:** Serve, Defend, Attack, Block; erneut spielbar über «How to Play».
- **Grafik:** muskulöse Figuren, Publikum in jeder Halle, mehr Effekte.
- **Kader:** Shop, Einzelwerte, Training auf der Bank (§10.3).
- **Regelprüfung gegen FIVB 2025–2028:** behoben wurden fehlende Rotation, aufschlagender Libero, falscher erster Aufschlag in Satz 2,
  der inoffizielle 21er-Deckel, nicht geahndeter Hinterfeld-Angriff und -Block, Bälle unter dem Netz oder ausserhalb der Antenne
  und ein Angriff im gegnerischen Raum. Nicht abgebildete Regeln stehen in `KNOWN_ISSUES.md`.

## 1. Test-Checkliste (nach Wichtigkeit)
Start mit `npm run dev`. Für den allerersten Start den Browser-Speicher leeren oder ein privates Fenster nehmen.

### Kritisch
- [ ] **Erste Minuten:** Tutorial (neuer Spielstand oder «How to Play»). Verstehst du Serve, Defend, Attack und Block? Wird der erste Power Spike ein Punkt?
- [ ] **Schwierigkeit:** Ist Liga 1 jetzt gut schaffbar? Helfen die Mitspieler zu viel oder zu wenig?
- [ ] **Kader und Shop:** Spieler kaufen, aufstellen, auf der Bank trainieren. Fühlen sich die Preise richtig an?
- [ ] **Grundgefühl PC:** Annahme, Zuspiel, Angriff, Lob (antippen), Block, Aufschlag mit Kraftleiste. Fühlen sich die Timing-Fenster fair an?
- [ ] **Automatischer Spielerwechsel:** Weisst du immer, wen du steuerst? Springt die Auswahl störend?
- [ ] **Echtes Handy:** Joystick, HIT, JUMP, Fähigkeiten, Wechsel; hoch und quer; ruckelt es?
- [ ] **Speichern:** Match gewinnen, etwas kaufen, Seite neu laden. Ist alles noch da?

### Wichtig
- [ ] **Aura-Look:** Gefallen Posen, Flammen, Augen-Einblendung, Schnitte und schräge Kameras? Verdeckt etwas den Ball so lange, dass du nicht reagieren kannst? Ist das Blitzen angenehm?
- [ ] **Dauer:** Liga 1 Team 1 bis Boss ungefähr 15 Minuten?
- [ ] **Figuren:** Gefallen Muskeln, Gesichter und Publikum?
- [ ] **Ton:** Musik im Menü, im Match, bei Satzball; Ballgeräusche; Pfiff; Publikum; Lautstärkeregler.
- [ ] **Inszenierungen:** Im Training (Pause → Abilities) alle vier Slots durchprobieren, besonders die fünf Ultimates. Zu lang, zu hell, unlesbar?
- [ ] **Gegner-Fähigkeiten:** Reicht die Warnung, um mit einer Abwehr-Fähigkeit zu reagieren?
- [ ] **Karriere-Ablauf:** Münzen, Sterne, Freischaltungen (Slot 3, Slot 2, Tiers), Loadout ausrüsten, eigenen Charakter trainieren.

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
- **Karriere:** 5 Ligen, 25 Teams, Bosse, Freischaltungen, Münzen, Sterne, Kader mit Shop und Training, Loadout, Abspann.
- **Modi und Extras:** Tutorial, Quick Match, Training Ground mit Übungen, Highlight-Replay, 10 Trikots, 10 Frisuren, 6 Auren, 5 Bälle, 25 Erfolge.
- **Darstellung und Ton:** 5 Hallen mit Publikum, muskulöse Toon-Figuren mit Spitzfrisuren und Ausdrücken, prozedurale Animationen mit Aura-Haltungen,
  Flammen-Auren, Augen-Einblendungen, generative Musik und Sounds.
- **Release:** Thumbnail-Szene, Fehler-Handler, Auto-Qualität, `release/spike-awakening.zip`, README mit Upload-Anleitung.

## 3. Abweichungen vom Design und vom Arbeitsmodus
- Commits sind teils über mehrere Meilensteine gebündelt; M5.1 und die Spielwirkungen aller Fähigkeiten wurden vorgezogen.
- Fähigkeiten-Vorschau ist 2D-Canvas statt 3D-Mini-Cinematic.
- Block hat keinen eigenen Tastendruck; der Sprungzeitpunkt zählt.
- Kein Libero; Positionsfehler beim Aufschlag werden verhindert statt gepfiffen.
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
| Match 1920×1080 | 49–54 | 87–114 | high |
| School Gym / City / Rooftop / Grand / Temple (1280×720) | 60 | 108 / 101 / 102 / 105 / 107 | high |
| Höchstwert in den geprüften Inszenierungen | – | 125 | high |
| Handy hoch 390×844 | 60 | 94 | medium |
| Handy quer 844×390 | 60 | 94 | medium |
| Klein 360×640 | 60 | 94 | medium |
| Gross 2560×1440 («Auto» hat heruntergestuft) | 60 | 91 | medium |

**1920×1080 liegt unter dem Ziel von 60 FPS.** Direkter Vergleich am 07.12., gleiche Bedingungen: alter Stand 52–59 FPS, neuer Stand 44–54 FPS.
Ohne Bildraten-Begrenzung lagen beide bei 110–130 FPS ohne verlässlichen Unterschied (starkes Messrauschen).

Budget (§18) für Draw Calls (unter 200 Desktop, unter 120 Handy): eingehalten.
Download: 214 KB übertragen (ohne Google Fonts), Build 768 KB JavaScript (214 KB gzip) und 15 KB CSS; Budget 10 MB.
Ladezeit bis zur Oberfläche: 0,8 s vom lokalen Server ohne Netzbremse (Budget 4 s). Über das Internet nicht gemessen.

## 6. Bot-Simulation (§9.6)
`npm run sim`, 504 Matches ohne Grafik, mit vollem Balltempo.

#### Ziele (§9.6)
| Kennzahl | Wert | Ziel | ok |
|---|---|---|---|
| Liga 2 schlägt Liga 1 | 96 % | ≥ 80 % | ja |
| Liga 3 schlägt Liga 2 | 94 % | ≥ 80 % | ja |
| Liga 4 schlägt Liga 3 | 96 % | ≥ 80 % | ja |
| Liga 5 schlägt Liga 4 | 96 % | ≥ 80 % | ja |
| Boss Liga 1 schlägt eigene Liga | 81 % | ≥ 65 % | ja |
| Boss Liga 2 schlägt eigene Liga | 83 % | ≥ 65 % | ja |
| Boss Liga 3 schlägt eigene Liga | 88 % | ≥ 65 % | ja |
| Boss Liga 4 schlägt eigene Liga | 88 % | ≥ 65 % | ja |
| Boss Liga 5 schlägt eigene Liga | 77 % | ≥ 65 % | ja |
| Kontakte je Ballwechsel | 6.69 | 3–8 | ja |
| Punkte durch Fehler | 27 % | 20–45 % | ja |
| Hängende Matches / Ballwechsel | 0 | 0 | ja |
| Jede Fähigkeit wird eingesetzt | 24/24 | 24/24 | ja |

#### Paarungen
| Paarung | Siegquote |
|---|---|
| L2 Harbor Sharks vs L1 Pinecrest Pandas | 92 % |
| L2 Sunvale Comets vs L1 Maple Hornets | 92 % |
| L2 Granite Golems vs L1 Brookside Badgers | 100 % |
| L2 Velvet Vipers vs L1 Lakeview Otters | 100 % |
| L3 Neon Phantoms vs L2 Harbor Sharks | 100 % |
| L3 Crimson Tides vs L2 Sunvale Comets | 83 % |
| L3 Jade Tigers vs L2 Granite Golems | 100 % |
| L3 Frost Giants vs L2 Velvet Vipers | 92 % |
| L4 Eclipse Order vs L3 Neon Phantoms | 92 % |
| L4 Storm Riders vs L3 Crimson Tides | 100 % |
| L4 Golden Lions vs L3 Jade Tigers | 100 % |
| L4 Shadow Monks vs L3 Frost Giants | 92 % |
| L5 Void Walkers vs L4 Eclipse Order | 100 % |
| L5 Solar Kings vs L4 Storm Riders | 100 % |
| L5 Mythic Stags vs L4 Golden Lions | 100 % |
| L5 Astral Knights vs L4 Shadow Monks | 83 % |
| Boss Ironwood Rhinos vs Pinecrest Pandas | 92 % |
| Boss Ironwood Rhinos vs Maple Hornets | 75 % |
| Boss Ironwood Rhinos vs Brookside Badgers | 92 % |
| Boss Ironwood Rhinos vs Lakeview Otters | 67 % |
| Boss Northgate Wolves vs Harbor Sharks | 75 % |
| Boss Northgate Wolves vs Sunvale Comets | 92 % |
| Boss Northgate Wolves vs Granite Golems | 83 % |
| Boss Northgate Wolves vs Velvet Vipers | 83 % |
| Boss Skyreach Titans vs Neon Phantoms | 92 % |
| Boss Skyreach Titans vs Crimson Tides | 100 % |
| Boss Skyreach Titans vs Jade Tigers | 83 % |
| Boss Skyreach Titans vs Frost Giants | 75 % |
| Boss Dragon Gate Academy vs Eclipse Order | 100 % |
| Boss Dragon Gate Academy vs Storm Riders | 100 % |
| Boss Dragon Gate Academy vs Golden Lions | 92 % |
| Boss Dragon Gate Academy vs Shadow Monks | 58 % |
| Boss The Immortals vs Void Walkers | 58 % |
| Boss The Immortals vs Solar Kings | 100 % |
| Boss The Immortals vs Mythic Stags | 67 % |
| Boss The Immortals vs Astral Knights | 83 % |
| Ø Match-Dauer (Spielminuten) | 4.4 |

#### Fähigkeiten (3 Probematches je Fähigkeit)
| Fähigkeit | Einsätze | Punkte |
|---|---|---|
| powerSpike | 22 | 11 |
| jumpFloat | 12 | 1 |
| quickSet | 31 | 17 |
| rollingDig | 19 | 0 |
| wallUp | 11 | 0 |
| thunderServe | 13 | 2 |
| spiralShot | 24 | 12 |
| feintStrike | 21 | 14 |
| mirrorStep | 14 | 0 |
| ironPalms | 16 | 0 |
| meteorServe | 18 | 8 |
| phantomSpike | 10 | 4 |
| gravitySet | 30 | 15 |
| guardianAura | 11 | 0 |
| skyFortress | 13 | 0 |
| dragonSpike | 9 | 1 |
| stormServe | 10 | 3 |
| timeStopSet | 13 | 11 |
| absoluteReceive | 10 | 0 |
| deadSerious | 9 | 6 |
| heavenlyAscent | 5 | 5 |
| blackHole | 8 | 4 |
| awakenedSpirit | 6 | 2 |
| thousandPalms | 1 | 0 |

### Wirkung der Abwehr-Fähigkeiten
Gemessen am 05.12., vor den Regeländerungen vom 07.12., und seither nicht wiederholt.
Anteil abgewehrter Dragon Spikes (Tier 4), je 150 Matches zwischen gleich starken Teams. Ohne Abwehr-Fähigkeit: 18 %.

| Rolling Dig | Wall Up | Mirror Step | Iron Palms | Guardian Aura | Sky Fortress | Absolute Receive | Thousand Palms |
|---|---|---|---|---|---|---|---|
| 21 % | 20 % | 21 % | 19 % | 27 % | 28 % | 54 % | 33 % |

Die Messung hat vor dem Abschluss zwei Fehler gezeigt, beide behoben: Eine schwache Abwehr-Fähigkeit senkte die Chance
unter den Wert ohne Fähigkeit, und Thousand Palms schützte beim ersten Kontakt nicht.
Die Fähigkeiten der unteren Tiers helfen gegen einen Tier-4-Angriff nur wenig. Gegen schwächere Angriffe wurde nicht einzeln gemessen.
Das Messskript war einmalig und liegt nicht im Repo.
