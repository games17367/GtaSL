/* NPCs: Bewegung durch den Ort nach Tagesplan (js/systems/routines.js).
   Zustände: 'in' (drinnen/unsichtbar) · 'walking' (auf dem Weg) · 'idle' (steht/plaudert im Freien) · 'away' (außerhalb).
   Weit entfernte Wege werden nicht animiert, sondern sofort "gesprungen" (Fernsimulation). */
(function () {
  'use strict';
  const SIL = window.SIL, U = SIL.util;
  const N = SIL.NPCs = { recs: [], idx: {}, spots: {}, homes: {}, strollN: 0 };
  const hash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
  const PLAZA = { x: 5050, y: 3492 };

  /* ---------- Orte, Häuser, Plätze ---------- */
  N.index = function (G) {
    N.idx = {};
    for (const id of ['sillian', 'lienz']) { const sc = G.scenes[id]; if (!sc) continue; for (const b of sc.map.buildings) if (b.place) N.idx[b.place] = { map: id, b }; }
    if (G.home) { const sc = G.scenes.sillian, b = sc.map.buildings.find(x => x.id === G.home.bid); if (b) N.idx.home = { map: 'sillian', b, interior: 'home' }; }
    const sc = G.scenes.sillian;
    if (sc) { for (const id in N.homes) { const b = sc.map.buildings.find(x => x.id === N.homes[id]); if (b && b.front) N.idx['home_' + id] = { map: 'sillian', b, house: true }; } N.buildSpots(G); }
    N.infoCache = {};
  };
  // Wohnhäuser für alle Bewohner (ohne die zum Verkauf stehenden Kandidatenhäuser)
  N.assignHomes = function (G) {
    N.homes = {}; const sc = G.scenes.sillian; if (!sc) return;
    const cand = new Set((sc.map.candidates || []).map(c => c.bid)); if (G.home) cand.add(G.home.bid);
    const houses = sc.map.buildings.filter(b => b.kind === 'house' && b.stub && b.front && !cand.has(b.id)).sort((a, b) => Math.hypot(a.x - PLAZA.x, a.y - PLAZA.y) - Math.hypot(b.x - PLAZA.x, b.y - PLAZA.y));
    let k = 0;
    for (const r of N.recs) { if (r.def.id === 'maria' || r.def.homeless) continue; N.homes[r.def.id] = houses[(k * 2 + (k % 3)) % houses.length].id; k++; }
  };
  N.buildSpots = function (G) {
    const sc = G.scenes.sillian, map = sc.map, S = {}, A = id => map.areas.find(a => a.id === id), C = a => a && { x: a.x + a.w / 2, y: a.y + a.h / 2 };
    S['spot:plaza'] = { x: PLAZA.x, y: PLAZA.y, jx: 70, jy: 14 };
    const pit = C(A('pitch')), park = C(A('park'));
    if (pit) S['spot:pitch'] = { x: pit.x, y: pit.y, jx: 90, jy: 55 };
    if (park) S['spot:park'] = { x: park.x, y: park.y, jx: 70, jy: 40 };
    // Spazierpunkte: erreichbare Gehsteig-Knoten im Ortskern
    const nav = sc.nav, pts = [];
    for (let i = 0; i < nav.x.length && pts.length < 14; i += 7) {
      const t = nav.tag[i]; if (!t || t === 'door' || t === 'stub' || t.indexOf('area:') === 0) continue;
      const x = nav.x[i], y = nav.y[i]; if (x < 3300 || x > 6800 || y < 2850 || y > 4900) continue;
      if (pts.some(q => Math.hypot(q.x - x, q.y - y) < 330)) continue;
      const path = nav.path(PLAZA.x, PLAZA.y, x, y); if (!path || path.length < 2) continue;
      pts.push({ x, y, jx: 10, jy: 6 });
    }
    pts.forEach((q, i) => { S['spot:s' + i] = q; }); N.strollN = pts.length; SIL.Routines.strollCount = Math.max(1, pts.length);
    N.spots = S;
  };
  N.infoCache = {};
  // Ziel-Info: Gebäude (idx), Platz im Freien (spot:/front:/fence:)
  const info = key => {
    if (!key) return null; if (N.idx[key]) return N.idx[key];
    if (N.infoCache[key]) return N.infoCache[key];
    let o = null;
    if (key.startsWith('spot:')) { const s = N.spots[key]; if (s) o = { map: 'sillian', b: { front: { x: s.x, y: s.y } }, spot: true, jx: s.jx, jy: s.jy }; }
    else if (key.startsWith('front:') || key.startsWith('fence:')) {
      const base = key.startsWith('front:') ? N.idx[key.slice(6)] : N.idx['home_' + key.slice(6)];
      if (base && base.b.front) o = { map: base.map, b: { front: { x: base.b.front.x, y: base.b.front.y } }, spot: true, jx: 38, jy: 6 };
    }
    N.infoCache[key] = o; return o;
  };
  N.info = info;

  /* ---------- Erzeugen ---------- */
  N.init = function (G) {
    N.recs = []; N.homes = {}; SIL.Routines.cache = {};
    for (const def of Object.values(SIL.story.npcs)) { if (G.chars[def.id] && G.chars[def.id].unlocked && def.id !== 'franz') continue; if (G.flags.life && def.onlyIfNotPlayed) continue; N.add(G, def); }
    for (const v of SIL.Routines.villagers) N.add(G, SIL.Routines.makeDef(v));
    N.assignHomes(G); N.index(G);
  };
  N.add = function (G, def) {
    const p = new SIL.Person(def); p.loc = { s: 'away' }; p.hidden = true;
    const r = { def, p, map: 'sillian', place: null, target: null, state: 'away', path: null, pi: 0, inScene: null, greetCd: 0, chatCd: 4 + Math.random() * 8 };
    N.recs.push(r); return r;
  };
  N.remove = id => { N.recs = N.recs.filter(r => r.def.id !== id); };
  N.staffHere = (r, place) => r.def.staffAt === place || r.def.job === place || (r.def.sched || []).some(s => s.place === place);

  /* ---------- Update ---------- */
  N.update = function (G, dt) {
    const cur = G.scene, camP = G.playerPos(), R = SIL.Routines;
    for (const r of N.recs) {
      const p = r.p; p.update(dt);
      if (r.fleeT > 0 && (r.state === 'walking' || r.state === 'idle') && G.scenes[r.map] === cur) { r.fleeT -= dt; SIL.police.fleeStep(G, r, dt); continue; }
      if (r.state === 'walking') { N.walk(G, r, dt); continue; }
      const want = R.desired(G, r);
      if (want !== r.place) { N.transition(G, r, want, cur, camP); continue; }
      if (r.state === 'idle') N.idleTick(G, r, dt, cur, camP);
      else if (r.state === 'away' && want) N.teleportTo(G, r, want);
    }
  };
  N.detach = function (r) { r.p.swim = null; r.p.sit = null; if (r.inScene) { const l = r.inScene.npcs; if (l) { const i = l.indexOf(r.p); if (i >= 0) l.splice(i, 1); } r.inScene = null; } };
  N.transition = function (G, r, want, cur, camP) {
    const p = r.p, ti = want && info(want);
    if (!ti) { N.detach(r); r.place = null; r.state = 'away'; p.hidden = true; r.path = null; return; }
    const sc = G.scenes[ti.map], near = r.place ? info(r.place) : null, onMap = cur === sc;
    const hereClose = onMap && r.state === 'idle' && Math.hypot(camP.x - p.x, camP.y - p.y) < 1800;
    const visible = onMap && (Math.hypot(camP.x - ti.b.front.x, camP.y - ti.b.front.y) < 1800 || hereClose);
    if (N.warp || !visible || !near || near.map !== ti.map) { N.teleportTo(G, r, want); return; }
    const start = r.state === 'idle' ? { x: p.x, y: p.y } : near.b.front;
    const path = sc.nav.path(start.x, start.y, ti.b.front.x, ti.b.front.y);
    if (!path || path.length < 2) { N.teleportTo(G, r, want); return; }
    N.detach(r);
    if (ti.spot) path.push([ti.b.front.x, ti.b.front.y]);
    r.map = ti.map; r.target = want; r.state = 'walking'; r.path = path; r.pi = 0;
    p.x = start.x; p.y = start.y; p.loc = { s: 'out', map: ti.map }; p.hidden = false; p.bubble = null;
  };
  N.teleportTo = function (G, r, want) {
    const ti = info(want); if (!ti) return;
    N.detach(r); r.place = want; r.map = ti.map; r.path = null; r.target = null;
    if (ti.spot) { r.state = 'idle'; N.stand(G, r, ti); r.p.loc = { s: 'out', map: ti.map }; r.p.hidden = false; }
    else { r.state = 'in'; r.p.hidden = true; r.p.loc = { s: 'in' }; if (G.scene.kind === 'in' && N.sceneMatches(G.scene, want)) N.place(G, r, G.scene); }
  };
  // Stehplatz auf einem Platz (leicht versetzt, nicht in Hindernissen)
  N.stand = function (G, r, ti) {
    const sc = G.scenes[ti.map], h = hash(r.def.id), p = r.p; let x = ti.b.front.x, y = ti.b.front.y;
    for (let k = 0; k < 8; k++) {
      const jx = (((h >> (k * 3)) % 1000) / 1000 - 0.5) * 2 * (ti.jx || 20), jy = (((h >> (k * 2 + 1)) % 1000) / 1000 - 0.5) * 2 * (ti.jy || 10);
      const tx = ti.b.front.x + jx, ty = ti.b.front.y + jy;
      if (!sc.blocked || !sc.blocked(tx, ty, 10, null)) { x = tx; y = ty; break; }
    }
    p.x = x; p.y = y; p.dir = ['d', 'l', 'r', 'u'][h % 4]; r.idleT = 0; r.chatCd = 3 + (h % 9);
  };
  N.walk = function (G, r, dt) {
    const p = r.p, path = r.path, sc = G.scenes[r.map];
    if (!path || G.scene !== sc || N.warp) { if (r.target) N.arrive(G, r); return; } // Spieler nicht in der Nähe → sofort ankommen
    const t = path[r.pi]; if (!t) { N.arrive(G, r); return; }
    const dx = t[0] - p.x, dy = t[1] - p.y, d = Math.hypot(dx, dy), sp = p.walkSpeed * 0.8;
    const stp = sp * dt;
    if (d <= Math.max(6, stp)) { p.x = t[0]; p.y = t[1]; r.pi++; if (r.pi >= path.length) N.arrive(G, r); return; }
    const v = G.drivingVeh; if (v && Math.hypot(v.x - p.x, v.y - p.y) < 90 && Math.abs(v.v) > 20) { p.stepAnim(dt, false, sp); return; } // vor dem Auto warten
    p.face(dx, dy); p.x += dx / d * sp * dt; p.y += dy / d * sp * dt; p.stepAnim(dt, true, sp);
  };
  N.arrive = function (G, r) {
    const p = r.p, key = r.target, ti = info(key); r.place = key; r.path = null; r.target = null;
    if (ti && ti.spot) { r.state = 'idle'; N.stand(G, r, ti); p.loc = { s: 'out', map: ti.map }; p.hidden = false; return; }
    r.state = 'in'; p.hidden = true; p.loc = { s: 'in' };
    if (G.scene.kind === 'in' && N.sceneMatches(G.scene, key)) N.place(G, r, G.scene);
  };

  /* ---------- Stehen & Plaudern ---------- */
  const BUBBLES = ['Servus!', 'Na, wie geht’s?', 'Hast du das schon gehört?', 'Ja, genau so war das.', 'Du sagst es.', 'Mei, so ist es halt.', 'Grüß dich!', 'Na so was.', 'Das richte ich aus.', 'Wird schon wieder.', 'Bis später dann!', 'Der Winter wird heuer lang.'];
  N.idleTick = function (G, r, dt, cur, camP) {
    const p = r.p; if (G.scenes[r.map] !== cur) return;
    const d = Math.hypot(camP.x - p.x, camP.y - p.y); if (d > 520) return;
    r.greetCd -= dt; r.chatCd -= dt;
    // Gruß, wenn man nahe vorbeigeht
    if (d < 100 && r.greetCd <= 0 && !p.bubble && !G.drivingVeh) { r.greetCd = 240 + Math.random() * 120; p.face(camP.x - p.x, camP.y - p.y); p.say(U.pick(Math.random, ['Servus!', 'Grüß Gott!', 'Guten Tag!', 'Hallo!', G.min < 11 * 60 ? 'Guten Morgen!' : G.min > 18 * 60 ? 'Guten Abend!' : 'Schönen Tag noch!']), 2.4); }
    // Gespräch mit Nachbarn im selben Spot
    if (r.chatCd <= 0) {
      r.chatCd = 7 + Math.random() * 9;
      let mate = null, md = 110; for (const o of N.recs) { if (o === r || o.state !== 'idle' || o.map !== r.map) continue; const dd = Math.hypot(o.p.x - p.x, o.p.y - p.y); if (dd < md) { md = dd; mate = o; } }
      if (mate && !mate.p.bubble) { p.face(mate.p.x - p.x, mate.p.y - p.y); mate.p.face(p.x - mate.p.x, p.y - mate.p.y); p.say(U.pick(Math.random, BUBBLES), 3); mate.chatCd = Math.max(mate.chatCd, 4); }
    }
  };

  /* ---------- Innenräume ---------- */
  N.sceneMatches = function (scene, place) { if (place === 'home') return scene.id === 'home'; const inf = N.idx[place]; return !!inf && !inf.house && scene.placeId === place; };
  // Personal an die N-Plätze (Theke), Gäste auf Sitzplätze 'g' bzw. freien Boden
  N.place = function (G, r, scene) {
    const p = r.p, list = scene.npcs = scene.npcs || [], staff = N.staffHere(r, scene.placeId) || r.def.id === 'maria' && scene.id === 'home';
    scene._used = scene._used || { n: new Set(), g: new Set() }; const U_ = scene._used; let sp = null;
    if (staff || !scene.guestSpots.length) {
      for (let i = 0; i < scene.npcSpots.length; i++) if (!U_.n.has(i)) { U_.n.add(i); sp = scene.npcSpots[i]; r._spotKey = 'n' + i; break; }
    }
    if (!sp && !staff && scene.guestSpots.length) {
      const gs = scene.guestSpots, st = hash(r.def.id) % gs.length;
      for (let k = 0; k < gs.length; k++) { const i = (st + k) % gs.length; if (!U_.g.has(i)) { U_.g.add(i); sp = gs[i]; r._spotKey = 'g' + i; break; } }
    }
    if (!sp) for (let k = 0; k < 40; k++) { const x = (1 + Math.random() * (scene.cols - 2)) * 40 + 20, y = (1 + Math.random() * (scene.rowsN - 2)) * 40 + 20; if (!scene.blocked(x, y, 12)) { sp = { x, y }; break; } }
    sp = sp || scene.spawn; p.x = sp.x; p.y = sp.y; p.loc = { s: 'in' }; p.hidden = false; p.dir = 'd'; p.sy = p.y; r.inScene = scene; list.push(p);
  };
  N.enterScene = function (G, scene) {
    scene.npcs = []; scene._used = null;
    const here = N.recs.filter(r => r.state === 'in' && r.place && N.sceneMatches(scene, r.place) && (r.place !== 'home' || scene.id === 'home'));
    here.sort((a, b) => (N.staffHere(b, scene.placeId) ? 1 : 0) - (N.staffHere(a, scene.placeId) ? 1 : 0));
    for (const r of here) N.place(G, r, scene);
    if (scene.pool && SIL.swim) SIL.swim.populate(G, scene);
  };
  N.exitScene = function (G, scene) { for (const r of N.recs) { if (r.inScene === scene) { r.inScene = null; r.p.hidden = true; } } scene.npcs = []; scene._used = null; };
  N.nearest = function (G, x, y, maxD) {
    let best = null, bd = maxD || 64; const list = G.scene.kind === 'in' ? (G.scene.npcs || []) : N.outdoor(G);
    for (const p of list) { const d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; best = p; } }
    return best ? N.recs.find(r => r.p === best) : null;
  };
  N.outdoor = function (G) { const out = []; for (const r of N.recs) if ((r.state === 'walking' || r.state === 'idle') && G.scenes[r.map] === G.scene) out.push(r.p); return out; };
  // Wer ist gerade in einem Ort? (Tests, Anzeigen)
  N.inPlace = place => N.recs.filter(r => r.state === 'in' && r.place === place);
})();
