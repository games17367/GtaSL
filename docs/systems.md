# Systeme
Uhr/Wetter/Bedürfnisse `js/systems/sim.js` · NPCs/Tagespläne `js/systems/npcs.js` · Quests `js/systems/quest.js` · Fahrzeuge/Verkehr `js/entities/vehicle.js` · Spielkern `js/game/game.js` · Aktionen `js/game/actions.js` · UI `js/ui/ui.js` · Daten `js/data/*`.
Speicherstand: localStorage, Präfix `sillian_die_weisse_linie_v1_`.


## NPC-Alltag & Freizeit (22.11.)
- Pläne: SIL.Routines.dayPlans(G, tag) → Map(id → Plan.t[0..1799]); Ziele: 'home_<id>', '<ortId>', 'spot:<name>', 'front:<ort>', 'fence:<id>', 'away'. Gesperrte Blöcke (Arbeit/Story) werden nicht überschrieben.
- Veranstaltungen: SIL.events.forDay(tag) (Felder id, name, place|spot, from, to, who, stay, hint).
- Öffnungszeiten: places.js hours; Zeiten > '24:00' laufen in den Folgetag (SIL.isOpen berücksichtigt den Vortag).
- Freizeit-Aktionen: G.leisureMenu(kind) für Sonderfelder 'bowl','screen','darts','dance','pool'; Eintritt über place.fee (G.entryFee).

## Minispiele / Freizeit
`SIL.mini` (js/game/mini.js): `M.games[id] = opts => { title, music, init, update(dt,M), draw(ctx,M), quit?, state? }`; `M.open(id, opts)` (opts.done(result)), `M.end(result)`, `M.button/text/panel/bar`, `M.sfx(name)`. Start im Spiel immer über `G.startMini(id, preis, opts, done)`. Spiele: bowl, darts, chess, dance, penalty, safari, bike, film. Filmdaten: `SIL.filmData`, Zeichenbibliothek `SIL.filmArt`.


## Story-Werkzeuge (Schatten im Tal)
- `js/game/story_tools.js` (`SIL.T`): `T.dlg` (Dialogfolge mit Auswahl), `T.scene` (Filmszene mit Untertiteln), `T.card`, `T.mini(type,opts,done)`, `T.play(beats)` (say/dlg/card/fn/skip/pay/set/unlock/fight/chase/hack), `T.mission({id,title,who,auto,forceSwitch,moveTo,anyChar,cond,steps,onDone})`, `T.stat/get`, `G.moveCharTo`.
- Daten: `story_k1/k2/k3.js` (Missionen), `story_side.js` (8 Nebenaufträge, 6 Zufallsereignisse, Tuning), `story.js` (NPCs/Dialoge).
- Quest-Engine (quest.js): Schritte `{at,when,done,run}`; `at` = interior|home|place+r|x,y; `auto`, `cond`, `forceSwitch`, `anyChar`.
- Minispiele: `mini_fight.js` (Nahkampf/Schleichen/Schießen), `mini_chase.js` (Auto/Fahrrad, Spawns, Checkpoints, Zeitlimit), `mini_hack.js` (Tiles/Mash).
- Test-Hooks: `SIL.autoWin`, `SIL.recordMini`, `SIL.story.fast`.
- Tests: story_smoke, story_cfg_test, story_quest_test, story_full_test (alle 12 Hauptmissionen + Ende), fight/chase/hack_test.

## 3D-Modus (render3d.js)
`SIL.r3d`: `frame()` wird am Anfang von `G.render` aufgerufen und übernimmt das Zeichnen (true), wenn Außenwelt + Spielmodus + 3D an. `rotateAxis(ax)` dreht die Bewegungseingabe zur Kamera. Spiellogik bleibt 2D (x, y → 3D x, z). Details: docs/3d_plan.md.
