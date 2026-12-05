/* Spiel-Kern: Zustand, Szenen, Hauptschleife, Rendering, Speichern/Laden */
(function () {
  'use strict';
  const SIL = window.SIL, U = SIL.util, I = SIL.input, E = SIL.engine, S = SIL.Sim, UI = SIL.ui;
  const G = SIL.G = {
    ready: false, mode: 'boot', scenes: {}, scene: null, outMap: 'sillian', cur: null, chars: {}, people: {}, vehicles: {}, traffic: {}, drivingVeh: null,
    t: 0, min: 390, day: 0, weather: { type: 'clear' }, flags: {}, q: null, sms: [], bank: {}, fridge: {}, home: null, gps: null,
    env: { t: 0, snow: 0, night: 0, zoom: 1, wet: false, rain: 0, fog: 0 }, timeScale: 1, ui: UI, breathCd: 0, extra: [], hudT: 0, particles: []
  };
  const setProgress = (p, text) => { const f = U.$('ld-fill'), t = U.$('ld-text'); if (f) f.style.width = p + '%'; if (t && text) t.textContent = text; };
  const tick = () => new Promise(r => setTimeout(r, 16));

  /* ================= Start ================= */
  G.boot = async function () {
    E.init(U.$('game')); UI.init(); G.cam = E.cam; if (SIL.touch) SIL.touch.init();
    setProgress(10, 'Baue Karte von Sillian …'); await tick();
    const m1 = SIL.maps.sillian();
    setProgress(35, 'Berechne Gelände und Wege …'); await tick();
    G.scenes.sillian = new SIL.OutdoorScene(m1);
    setProgress(65, 'Baue Lienz …'); await tick();
    G.scenes.lienz = new SIL.OutdoorScene(SIL.maps.lienz());
    G.traffic.sillian = new SIL.Traffic(m1); G.traffic.lienz = new SIL.Traffic(G.scenes.lienz.map);
    setProgress(90, 'Bereite Spielwelt vor …'); await tick();
    G.scene = G.scenes.sillian; G.cam.snap(5000, 3950); G.cam.zoom = G.cam.baseZoom;
    E.update = dt => G.update(dt); E.render = dt => G.render(dt);
    const vol = SIL.save.getOpt('vol', 60); SIL.audio.setVolume(vol / 100); SIL.audio.setEnabled(SIL.save.getOpt('snd', true)); SIL.music.setVolume(SIL.save.getOpt('mus', 60) / 100);
    E.start(); G.ready = true; G.mode = 'title';
    setProgress(100, 'Fertig'); document.getElementById('loading').classList.add('done');
    const au = () => { SIL.audio.init(); SIL.music.start(); }; window.addEventListener('keydown', au); window.addEventListener('mousedown', au); window.addEventListener('touchstart', au, { passive: true }); window.addEventListener('pointerdown', au); SIL.music.play('title');
    UI.title(G);
  };
  G.toTitle = function () { G.mode = 'title'; UI.els.unstick.classList.add('hidden'); UI.setHudVisible(false); UI.els.drive.classList.add('hidden'); G.scene = G.scenes.sillian; G.cam.bounds = null; UI.title(G); };

  G.newGame = function () {
    const m = G.scenes.sillian.map;
    UI.houseSelect(m.candidates, c => G.startNew(c));
  };
  G.resetState = function () {
    if (SIL.life) SIL.life.reset();
    G.chars = {}; G.people = {}; G.vehicles = {}; G.enterAnim = null; G.dead = false; G.flags = {}; if (SIL.police) SIL.police.reset(); SIL.gang.clear(); G.sms = []; G.bank = {}; G.fridge = { eier: 2, nudeln: 1 }; G.min = 390; G.day = 0; G.gps = null; G.t = 0; G.extra = [];
    G.weather = { type: 'fog' }; G.env.snow = 0; G.env.fog = 0; G.breathCd = 0; G.drivingVeh = null; G.timeScale = 1;
    for (const id of SIL.data.charOrder) { G.chars[id] = S.makeChar(id); G.bank[id] = 0; G.people[id] = new SIL.Person(SIL.data.chars[id]); }
    SIL.Quest.reset(G);
  };
  G.startNew = function (cand) {
    G.resetState(); G.home = { id: cand.id, bid: cand.bid, name: cand.name };
    G.cur = G.chars.franz; SIL.NPCs.index(G);
    const b = G.scenes.sillian.map.buildings.find(x => x.id === cand.bid);
    G.placeVehicles(b);
    SIL.NPCs.init(G); SIL.police.reset(); SIL.encounters.clear(); G._evDay = undefined; G.mode = 'play';
    G.scene = G.scenes.sillian; G.cam.bounds = null; G.curP().hidden = true; G.cur.loc = { s: 'in', map: 'sillian', interior: 'home', place: 'home' };
    UI.setHudVisible(false); G.cam.snap(5000, 3900);
    const skipIntro = new URLSearchParams(location.search).get('nocine');
    const after = () => { UI.hud(G); UI.toast(SIL.input.device === 'touch' ? 'Links: Joystick · Rechts: E-Taste' : 'WASD bewegen · E interagieren · R durchatmen', 'info'); G.autoSave(); };
    if (skipIntro) { G.flags.prolog_done = true; G.enterInterior('home', 'home', 'sillian', b, { spawnChar: 'B' }); UI.setHudVisible(true); UI.hud(G); G.cam.zoom = G.cam.baseZoom * 1.25; G.autoSave(); }
    else G.storyIntro(after);
  };
  G.placeVehicles = function (b) {
    const sc = G.scenes.sillian, map = sc.map, f = b.front;
    // Parkplatz am Straßenrand der nächsten Straße (sofort fahrbereit, nicht im Gras/Gebüsch)
    const g = map.roadGap(f.x, f.y), r = g.seg && g.seg.r;
    const place = (type, color, owner, plate, side) => {
      if (r) {
        let k = 0, bd = 1e9; r.pts.forEach((q, i) => { const d = Math.hypot(q[0] - g.seg.x, q[1] - g.seg.y); if (d < bd) { bd = d; k = i; } });
        const q0 = r.pts[Math.max(0, k - 1)], q1 = r.pts[Math.min(r.pts.length - 1, k + 1)]; const ta = Math.atan2(q1[1] - q0[1], q1[0] - q0[0]), tx = Math.cos(ta), ty = Math.sin(ta);
        const off = Math.max(2, r.hw - 24);
        for (const s2 of [0, 70, -70, 140, -140, 210, -210, 280, -280]) for (const sd of [side, -side]) {
          const x = g.seg.x + tx * s2 - ty * sd * off, y = g.seg.y + ty * s2 + tx * sd * off;
          for (const a of [ta, ta + Math.PI]) { const v = new SIL.Vehicle({ type, color, owner, plate, x, y, a, name: 'Renault Clio' }); if (!v.hits(sc, x, y, a) && !G.vehOverlap(v) && Math.hypot(x - f.x, y - f.y) < 520) { v.map = 'sillian'; return v; } }
        }
      }
      for (const [dx, dy] of [[90, 8], [-90, 8], [150, 20], [-150, 20], [0, 70], [200, 60], [-210, 60]]) { const v = new SIL.Vehicle({ type, color, owner, plate, x: f.x + dx, y: f.y + dy, a: 0, name: 'Renault Clio' }); if (!v.hits(sc, v.x, v.y, v.a) && !G.vehOverlap(v)) { v.map = 'sillian'; return v; } }
      const v = new SIL.Vehicle({ type, color, owner, plate, x: f.x + 90, y: f.y + 30, a: 0 }); v.map = 'sillian'; return v;
    };
    G.vehicles.franz = place('hatch', '#2a2c2f', 'franz', 'LZ 482 AB', 1); G.vehicles.franz.name = 'Kombi (matt schwarz)';
    G.vehicles.maria = place('hatch', '#8d949c', 'maria', 'LZ 307 CD', 1);
  };
  G.vehOverlap = v => Object.values(G.vehicles).some(o => o !== v && Math.hypot(o.x - v.x, o.y - v.y) < 80);

  /* ================= Szenen ================= */
  G.playerPos = function () { if (G.drivingVeh) return G.drivingVeh; if (!G.cur) return { x: G.cam.x, y: G.cam.y }; return G.people[G.cur.id]; };
  G.curP = () => G.people[G.cur.id];
  G.enterInterior = function (interiorId, placeId, mapId, b, opt) {
    opt = opt || {};
    const key = interiorId + '|' + placeId; G.indoorCache = G.indoorCache || {};
    const placeInt = SIL.data.places[placeId] && SIL.data.places[placeId].interior;
    let sc = G.indoorCache[key]; if (!sc) { sc = new SIL.IndoorScene(SIL.data.interiors[interiorId] ? interiorId : 'office', placeId); G.indoorCache[key] = sc; }
    if (G.scene && G.scene.kind === 'in') SIL.NPCs.exitScene(G, G.scene);
    if (G.scene && G.scene.kind === 'out') G.outMap = G.scene.id;
    if (b) G.outRef = { map: mapId || G.outMap, b, placeId };
    G.scene = sc; G.cam.bounds = { x: 0, y: 0, w: sc.w, h: sc.h };
    const p = G.curP(); const sp = opt.spawnChar ? sc.spawnAt(opt.spawnChar) : sc.spawn;
    p.x = sp.x; p.y = sp.y; p.hidden = false; p.dir = 'u'; p.loc = { s: 'in' };
    G.cur.loc = { s: 'in', map: G.outRef.map, interior: interiorId, place: placeId };
    SIL.NPCs.enterScene(G, sc); G.cam.zoom = G.cam.baseZoom * 1.25; G.cam.snap(p.x, p.y);
    SIL.audio.sfx('door');
  };
  G.exitInterior = function () {
    const ref = G.outRef; if (!ref) return; const sc = G.scenes[ref.map];
    SIL.NPCs.exitScene(G, G.scene);
    G.scene = sc; G.cam.bounds = null; G.outMap = ref.map;
    const p = G.curP(); p.x = ref.b.front.x; p.y = ref.b.front.y - 4; p.dir = 'd'; p.loc = { s: 'out', map: ref.map };
    G.cur.loc = { s: 'out', map: ref.map };
    G.cam.zoom = G.cam.baseZoom; G.cam.snap(p.x, p.y); SIL.audio.sfx('door');
  };
  G.switchMap = function (mapId, x, y, a, v) {
    SIL.NPCs.index(G); const sc = G.scenes[mapId]; G.scene = sc; G.outMap = mapId; G.cam.bounds = null;
    const p = G.curP(); p.loc = { s: 'out', map: mapId };
    if (v) { v.map = mapId; v.x = x; v.y = y; v.a = a; p.x = x; p.y = y; }
    else {
      p.x = x; p.y = y;
      try { // nie in Wand/Wasser landen: nächste freie Stelle suchen
        const rr = p.r || 9; if (sc.blocked && sc.blocked(x, y, rr, null)) { let done = false; for (let d = 10; d <= 260 && !done; d += 10) for (let k = 0; k < 16 && !done; k++) { const a2 = k / 16 * 6.2832, nx = x + Math.cos(a2) * d, ny = y + Math.sin(a2) * d; if (!sc.blocked(nx, ny, rr, null)) { p.x = nx; p.y = ny; done = true; } } }
      } catch (e) { /* */ }
    }
    SIL.input.reset(); if (G.drivingVeh && !v && G.drivingVeh.map !== mapId) G.drivingVeh = null;
    G.cur.loc = { s: 'out', map: mapId }; G.cam.snap(p.x, p.y);
  };

  /* ================= Update ================= */
  G.updateUnstick = function () {
    const e = UI.els.unstick; if (!e) return; let show = false;
    if (G.mode === 'play' && !G.cine && G.scene.kind === 'out') { if (G.drivingVeh) show = true; else { const p = G.playerPos(); show = Object.values(G.vehicles).some(o => o.map === G.outMap && o.owner === G.cur.id && Math.hypot(o.x - p.x, o.y - p.y) < 260); } }
    e.classList.toggle('hidden', !show);
  };
  G.musicPick = function () {
    const M = SIL.music; if (G.cine || (SIL.mini && SIL.mini.active)) return;
    if (G.mode !== 'play') { M.play('title'); return; }
    const c = G.cur; let m = 'explore';
    if (G.env.night > 0.55 && G.scene.kind === 'out') m = 'night';
    if (S.nervous(c) > 0.35) m = 'tense';
    M.play(m);
  };
  G.update = function (dt) {
    if (G.dead) return;
    if (SIL.net && SIL.net.role !== 'off') SIL.net.update(dt);
    if (SIL.pad) SIL.pad.poll(dt);
    G.musT = (G.musT || 0) - dt; if (G.musT <= 0) { G.musT = 1; G.musicPick(); }
    if (G.mode === 'play' && G.cine) { G.cineUpdate(dt); return; }
    if (G.mode === 'play' && SIL.mini && SIL.mini.active) { if (SIL.mini.active.opts.world) { G.t += dt; G.env.t = G.t; S.weatherEnv(G, G.env, dt); G.env.night = G.scene.kind === 'in' ? 0 : S.night(G.min); } SIL.mini.tick(dt); return; }
    if (G.mode !== 'play') { if (G.mode === 'title') { G.t += dt; if (UI.modalOpen) G.menuKeys(); } return; }
    G.t += dt; G.env.t = G.t;
    UI.dialogKey();
    if (UI.modalOpen || UI.dlgActive) { G.menuKeys(); return; }
    if (I.anyPressed(['Escape'])) { UI.pause(G); return; }
    if (I.anyPressed(['KeyP'])) { G.openPhone(); return; }
    if (I.anyPressed(['KeyI'])) { G.openInventory(); return; }
    if (I.anyPressed(['KeyM'])) { G.openMap(); return; }
    if (I.anyPressed(['KeyU'])) { G.carToRoad(); return; }
    if (I.anyPressed(['F5'])) { G.saveGame('1'); return; }
    if (I.anyPressed(['Tab'])) G.cycleChar();
    const c = G.cur, p = G.curP(), veh = G.drivingVeh;
    let moving = false, running = false;
    if (G.enterAnim) G.enterAnimUpdate(dt);
    else if (veh) G.driveUpdate(dt, veh);
    else moving = G.walkUpdate(dt, p), running = moving && I.anyDown(['ShiftLeft', 'ShiftRight']);
    // Zeit & Bedürfnisse
    const dm = dt * G.timeScale; S.advance(G, dm);
    S.tick(c, dm, { moving, running, driving: !!veh }); S.weatherEnv(G, G.env, dt); G.env.night = G.scene.kind === 'in' ? 0 : S.night(G.min);
    if (c.needs.energy <= 0 && !G.fainting) G.faint();
    G.healthWatch(dt);
    G.breathCd = Math.max(0, G.breathCd - dt);
    if (I.anyPressed(['KeyR']) && !veh) G.breathe();
    // Welt
    SIL.NPCs.update(G, dt); G.scene.kind === 'out' && G.worldUpdate(dt); SIL.police.update(dt); SIL.gang.update(dt); if (SIL.jobs) SIL.jobs.update(dt); if (SIL.life) SIL.life.update(dt); if (SIL.pets) SIL.pets.update(dt);
    for (const pp of Object.values(G.people)) pp.update(dt);
    SIL.Quest.update(G, dt); G.eventsUpdate(dt); if (SIL.swim) SIL.swim.update(G, dt); SIL.events.update(G, dt); SIL.encounters.update(G, dt);
    // Kamera
    const pos = G.playerPos(); const nerv = S.nervous(c);
    if (veh) G.cam.zoom = U.lerp(G.cam.zoom, G.cam.baseZoom * (1 - 0.3 * Math.min(1, veh.kmh / 110)), Math.min(1, dt * 2));
    else G.cam.zoom = U.lerp(G.cam.zoom, G.cam.baseZoom * (G.scene.kind === 'in' ? 1.25 : 1.0), Math.min(1, dt * 3));
    if (!veh && nerv > 0.5 && Math.random() < 0.012 * nerv) G.cam.shake(1.5 + 1.5 * nerv, 0.15);   // nur zu Fuß, selten, sanft
    G.cam.follow(pos.x, pos.y, dt); G.cam.update(dt);
    // Interaktion
    G.interactionHint(); if (I.anyPressed(['KeyE', 'Space']) && !(veh && I.isDown('Space') && !I.pressed('KeyE'))) G.interact();
    G.hudT -= dt; if (G.hudT <= 0) { G.hudT = 0.2; UI.hud(G); UI.driveHud(G, veh); G.updateGps(); G.updateUnstick(); if (SIL.touch) SIL.touch.update(G); }
    G.miniT = (G.miniT || 0) - dt; if (G.miniT <= 0) { G.miniT = veh ? 0.04 : 0.1; G.drawMini(); }
    SIL.audio.engine(!!veh, veh ? Math.min(1, veh.kmh / 120) : 0);
    SIL.audio.ambience(G.weather.type, G.env.night > 0.5, S.nervous(c), G.scene.kind === 'in', dt);
  };

  G.walkUpdate = function (dt, p) {
    const ax = SIL.r3d ? SIL.r3d.rotateAxis(I.axis()) : I.axis(); let moved = false; const nerv = S.nervous(G.cur);
    const run = I.anyDown(['ShiftLeft', 'ShiftRight']) && G.cur.needs.energy > 8;
    let sp = run ? p.runSpeed : p.walkSpeed; sp *= (G.cur.needs.energy < 15 ? 0.8 : 1);
    if (ax.x || ax.y) {
      const l = Math.hypot(ax.x, ax.y); let dx = ax.x / l, dy = ax.y / l;
      if (nerv > 0.5) { const w = Math.sin(G.t * 7) * 0.25 * nerv; dx += -dy * w; dy += dx * w * 0; }
      p.face(ax.x, ax.y); moved = p.tryMove(G.scene, dx * sp * dt, dy * sp * dt);
    }
    p.stepAnim(dt, moved, sp);
    if (moved && G.scene.kind === 'out' && Math.random() < dt * 4 && G.cam.zoom) { /* Schrittgeräusch */ if (G.t - (G.stepT || 0) > (run ? 0.26 : 0.4)) { G.stepT = G.t; SIL.audio.sfx('step'); } }
    return moved;
  };
  G.driveUpdate = function (dt, v) {
    const inp = { up: I.anyDown(['KeyW', 'ArrowUp']), down: I.anyDown(['KeyS', 'ArrowDown']), left: I.anyDown(['KeyA', 'ArrowLeft']), right: I.anyDown(['KeyD', 'ArrowRight']), hand: I.isDown('Space') };
    const px = v.x; v.update(dt, inp, G.scene, G); v.lights = G.env.night > 0.3;
    const p = G.curP(); p.x = v.x; p.y = v.y; p.hidden = true;
    G.traffic[G.outMap].collide(v, G);
    // Fußgänger anfahren
    if (v.kmh > 18) for (const q of SIL.NPCs.outdoor(G)) if (Math.hypot(q.x - v.x, q.y - v.y) < 34) G.onHitPerson(v, q);
    // Radar
    const map = G.scene.map; if (map.radars && !v.radarCd) for (const r of map.radars) if ((px - r.x) * (v.x - r.x) <= 0 && Math.abs(v.y - map.b100y(r.x)) < 80) { const lim = G.traffic[G.outMap].limitAt(r.x); if (v.kmh > lim + 8) { G.fine(v.kmh > lim + 30 ? 150 : 45, 'Radarfalle: ' + Math.round(v.kmh) + ' km/h bei erlaubten ' + lim + ' km/h.'); } else UI.toast('Radar passiert – korrekt gefahren.', 'good'); v.radarCd = 4; }
    if (v.radarCd) v.radarCd = Math.max(0, v.radarCd - dt);
    // Kartenwechsel
    if (G.outMap === 'sillian' && v.x > G.scene.w - 90) { UI.fade(true, 250); G.switchMap('lienz', 120, G.scenes.lienz.map.b100y(120) + G.scenes.lienz.map.routes.b100.hw * 0.45, 0, v); UI.toast('Willkommen in Lienz.', 'info'); setTimeout(() => UI.fade(false, 400), 300); v.v = Math.min(v.v, 260); }
    else if (G.outMap === 'lienz' && v.x < 90) { UI.fade(true, 250); const m = G.scenes.sillian.map; G.switchMap('sillian', m.w - 130, m.b100y(m.w - 130) - m.routes.b100.hw * 0.45, Math.PI, v); UI.toast('Zurück in Sillian.', 'info'); setTimeout(() => UI.fade(false, 400), 300); }
    if (v.fuel <= 0 && !v.warnedFuel) { v.warnedFuel = true; UI.toast('Der Tank ist leer! Schieben geht nicht – Aussteigen (E) und zur Tankstelle laufen.', 'bad'); }
    if (v.fuel > 2) v.warnedFuel = false;
  };
  G.onCrash = function (v, imp, other) {
    if (G.crashCd && G.t - G.crashCd < 1.5) return;   // nicht bei jedem Frame (Dauer-Wackeln beim Schieben an der Wand)
    G.crashCd = G.t; SIL.audio.sfx('crash'); G.cam.shake(Math.min(8, imp * 0.03), 0.25); S.apply(G.cur, { stress: Math.min(10, imp * 0.02), mood: -2 });
    UI.toast(other ? 'Zusammenstoß!' : 'Aufprall! Fahrzeugzustand ' + Math.round(100 - v.dmg) + ' %', 'bad'); if (other && v.owner !== 'npc') G.addTrust(-1);
    if (imp > 260 && G.drivingVeh === v) { G.cur.health = Math.max(0, (G.cur.health == null ? 100 : G.cur.health) - (imp - 260) * 0.16); G.cur.cause = 'crash'; }
  };
  G.onHitPerson = function (v, q) {
    if (G.hitCd && G.t - G.hitCd < 3) return; G.hitCd = G.t; SIL.audio.sfx('crash'); v.v *= 0.2;
    S.apply(G.cur, { stress: 35, mood: -15 }); q.say('Aua! Sind Sie wahnsinnig?!', 3); SIL.police.crime('hit', v, { points: 60 });
  };
  G.fine = function (amt, text) {
    const c = G.cur; const pay = Math.min(amt, c.money + (G.bank[c.id] || 0)); if (c.money >= pay) S.pay(c, pay); else { const rest = pay - c.money; c.money = 0; G.bank[c.id] -= rest; }
    SIL.audio.sfx('fine'); UI.toast(text + ' Strafe: ' + S.fmt(amt), 'bad'); S.apply(c, { stress: 8, mood: -4 }); G.addSms('Bezirkshauptmannschaft Lienz', 'Strafverfügung über ' + S.fmt(amt) + '. ' + text);
  };
  G.worldUpdate = function (dt) {
    const tr = G.traffic[G.outMap]; if (tr) tr.update(dt, G);
    const night = G.env.night; // Verkehr nachts dünner – nicht modelliert
    for (const v of Object.values(G.vehicles)) { if (v.map === G.outMap && v !== G.drivingVeh && Math.abs(v.v) > 0.5) { v.v *= 0.9; } if (v.doorClose > 0 && !(G.enterAnim && G.enterAnim.v === v)) { v.doorClose -= dt; if (v.doorClose <= 0) { v.door = 0; } else if (v.doorClose < 0.35) v.door = v.doorClose / 0.35; } if (v.hazard && !G.enterAnim) { v.hazT = (v.hazT || 6) - dt; if (v.hazT <= 0) { v.hazard = false; v.hazT = 0; } } }
  };

  G.breathe = function () {
    if (G.breathCd > 0) { UI.toast('Noch ein paar Sekunden, bis du wieder durchatmen kannst.', 'info'); return; }
    G.breathCd = 45; S.apply(G.cur, { stress: -(G.cur.id === 'franz' ? 14 : 9), mood: 1 }); G.curP().say('*atmet tief durch*', 2); SIL.audio.sfx('select');
  };
  /* ---------- Gesundheit & Tod ---------- */
  G.healthWatch = function (dt) {
    const c = G.cur; if (c.health == null) c.health = 100; G._hwT = (G._hwT || 0) - dt; if (G._hwT > 0) { if (c.health <= 0 && !G.dead) G.die(c.cause); return; } G._hwT = 20;
    if (c.health <= 0) { G.die(c.cause); return; }
    const n = c.needs;
    if (n.thirst <= 0.5 && c.health < 90) UI.toast('Du verdurstest! Trink sofort etwas (Gesundheit ' + Math.round(c.health) + ' %).', 'bad');
    else if (n.hunger <= 0.5 && c.health < 90) UI.toast('Du verhungerst! Iss sofort etwas (Gesundheit ' + Math.round(c.health) + ' %).', 'bad');
  };
  G.die = function (cause) {
    if (G.dead) return; G.dead = true; G.drivingVeh && (G.drivingVeh.v = 0); SIL.audio.engine(false, 0); try { SIL.police.sirenSound(0); } catch (e) { /* */ }
    const d = SIL.data.chars[G.cur.id], nm = d ? d.name : 'Du';
    const txt = cause === 'thirst' ? nm + ' ist verdurstet. Ohne Wasser hält ein Körper nur wenige Tage durch – Trinken gehört zum Leben in Sillia dazu.' : cause === 'crash' ? nm + ' hat den Unfall nicht überlebt. Zu schnell, zu hart, kein Sicherheitsnetz.' : nm + ' ist verhungert. Iss regelmäßig – Kühlschrank, Gasthaus und Bäcker sind nie weit.';
    UI.setHudVisible(false); UI.els.drive.classList.add('hidden'); UI.prompt(null);
    const root = document.createElement('div'); root.id = 'death';
    const hasSave = !!(SIL.save.read && (SIL.save.read('auto') || SIL.save.read('1')));
    root.innerHTML = '<h1>GESTORBEN</h1><p>' + txt + '</p><div class="row"></div>';
    if (G.flags.life) { root.innerHTML = '<h1>BEWUSSTLOS</h1><p>' + txt.replace(' ist verdurstet.', ' ist zusammengebrochen.').replace(' ist verhungert.', ' ist zusammengebrochen.') + ' Der Rettungsdienst bringt dich ins Krankenhaus – die Behandlung kostet Geld.</p><div class="row"></div>'; const rw = root.querySelector('.row'), b1 = document.createElement('button'); b1.textContent = 'Im Krankenhaus aufwachen'; b1.onclick = () => { root.remove(); SIL.life.respawn(cause); }; rw.appendChild(b1); const b2 = document.createElement('button'); b2.textContent = 'Zum Titel'; b2.onclick = () => { root.remove(); G.dead = false; G.toTitle(); }; rw.appendChild(b2); document.getElementById('ui').appendChild(root); return; }
    const row = root.querySelector('.row'), mk = (t, f) => { const b = document.createElement('button'); b.textContent = t; b.onclick = () => { root.remove(); f(); }; row.appendChild(b); };
    if (hasSave) mk('Letzten Spielstand laden', () => { G.dead = false; G.loadGame(SIL.save.read('auto') ? 'auto' : '1'); });
    mk('Neu beginnen', () => { G.dead = false; G.newGame(); });
    mk('Zum Titel', () => { G.dead = false; G.toTitle(); });
    document.getElementById('ui').appendChild(root);
  };
  G.faint = function () {
    G.fainting = true; UI.fade(true, 600);
    setTimeout(() => {
      G.skip(8 * 60, true); G.cur.needs.energy = 55; S.apply(G.cur, { mood: -12, stress: 12, hunger: -20 });
      if (G.scene.kind === 'out' || true) { const b = G.scenes.sillian.map.buildings.find(x => x.id === G.home.bid); G.drivingVeh = null; G.curP().hidden = false; G.enterInterior('home', 'home', 'sillian', b, { spawnChar: 'B' }); }
      UI.fade(false, 800); UI.toast('Du bist vor Erschöpfung zusammengebrochen und zu Hause aufgewacht. Schlaf rechtzeitig!', 'bad'); G.fainting = false;
    }, 700);
  };
  // Zeit überspringen (Schlaf/Arbeit/Zug)
  G.skip = function (minutes, sleeping) {
    const step = 10; let left = minutes;
    while (left > 0) { const d = Math.min(step, left); S.advance(G, d); S.tick(G.cur, d, { sleeping: !!sleeping }); left -= d; SIL.NPCs.warp = true; SIL.NPCs.update(G, d * 0.6); SIL.NPCs.warp = false; }
    G.env.night = G.scene.kind === 'in' ? 0 : S.night(G.min);
  };
  G.addSms = function (from, text) { G.sms.push({ from, text, time: S.dayName(G).slice(0, 2) + ' ' + S.clockText(G) }); SIL.audio.sfx('phone'); UI.toast('📱 Neue Nachricht von ' + from, 'info'); };
  G.addTrust = function (n) { G.cur.trust = U.clamp((G.cur.trust || 50) + n, 0, 100); G.flags.trust = G.cur.trust; };
  G.unlockChar = function (id) { G.chars[id].unlocked = true; SIL.NPCs.remove(id); if (id === 'maria') { G.chars.maria.loc = { s: 'in', map: 'sillian', interior: 'home', place: 'home' }; } UI.toast(SIL.data.chars[id].name + ' ist jetzt spielbar (Tab).', 'good'); };
  G.cycleChar = function () {
    const list = SIL.data.charOrder.filter(id => G.chars[id].unlocked); if (list.length < 2) { UI.toast('Noch keine weitere Figur freigeschaltet.', 'info'); return; }
    if (G.drivingVeh) { UI.toast('Steig zuerst aus dem Auto aus.', 'info'); return; }
    const next = list[(list.indexOf(G.cur.id) + 1) % list.length]; G.switchChar(next);
  };
  G.switchChar = function (id) {
    if (id === G.cur.id) return; const old = G.curP(); G.cur.x = old.x; G.cur.y = old.y;
    // alte Figur bleibt, wo sie ist
    const nc = G.chars[id]; G.cur = nc; const p = G.curP(); const home = G.scenes.sillian.map.buildings.find(b => b.id === G.home.bid);
    if (!nc.loc || nc.loc.s === 'away') nc.loc = { s: 'in', map: 'sillian', interior: 'home', place: 'home' };
    if (nc.loc.s === 'in' && nc.loc.place) { const bb = nc.loc.place === 'home' ? home : (SIL.NPCs.idx[nc.loc.place] || {}).b; G.outRef = { map: nc.loc.map || 'sillian', b: bb || home, placeId: nc.loc.place }; G.enterInterior(nc.loc.interior, nc.loc.place, nc.loc.map, bb || home, nc.x ? {} : {}); if (nc.x) { p.x = nc.x; p.y = nc.y; } }
    else { G.switchMap(nc.loc.map || 'sillian', nc.x || home.front.x, nc.y || home.front.y); p.x = nc.x; p.y = nc.y; p.hidden = false; }
    UI.toast('Du spielst jetzt ' + SIL.data.chars[id].name + '.', 'good'); UI.hud(G);
  };
  G.menuKeys = function () { if (UI.modalOpen && !UI.els.modal.querySelector('.title') && !UI.els.modal.querySelector('.houses') && I.anyPressed(['Escape'])) UI.closeSub(); };

  /* ================= Rendering ================= */
  G.render = function () {
    if (SIL.r3d && SIL.r3d.frame()) return;
    const ctx = E.ctx, cam = G.cam, W = cam.vw, H = cam.vh;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#0c1218'; ctx.fillRect(0, 0, E.canvas.width, E.canvas.height);
    const sc = G.scene; if (!sc) return;
    if (G.mode === 'title') { const t = G.t; cam.zoom = cam.baseZoom * 0.9; cam.x = 4900 + Math.sin(t * 0.05) * 220; cam.y = 3880 + Math.cos(t * 0.04) * 120; G.env.night = 0.25; }
    cam.apply(ctx, E.dpr);
    const env = G.env; env.zoom = cam.zoom;
    sc.render(ctx, cam, env);
    const v = cam.view(80), list = [];
    sc.collect(v, list);
    if (sc.kind === 'out') {
      for (const veh of Object.values(G.vehicles)) if (veh.map === G.outMap && veh.x > v.x0 - 100 && veh.x < v.x1 + 100 && veh.y > v.y0 - 100 && veh.y < v.y1 + 100) { veh.sy = veh.y; list.push(veh); }
      const tr = G.traffic[G.outMap]; if (tr) for (const c of tr.cars) if (c.x > v.x0 - 120 && c.x < v.x1 + 120 && c.y > v.y0 - 120 && c.y < v.y1 + 120) { c.sy = c.y; list.push(c); }
      for (const pv of SIL.police.units) { const q = pv.veh; if (q.x > v.x0 - 120 && q.x < v.x1 + 120 && q.y > v.y0 - 120 && q.y < v.y1 + 120) { q.sy = q.y; list.push(q); } }
      for (const p of SIL.police.people) { p.sy = p.y; list.push(p); }
      for (const q of SIL.gang.vehicles()) { q.sy = q.y; list.push(q); }
      if (SIL.jobs) for (const q of SIL.jobs.entities(G)) { q.sy = q.y; list.push(q); }
      if (SIL.net) { for (const q of SIL.net.vehicles(G)) { q.sy = q.y; list.push(q); } for (const q of SIL.net.entities(G)) { q.sy = q.y; list.push(q); } }
      if (SIL.pets) for (const q of SIL.pets.entities(G)) { q.sy = q.y; list.push(q); }
      if (SIL.park) for (const q of SIL.park.drawables(G, v)) list.push(q);
      for (const p of SIL.NPCs.outdoor(G)) { p.sy = p.y; list.push(p); }
      for (const o of G.extra) { o.sy = o.y; list.push(o); }
      if (SIL.events) for (const o of SIL.events.entities(G)) list.push(o);
      if (SIL.encounters) for (const o of SIL.encounters.list) { o.sy = o.y; list.push(o); }
      for (const id in G.chars) { const c = G.chars[id]; if (id !== G.cur.id && c.unlocked && c.loc && c.loc.s === 'out' && c.loc.map === G.outMap) { const pp = G.people[id]; pp.sy = pp.y; list.push(pp); } }
    } else { for (const p of sc.npcs || []) { p.sy = p.y; list.push(p); } if (SIL.net) for (const q of SIL.net.entities(G)) { q.sy = q.y; list.push(q); } if (SIL.pets) for (const q of SIL.pets.entities(G)) { q.sy = q.y; list.push(q); } }
    const cp = G.cur ? G.curP() : null; if (cp && !cp.hidden && G.mode === 'play') { cp.sy = cp.y; list.push(cp); }
    if (SIL.stage) SIL.stage.prepare(list, 0.016);
    list.sort((a, b) => a.sy - b.sy);
    for (const o of list) o.draw(ctx, env);
    if (sc.pool && SIL.swim) SIL.swim.drawFx(ctx, sc);
    // Zielmarker
    if (G.mode === 'play' && !G.cine) G.drawMarkers(ctx);
    if (SIL.gang.bullets.length) SIL.gang.draw2d(ctx);
    // Screen-Space
    ctx.setTransform(E.dpr, 0, 0, E.dpr, 0, 0);
    if (sc.kind === 'out') G.renderAtmos(ctx, cam, W, H);
    else sc.overlay(ctx, W, H, env);
  };
  G.drawMarkers = function (ctx) {
    const t = G.targetPos(); if (!t || t.map !== G.outMap || G.scene.kind !== 'out' || G.drivingVeh) return; const pp = G.playerPos(); if (Math.hypot(t.x - pp.x, t.y - pp.y) > 900) return;
    const pulse = 1 + Math.sin(G.t * 4) * 0.12;
    ctx.save(); ctx.translate(t.x, t.y - 26); ctx.scale(pulse, pulse); ctx.fillStyle = '#e8b64a'; ctx.strokeStyle = '#222'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 20); ctx.lineTo(-14, -6); ctx.arc(0, -8, 14, Math.PI, 0); ctx.lineTo(0, 20); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(0, -8, 5, 0, 6.3); ctx.fill(); ctx.restore();
  };
  G.renderAtmos = function (ctx, cam, W, H) {
    const env = G.env, n = env.night;
    // Dunkelheit mit Lichtquellen
    if (n > 0.04) {
      let d = G.darkCv; if (!d || d.width !== Math.floor(W) || d.height !== Math.floor(H)) { d = G.darkCv = document.createElement('canvas'); d.width = Math.floor(W); d.height = Math.floor(H); G.darkCtx = d.getContext('2d'); }
      const g = G.darkCtx; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, d.width, d.height); g.fillStyle = 'rgba(6,12,34,' + (0.74 * n) + ')'; g.fillRect(0, 0, d.width, d.height);
      g.globalCompositeOperation = 'destination-out';
      const light = (x, y, r, a) => { const s = cam.toScreen(x, y), rr = r * cam.zoom; if (s.x < -rr || s.y < -rr || s.x > W + rr || s.y > H + rr) return; const gr = g.createRadialGradient(s.x, s.y, 0, s.x, s.y, rr); gr.addColorStop(0, 'rgba(0,0,0,' + a + ')'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(s.x, s.y, rr, 0, 6.3); g.fill(); };
      const v = cam.view(100);
      for (const p of G.scene.props) if (p.t === 'lamp' && p.x > v.x0 && p.x < v.x1 && p.y > v.y0 && p.y < v.y1) light(p.x, p.y - 30, 170, 0.95);
      for (const b of G.scene.map.buildings) if (b.lit && b.x + b.w > v.x0 && b.x < v.x1 && b.y + b.h > v.y0 && b.y < v.y1) light(b.x + b.w / 2, b.y + b.h + 20, 160, 0.7);
      const cp = G.playerPos(); light(cp.x, cp.y, 130, 0.55);
      const dv = G.drivingVeh; if (dv) { const c = Math.cos(dv.a), s2 = Math.sin(dv.a); for (const k of [1, 2, 3]) light(dv.x + c * (60 + k * 55), dv.y + s2 * (60 + k * 55), 110 + k * 25, 0.8); }
      const tr = G.traffic[G.outMap]; if (tr) for (const car of tr.cars) { if (car.x < v.x0 || car.x > v.x1 || car.y < v.y0 || car.y > v.y1) continue; const c = Math.cos(car.a), s2 = Math.sin(car.a); light(car.x + c * 90, car.y + s2 * 90, 120, 0.8); }
      ctx.drawImage(d, 0, 0, W, H);
    }
    if (env.fog) { ctx.fillStyle = 'rgba(190,200,210,' + 0.28 * env.fog + ')'; ctx.fillRect(0, 0, W, H); }
    if (env.rain || env.snow > 0.15 && G.weather.type === 'snow') G.drawParticles(ctx, W, H, G.weather.type);
  };
  G.drawParticles = function (ctx, W, H, type) {
    const P = G.particles; if (P.length < 220) for (let i = P.length; i < 220; i++) P.push({ x: Math.random() * W, y: Math.random() * H, s: 0.5 + Math.random(), p: Math.random() * 6 });
    const dt = 1 / 60;
    ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.strokeStyle = 'rgba(180,200,230,.5)'; ctx.lineWidth = 1;
    for (const q of P) {
      if (type === 'rain') { q.y += 900 * dt * q.s; q.x -= 120 * dt; ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(q.x + 5, q.y - 14); ctx.stroke(); }
      else { q.y += 60 * dt * q.s; q.x += Math.sin(G.t + q.p) * 0.5; ctx.fillRect(q.x, q.y, 2.2 * q.s, 2.2 * q.s); }
      if (q.y > H) { q.y = -10; q.x = Math.random() * W; } if (q.x < 0) q.x = W;
    }
  };

  /* ================= Ziele / GPS / Minimap ================= */
  G.targetPos = function () {
    let t = G.gps ? G.gps : SIL.Quest.target(G);
    if (!t) return null;
    if (t.x != null && t.map) return t;
    if (t.home) { const b = (SIL.NPCs.idx.home || {}).b; return b ? { map: 'sillian', x: b.front.x, y: b.front.y } : null; }
    if (t.place) { const i = SIL.NPCs.idx[t.place]; return i ? { map: i.map, x: i.b.front.x, y: i.b.front.y } : null; }
    if (t.x != null) return { map: 'sillian', x: t.x, y: t.y };
    return null;
  };
  G.gpsList = () => ['home', 'baeckerei', 'spar', 'billa', 'hofer', 'mpreis', 'bank', 'apotheke', 'polizei', 'gemeinde', 'casale', 'gasthof', 'cafe', 'bar', 'kino', 'disco', 'bad', 'bahnhof', 'omv', 'schule', 'volksschule', 'feuerwehr', 'rotkreuz', 'firma', 'lager', 'lienz_bahnhof'].filter(id => SIL.data.places[id] && SIL.NPCs.idx[id]);
  G.setGps = function (id) { const i = SIL.NPCs.idx[id]; if (!i) return; G.gps = { map: i.map, x: i.b.front.x, y: i.b.front.y, label: SIL.data.places[id].name }; UI.toast('GPS: ' + G.gps.label, 'info'); };
  G.setGpsXY = function (x, y, label) { G.gps = { map: 'sillian', x, y, label }; UI.toast('GPS-Ziel gesetzt.', 'info'); };
  // Navi: Route wird nur auf der Minimap/Karte gezeigt (kein Pfeil/keine Leiste mehr im Bild)
  G.navTarget = function () {
    const t = G.targetPos(); if (!t) return null;
    if (G.scene.kind === 'in') { const d = G.scene.exitDoor || G.scene.spawn; return { x: d.x, y: d.y, label: 'Ausgang', indoor: true }; }
    let tx = t.x, ty = t.y, label = (G.gps && G.gps.label) || 'Ziel';
    if (t.map !== G.outMap) { tx = G.outMap === 'sillian' ? G.scene.w - 60 : 60; ty = G.scene.map.b100y ? G.scene.map.b100y(tx) : G.scene.h / 2; label = t.map === 'lienz' ? 'Lienz (B100 Ost)' : 'Sillian (B100 West)'; }
    return { x: tx, y: ty, label };
  };
  G.updateGps = function () {
    const el = UI.els.gps, nt = G.mode === 'play' && !G.cine ? G.navTarget() : null; if (!nt) { el.classList.add('hidden'); G.route = null; return; }
    const p = G.playerPos(), d = Math.hypot(nt.x - p.x, nt.y - p.y);
    el.classList.remove('hidden'); el.textContent = '➤ ' + nt.label + ' · ' + (d > 1000 ? (d * 0.0005).toFixed(1) + ' km' : Math.round(d * 0.5) + ' m');
    if (nt.indoor || G.scene.kind !== 'out' || !G.scene.nav) { G.route = null; return; }
    const r = G.route, moved = !r || Math.hypot(r.px - p.x, r.py - p.y) > 60, changed = !r || r.tx !== nt.x || r.ty !== nt.y || r.map !== G.outMap;
    if (changed || (moved && G.t - r.t > 1.0)) {
      let pts = null; try { pts = G.scene.nav.path(p.x, p.y, nt.x, nt.y); } catch (e) { pts = null; }
      G.route = { pts: pts || [[p.x, p.y], [nt.x, nt.y]], t: G.t, px: p.x, py: p.y, tx: nt.x, ty: nt.y, map: G.outMap };
    }
  };
  G.drawRoute = function (g, ox, oy, k, w, clip) {
    const r = G.route; if (!r || r.map !== G.outMap || !r.pts) return; const p = G.playerPos();
    g.save(); g.lineJoin = 'round'; g.lineCap = 'round'; g.beginPath(); g.moveTo(ox + (p.x) * k, oy + (p.y) * k);
    // ab dem nächstgelegenen Wegpunkt zeichnen (der Rest vor dem Spieler entfällt)
    let b = 0, bd = 1e9; r.pts.forEach((q, i) => { const dd = Math.hypot(q[0] - p.x, q[1] - p.y); if (dd < bd) { bd = dd; b = i; } });
    for (let i = Math.min(b + 1, r.pts.length - 1); i < r.pts.length; i++) g.lineTo(ox + r.pts[i][0] * k, oy + r.pts[i][1] * k);
    g.strokeStyle = 'rgba(10,14,20,.9)'; g.lineWidth = w + 3; g.stroke(); g.strokeStyle = '#ffd23f'; g.lineWidth = w; g.stroke(); g.restore();
  };
  G.drawMini = function () {
    const cv = UI.els.mini, g = cv.getContext('2d'), sc = G.scene; g.clearRect(0, 0, 180, 180); g.fillStyle = '#0c1218'; g.fillRect(0, 0, 180, 180);
    const p = G.playerPos();
    if (sc.kind === 'out') {
      if (!sc.mini) sc.mini = sc.buildMini(0.07); const mi = sc.mini, k = 0.07, R = G.drivingVeh ? 1000 : 650, m2 = 90 / R;
      g.drawImage(mi, (p.x - R) * k, (p.y - R) * k, R * 2 * k, R * 2 * k, 0, 0, 180, 180);
      g.save(); g.beginPath(); g.arc(90, 90, 88, 0, 6.3); g.clip();
      G.drawRoute(g, 90 - p.x * m2, 90 - p.y * m2, m2, 4);
      const t = G.targetPos(); if (t && t.map === G.outMap) { let dx = (t.x - p.x) * m2, dy = (t.y - p.y) * m2; const m = Math.hypot(dx, dy); if (m > 80) { dx *= 80 / m; dy *= 80 / m; } g.fillStyle = '#e8b64a'; g.beginPath(); g.arc(90 + dx, 90 + dy, 6, 0, 6.3); g.fill(); g.strokeStyle = '#222'; g.lineWidth = 2; g.stroke(); }
      if (SIL.police && SIL.police.level > 0) for (const d of SIL.police.minimap()) { const dx = (d.x - p.x) * m2, dy = (d.y - p.y) * m2; if (Math.hypot(dx, dy) > 84) continue; const f = Math.floor(performance.now() / 300) % 2; g.fillStyle = d.car ? (f ? '#3a6aff' : '#ff4040') : '#6a8aff'; g.beginPath(); g.arc(90 + dx, 90 + dy, d.car ? 4.5 : 3, 0, 6.3); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1; g.stroke(); }
      g.restore();
    } else { const sc2 = Math.min(176 / sc.w, 176 / sc.h); g.drawImage(sc.cache, 2, 2, sc.w * sc2, sc.h * sc2); g.fillStyle = '#c8372d'; g.beginPath(); g.arc(2 + p.x * sc2, 2 + p.y * sc2, 3.5, 0, 6.3); g.fill(); return; }
    // Spieler mit Blickrichtung
    const a = G.drivingVeh ? G.drivingVeh.a : ({ r: 0, d: Math.PI / 2, l: Math.PI, u: -Math.PI / 2 })[G.curP().dir] || 0;
    g.save(); g.translate(90, 90); g.rotate(a); g.fillStyle = '#c8372d'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(9, 0); g.lineTo(-6, 6); g.lineTo(-3, 0); g.lineTo(-6, -6); g.closePath(); g.fill(); g.stroke(); g.restore();
  };

  /* ================= Speichern / Laden ================= */
  G.snapshot = function () {
    const p = G.curP(); G.cur.x = p.x; G.cur.y = p.y; G.cur.dir = p.dir;
    const chars = {}; for (const id in G.chars) { const c = G.chars[id]; chars[id] = { money: c.money, needs: c.needs, inv: c.inv, unlocked: c.unlocked, loc: c.loc, x: c.x, y: c.y, trust: c.trust, health: c.health }; }
    const veh = {}; for (const id in G.vehicles) { const v = G.vehicles[id]; if (v.jobVeh) continue; veh[id] = { x: v.x, y: v.y, a: v.a, fuel: v.fuel, dmg: v.dmg, map: v.map, color: v.color, plate: v.plate, type: v.type, stolen: v.stolen, name: v.name, owner: v.owner, bought: v.bought, price: v.price, admin: v.admin }; }
    return { min: G.min, day: G.day, weather: G.weather, flags: G.flags, q: G.q, sms: G.sms.slice(-40), bank: G.bank, fridge: G.fridge, home: G.home, cur: G.cur.id, chars, veh, driving: G.drivingVeh ? (Object.keys(G.vehicles).find(k => G.vehicles[k] === G.drivingVeh) || G.cur.id) : null, wanted: SIL.police.snapshot(), outMap: G.outMap, indoor: G.scene.kind === 'in' ? { interior: G.scene.id, place: G.scene.placeId } : null, px: p.x, py: p.y };
  };
  G.lifeSlot = () => G.flags.life ? (G.flags.life.world ? SIL.save.worldSlot(G.flags.life.world) : 'life') : 'auto';
  G.saveGame = function (slot) {
    if (G.flags.life && slot === 'auto') slot = G.lifeSlot();
    if (SIL.jobs && SIL.jobs.active) { UI.toast('Während des Dienstes nicht speichern – erst Schicht beenden.', 'info'); return; }
    if (G.mode !== 'play' || SIL.gang.active) { if (SIL.gang.active) UI.toast('Jetzt keine Zeit zum Speichern!', 'info'); return; } const m = { label: G.cur.id.charAt(0).toUpperCase() + G.cur.id.slice(1) + ' – ' + S.dayName(G) + ' ' + S.clockText(G) + ' – ' + S.fmt(G.cur.money) };
    const ok = SIL.save.write(slot, G.snapshot(), m); if (ok && G.flags.life && G.flags.life.world && slot === G.lifeSlot()) SIL.save.touchWorld(G.flags.life.world); UI.toast(ok ? 'Gespeichert (' + (slot === 'auto' ? 'Autospeicher' : 'Slot ' + slot) + ').' : 'Speichern fehlgeschlagen.', ok ? 'good' : 'bad');
  };
  G.autoSave = function () { if (G.mode === 'play' && !SIL.gang.active && !(SIL.jobs && SIL.jobs.active)) SIL.save.write(G.lifeSlot(), G.snapshot(), { label: (G.flags.life ? 'Online-Leben ' : '') + G.cur.id + ' – ' + S.dayName(G) + ' ' + S.clockText(G) + ' – ' + S.fmt(G.cur.money) }); if (G.flags.life && G.flags.life.world) SIL.save.touchWorld(G.flags.life.world); };
  G.autoSaveSoon = function () { clearTimeout(G._as); G._as = setTimeout(() => G.autoSave(), 500); };
  G.loadGame = function (slot) {
    const r = SIL.save.read(slot); if (!r) { UI.toast('Kein Spielstand.', 'bad'); return; } const s = r.state;
    UI.els.modal.classList.remove('titlebg'); UI.closeModal(); UI.closeDialog(); if (G.cine) G.endCine(true);
    G.resetState(); G.min = s.min; G.day = s.day; G.weather = s.weather; G.flags = s.flags; G.q = s.q; G.sms = s.sms || []; G.bank = s.bank; G.fridge = s.fridge; G.home = s.home;
    for (const id in s.chars) Object.assign(G.chars[id], s.chars[id]);
    G.cur = G.chars[s.cur]; SIL.NPCs.index(G); if (G.flags.life && SIL.life) SIL.life.identity(G);
    for (const id in s.veh) { G.vehicles[id] = new SIL.Vehicle(Object.assign({ owner: id }, s.veh[id])); G.vehicles[id].v = 0; }
    SIL.NPCs.init(G); SIL.police.restore(s.wanted); SIL.encounters.clear(); G._evDay = undefined; G.mode = 'play'; G.drivingVeh = null;
    const p = G.curP(); const home = G.scenes.sillian.map.buildings.find(b => b.id === G.home.bid);
    S.weatherEnv(G, G.env, 100); G.env.snow = G.weather.type === 'snow' ? 1 : 0;
    if (s.indoor) { const bb = s.indoor.place === 'home' ? home : (SIL.NPCs.idx[s.indoor.place] || {}).b || home; G.outRef = { map: G.cur.loc.map || 'sillian', b: bb, placeId: s.indoor.place }; G.scene = null; G.enterInterior(s.indoor.interior, s.indoor.place, G.cur.loc.map || 'sillian', bb); p.x = s.px; p.y = s.py; }
    else { G.switchMap(s.outMap || 'sillian', s.px, s.py); p.hidden = false; if (s.driving) { const v = G.vehicles[s.driving]; if (v) { G.drivingVeh = v; p.hidden = true; } } }
    p.dir = G.cur.dir || 'd'; UI.setHudVisible(true); UI.hud(G); G.cam.snap(p.x, p.y); UI.toast('Spielstand geladen.', 'good');
  };
})();
