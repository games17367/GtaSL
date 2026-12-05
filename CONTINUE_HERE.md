# CONTINUE_HERE

## PROJEKT
Sillian: Die weiße Linie – 2D-Top-Down-Lebenssimulation + Krimi in Sillian (Osttirol), statische Website (GitHub Pages).

## ZIEL
~20 h Story in 4 Akten mit 5 Familienfiguren. Aktuell: komplette Story „Schatten im Tal“ (Prolog, K1–K3, 3 Enden) spielbar.

## TECHNOLOGIE
Canvas 2D, keine Bibliotheken, klassische <script>-Tags (Reihenfolge in index.html!), Namespace `window.SIL`, Daten in .js, localStorage-Saves.

## LETZTER ERFOLGREICHER SCHRITT
`node tests/play_test.js` besteht komplett: Haus → Maria → Bäckerei/SPAR → Kühlschrank → Renault → B100 nach Lienz → Gruber/Schicht → Lager/USB → Heimfahrt → Küchentisch → Nachtbeobachtung/Foto → Entscheidung A → Polizei → Akt 1 Ende (Maria frei) → Speichern/Laden → Figurenwechsel. Keine Konsolenfehler.

Neu: Touch (js/ui/touch.js), Controller (js/core/gamepad.js), Filmszenen (js/game/cine.js, Schritt-Format im Kopfkommentar). `node tests/mobile_test.js` prüft alles per Handy-Emulation. Testmodus ohne Intro: `?dev=play&house=h1&nocine=1`.
Artifact-Build: alle JS/CSS in index.html inlinen (siehe Python-Snippet in der Sitzung) – eine einzelne HTML-Datei.

## AKTUELLER STAND
Siehe DEVELOPMENT_STATUS.md (Checkliste und offene Punkte).

## LETZTE GEÄNDERTE DATEIEN
js/data/{items,interiors,story}.js, js/maps/map_lienz.js, js/world/scene_indoor.js, js/entities/vehicle.js, js/systems/{sim,npcs,quest}.js, js/ui/ui.js, js/game/{game,actions}.js, index.html, css/style.css, tests/*

## 3D
Optionaler 3D-Modus (js/game/render3d.js, Taste V): Außen, Innenräume, Gefecht/Verfolgung in 3D; Einstellungen Ansicht + Grafikmodus (Hoch). Szenen-Choreografie via `cast` in stage.js (Prolog + Heimkehr umgesetzt, weitere Szenen offen). Test: node tests/r3d_test.js. Siehe DEVELOPMENT_STATUS.md Update 28.11. (4).

## NÄCHSTER SCHRITT
1. Akt 2 umsetzen: Simon (Fahrrad/Technik), Nadine (Beobachtung), David (Kinderperspektive, nur sicher) freischalten – Flags `act2_simon/act2_nadine/act2_david` in chars.js; Quests in js/data/story.js ergänzen.
2. Akt 3/4 + Enden (perfekt, Neustart, Vertrauensbruch, versteckte).
3. Zufallsereignisse, Fahrrad, Sportanlagen, Polizei-Verfolgung, mehr NPC-Dialoge.
4. docs/ ausbauen, Balancing (Bedürfnisse, Preise).

## WICHTIG
- Neue JS-Dateien in index.html eintragen. Kein Neuanfang – bestehende Systeme erweitern.
- Quests: `SIL.story.quests` (steps mit `done(G)`-Prädikat und `target`). Dialoge: `SIL.story.dialogs`. NPCs: `SIL.story.npcs` (Tagesplan `sched`).
- Karte ist stilisiert (kein OSM/Google).

## TESTS
`node tests/interior_test.js`, `map_test.js`, `nav_test.js`, `lienz_test.js`, `play_test.js` (Playwright + /usr/bin/google-chrome). Debug: `index.html?dev=play&house=h1`.

## Stand 21.11.
Feedback-Fixes (Weiterspielen, Autos, Intro-Text) erledigt und getestet. Nächster Schritt: Akt 2 (Maria) – siehe docs/story.md. Touch-Fahrsteuerung ggf. auf echtem Gerät feinjustieren.

## Stand 21.11. (2)
Fahrverhalten/Navi/Musik/Stimmen umgesetzt (siehe DEVELOPMENT_STATUS). Nächster Schritt: Feedback des Nutzers zu Klang/Stimmen/Fahren abwarten, dann Akt 2 (Maria).

## Stand 22.11. (NPC-Alltag)
Umgesetzt und getestet: Tagespläne (js/systems/routines.js), neue NPC-Bewegung (npcs.js), Veranstaltungskalender (events.js), Freizeit/Begegnungen (js/game/leisure.js), neue Orte (Gasthof, Café, Bar, Kino, Disco, Hallenbad). `node tests/npc_test.js` prüfen. Script-Reihenfolge: routines.js, events.js vor npcs.js; leisure.js nach actions.js.
Nächste Schritte: Akt 2 (Maria) – Maria ist als NPC nur bis zur Freischaltung aktiv (def.pin); Radfahrer/Wanderer als sichtbare Figuren auf Wegen (optional); weitere Dialog-Vielfalt für Einheimische.

## Stand 23.11. (Freizeit-Spiele)
Kegeln, Darts, Schach, Jukebox, Schwimmen, Kino (6 Filme), Disco-Rhythmusspiel, Elfmeter, Fotosafari, Radtour sind spielbar (siehe DEVELOPMENT_STATUS.md, Abschnitt 23.11.). Neue Dateien in index.html: film_art.js, films1.js, films2.js, film.js, mini*.js, swim.js, chess_engine.js.
Nächste Schritte: (1) Restaurant/Café/Einkaufen/Feste spielbar machen (Essanimation, Punsch-Stand-Minispiel), (2) Tests: `node tests/film_test.js shots` erzeugt Screenshots nach /tmp, (3) danach Akt 2 laut obiger Liste.
Tests komplett: interior, map, nav, lienz, stub, chess (Node) + play, mobile, continue, audio, unstick, night, npc, mini, leisure, film (Playwright).


## Stand 27.11. (NEUE STORY)
Story „Sillia – Schatten im Tal“ ersetzt die alte komplett (siehe docs/story.md, DEVELOPMENT_STATUS.md 27.11.). Die älteren Abschnitte oben zu Akt 1/Gruber/USB/„Nächster Schritt Akt 2“ sind ÜBERHOLT.
Alle Tests grün: play, mobile, npc, story_smoke/cfg/quest/full, fight/chase/hack, mini, leisure, film, chess, phone, continue, audio, map, nav, lienz, interior, stub, unstick.
Nächste Schritte: (1) Nutzer-Feedback + fehlende Story-Details (Rico-Dialog k1_2, K1 Mission 3/4 Dialoge) einarbeiten, (2) K2/K3 ausbauen, (3) Balancing (Preise, Minispiel-Schwierigkeit), (4) Lienz-Orte betretbar machen.
Stand 27.11. (2): Minispiele haben Touch-Steuerung (mini.js PADS), Test tests/touch_mini_test.js.
Stand 28.11.: stage.js (Sprecher sichtbar), Minimap-CSS-Fix.
Stand 28.11. (2): Hänger-Hilfen (Q.teleport/skipStep), Cine-Fahrzeuge, Schwierigkeit (T.harden). 3D-Plan in docs/3d_plan.md – Etappe 1 noch offen.


**29.11.:** Polizei-/Fahndungssystem (js/systems/police.js), Autodiebstahl (G.stealCar, Einsteige-Animation in actions.js), Tod durch Hunger/Durst (G.die, c.health), Fahrzeugwerte (SIL.VSPEC), vehicleHigh() in render3d.js. Test: node tests/police_test.js. Details: DEVELOPMENT_STATUS.md „Update 29.11.“. Nächste Ideen: Straßensperren/Hubschrauber bei 4–5 Sternen, 2D-Türanimation, weitere Szenen mit `cast`, Hunger-Schutz beim Schlafen.

**29.11. abends:** Titelbild 3D; Prolog-Hinterhalt im Weltmodus (`opts.world` in mini_fight.js + `R.wm` in render3d.js); Prolog-Nachtflucht als echte Open-World-Fahrt (`js/systems/gang.js`). Nächste Schritte: weitere Gefecht-/Verfolgungs-Missionen auf `world`/`SIL.gang` umstellen (Kap. 1–3), Straßensperren/Hubschrauber. Test: `node tests/intro_world_test.js`.

## Update 29.11. (nachts): Fluchtauto, Werkstatt-Reparatur, Haus-Kamera, Online-Modus Phase 1
- **Fluchtauto bleibt**: Nach der Prolog-Verfolgung (SIL.gang) bleibt der Wagen erhalten (`stolen=true`, Name „Fluchtwagen“) und wird mit `G.parkNearHome` am Wohnhaus geparkt.
- **Gestohlene Autos wieder einsteigbar**: `findInteraction` erlaubt Einsteigen in jedes Fahrzeug mit `stolen` (vorher nur eigene/Familien-Autos). „Auto zur Straße“ berücksichtigt sie ebenfalls.
- **Werkstatt-Reparatur**: Toni → „Fahrzeug reparieren“ (`G.repairMenu`, story_k1.js): listet Autos im Umkreis 700 (eigene, Familie, gestohlene), Preis ≈ 20 € + 6,5 €/% Schaden (Franz −30 % Chef-Rabatt), kostet Zeit.
- **Haus-Kamera** (render3d.js `camera`/`interiorWalls`): Wände immer voll hoch (100), Kamera bleibt im Raum (Wand-Kollision per Tile-Raycast), niedriger Winkel (0.16–0.5), Distanz ≤165 – kein Ein-/Ausblenden mehr. Gilt auch in Zwischensequenzen im Haus.
- **ONLINE-MODUS Phase 1** (js/systems/net.js, Fenster: Titel/Pause → „Online“): WebRTC-Datenkanäle, Host = Welt (Stern, max. 8 Spieler), 6-stelliger Einladungscode, Signalisierung über ntfy.sh (kostenlos, ohne Konto; 60 Anfragen Burst pro IP), STUN Google/Cloudflare. Synchronisiert: Position/Richtung/Gehen, Fahrzeuge, Online-Avatar (Name, Haut, Haar, Frisur, Oberteil, Hose, Mütze, Bart), Chat (Taste T / Online-Fenster), Tageszeit (Host). Host prüft: Bereinigung Name/Chat, Chat-Rate, grobe Positions-Plausibilität, Heartbeat-Timeout 8 s. `?join=CODE` öffnet das Online-Fenster mit Code.
- Tests: tests/net_test.js (3 echte Browser-Instanzen, WebRTC lokal, Mock-ntfy), intro_world_test/police_test angepasst.
- **Noch offen / ehrlich**: Es gibt KEINEN autoritativen Server (Host-Browser ist die Welt; Cheats nur grob abgefangen); ohne TURN-Server scheitern manche Mobilfunk-/Firmennetze (symmetrisches NAT); ntfy.sh ist ein Fremddienst (Ausfall/Limits möglich); echter Test im Internet mit mehreren Geräten steht aus (nur lokal getestet). Nicht synchronisiert: Käufe, Geld, Häuser, Missionen, NPC-Verkehr, Gefechte. Nicht gebaut aus der Wunschliste: Berufe-System, Autohaus/Lackieren, Modeläden, Immobilien/Hauskauf, Familie/Heirat, Unternehmen, Handy-Apps, Events, Charakter-Editor in voller Tiefe, Freizeit-Multiplayer.

## Update 30.11.: siehe DEVELOPMENT_STATUS.md („Menü-Hänger und Online-Diagnose“). Online nur testen, wenn das Spiel direkt (nicht als Artifact) geöffnet ist.

## Stand 30.11. mittags: Berufe fertig (Phase 2)
- Neu: js/systems/jobs.js (SIL.jobs), Test tests/jobs_test.js (`node tests/jobs_test.js [beruf1,beruf2]`), Handy-App „Jobbörse“ (id jobs2). Hooks: actions.js (findInteraction/`case 'job'`), game.js (update, collect, autoSave/saveGame/snapshot), render3d.js (Entities + Feuer-Boxen).
- Weiter mit: Autohaus + Immobilienkauf (Makler/Autohändler dort anbinden), dann Familie/Soziales. Offene Lücken stehen in DEVELOPMENT_STATUS.md.

## Stand 30.11. spät: Online = Online-Leben (ohne Story)
- Neu: js/systems/life.js (SIL.life: start/rent/buy/leave/update, Immobilien-App), Slot „life“, Test tests/life_test.js. Story-Spiele bleiben unverändert.
- Nächstes: Hotel/Schlafplatz für Obdachlose, Autohaus (Auto kaufen), Immobilien-Verkauf, Wirtschaft synchronisieren.

## Stand 30.11. nachmittags: Online-Welten (benannt, gespeichert)
- `SIL.save.addWorld/worlds/delWorld/touchWorld`, Slot `w_<id>`, `G.lifeSlot()`, `SIL.life.createWorld/joinWorld/openWorld`, Welten-Liste in `SIL.net.panel`. Nächstes: Schlafplatz/Hotel, Autohaus, Wirtschafts-Sync.

## Stand 30.11. abends
- Neu: js/systems/dealer.js (SIL.dealer), Place `autohaus` (places.js, interiors.js Template `autohaus`, map_sillian.js), Respawn `SIL.life.respawn`, Autotypen sedan/suv/sport. Test tests/dealer_test.js.
- Offen laut Wunschliste (attachment „Erweiterung meines 3D-Life-Simulator-Spiels“): Etappe 1 Gebäude/Innenräume (beide Modi), dann Haustiere, Familie, Modenschau, Freizeitpark (nur Online). Interaktionen in Häusern (Türen, Sitzen, Licht, Schränke) prüfen/ergänzen.

(30.11. nachts) Bus neu modelliert, Job-HUD nach links verschoben. Nächster Schritt: Wunschliste – Reihenfolge Gebäude/Innenräume → Haustiere → Familie → Modenschau → Freizeitpark (Nutzer hat Reihenfolge noch nicht bestätigt).

## STAND 3.12.
Gebäude außen/innen überarbeitet (render3d.js houseModel/decor3, js/game/homelife.js, tests/homelife_test.js). Nächste Wunschlisten-Etappe: Haustiere (online, synchronisiert + gespeichert), dann Familie, Modenschau, Freizeitpark. Details: DEVELOPMENT_STATUS.md Update 3.12.

## STAND 3.12. abends
Haustiere fertig (js/systems/pets.js, petModel in render3d.js, tests/pets_test.js + pets_net_test.js). Nächste Wunschlisten-Etappe: Familienleben (online, synchronisiert + gespeichert), dann Modenschau, Freizeitpark. Details: DEVELOPMENT_STATUS.md Update 3.12. (abends).

## ENTSCHEIDUNG 3.12.
Familienleben gestrichen. Offen: Admin-Menü (Passwort), Geld-Wege (Bankraub + legal), Freizeitpark (online sync), Modenschau.

(4.12.) Admin-Menü (F9/Pause, js/systems/admin.js) + Geld-Wege fertig (js/systems/heist.js: Bankraub, Schwarzmarkt, Rubbellose, Tagesbonus; tests admin_test + heist_test grün, Regression grün). NÄCHSTER SCHRITT: Freizeitpark (online synchronisiert, Task #57), danach Modenschau. Details in DEVELOPMENT_STATUS.md (Update 4.12.).

(5.12.) Freizeitpark fertig (js/systems/park.js, tests park_test + park_net_test grün) + admin_config.js (fester Admin-Hash). Regression grün. NÄCHSTER SCHRITT: Modenschau (nur nach Rückfrage/Bestätigung des Nutzers), sonst Garagen/Terrassen, Schlafplatz ohne Haus, Wirtschafts-Sync. Details: DEVELOPMENT_STATUS.md (Update 5.12.).

(5.12. später) Beta-Vorbereitung: Admin-Hash fest eingebaut (admin_config.js), Laternen/Wege-Reihenfolge korrigiert. Stand = Beta-Release-Kandidat. Offen: Modenschau (nicht bestätigt), Garagen/Terrassen, Schlafplatz ohne Haus, Wirtschafts-Sync. police_test/jobs_test bei Last gelegentlich flaky.

(5.12. mittags) Fixes: Polizei bricht nach Flucht ab (police.js), 10 Bus-Haltestellen (map_sillian.js), Fahrziele auf die Straße (jobs.js roadPoint). Tests police_escape_test + jobs_targets_test neu. Stand = Beta-Kandidat.
