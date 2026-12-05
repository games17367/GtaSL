/* Fluchtfahrt in der echten Spielwelt (Prolog): Verfolger-Fahrzeuge fahren auf dem Straßennetz hinter dir her,
   rammen und schießen; nach einiger Zeit schaltet sich die Polizei dazu. Läuft komplett im normalen Open-World-Spiel. */
(function () {
  'use strict';
  const SIL = window.SIL, Gn = SIL.gang = { active: null, units: [], bullets: [] };
  const G = () => SIL.G, dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  Gn.vehicles = () => Gn.units.map(u => u.veh);

  function hud() {
    let e = document.getElementById('gangHud');
    if (!e) { e = document.createElement('div'); e.id = 'gangHud'; (document.getElementById('ui') || document.body).appendChild(e); }
    return e;
  }
  function hudOff() { const e = document.getElementById('gangHud'); if (e) e.remove(); }

  function spawnPursuers(o) {
    Gn.units = [];
    for (const d of o.pursuers) {
      const v = new SIL.Vehicle({ type: d.type || 'hatch', color: d.color || '#16181c', owner: 'gang', name: 'Verfolger', plate: 'KL 6' + Math.floor(100 + Math.random() * 800), x: d.x, y: d.y, a: d.a || 0, parked: false });
      v.map = G().outMap; v.fuel = 99; v.lights = true;
      Gn.units.push({ veh: v, kind: d.kind || 'ram', path: null, pi: 0, pathT: 0, stuckT: 0, rev: 0, last: { x: v.x, y: v.y }, cd: 1.5 + Math.random(), delay: d.delay || 0 });
    }
    Gn.bullets = [];
  }

  /* Start: Wagen bereitstellen, Spieler steigt (animiert) ein, dann beginnt die Flucht */
  Gn.begin = function (o) {
    if (SIL.autoWin) { setTimeout(() => { if (o.done) o.done({ win: true, auto: true }); }, 30); return; }   // Testmodus wie bei den Minispielen
    const g = G(), p = g.curP(); Gn.clear();
    const c = o.car, v = new SIL.Vehicle({ type: c.type || 'hatch', color: c.color || '#2d5aa0', owner: 'flucht', name: 'Fluchtwagen', plate: 'LZ 114 FK', x: c.x, y: c.y, a: c.a || 0, parked: false });
    v.map = g.outMap; v.fuel = 45; g.vehicles.flucht = v;
    const side = Math.sin(v.a) >= 0 ? 1 : -1; if (Math.hypot(p.x - v.x, p.y - v.y) > 140) { p.x = v.x + 40 * side; p.y = v.y + 30; }
    p.hidden = false; g.drivingVeh = null;
    g.gps = { map: g.outMap, x: o.goal.x, y: o.goal.y, label: o.goal.label || 'Ziel' };
    document.body.classList.add('gangmission');
    Gn.active = { o, car: v, phase: 'enter', t: 0, fails: 0, stuckT: 0, policeOn: false, announced: false, done: false };
    Gn.units = []; Gn.bullets = [];
    g.enterCar(v, { onDone: () => { Gn.active.phase = 'run'; Gn.active.t = 0; spawnPursuers(o); SIL.ui.toast(o.start || 'Los! Raus aus Sillia – die Verfolger sind hinter dir.', 'bad'); } });
  };

  Gn.clear = function () {
    Gn.units = []; Gn.bullets = []; hudOff(); document.body.classList.remove('gangmission'); const a = Gn.active; Gn.active = null;
    if (a) { const g = G(); if (!a.keep && g.vehicles.flucht === a.car) delete g.vehicles.flucht; }
  };

  function retry(msg) {
    const a = Gn.active, g = G(), o = a.o; a.fails++; a.t = 0; a.policeOn = false; a.stuckT = 0;
    SIL.police.clear(); SIL.police.units = []; SIL.police.people = []; SIL.ui.toast(msg + ' – noch einmal!', 'bad');
    const v = a.car; v.x = o.car.x; v.y = o.car.y; v.a = o.car.a || 0; v.v = 0; v.dmg = 0; v.fuel = 45;
    spawnPursuers(o); if (a.fails >= 2) for (const u of Gn.units) u.easy = true;
  }

  function finish(win) {
    const a = Gn.active, g = G(); if (!a || a.done) return; a.done = true;
    const done = a.o.done, dmg = a.car.dmg; if (win) { a.keep = true; const c = a.car; c.stolen = true; c.parked = true; c.v = 0; c.name = 'Fluchtwagen'; }
    SIL.ui.fade(true, 500);
    setTimeout(() => {
      SIL.police.clear(); SIL.police.units = []; SIL.police.people = []; SIL.police.setStars();
      const p = g.curP(); const v = a.car; p.x = v.x; p.y = v.y; p.hidden = false; g.drivingVeh = null; SIL.audio.engine(false, 0);
      g.gps = null; Gn.clear(); SIL.ui.fade(false, 500); if (done) done({ win, dmg });
    }, 600);
  }

  Gn.update = function (dt) {
    const a = Gn.active; if (!a || a.done) return; const g = G(), sc = g.scene; if (!sc || sc.kind !== 'out') return;
    const v = a.car; if (a.phase !== 'run' || g.drivingVeh !== v) return;
    a.t += dt;
    // Polizei schaltet sich später dazu
    if (!a.policeOn && a.o.policeAt && a.t > a.o.policeAt) { a.policeOn = true; SIL.police.raise(a.o.policeHeat || 85, v, true); SIL.ui.toast('Funk: „Alle Einheiten – Fluchtfahrzeug Richtung Ortsausgang!“', 'info'); }
    const pr = { x: v.x, y: v.y }, tr = g.traffic[g.outMap]; let close = 1e9;
    for (const u of Gn.units) {
      const w = u.veh; if (u.delay > 0) { u.delay -= dt; continue; }
      const d = dist(w, pr); close = Math.min(close, d);
      const goal = { x: pr.x + Math.cos(v.a) * v.v * 0.4, y: pr.y + Math.sin(v.a) * v.v * 0.4 };
      const inp = SIL.police.driveAI(u, dt, sc, goal, true, true);
      w.update(dt, inp, sc, null); if (tr) tr.collide(w, g); w.lights = true; w.dmg = Math.min(w.dmg, 40);
      // Gummiband: zu weit weg → aufholen; leichter Modus nach Fehlversuchen: nie schneller als der Spieler
      if (d > 650 && w.v < 400 && !u.easy) w.v += 140 * dt;
      if (u.easy && w.v > v.v * 0.95 + 40) w.v *= 0.985;
      // Rammen / Schießen
      const h = SIL.police.carCollide(v, w);
      if (h) { const imp = Math.abs(v.v - w.v) * 0.7 + 40, k = Math.min(h.ov, 12); v.x += h.nx * k * 0.6; v.y += h.ny * k * 0.6; w.x -= h.nx * k * 0.4; w.y -= h.ny * k * 0.4; v.v *= 0.96; if (imp > 55 && (u.hitCd || 0) <= 0) { u.hitCd = 1; v.dmg = Math.min(100, v.dmg + Math.min(u.easy ? 3 : 6, imp * 0.05)); g.onCrash(v, imp, w); } }
      u.hitCd = (u.hitCd || 0) - dt;
      u.cd -= dt;
      if (u.kind === 'shoot' && u.cd <= 0 && d < 380 && d > 70) {
        u.cd = u.easy ? 1.9 : 1.1; const ax = pr.x + Math.cos(v.a) * v.v * d / 650 - w.x, ay = pr.y + Math.sin(v.a) * v.v * d / 650 - w.y, an = Math.atan2(ay, ax) + (Math.random() - 0.5) * 0.16;
        Gn.bullets.push({ x: w.x + Math.cos(w.a) * 14, y: w.y + Math.sin(w.a) * 14, vx: Math.cos(an) * 720, vy: Math.sin(an) * 720, t: 0.8 }); try { SIL.audio.sfx('shot'); } catch (e) { /* */ }
      }
    }
    for (const b of Gn.bullets) {
      b.x += b.vx * dt; b.y += b.vy * dt; b.t -= dt;
      if (Math.hypot(b.x - v.x, b.y - v.y) < 24) { b.t = 0; v.dmg = Math.min(100, v.dmg + (Gn.units.some(u => u.easy) ? 1.5 : 3)); g.cam.shake(3, 0.15); try { SIL.audio.sfx('crash'); } catch (e) { /* */ } }
      else if (sc.blocked(b.x, b.y, 1)) b.t = 0;
    }
    Gn.bullets = Gn.bullets.filter(b => b.t > 0);
    // Niederlage: Wagen kaputt oder eingekeilt
    const stuck = v.kmh < 12 && close < 70; a.stuckT = stuck ? a.stuckT + dt : Math.max(0, a.stuckT - dt);
    if (v.dmg >= 95) return retry('Dein Wagen ist hinüber');
    if (a.stuckT > 2.6) return retry('Sie haben dich eingekeilt');
    if (v.fuel < 4) v.fuel = 30;
    // Ziel erreicht
    const gd = dist(v, a.o.goal); if (gd < (a.o.goal.r || 140)) return finish(true);
    // HUD (4×/s)
    a.hudT = (a.hudT || 0) - dt; if (a.hudT <= 0) {
      a.hudT = 0.25; const e = hud(); const hp = Math.round(100 - v.dmg);
      e.innerHTML = '<b>FLUCHT</b> · ' + (gd >= 1000 ? (gd / 1000).toFixed(1) + ' km' : Math.round(gd / 10) * 10 + ' m') + '<br><small>Verfolger ' + (close < 1e8 ? Math.round(close / 10) * 10 + ' m' : '–') + ' · Wagen ' + hp + ' %</small>';
    }
  };

  Gn.draw2d = function (ctx) {
    for (const b of Gn.bullets) { ctx.strokeStyle = 'rgba(255,220,120,.95)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - b.vx * 0.03, b.y - b.vy * 0.03); ctx.stroke(); }
  };
})();
