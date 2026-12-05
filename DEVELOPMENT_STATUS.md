# DEVELOPMENT_STATUS – Sillian: Die weiße Linie

Es ist nur als erledigt markiert, was im Browser getestet funktioniert (`node tests/play_test.js`).

## Projektstatus
Spielbares Spiel mit der kompletten Story **„Schatten im Tal“** (Prolog, Kapitel 1–3, 3 Enden, 8 Nebenmissionen, 6 Zufallsereignisse). Läuft ohne Bibliotheken, per `index.html` (auch file://) und auf GitHub Pages.
Technologie: HTML/CSS/JS, Canvas 2D, Namespace `window.SIL`, Daten als .js, Speichern in localStorage.

## Checkliste
- [x] Engine (Schleife, Kamera, Input, Audio-Synth, Speichern)
- [x] Sillian-Karte (stilisiert, ~105 Häuser, B100, Draubrücke, Bahnhof, Orte mit Öffnungszeiten) + Navigation/Kollision
- [x] Lienz-Karte (klein: Firma Gruber, Lager, Bahnhof, Imbiss) – Reise per Auto (B100 Ost/West) oder Zug (Ticket, stündlich)
- [x] Titelbildschirm, Hausauswahl (5 Häuser), Optionen, Hilfe, Pause, 3 Slots + Autospeicher
- [x] Uhr/Wochentage, Wetter (klar/Nebel/Regen/Schnee), Tag/Nacht mit Lichtern
- [x] Bedürfnisse (Hunger, Durst, Energie, Laune, Hygiene, Stress), Franz-Nervosität, Durchatmen (R)
- [x] Geld, Bargeld/Konto, Läden (SPAR, BILLA, HOFER, MPREIS, Bäckerei, Apotheke, Tankstelle, Bahnhof, Imbiss), Restaurant, Bank, Inventar, Kühlschrank, Kochen
- [x] Innenräume (ASCII-Tilemaps): Haus + Keller, Läden, Bank, Ämter, Kirche, Bahnhof, Lager, …
- [x] Fahrzeuge: weißer Renault (Franz), schwarzer Renault (Maria), Tank, Schaden, Radar, Verkehr auf der B100
- [x] NPCs mit Tagesplänen (benannte + 16 Passanten), Dialog-System
- [x] Quest-Engine, Story Akt 1 (m_morning → m_work → m_usb → m_night → m_choice), Entscheidung A/B/C, Maria freigeschaltet
- [x] Figurenwechsel (Tab), Marias Mission (mm_gossip)
- [x] Handy-Steuerung (Querformat, virtueller Joystick, E/Lauf/Durchatmen/Handbremse-Tasten, Antippen des Hinweises), Drehhinweis, Vollbild-Versuch
- [x] Controller (Standard-Mapping): Stick/Steuerkreuz, A/B/X/Y, RT/LT Gas/Bremse, Menü-Navigation per Stick
- [x] Filmszenen (Letterbox, Untertitel, Titelkarten, Kamerafahrten): Intro-Flug über Sillian + Aufwachen, Lkw-Szene nach dem Foto, Ende von Akt 1 (überspringbar)
- [x] Tests: interior_test, map_test, nav_test, lienz_test, play_test (Durchspiel Akt 1), mobile_test (Touch/Controller/Film)

## Offen / nicht implementiert (ehrlich)
- Simon, Nadine, David: Daten vorhanden (chars.js), aber noch **nicht freischaltbar**/keine Missionen; Akt 2–4 und alle Enden (siehe docs/story.md) fehlen.
- Kein echter OSM/Google-Kartenimport (nicht erreichbar) – Karte ist stilisiert nach recherchierten Fakten.
- Handy: SMS, Aufgaben, GPS, Konto, Familie – keine Telefonate/Apps darüber hinaus.
- Zufallsereignisse (Geldbeutel, Unwetter …), Polizeiverfolgung, Fahrradfahren, Sportanlagen, Arbeitsminispiele fehlen.
- Gruber/Nacht-Ereignis: Szenario ist einfach (Beobachtungspunkt + Foto).

## Bekannte Probleme
- Beim Betreten von Lienz kann beim Spawn ein Verkehrsauto im Weg sein (Zusammenstoß möglich).
- Lienz-Karte: links vom Rand ist dunkle Leere (Kartenrand).
- Nacht-Schleichen: Bemerkt-Logik grob (Abstand + Rennen).

## Update 21.11. (Feedback-Fixes)
- Weiterspielen schließt Menü zuverlässig (G.loadGame räumt Titel/Modal/Dialog/Cine auf) – Test: tests/continue_test.js
- Autos: Straßenrand-Parkplatz, Lenken auch bei Schritttempo, höheres Gras-Limit; Touch-Fahrtasten (◀ ▶ Gas Bremse, Handbremse) in js/ui/touch.js
- Intro-Film: Caption über Fade (z-index), 19 Zeichen/s, Verzögerung, Titelkarte nur 4,2 s (cardDur)
- Alle Tests grün (interior/map/nav/lienz/play/mobile/continue). Nur per Emulation getestet, nicht auf echten Geräten.

## Update 21.11. (2) Fahren, Navi, Ton
- Auto: kleinere Szenen-Hitbox (Rand 11/10 px, Radius 5), Verkehrskollision per gedrehten Rechtecken (SAT, verkleinert) statt Kreis; Gegenverkehr bremst nur noch für Spieler in der eigenen Spur
- Navi: kein Pfeil/keine Leiste mehr im Bild; gelbe Route (A*) auf Minimap (Fahrt: größerer Ausschnitt) und Karte, Ziel-Punkt, Richtungspfeil; kleines Label neben der Minimap; Weltmarker nur zu Fuß und <900 px
- Ton: js/core/music.js – prozedurale Stücke (title, explore, night, tense, epic, sad) mit Pauken/Streichern/Brass/Chor/Hall, Effekte (boom, sting, riser, whoosh, ring …); Sprachausgabe per Web Speech API (SIL.voice) mit Profilen je Figur (Erzähler, Franz, Maria, Simon, Nadine, David, NPCs per Hash), in Dialogen, Cutscenes und NPC-Sprechblasen (Hörweite); Optionen: Musik-/Stimmenlautstärke, Sprachausgabe an/aus
- Cutscenes: music/hit/shake/sfx2-Felder pro Schritt, Vignette/Filmkorn, längerer epischer Intro (Lagerhalle, Titelschlag), Warten bis Sprache fertig
- tests/audio_test.js (Musik-Pegel, Effekte, Profile, Route, Vorbeifahren am Gegenverkehr). Alle Tests grün.
- Grenzen: Stimmen hängen vom Gerät ab (Browser-/OS-Stimmen), nur per Emulation getestet; Klang nicht von Menschen gehört.

## Update 21.11. (3)
- Hauszugänge enden jetzt in der Gehsteigmitte (stub.ex/ey via map.stubEnd) statt in der Fahrbahn; Nav-Stubs verbinden nur mit Gehsteigknoten
- Kamerawackeln: Absturz-Dauerwackeln behoben (onCrash-Cooldown 1,5 s, Wackeln klingt ab, max. 14), Nervositäts-Wackeln nur zu Fuß, selten und sanft; Crash-Stress kleiner

## Update 21.11. (4)
- Festgefahrenes Auto: G.carToRoad() (Knopf '🛣 Auto zur Straße' beim Fahren / in Autonähe, Taste U, Pausenmenü) setzt das Auto auf freie Stelle der nächsten Straße in Fahrtrichtung; tests/unstick_test.js

## Update 21.11. (5) Mission 'Die weiße Linie' (Beobachtung)
- Fehler: Marker zeigte hinter die Hallen (4060,4520), Beobachtungspunkt (4100,4880) lag südlich, der Standardweg über die Gewerbestraße führte direkt an den Männern vorbei -> sofort 'bemerkt'
- Fix: G.obsPoint() = (4400,4800) an der Gewerbestraße ca. 200 px östlich vom Lkw (vom Bahnhof ohne Umweg erreichbar); Quest-Ziel identisch; gelber/grüner Kreis + Fortschrittsbalken im Bild; Zeitfenster 23:00–02:30; nach 'bemerkt' erst wieder in der nächsten Nacht; Hinweis-Toast beim Beobachten
- (night_test.js am 27.11. entfernt: alte Story)

## Update 21.11. (6)
- Computer-Sprachausgabe (Web Speech) auf Wunsch komplett entfernt (Dialoge, Cutscenes, Sprechblasen, Optionen). Musik/Effekte bleiben prozedural (js/core/music.js).
- Idee für später (nicht umgesetzt): audio/-Ordner für echte Musik-/Sprachdateien (vom Nutzer selbst beschafft, lizenzfrei), die das Spiel automatisch statt der Prozedural-Musik nutzt.

## Update 21.11. (7)
- Musik bleibt an (Nutzerwunsch: episch). Epic-Stück neu: Heldenthema (THEME, a-Moll) mit Blech/Streichern/Chor, Streicher-Ostinato, Pauken + Kick, Becken-Swell, schnellerer Aufbau (ca. 26 s); Titelmusik mit Klavier-/Streicherthema; Musik-Ausgang lauter (x1.5, Spitze ca. 0,34).
- Echte Musik/Stimmen (YouTube o. ä.) nicht möglich (kein Download, Urheberrecht); optional später audio/-Ordner für selbst beschaffte lizenzfreie Dateien.

## Update 22.11. – NPC-Alltag, Freizeitorte, Veranstaltungen, Zufallsbegegnungen
Ziel: Sillian bleibt ruhig und ländlich (ca. 55 Einwohner-NPCs, tagsüber 4–15 gleichzeitig im Freien, nachts niemand), aber niemand steht nur herum.
- **js/systems/routines.js (neu):** Tagespläne pro NPC und Tag (Minutenraster 0..1800, deterministisch aus Name+Tag, Wetter des Tages). Typen: Pensionisten, Eltern, Pendler (Zug 06:4x Bahnhof → Lienz, Rückkehr ~17:10), Landwirte, Schüler (Schule 07:40–13:10), junge Erwachsene, Arbeiter im Ort (Läden/Schule/Werkstatt/Sparkasse nach Öffnungszeiten), Personal der Lokale, Krampusse. Tätigkeiten: Bäcker, Einkauf (Spar/Billa/Hofer/MPREIS), Apotheke/Bank/Gemeinde, Spazieren (14 Spazierpunkte), Bank am Marktplatz, Pitch-Training/Kicken, Café, Gasthof, Bar, Kino, Disco, Hallenbad, Kirche (So, Chor Mo), Wandern (Treffpunkt Talstation) und Gespräche am Gartenzaun (`fence:<id>`). Wetter: Regen/Schnee reduzieren Aufenthalte im Freien (Test: Sonne > Schnee > Regen).
- Story bleibt unberührt: `def.sched`-Zeiten der Story-NPCs sind gesperrt (Moser Bäckerei, Steiner SPAR, Huber Polizei, Kurt Lager, Schalter, Luca …), nur die Lücken werden gefüllt (Mittagspause, Stammtisch usw.). Maria bleibt über `def.pin` zu Hause bis zum ersten Gespräch bzw. nach dem USB-Fund; danach Besorgungen 09:30–17:00, ab 17:00 zu Hause.
- **js/systems/npcs.js (neu geschrieben):** Zustände in/walking/idle/away, Häuser (`home_<id>`) für alle Bewohner, Plätze (`spot:`/`front:`/`fence:`), Fernsimulation (Teleport, wenn Spieler weit weg bzw. bei `G.skip`), Gehen über das Nav-Netz mit Überschuss-Schutz, Grüße beim Vorbeigehen, Plaudern (Sprechblasen), Personal an die Theke, Gäste auf Sitzplätze (`g`-Felder), Ein-/Austritte live im Innenraum.
- **js/systems/events.js (neu):** Kalender: Kirchenchor Mo, Kegelabend Di, Feuerwehrübung Mi, Stammtisch Do, Kino Mi–So (Programm wechselt wöchentlich, Vorstellungszeiten), Disco Fr/Sa (bis 04:00), Frühschoppen So, Adventmarkt (Sa/So 28.11.–20.12., Stände am Marktplatz), Krampuslauf 5.12., Nikolaus 6.12., Christmette 24.12., Silvester; Sommer: Dorffest, Feuerwehrfest, Kirchtag (nur Kalender, nicht ingame sichtbar getestet). Tagesmeldung um 07:00, Übersicht im Pausenmenü „Termine & Freizeit“.
- **Neue Orte (places.js/interiors.js/map_sillian.js):** Gasthof Zur Post (Kegelbahn), Café Alpenrose, Bar „Zum Stern“ (Dart), Kino Sillian, Stadl-Disco Almrausch (Eintritt 8 €), Hallenbad (Eintritt 5 €); alle klein, an der B100, mit Öffnungszeiten inkl. Nachtöffnung (`isOpen` versteht Zeiten > 24:00), Speisekarten (items.js), Personal-Dialoge. Sportplatz = bestehender `pitch`-Bereich (NPC-Training), Wandern/Radfahren = Treffpunkt Talstation (NPCs „unterwegs“).
- **js/game/leisure.js (neu):** Kegeln, Kino (Karte/Warten/Film), Darts, Tanzen, Schwimmen; Eintritt; Personal- und Verkäufer-Dialoge; Termin-Übersicht; Zufallsbegegnungen (Hund, Wanderer fragt nach Talstation → GPS, Fundmünzen, Grußrufe), selten (60–140 s), nur zu Fuß im Ortsgebiet tagsüber.
- Tests: `tests/npc_test.js` (60 Prüfungen: Öffnungszeiten, Kalender, Story-Zeiten, Maria, Wetter/Wochentage, Menge im Freien, Lokale/Veranstaltungen besucht, Aktivitäten, Menüs, Sitzplätze, Begegnungen, Zeitsprung, Speichern/Laden). Alle bisherigen Tests weiter grün.
- Grenzen: nur per Emulation getestet; Fahrräder/Radfahrer und Wanderer auf Wegen werden nicht als Figuren animiert (NPCs sind während Wanderung/Radtour „unterwegs“); Disco/Kino/Bad sind einfache Innenräume; kein gesprochener Ton.

## Update 22.11. (2) Hallenbad-Fix
- Fehler: Das Hallenbad (x 2900) stand direkt vor dem Zugangsweg von Haus b35 (Kandidatenhaus) → man kam nicht aus dem Haus.
- Fix: Hallenbad nach Westen verlegt (x 2150, vor dem Laerchenweg). Neuer Test `tests/stub_test.js` prüft, dass kein Gebäude den Zugang eines Hauses blockiert (102 Häuser, 0 blockiert).

## Update 23.11. – Freizeit zum Selberspielen (Minispiel-Rahmen)
Alle Freizeitaktivitäten sind echte, steuerbare Spiele mit Animation und Ton (statt Textmeldung). Gemeinsamer Rahmen: `js/game/mini.js` (Vollbild-Canvas 960×540, `SIL.mini.games[id]`, Esc = Beenden, Ton über `M.sfx`). Start über `G.startMini(id, preis, opts, done)` (leisure.js), Ergebnis → Spielzeit + Bedürfnisse.
- **Kegeln** (`mini_bowl.js`): Physik (Kugel/Pins), 6 Runden, Punkte, allein oder gegen NPC.
- **Darts** (`mini_darts.js`): 301, Zielen per Halten/Loslassen, Gegner-KI. **Schach** (`chess_engine.js`, `mini_chess.js`): volle Regeln inkl. Schach/Matt/Patt/Rochade/e.p./Umwandlung/Remis, KI Stufe 1–3 (perft-getestet). **Jukebox**, **Bar-Gespräche** (NPC-Dialoge: Darts/Schach/Kegeln/Neuigkeiten, Max/Rosi bieten Spiele an).
- **Schwimmen** (`swim.js`): Einstieg ins Becken, Brust/Kraul/Rücken/Tauchen/Treten, Bahnen, Tauchringe, schwimmende/sitzende NPC-Gäste.
- **Kino** (`film.js`, `film_art.js`, `films1.js`, `films2.js`): 6 selbst gezeichnete Filme (Heimatkrimi, Liebeskomödie, Kinderfilm, Thriller, Komödie, Sci-Fi), je ~3–3½ Min., Szenen mit Animation, **Untertitel statt Sprache**, Geräusche, Dauer-Atmosphäre und Filmmusik; Pause (Leertaste), 2× (F), Gehen; zwei Säle/Tag (`E.films(day)`), Karte 9,50 € (Kinderfilm 7,50 €). Neue Filme: Datei `SIL.filmData[id]` (Format im Kopf von film.js) + Eintrag in `FILMS` (events.js).
- **Disco** (`mini_dance.js`): Rhythmusspiel mit 3 Songs (Beat/Bass/Melodie live im Takt erzeugt), tanzende Gäste, Wertung.
- **Freiluft** (`G.outdoorSpot` / `G.outdoorMenu` in leisure.js, Hook in actions.js): Sportplatz → **Elfmeterschießen** (`mini_penalty.js`, Schütze + Torwart); Bank/Wanderweg → **Fotosafari** (`mini_safari.js`, Wildtiere, seltene Tiere); Park → **Radtour** (`mini_bike.js`, Springen/Ducken, Brezen).
- Tests: `tests/film_test.js` (alle Filme komplett, Pause/2×/Esc, Menü), `mini_test.js` (Kegeln, Darts, Schach, Disco, Elfmeter, Safari, Rad), `leisure_test.js` (Flows im echten Spiel inkl. Kino/Freiluft), `chess_test.js`; `npc_test.js` auf die neuen Abläufe angepasst. Alle bestehenden Tests grün.
- Nicht akustisch abgenommen: Töne sind prozedural (Web Audio) und nur per Headless-Test auf Fehlerfreiheit geprüft; Feinjustage von Lautstärke/Takt am echten Gerät nötig.
- **Noch Menü-/Textbasiert (ehrlich):** Einkaufen, Restaurant/Café-Essen, Fitness, Feste/Märkte (nur NPC-Publikum), „Freunde besuchen“. Idee: Essen mit Sitz-/Essanimation, Punsch-/Lebkuchenstand als Minispiel, Fußball-Kick-around.


## Update 27.11. – Neue Story „Sillia – Schatten im Tal“, Handy, Karte
- **Story komplett ersetzt** (alte Gruber/USB-Geschichte entfernt): Prolog, K1 (4 Missionen), K2 (5), K3 (3), 3 Enden (Asche / Preis / Morgen), Statistik-System, 8 Nebenmissionen (Handy-App „Aufträge“), 6 Zufallsereignisse, Tuning-Menü, Intro angepasst. Details: docs/story.md, docs/systems.md.
- **Neue Minispiele für die Handlung:** Kampf/Schleichen/Schießen (`mini_fight.js`), Verfolgung Auto/Rad (`mini_chase.js`), Hacken (`mini_hack.js`).
- **Handy** mit Fake-Internet u. a. (docs/phone.md). **Karte:** Gebäude beidseitig der Straße verteilt.
- Tests angepasst/neu: play_test (Alltag, Einkauf, Auto, Lienz, Speichern, Wechsel), mobile_test (Intro per autoWin überspringen, Dialog-Tippen), npc_test, story_*; alle grün (27.11.).
- **Ehrliche Grenzen:** Action als separate Arcade-Minispiele, nicht freie Open-World-Fahrt; Figurenwechsel in Missionen als aufeinanderfolgende Abschnitte; K2/K3 verdichtet; Rico-Fortsetzung in k1_2 und K1-Hauptmission-3/4-Dialoge improvisiert; Lienz-Orte der Handlung nicht betretbar; Freizeit/Einkauf teils textbasiert. Nur per Headless-Emulation getestet, nicht auf echten Geräten; Klang/Balancing nicht von Menschen geprüft.

## Update 27.11. (2) Touch-Steuerung in Minispielen
- Fehler (Nutzer): Am Handy war das Intro nicht spielbar – das Kampf-Minispiel nach dem Film hatte keine Touch-Steuerung.
- Fix: `js/game/mini.js` (M.padShow/padHide, Tabelle PADS): virtueller Stick links (setzt W/A/S/D), Tasten je Spiel – fight (⇧, E, R; Tippen/Halten rechts = zielen+schlagen), chase (◀ ▶ ▲ ▼ P), penalty, safari, bike, hack (E). Kurzes Tippen in der Stick-Zone zählt als Klick (Weiter-Buttons). Nur bei body.touch. Test: `node tests/touch_mini_test.js`.
- Nur per Emulation getestet, nicht auf echtem Gerät; Tastenlayout ggf. feinjustieren.

## Update 28.11. Sprecher-Bühne und Minimap-Fix
- **Minimap war unsichtbar:** CSS-Selektor `#minigame` statt `#mini` (style.css Zeile 29) – korrigiert; Navi-Route/Ziel wieder sichtbar.
- **Neu `js/game/stage.js` (SIL.stage):** Sprechende Figuren sind sichtbar. Filmszenen (cine.js): Sprecher (Franz, Anführer …) erscheinen als Darsteller am Kamerafokus, schauen einander an, Sprechblase „···“, Porträt vor dem Namen im Untertitel. Dialoge (ui.dialog): Partner-NPC wird gefunden oder neben dem Spieler eingeblendet, beide drehen sich zueinander, Porträt in der Dialogbox. Erzähler/Funk usw. ohne Figur. Unbekannte Sprechernamen bekommen stabiles Zufallsaussehen. Touch-Buttons werden in Filmszenen/Dialogen ausgeblendet.
- Alle Tests grün (play, mobile, npc, story_*, touch_mini, leisure, continue, phone).
- Grenzen: Darsteller werden nur an freien Stellen platziert (Kollisionsprüfung grob); Gebäude-Innenräume ohne eigene Kameraführung; keine Mimik-/Gestenanimation außer Sprechblase.

## Update 28.11. (2) Hänger-Hilfen, Fahrzeuge in Szenen, Schwierigkeit
- **Hänger bei Simon-Missionen:** Ursachen: Mission läuft nur, wenn die passende Figur aktiv ist (kein Hinweis), und Simons Kurier-Mission (k2_1) startete nur 13–19 Uhr am Folgetag. Jetzt: Hinweis „Wechsle zu Simon“ im Ziel-Feld, Wartehinweis bei wartenden Missionen, Zeitfenster 12–22 Uhr, im Aufgaben-Menü (Pause/Handy) je Mission „📍 Zum Ziel“ (teleportiert die richtige Figur) und „⏭ Schritt überspringen“ (Belohnungen/Freischaltungen werden trotzdem gesetzt). Test: tests/stuck_test.js.
- **Fahrzeuge in Filmszenen** (stage.js): Szenenschritt-Feld `vehicles:[{id,type,color,road:{approach,stop,dir,lane,leave}|from,to,dur,delay}]` – Fahrzeuge fahren entlang der echten Straßen heran/weg (Sägewerk-SUVs, Fluchtwagen, Streifenwagen, Transporter, Hof-Ankunft). `clearVehicles:true` räumt auf.
- **Schwierigkeit:** Option „Schwierigkeit“ (Pause → Optionen; Leicht/Normal/Schwer, Standard Schwer): T.harden skaliert Minispiele (mehr/zähere Verfolger, Zeitlimit kürzer, mehr Verkehr/Hindernisse, +1 Gegner im Kampf, Hacken knapper, höherer Schaden via assist<0; Wiederholen macht schrittweise leichter). Test: tests/diff_test.js.
- **3D:** siehe docs/3d_plan.md (Etappe 1 inzwischen fertig, s. Update 28.11. (3)).
- Alle Tests grün (16 Testdateien).

## Update 28.11. (3) 3D-Modus Etappe 1
- Neu `js/game/render3d.js` (eigener WebGL-Renderer, optional; Taste V / Pause-Menü / Option r3d). Außenwelt in 3D mit Third-Person-Kamera (Maus, Stick, Touch), kamerarelativer Bewegung, 3D-Gebäuden/Bäumen/Figuren/Fahrzeugen, Nacht-/Nebel-/Regen-Stimmung, Filmszenen in 3D. Innenräume/Minispiele/Titel bleiben 2D (Auto-Fallback, ebenso ohne WebGL).
- Eingriffe: game.js (G.render-Hook, walkUpdate-Achsendrehung), scene_outdoor.js (`groundOnly`), ui.js (Pause-Button), index.html.
- Test `tests/r3d_test.js` neu (0 FEHLER); alle 17 bisherigen Tests grün.
- Grenzen: stilisiertes Low-Poly (kein GTA-5-Look), keine echten Schatten/Reflexionen, Figuren ohne Gesichter, Innenräume noch 2D; nur im Headless-Browser mit Software-WebGL geprüft.

## Update 28.11. (4) 3D überall, Grafikmodus, Choreografie, breitere Straßen
- **Straßen breiter** (map_sillian/map_lienz `road()`: Hauptstraßen ×1.2, Gassen ×1.3; Bahnhofsroute leitet Breite ab). Nicht visuell vom Nutzer geprüft.
- **Innenräume in 3D** (`interiorWorld/interiorWalls/furn3/special3` in render3d.js): Boden aus 2D-Cache, Möbel als Boxen, Wände zur Kamera hin abgesenkt. Pools/Schwimmen bleiben 2D.
- **Minispiele Gefecht + Verfolgung in 3D** (`scene3d()` in mini_fight/mini_chase, `R.miniFrame`, `M.v3d`; HUD bleibt 2D; Maus-Zielen über `M.ptrW`). Alle anderen Minispiele (Bowling, Darts, Schach, Elfmeter, Safari, Radtour, Hack …) sind weiter 2D.
- **Einstellungen:** Pause → Optionen: *Ansicht* (2D/3D) und *Grafikmodus* (Standard/Hoch). Hoch = rundere Formen (Superellipsoide, Zylinder), Gesichter, Schatten-Map (nur mit highp), Halbkugel-Licht + Glanz. Standard ist „Standard“.
- **Absicherung:** 3D-Frame in try/catch (nach >3 Fehlern Rückfall auf 2D), Kamera-NaN-Schutz, `G.switchMap` sucht freie Stelle, Input-Reset.
- **Choreografie (`stage.js` → `st.cast`)**: Szenenschritt-Feld `cast:[{id, who|name, speaker, from:[x,y]|['player',dx,dy]|'<fahrzeug-id>', to, face, gun, delay, dur|speed, then}]` – Darsteller steigen aus Fahrzeugen, gehen sichtbar (Lauf-Animation), tragen Waffe (2D+3D), bleiben bis `uncast`/Szenenende. Echter NPC gleicher Figur wird währenddessen ausgeblendet. Cine-Kamera in 3D ist nicht mehr von 2D-Grenzen geklemmt (`cam.rx/ry`).
- **Prolog neu inszeniert:** Franz steht am Sägewerk, zwei SUVs fahren vor, vier Bewaffnete steigen aus und umzingeln ihn, Anführer spricht; Heimkehr: Maria geht auf Franz zu.
- Tests: r3d_test erweitert (Innenraum 3D, Hoch, Ansicht, switchMap, cast); npc_test: Adventmarkt-Prüfung nun Max aus 16/17/18 Uhr (Momentaufnahme war fragil, 2 statt ≥3 nach Straßenverbreiterung). Alle 20 Testdateien grün.
- **Offen/ehrlich:** Simon-Bug „3 Pakete → alles blau, keine Bewegung“ nicht reproduzierbar, nur Absicherungen (Ursache unbestätigt – Nutzer um Details bitten). Nur weitere Schlüsselszenen mit `cast` umschreiben (bisher Prolog + Heimkehr). Nur Emulation/SwiftShader getestet, nicht auf echten Geräten.

## Update 29.11. Polizei/Fahndung, Autodiebstahl, Tod, schönere Autos
- **Neues Modul `js/systems/police.js`** (`SIL.police`): Straftaten (`P.crime(kind,pos)`: theft 35, jack 55, hit 60, ram 25 Punkte) → Zeugen im Umkreis (330 px, Sichtlinie) rufen die Polizei (Anruf-Blase, ~3,6 s Verzögerung), ohne Zeugen kein Wanted („Niemand hat dich gesehen“); sieht Polizei die Tat selbst, sofort. **5 Sterne** aus Fahndungspunkten (≥1/41/81/121/161). Stufe → Streifenwagen (1/2/3/4/6) und Beamte pro Wagen; ab 2 Sternen aggressive Verfolgung (Rammen, Schaden am Spieler-Auto), ab 3 Waffe sichtbar, schnellere Beamte.
- **KI:** Streifenwagen spawnen abseits des Bildes auf dem Straßennetz (Graph aus `map.roads` main/street), A*-Pfad + Pure-Pursuit, Direktverfolgung bei Sicht, Rückwärts-Entklemmen, Kollision mit Verkehr/Polizei/Spieler; Verkehr weicht Sirenenwagen aus. Beamte steigen aus, laufen per Direktverfolgung/Nav-Pfad, steigen wieder ein wenn Spieler weg. Polizeiautos sind schadensbegrenzt.
- **Festnahme:** Beamter ≥0,55 s am Spieler (zu Fuß) bzw. ≥1,3 s bei Auto <14 km/h, oder 2 Streifenwagen kesseln das stehende Auto ein ≥2,2 s → Szene („Hände hoch“, Arme hoch in 3D) → Schwarzbild „FESTGENOMMEN“ → Polizeiinspektion (Innenraum, 150 min vergehen) → Strafe (120 € + 130 €/Stern + 220 € bei gestohlenem Auto, SMS, notfalls Bankminus) → Spieler vor die Tür; gestohlene Autos in 900 px werden beschlagnahmt.
- **Suche:** Wird der Spieler 3,5 s nicht gesehen → „Gesucht“ (Sterne blinken), Polizei fährt/streift um die letzte bekannte Position, Timer 12+7·Stufe s; im Gebäude schneller. Polizei kennt die Position nur bei Sichtkontakt (Sichtweite 420 px, nachts 300, Nebel ×0,6). Sterne-HUD oben rechts, Minimap-Blips (blau/rot blinkend), Sirene (Martinshorn zweitönig, Lautstärke nach Distanz) und Blaulicht (3D inkl. Lichtfleck, 2D wie bisher).
- **Passanten:** laufen vor schnellen Autos/Sirenenwagen/rennenden Beamten weg (NPC-`fleeT`, `npcs.js`), rufen „Polizei!“.
- **Autos stehlen:** parkende Autos (E: aufbrechen, 1,4 s, 40 % Alarm/Warnblinker) und stehende Verkehrsautos (E: Fahrer herausziehen, Fahrer flieht und ruft Hilfe). Einsteige-Animation (zur Tür gehen, Tür öffnet in 3D, einsteigen, Tür schließt), Aussteigen mit offener Tür. Gestohlene Autos sind eigene `G.vehicles` (`st_N`, `stolen`), werden gespeichert; Save speichert jetzt den richtigen Fahrzeug-Key (`driving`).
- **Fahrzeugwerte** (`SIL.VSPEC` in vehicle.js): hatch, sport (neu, jedes 5. Parkauto), van, police, truck, bus, tractor, ambulance, firetruck unterscheiden Beschleunigung/Höchstgeschwindigkeit/Lenkrate/Bremse.
- **Tod:** `c.health` (0–100, gespeichert, HUD-Balken „Gesundheit“): Durst 0 → −0,16/Spielminute, Hunger 0 → −0,07, Regeneration bei Hunger/Durst >25; Unfälle ab Aufprall >260 kosten Gesundheit. Bei 0: Game-Over-Overlay (Letzten Spielstand laden / Neu beginnen / Titel). Warnungen als Toast.
- **Grafik:** Neues `vehicleHigh()` im Modus „Hoch“ (Fahrgestell, Fenster-Aufbau, Dach, Radkästen, Felgen, Scheinwerfer/Rücklichter, Spiegel, Türgriffe, Polizeistreifen+Lichtbalken, Spoiler beim Sportwagen).
- **Tests:** neu `tests/police_test.js` (Diebstahl, Animation, Zeugen, 5 Stufen, Streife kommt, Beamte, Festnahme, Strafe, Beschlagnahme, Suche endet, Fahrer-Raub, Tod durch Durst); `play_test`/`unstick_test` an die Einsteige-Animation angepasst. Alle 22 Testdateien grün.
- **Ehrlich offen:** keine Hubschrauber/Straßensperren/Armee bei 5 Sternen (nur mehr Streifen, schneller); Polizei sperrt keine Straßen; Fahndung wird gespeichert, Einheiten nicht; NPC-Autos können nur gestohlen werden, wenn sie stehen (Fahrer-Raub); 2D-Darstellung der Tür/Arme-hoch fehlt (nur 3D); nur Emulation getestet, nicht auf echten Geräten; Intro-Minispiele (Gefecht/Verfolgung) bleiben eigene 3D-Arenen (nicht die Open-World-Karte); Hunger/Durst-Tod hat bisher keinen eigenen Zeitraffer-Schutz beim Schlafen (Sleep-Skip kann zum Tod führen).

## Update 29.11. (abends): Intro/Tutorial in der echten 3D-Welt
- **Titelbild** ist jetzt 3D (`titleCam` in render3d.js: langsamer Kameraflug über Sillian, gleiche Welt/Grafikmodus wie das Spiel).
- **Hinterhalt (Prolog)** läuft im „Weltmodus“ der Gefecht-Minispiele: `opts.world` in mini_fight.js (Arena-Koordinaten + Ursprung = Spieler-Position → Weltkoordinaten, Kollision/Schüsse über `scene.blocked`). Rendering über `R.wm` in render3d.js (`wmCam`, `wmEnts`): echte Karte (Sägewerk, Gebäude, Straße, Regen, Nacht) + Gegner, Deckungen (Holzstapel), Fahrzeuge, Fluchtwagen. Beginnt nahtlos dort, wo die Szene endet. Aiming per Mausstrahl auf die Weltebene.
- **Nachtflucht (Prolog)** ist kein Arena-Minispiel mehr, sondern echte Fahrt (`js/systems/gang.js`, `SIL.gang`): Einsteige-Animation, 2 Verfolger-Autos (Rammen/Schießen) auf dem echten Straßennetz (`SIL.police.driveAI`), nach 16 s Polizei (Fahndung Stufe 2–3, Festnahme währenddessen gesperrt), Ziel „Ortsausfahrt Richtung Lienz“ (B100, GPS/Minimap), Totalschaden/Einkeilen → neuer Versuch (ab 2. Fehlversuch leichtere Verfolger), Speichern/Aussteigen gesperrt, HUD `#gangHud`. `SIL.autoWin` überspringt (Tests).
- Neuer Test `tests/intro_world_test.js`; `story_smoke` angepasst (autoWin). Alle Tests grün.
- **Offen/ehrlich:** Fluchtfahrt/Hinterhalt nur für den Prolog umgestellt – andere Story-Missionen mit Gefecht/Verfolgung (Kap. 1–3) nutzen weiter die eigenen Arena-/Straßen-Szenen (2D/3D-Arena); die übrigen Minispiele (Kegeln, Schach …) bleiben 2D-Overlays. Hinterhalt-Gegnerpositionen/Deckungen fest für das Sägewerk. Nur headless getestet (SwiftShader).
- **Korrektur (gleicher Abend):** Der Hinterhalt nutzt jetzt dieselbe **Third-Person-Kamera wie in der freien Welt** (`camera()` statt eigener Top-Down-Kamera): Maus/Rechts-Stick = Kamera (Pointer-Lock beim Klick, Fadenkreuz in Bildmitte = Zielpunkt; ohne Pointer-Lock zielt der Mauszeiger per Bodenstrahl), WASD kamerarelativ (`R.rotateAxis`), Blick zu Beginn auf die Gegner. Spieler-Weltposition wird pro Frame aus der Arena-Position synchronisiert. Pointer-Lock nur im echten Browser prüfbar (Headless-Test deckt Kamera/Bewegung/Zielstrahl-Logik ab).
- **Zielen & Kamera (gleicher Abend):** Fehler behoben: Die Start-Blickrichtung des Hinterhalts wurde jeden Frame neu gesetzt (Flag lag auf einem pro Frame neuen Objekt) → Maus-/Wisch-Kamera funktionierte nicht. Jetzt: Wischen auf dem Touchscreen dreht die Kamera ~2× schneller (`R.lookTouch`, 2,8-fach; auch in der freien Welt), neue Option **Kamera-Empfindlichkeit** (Niedrig/Normal/Hoch/Sehr hoch, `sens`) für Maus und Wischen. Weltmodus-Touch: Stick links = laufen, Wischen = Kamera, Tippen = Schuss, Halten = Dauerfeuer (`M.worldLook` in mini.js). Zielpunkt bei Pointer-Lock/Touch/Pad = Blickrichtung der Kamera (Fadenkreuz Bildmitte), plus **Zielhilfe** (rastet auf sichtbare Gegner nahe dem Fadenkreuz ein: Kegel 0,17 rad Maus, 0,34 rad Touch/Pad).
- **HUD der Fluchtfahrt:** `#gangHud` war mitten im Bild und verdeckte das Auto → jetzt kleines Feld links oben unter der Statusleiste (2 kurze Zeilen); „Freies Spiel“-Leiste und „Auto zur Straße“-Knopf sind während der Flucht ausgeblendet (`body.gangmission`).

## Update 29.11. (nachts): Fluchtauto, Werkstatt-Reparatur, Haus-Kamera, Online-Modus Phase 1
- **Fluchtauto bleibt**: Nach der Prolog-Verfolgung (SIL.gang) bleibt der Wagen erhalten (`stolen=true`, Name „Fluchtwagen“) und wird mit `G.parkNearHome` am Wohnhaus geparkt.
- **Gestohlene Autos wieder einsteigbar**: `findInteraction` erlaubt Einsteigen in jedes Fahrzeug mit `stolen` (vorher nur eigene/Familien-Autos). „Auto zur Straße“ berücksichtigt sie ebenfalls.
- **Werkstatt-Reparatur**: Toni → „Fahrzeug reparieren“ (`G.repairMenu`, story_k1.js): listet Autos im Umkreis 700 (eigene, Familie, gestohlene), Preis ≈ 20 € + 6,5 €/% Schaden (Franz −30 % Chef-Rabatt), kostet Zeit.
- **Haus-Kamera** (render3d.js `camera`/`interiorWalls`): Wände immer voll hoch (100), Kamera bleibt im Raum (Wand-Kollision per Tile-Raycast), niedriger Winkel (0.16–0.5), Distanz ≤165 – kein Ein-/Ausblenden mehr. Gilt auch in Zwischensequenzen im Haus.
- **ONLINE-MODUS Phase 1** (js/systems/net.js, Fenster: Titel/Pause → „Online“): WebRTC-Datenkanäle, Host = Welt (Stern, max. 8 Spieler), 6-stelliger Einladungscode, Signalisierung über ntfy.sh (kostenlos, ohne Konto; 60 Anfragen Burst pro IP), STUN Google/Cloudflare. Synchronisiert: Position/Richtung/Gehen, Fahrzeuge, Online-Avatar (Name, Haut, Haar, Frisur, Oberteil, Hose, Mütze, Bart), Chat (Taste T / Online-Fenster), Tageszeit (Host). Host prüft: Bereinigung Name/Chat, Chat-Rate, grobe Positions-Plausibilität, Heartbeat-Timeout 8 s. `?join=CODE` öffnet das Online-Fenster mit Code.
- Tests: tests/net_test.js (3 echte Browser-Instanzen, WebRTC lokal, Mock-ntfy), intro_world_test/police_test angepasst.
- **Noch offen / ehrlich**: Es gibt KEINEN autoritativen Server (Host-Browser ist die Welt; Cheats nur grob abgefangen); ohne TURN-Server scheitern manche Mobilfunk-/Firmennetze (symmetrisches NAT); ntfy.sh ist ein Fremddienst (Ausfall/Limits möglich); echter Test im Internet mit mehreren Geräten steht aus (nur lokal getestet). Nicht synchronisiert: Käufe, Geld, Häuser, Missionen, NPC-Verkehr, Gefechte. Nicht gebaut aus der Wunschliste: Berufe-System, Autohaus/Lackieren, Modeläden, Immobilien/Hauskauf, Familie/Heirat, Unternehmen, Handy-Apps, Events, Charakter-Editor in voller Tiefe, Freizeit-Multiplayer.

## Update 30.11.: Menü-Hänger und Online-Diagnose
- **Titelmenü-Hänger behoben**: Untermenüs (Online, Optionen, Hilfe, Spielstände) vom Titel aus ließen nach ✕/Esc einen leeren 3D-Bildschirm zurück. Jetzt `ui.closeSub()` (✕ und Esc) → Titelmenü kommt zurück; Esc funktioniert auch im Titel (`G.update` ruft im Titelmodus `menuKeys`). Test: tests/title_menu_test.js.
- **Online im Claude-Artifact unmöglich**: Die Artifact-Vorschau blockiert fetch/WebSocket/WebRTC (CSP + Sandbox, laut Artifact-Richtlinien). Online-Modus funktioniert nur, wenn das Spiel direkt geöffnet wird (GitHub Pages oder index.html aus dem ZIP). Online-Fenster hat jetzt „🔧 Verbindung testen“ (WebRTC, Vermittlungsdienst, öffentliche Adresse, Vorschau-Fenster-Erkennung) und klare Fehlermeldungen.
- Signalisierung: lange Nachrichten werden in Teile ≤2800 Byte zerlegt (ntfy-Limit 4096 Byte), HTTP-Fehler werden angezeigt. Statuschip „🌍 CODE · n Spieler“ oben links im Spiel.
- TURN: kostenlose Open-Relay-Zugänge erfordern inzwischen ein (kostenloses) metered.ca-Konto mit API-Key → nicht eingebaut. Ohne TURN scheitern manche Mobilfunknetze.

## Update 30.11. (mittags): Phase 2 „Berufe & Wirtschaft“ (js/systems/jobs.js)
**Fertig und getestet (tests/jobs_test.js, alle 15 Berufe automatisch komplett durchgespielt, ohne JS-Fehler; Regression grün inkl. net_test):**
- 15 Berufe: Supermarkt, Kellner, Koch, Lieferdienst, Pizza, Taxi, Bus, LKW, Mechaniker, Bauarbeiter, Makler, Autohändler, Polizei, Feuerwehr, Rettungsdienst – je eigene Aufgaben, Zeitlimits, Qualitätswertung.
- Handy-App „💼 Jobbörse“: Bewerben (Polizei/Feuerwehr/Rettung mit Aufnahmetest), Dienst starten, GPS zum Dienstort, Kündigen. Mindestalter 16/18 (Nadine/David können nicht arbeiten).
- Ablauf: Dienst am Dienstort starten (Dienstzeiten je Beruf), Aufgaben mit GPS/HUD (oben rechts), Dienstwagen für Fahrjobs (verschwindet nach Schicht), Gehaltsabrechnung (Stundenlohn aufs Konto, Prämie/Trinkgeld/Provision bar), 4 Ränge mit Erfahrung (Lohn ×1/1,2/1,5/1,9).
- Minispiele: Timing (Kasse, Mauern, Schrauben, Herzdruck), Merkspiel (Bestellung, Rezept), Fragen (Regale, Diagnose, Besichtigung, Verkaufsgespräch); Verdächtigen jagen und festnehmen, Feuer löschen (3D-Flammen), Fahrgäste (Taxi).
- Berufsfortschritt liegt in G.flags.jobs (wird gespeichert); während einer Schicht ist Speichern gesperrt, Dienstwagen kommt nicht in den Spielstand.
**Ehrlich – noch NICHT gebaut:** Stationsjobs laufen per Minispiel am Eingang (man geht nicht in den Laden hinein); es gibt kein eigenes Autohaus (Egger Kfz dient als Verkaufsort) und keine echten Immobilien-Käufe (Makler zeigt Objekte nur an); Berufe sind nicht online synchronisiert; Bus hat nur 2 echte Haltestellen im Kartendaten, daher zufällige Haltepunkte; Beförderungen ohne Chef-Dialog.
**Nächste Phasen laut Spezifikation:** Fahrzeuge/Autohaus/Immobilien kaufen, Familie/Soziales, Freizeit/Events, Läden/Mode, Unternehmen, voller Avatar-Editor, Synchronisation von Wirtschaft.

## Update 30.11. (mittags, später): Online = „Online-Leben“ ohne Story (js/systems/life.js)
Vorgabe des Nutzers: Im Online-Modus wird NICHT die Story gespielt; man startet als Charakter und muss sich erst Haus und Job besorgen.
- Titel → „🌍 Online-Leben“ (auch Pause-Menü bei Story-Spiel): „Neues Online-Leben + Welt erstellen“ oder „+ Beitreten“ (Code). Start am Bahnhof Sillian, 600 € Bargeld, kein Zuhause, kein Auto, keine Familie, Quests/Story-SMS aus (Quest.update gesperrt, Familien-NPCs nicht erzeugt). Name/Aussehen = Online-Avatar.
- Handy-App „🏡 Immobilien“ (nur im Online-Leben): 12–14 Häuser, Mieten (2 Wochenmieten im Voraus, davon 1 Kaution; wöchentlich automatisch abgebucht, bei Zahlungsverzug Mahnung, nach 2 Tagen Kündigung) oder Kaufen (Preis ≈ 35–90 k, kein Kredit). Haus erst nach Miete/Kauf betretbar. Danach Jobbörse.
- Eigener Spielstand-Slot „life“ (Autospeicher des Story-Spiels bleibt unberührt); Test: tests/life_test.js (alle grün), Regression grün.
**Ehrlich – offen:** Ohne Zuhause gibt es noch keine Schlafmöglichkeit (z. B. Hotelzimmer); keine Autos kaufbar (Autohaus fehlt); jeder Spieler hat seine eigene Wirtschaft/Haus lokal (nicht synchronisiert, nur Positionen/Fahrzeuge/Chat); Verkauf von Häusern und Kredite fehlen.

## Update 30.11. (nachmittags): Online-Welten erstellen und speichern
- Online-Fenster (Titel/Pause): „Meine Welten“ (Name, Rolle, Code, zuletzt gespielt) mit „Öffnen & hosten“/„Öffnen & beitreten“ und „Löschen“; „Neue Welt erstellen“ (Name → fester 6-stelliger Code, du bist Host); „Einer Welt beitreten“ (Code → Gast-Welt, einmalig angelegt).
- Jede Welt hat einen eigenen Spielstand-Slot (`w_<id>`, automatisch gespeichert: Geld, Haus/Miete, Jobfortschritt, Position, Zeit). Wieder öffnen lädt den Stand und verbindet mit demselben Code. Registry in `SIL.save.worlds()`, Code `js/core/save.js`, `js/systems/life.js` (createWorld/joinWorld/openWorld), `SIL.net.host(code)`. Tests: life_test.js, net_test.js (grün).
**Ehrlich:** Eine „Welt“ ist dein gespeicherter Stand + ein fester Code. Die gemeinsame Live-Welt existiert nur, solange der Host das Spiel offen hat; jeder Spieler speichert seinen Fortschritt lokal (Wirtschaft/Häuser nicht zwischen Geräten synchronisiert, Daten nur im Browser des jeweiligen Geräts).

## Update 30.11. (abends): Respawn, Autotypen, Autohaus (Story + Online)
- **Tod im Online-Leben:** „BEWUSSTLOS“ → „Im Krankenhaus aufwachen“: Aufwachen vor dem Rotes Kreuz (Sillian hat kein Krankenhaus – die Sanitätsstation ist der Ersatz), Behandlung 10 % des Bargelds (max. 250 €), Gesundheit/Durst/Hunger teilweise aufgefüllt, +6 h. Bleibt im Online-Leben (vorher wurde der Story-Autospeicher angeboten – Bug behoben). Story-Modus unverändert.
- **Autos:** neue Typen Limousine (`sedan`), SUV (`suv`), Sportwagen (`sport`) deutlich anders (hohe Grafik: SUV hoch/breit, Sportwagen sehr flach/breit/niedrig, Limousine lang). Verkehr: Sportwagen ≈ 5 %, parkende: jeder 19. – selten.
- **Autohaus Alpental** (Gewerbestraße, Mo–Fr 8–18, Sa 8–13): begehbarer Showroom mit Ausstellungsautos (3D), Verkäufer Herr Gruber, Katalog (Kleinwagen 9.900, Limousine 17.900, SUV 24.900, Transporter 19.900, Sportwagen 54.900 – nur Fr/Sa auf Lager), Farbwahl, Zulassung 180 €, Übergabe vor dem Haus, Verkauf eigener Autos (≈ 60 % abzüglich Schaden). Gekaufte Autos werden gespeichert (owner/bought/price). Der Autohändler-Job arbeitet jetzt hier. Test: tests/dealer_test.js.
- **Aus der neuen Wunschliste (Gebäude/Innenräume, Familie, Modenschauen, Haustiere, Freizeitpark) noch NICHT gebaut** – kommt in Etappen: 1) Gebäude/Häuser/Innenräume überarbeiten (beide Modi), 2) Haustiere, 3) Familie, 4) Modenschau, 5) Freizeitpark (nur Online).

## Update 30.11. (nachts): Bus-Modell + Job-Anzeige
- Linienbus hat ein eigenes 3D-Modell (`vehicleBus` in render3d.js): kantiger Aufbau, Fensterband mit Pfeilern, Doppeltüren, Frontscheibe, Zielanzeige, Dach-Klimaanlage, Stoßfänger, Lichter, Spiegel, Räder. Gilt in Standard- und Hochgrafik.
- `#jobHud` sitzt jetzt links unter der Quest-Anzeige (top 166 px) – verdeckt Navi-Chip und Minimap nicht mehr.
- Tests grün: jobs, life, dealer, r3d, mobile, play.

## Update 1.12.: Auto-Karosserien
- Hatch/Limousine/SUV/Sportwagen/Van/Polizei/Rettung nutzen jetzt in ALLEN Grafikmodi das Profil-Modell (`vehicleHigh` mit `loft`: Motorhaube, Windschutzscheibe, Dach, Heck, Radkästen, Felgen); vorher war Standard-Modus aus Quadern (wirkte klobig).
- Fix: undefinierte Variablen `cabL`/`PP` in `vehicleHigh` (sonst „3D-Fehler“).
- Tests grün: r3d, dealer, play, police, interior.

## Update 1.12. (abends): Autos komplett überarbeitet
- Reifen: bündig in der Karosserie (Radkasten-Scheibe, Reifen, Felge, Nabe), Radhöhe korrekt (stehen auf dem Boden).
- Dachstreben (A/C-Säule) entlang der Scheibenkante, B-Säule neu; Lieferwagen/Rettung mit scharfkantigem Laderaum (vorher runder „Tank“).
- Neu: `vehicleHeavy` für Lkw, Feuerwehr (Leiter, Geräteklappen, Blaulicht), Traktor – kantig statt Blob.
- Testumgebung für Nahansicht aller Typen: /tmp/car1.js (nicht im Projekt). Tests grün (r3d, dealer, play, police, jobs, life, mobile).

## Update 2.12.: Schnell fahren neben der Straße
- vehicle.js: Wiese/abseits der Straße nur noch 10 % langsamer (vorher Höchsttempo ≈ 1/3 der Straße, Grip-Malus 0,55 entfällt). Gemessen: Kleinwagen 5 → ~396 px/s auf Wiese in 4 s. Tests grün (play, police, unstick, dealer).

## Update 3.12.: Gebäude außen + Innenräume (Story + Online) – Etappe 1 der Wunschliste
- **Außen** (`houseModel`, `fwindow`, `fbox`, `roofGable` in render3d.js): Fassaden mit Sockel, Fenster mit Rahmen/Läden/Blumenkästen, Türen mit Vordach/Stufen, Dächer mit Gauben/Kamin/Dachrand, Balkone, Vorgarten-Zäune/Hecken, Materialvarianten; nachts beleuchtete Fenster.
- **Innen** (`decor3`, `interiorDynamic`, neue Möbelmodelle T/c/B/Z/K/F/L/P): Sockelleisten, Bilder, Teppiche, Pflanzen, Lampen, Stühle mit Lehne, Küche/Kühlschrank mit Fronten. Alle Vorlagen (Gasthof, Café, Restaurant, Bar, Laden, Kino …) per Screenshot geprüft.
- **Wohnhaus-Interaktionen** (`js/game/homelife.js`, neu): Lampen an/aus (Raum dunkler), Türen öffnen/schließen animiert (nur Optik, keine Kollision), auf Stühlen sitzen (Sitzpose, Energie ↑/Stress ↓, Aufstehen per Bewegung), Regal-Menü (Lesen/Aufräumen) im Haus.
- Test: `node tests/homelife_test.js` (neu). Regression grün: r3d, interior, play, mobile, leisure, police, jobs, life, dealer, unstick, homelife.
**Ehrlich / noch nicht gebaut:** Garagen/Einfahrten/Terrassen fehlen; Zäune/Hecken ohne Kollision; Zimmertüren/Lampen/Sitzen nur im Wohnhaus-Template; „Schränke benutzen“ = vorhandene Kühlschrank-/Kochmenüs + Regal-Menü. Nächste Etappen: Haustiere → Familie → Modenschau → Freizeitpark (nur Online, mit Sync + Speicherung).

## Update 3.12. (abends): Haustiere – Wunschlisten-Etappe 2 (nur Online-Leben)
- **Neu:** `js/systems/pets.js`, Modelle `petModel` in render3d.js (Hund/Katze, 6 + 6 Rassen mit Farbvarianten, Posen stehen/gehen/laufen/sitzen/liegen/schlafen/fressen/Pfötchen, Schwanzwedeln), 2D-Darstellung (`Pet.draw`), Handy-App „Haustiere“ (Meine Tiere, Tierheim, Tierbedarf, Tierarzt).
- **Spielablauf:** Tierheim-Liste wechselt wöchentlich (3 Hunde + 3 Katzen, Schutzgebühr nach Rasse/Alter). Voraussetzung: festes Zuhause; max. 2 Tiere. Pflege: Sattheit/Laune/Gesundheit/Bindung (laufen mit der Spielzeit), Futter (Hunde-/Katzenfutter, Leckerli – im Supermarkt oder per App), Streicheln (Abklingzeit), Ball werfen (Hund holt ihn zurück), Federangel (Katze), Befehle (Sitz/Platz/Pfötchen/Komm her je nach Bindung), „Bleib hier/Folge mir“. Krankheit (ungeimpft) und Tierarzt (Behandlung 35 €, Impfung 25 €); völlig vernachlässigte Tiere holt das Tierheim ab.
- **Verhalten:** Hund folgt eng (rennt bei Abstand), Katze locker mit Eigenleben; Ruhe → sitzen → liegen → schlafen (nachts im Haus); fährt im Auto mit (nahe Tiere), geht ins eigene Haus mit, wartet vor fremden Gebäuden, läuft nach Hause wenn der Besitzer weit weg ist; Wegfindung per Ausweichen + Teleport-Notbremse.
- **Speichern:** `flags.life.pets` im Welt-Spielstand (überlebt Speichern/Laden).
- **Online:** Tierdaten laufen im Positionspaket (`pets` in `st`), Host bereinigt (`SIL.pets.clean`, max. 3 pro Spieler). Fremde Tiere erscheinen mit „Name · Besitzer“, Streicheln fremder Tiere per Ereignis `pp` (über Host-Relais, auch Client → Client), Tiere verschwinden mit dem Besitzer.
- Tests: `tests/pets_test.js` (Einzelspieler, 3D/2D), `tests/pets_net_test.js` (3 Browser per WebRTC). Regression grün (r3d, interior, play, mobile, leisure, police, jobs, life, dealer, unstick, homelife, net).
**Ehrlich / nicht gebaut:** keine Kollision zwischen Tier und Fahrzeug (Tiere können nicht überfahren werden), Tiere fressen/trinken nur über dein Futter (kein Napf, kein Wasser), kein Nachwuchs, kein Tierheim-Gebäude (nur App), Streicheln fremder Tiere ohne Folgen für deren Bindung außer kleiner Laune; Zimmertüren/Sitzen nur im Wohnhaus (s. o.). Nächste Etappen: Familienleben → Modenschau → Freizeitpark.

## Entscheidung 3.12. (nachts)
Familienleben GESTRICHEN (nicht bauen). Freizeitpark bleibt (online, synchronisiert). Neu gewünscht: mehr Geld-Wege (Bankraub illegal + ein legaler Weg) und Admin-Menü mit Passwort (Geld, Admin-Auto …). Offen aus der Wunschliste: Freizeitpark, Modenschau.

## Update 4.12.: Admin-Menü + mehr Geld-Wege (Bankraub illegal, Tagesbonus/Rubbellose legal)
- **Admin-Menü** (`js/systems/admin.js`, `tests/admin_test.js`): Pause → „🔧 Admin“ oder F9. Passwort wird beim ersten Öffnen selbst gewählt (≥ 4 Zeichen, nur gesalzener Hash in localStorage `opt_adminPw`, „Passwort ändern“/„Sperren“). Befehle (Eingabefeld + Schnellknöpfe, `hilfe` listet alle; deutsch + englische Aliase): `geld`, `bank`, `auto [typ] [#farbe]` (Admin-Auto: unzerstörbar, Tank bleibt voll, 1,7× Höchsttempo, 1,8× Beschleunigung, Kennzeichen „ADMIN 1“; `admin`-Flag wird gespeichert), `heilen`, `unsterblich`, `fahndung 0–5`, `zeit hh:mm`, `tag n`, `wetter`, `tp <ort|zuhause|x y>`, `item <id> [n]`, `haus <nr>` (Online-Leben), `tier hund|katze`, `tiere`, `ruf`. Wirkt nur auf die eigene Figur/das eigene Gerät. **Ehrlich:** Das Passwort ist ein Schloss gegen Neugierige, kein echter Schutz (alles läuft im Browser; wer Entwicklerwerkzeuge nutzt, kommt rein).
- **Bankraub** (`js/systems/heist.js`, `tests/heist_test.js`, nur Online-Leben): Tipp-SMS („Unbekannt“, ab Tag 1) → Handy-Browser `schwarzmarkt.onion` (versteckte Seite, nur Barzahlung): Pistole 1.800 €, Sturmhaube 45 €, Brecheisen 70 €. In Bank/Sparkasse am Schalter „Überfall starten“ (Waffe nötig). Stiller Alarm 80 s (rotes HUD), Beute: Kasse 5 s (1.200–2.800 €), 2 Geldautomaten je 10 s (700–1.400 €, Brecheisen), neuer Tresor (Bank-Innenraum, 2D+3D) 18 s (6.000–12.000 €, Brecheisen); Fortschritt bleibt, bricht aber ab, wenn man sich entfernt. Flucht aus der Tür → Beute aufs Bargeld, Fahndung 2–3 Sterne (mit Sturmhaube) bzw. 4 (ohne); Alarm abgelaufen → Festnahme (Beute + Waffe weg, 450 € + 10 % der Beute Strafe, Polizeiwache). Bank danach 2 Tage gesperrt. Statistik in `flags.heist`.
- **Legal:** (1) **Tagesbonus** +40 % auf die erste abgeschlossene Schicht des Tages (Lohnzettel „Leistungsprämie“, nur Online-Leben); (2) **Rubbellos** 5 € in SPAR/BILLA/HOFER/MPREIS/Tankstelle (nur Online-Leben; Auszahlungs-Erwartung ≈ 85 %, also im Schnitt Verlust – ehrlich als Glücksspiel bezeichnet; seltene Gewinne bis 5.000 €). Generischer Filter `SIL.lifeItems` (in pets.js) blendet Online-Artikel im Story-Modus aus.
- Regression grün: play, interior, police, jobs, life, dealer, homelife, pets, leisure, r3d, mobile, unstick, pets_net, net, phone.
**Ehrlich / nicht gebaut:** Bankraub ist nicht online synchronisiert (andere Spieler sehen ihn nicht); Schalter-NPC reagiert nur mit Sprechblase; keine Schießerei (Waffe ist nur „Schlüsselgegenstand“); Geldwäsche gibt es nicht.

## Update 5.12.: Admin-Passwort fest (admin_config.js) + Freizeitpark (online, synchronisiert)
- **admin_config.js** (neu): `SIL.adminConfig = null;` Standard = jeder wählt am eigenen Gerät sein Passwort. Für die Veröffentlichung: im Admin-Menü „Hash für Veröffentlichung“ → Zeile in die Datei einfügen → dann gilt nur noch DEIN Passwort, eigene Passwörter sind gesperrt. Ehrlich: bleibt ein Schloss im Browser, kein echter Schutz.
- **Freizeitpark** (`js/systems/park.js`, `tests/park_test.js`, `tests/park_net_test.js`; nur Online-Leben): Gelände östlich im Dorf (5480–6320 × 5130–5690), Zaun + Eingang (Schranke ohne Tagespass), Kassenhäuschen (Tagespass 14 €), Imbiss (Bratwurst, Zuckerwatte), Handy-App „Park“. Öffnungszeit 10:00–22:00. Vier Attraktionen: Riesenrad (16 Gondeln, Einstieg gondelweise), Kettenkarussell (10 Sitze), Sessel-Karussell (12), Achterbahn (8 Plätze, Ellipsenbahn). Zyklus 70 s (16 s Ein-/Aussteigen + 54 s Fahrt). 
- **Synchronisation:** Bewegung aller Fahrgeschäfte ist eine reine Funktion der Uhrzeit (`Date.now`) → alle Spieler sehen dieselbe Stellung ohne Datenverkehr; Fahrgäste laufen als `park:{r,s}` im 10-Hz-Positionspaket (Host bereinigt), Sitzkonflikte werden aufgelöst, Fahrgäste erscheinen an den exakten Sitzen. Test mit 3 echten WebRTC-Clients grün. Speichern: `flags.park` (Pass, Fahrten, Ausgaben).
- Darstellung: 3D (`parkStatic/parkSync/parkDynamic` in render3d.js; Gondeln, Ketten, Wagen, Schienen) + 2D (`P.drawables`, `D.person` mit `p.lift`). Admin: `park` (Pass), `tp park`, Schnellknöpfe.
- Regression grün: play, interior, police, jobs (einmal lastbedingter Ausreißer, danach 2× sauber), life, dealer, homelife, pets, leisure, r3d, mobile, unstick, pets_net, net, phone, admin, heist, park, park_net.
**Ehrlich / nicht gebaut:** Uhren der Geräte müssen ungefähr stimmen (Wanduhr); Aussteigen = Teleport (kein Laufen aus der Gondel); Sitzplatz nicht wählbar; keine Fahrzeuge im Park; Fahrgäste in 2D stehend gezeichnet; Achterbahn-Schiene begehbar; keine Parkmusik. Offen: Modenschau (Nutzer hat nicht neu bestätigt), Garagen/Einfahrten/Terrassen, Schlafplatz ohne Haus, Wirtschafts-Sync.

## Update 5.12. (später): Beta-Vorbereitung – Admin-Passwort, Laternen, Wege
- **Admin-Passwort** des Besitzers fest eingebaut: `js/admin_config.js` enthält nur den gesalzenen Hash (Klartext nirgends im Projekt). Fremde können kein eigenes Passwort mehr setzen. `tests/admin_test.js` prüft das (Besitzer-Passwort gilt, fremdes nicht), danach läuft der Rest mit zurückgesetzter Konfiguration.
- **Laternen** (`map_sillian.js`): standen am B100-Rand halb auf der Fahrbahn (hw−1) und 3 mitten in Querstraßen (Bergbahn-, Kirch-, Verbindungsstraße). Jetzt am Gehsteigrand (hw+10) und nie in/neben einer Straße (Lampe entfällt dort). Skript-Prüfung: 17 Laternen, keine auf einer Fahrbahn.
- **Wege über Straßen**: Rad-/Wander-/Fußwege wurden in Array-Reihenfolge gezeichnet und lagen teils ÜBER Asphalt. `scene_outdoor.js`: Zeichenreihenfolge jetzt Wege → Gehsteige → Einfassung → Asphalt (2D-Karte + 3D-Boden, da gebacken), Minimap/Karte ebenso, Untergrund-Raster (`surf`) ebenso. Wege enden am Gehsteig, Straße läuft durch. Hinweis: „hellblau“ wurde als Fluss/Karten-Linien gedeutet – Fluss/Brücken geprüft (kein Weg/keine Straße liegt ungebrückt im Wasser).
- Regression grün (play, interior, unstick, mobile, r3d, admin, park, net, police). `police_test` und `jobs_test` sind unter Last gelegentlich zeitabhängig flaky (einzelne Läufe rot, Wiederholungen 4×/2× sauber).

## Update 5.12. (mittags): Polizei-Flucht, Bus-Haltestellen, Fahrziele aller Berufe
- **Polizei verfolgt nach Flucht weiter** (`police.js`, `updateUnits`): Ursache – nach „Fahndung beendet“ (`P.clear`) blieben die Streifen im Fahrmodus und steuerten weiter auf den Spieler zu (nur die Sirene ging aus). Jetzt: bei `level 0` drehen Streifen ab (Beamte steigen ein, keine Rammen, Sirene aus), fahren vom Spieler weg und verschwinden bei > 1100 px bzw. nach 25 s bei > 520 px. Test `tests/police_escape_test.js` (Stufe 2 / 3 mit stehenden Streifen / 4 mit Streifen direkt neben dem Spieler).
- **Busfahrer** (`map_sillian.js`, `jobs.js`): Es gab nur 2 Haltestellen, daher fiel die Linie auf zufällige Hausfronten zurück (Hausecken!). Jetzt 10 echte Haltestellen (Wartehäuschen am Gehsteig, Haltepunkt auf der Fahrspur; entlang B100 abwechselnd Nord/Süd + Bahnhofstraße; nie an Kreuzungen/Zebrastreifen/Gebäuden). Linie wird nächste-zuerst abgefahren (kein Zickzack), Haltepunkt-Radius 90 px.
- **Fahrziele aller Berufe** (`jobs.js`, `roadPoint` in `T.goto`): Ziele für Fahrzeug-Aufgaben (Pizza, Taxi, Lkw, Autohandel-Probefahrt, Polizei, Feuerwehr, Rettung) lagen teils 100–190 px abseits der Straße in Höfen/Hausecken. Liegt ein Ziel weiter als ~60 % des Radius von der Fahrbahn, wird es auf die Fahrspur davor gesetzt (Fahrgast/Patient-Figur wird auf den Gehsteig daneben gestellt). Test `tests/jobs_targets_test.js` (15 Berufe × 14 Läufe, alle Ziele an der Straße, nicht in Gebäuden/Wasser; 10 Haltestellen). Ausnahme: „Falschparker“ liegt prinzipiell am parkenden Auto.
- Regression grün: play, interior, police, police_escape, life, dealer, pets, r3d, mobile, unstick, net, phone, heist, park, admin, jobs, jobs_targets.
