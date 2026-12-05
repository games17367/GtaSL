/* Hallenbad: echtes Schwimmen im Becken (Brust, Kraul, Rücken, Tauchen, Treten) mit Schwimm-Animation,
   Bahnenzähler, Tauchringen, Wellen/Wasserspiegelungen und lebendigem Bad (NPC-Schwimmer, Sitzende am Beckenrand, Plaudernde). */
(function () {
  'use strict';
  const SIL = window.SIL, U = SIL.util, S = SIL.Sim, I = SIL.input, UI = SIL.ui;
  const SW = SIL.swim = { ripples: [], bubbles: [], rings: [], t: 0, splashes: [] };
  const G = () => SIL.G, TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a);
  const poolOf = sc => sc && sc.pool;
  SW.active = () => { const g = G(); return !!(g.swim && g.swim.on); };

  /* ---------- Einstieg / Ausstieg ---------- */
  SW.enter = function (g) {
    const sc = g.scene, pool = poolOf(sc), p = g.curP(); if (!pool || g.swim) return false;
    const nx = U.clamp(p.x, pool.x0 + 22, pool.x1 - 22), ny = U.clamp(p.y, pool.y0 + 22, pool.y1 - 22);
    const hd = ny <= pool.y0 + 30 ? Math.PI / 2 : ny >= pool.y1 - 30 ? -Math.PI / 2 : (p.x < (pool.x0 + pool.x1) / 2 ? 0 : Math.PI);
    p.x = nx; p.y = ny; p.swim = { style: 'treten', ph: 0, hd, dive: 0, spd: 0 };
    g.swim = { on: true, style: 'treten', back: false, wantDive: false, dive: 0, air: 10, laps: 0, side: null, t: 0, rings: 0, ringSets: 0, hd, tiredWarn: false, e0: g.cur.needs.energy, ringT: 0 };
    SW.newRings(pool); SW.splash(p.x, p.y, 1.4); SW.sfx('splash'); UI.toast('Du steigst ins Wasser. Pfeile/WASD: schwimmen · Shift: Kraul · R: Rückenlage · E: tauchen · E am Rand: raus', 'info'); return true;
  };
  SW.exit = function (g, why) {
    const sc = g.scene, pool = poolOf(sc), p = g.curP(), s = g.swim; if (!s) return;
    const dl = p.x - pool.x0, dr = pool.x1 - p.x, dt_ = p.y - pool.y0, db = pool.y1 - p.y, m = Math.min(dl, dr, dt_, db);
    if (m === dt_) { p.y = pool.y0 - 22; p.dir = 'u'; } else if (m === db) { p.y = pool.y1 + 22; p.dir = 'd'; } else if (m === dl) { p.x = pool.x0 - 22; p.dir = 'l'; } else { p.x = pool.x1 + 22; p.dir = 'r'; }
    if (sc.blocked(p.x, p.y, p.r)) { p.x = U.clamp(p.x, pool.x0 + 8, pool.x1 - 8); p.y = pool.y0 - 22; }
    p.swim = null; g.swim = null; SW.sfx('splash'); SW.splash(p.x, p.y, 0.8);
    const m_ = s.laps * 25; S.apply(g.cur, { hygiene: 12 + Math.min(20, s.laps * 3), mood: 4 + Math.min(8, s.laps), stress: -6 });
    UI.toast((why ? why + ' ' : '') + (s.laps ? 'Du bist ' + s.laps + ' Bahn' + (s.laps > 1 ? 'en' : '') + ' (' + m_ + ' m) geschwommen.' : 'Du steigst aus dem Wasser.') + (s.ringSets ? ' Tauchringe: ' + (s.ringSets * 3 + s.rings) + '.' : s.rings ? ' Tauchringe: ' + s.rings + '.' : ''), 'good');
    g.flags.swam = (g.flags.swam || 0) + 1;
  };
  SW.sfx = n => { try { SIL.mini.sfx(n); } catch (e) { /* */ } };
  SW.newRings = function (pool) { SW.rings = []; for (let i = 0; i < 3; i++) SW.rings.push({ x: rnd(pool.x0 + 50 + i * 150, pool.x0 + 130 + i * 150), y: rnd(pool.y0 + 30, pool.y1 - 30), got: false, ph: rnd(0, 6) }); };
  SW.splash = function (x, y, k) { for (let i = 0; i < 10 * (k || 1); i++) { const a = rnd(0, TAU), v = rnd(30, 90) * (k || 1); SW.splashes.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, z: 0, vz: rnd(40, 90), t: rnd(0.4, 0.8) }); } SW.ripples.push({ x, y, r: 4, a: 0.7, big: true }); };

  /* ---------- Spieler-Schwimmen ---------- */
  const SPEED = { brust: 62, kraul: 100, ruecken: 70, tauchen: 52, treten: 0 };
  const baseWalk = SIL.G.walkUpdate;
  SIL.G.walkUpdate = function (dt, p) { if (SW.active()) return SW.move(SIL.G, dt, p); return baseWalk.call(SIL.G, dt, p); };
  const baseInteract = SIL.G.interact;
  SIL.G.interact = function () {
    if (SW.active()) { const it = SIL.G._it; if (it && it.kind === 'obj' && it.o.special === 'poolexit') return baseInteract.call(SIL.G); if (it && it.kind === 'talk') return baseInteract.call(SIL.G); const s = SIL.G.swim; s.wantDive = !s.wantDive; SW.sfx(s.wantDive ? 'splash' : 'bubble'); return; }
    return baseInteract.call(SIL.G);
  };
  SW.move = function (g, dt, p) {
    const s = g.swim, ax = I.axis(), pool = poolOf(g.scene), c = g.cur, moving = !!(ax.x || ax.y);
    const run = I.anyDown(['ShiftLeft', 'ShiftRight']) && c.needs.energy > 12;
    if (I.pressed('KeyR') && s.dive < 0.2) { s.back = !s.back; SW.sfx('bubble'); }
    s.t += dt; s.dive += ((s.wantDive ? 1 : 0) - s.dive) * Math.min(1, dt * 3.2);
    const diving = s.dive > 0.55;
    if (diving) { s.air -= dt; if (s.air <= 0) { s.wantDive = false; UI.toast('Luft! Du tauchst auf.', 'info'); SW.sfx('splash'); } if (Math.random() < dt * 7) SW.bubbles.push({ x: p.x + rnd(-4, 4), y: p.y + rnd(-4, 4), r: rnd(1.5, 3.5), t: 0, life: rnd(0.8, 1.4), dx: rnd(-8, 8) }); }
    else s.air = Math.min(10, s.air + dt * 2.5);
    const style = diving ? 'tauchen' : !moving ? (s.back ? 'ruecken' : 'treten') : s.back ? 'ruecken' : run ? 'kraul' : 'brust';
    s.style = style; let target = moving ? SPEED[style] * (c.needs.energy < 20 ? 0.8 : 1) : 0;
    if (moving) { const ta = Math.atan2(ax.y, ax.x); let d = ta - s.hd; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; s.hd += Math.sign(d) * Math.min(Math.abs(d), dt * 7); }
    p.swim.spd += (target - p.swim.spd) * Math.min(1, dt * (moving ? 4 : 2.2));
    const sp = p.swim.spd; let moved = false;
    if (sp > 2) moved = p.tryMove(g.scene, Math.cos(s.hd) * sp * dt, Math.sin(s.hd) * sp * dt);
    if (sp > 2 && !moved) p.swim.spd *= 0.5;
    const w = p.swim; w.style = style; w.hd = s.hd; w.dive = s.dive; w.ph += dt * ({ brust: 4.2, kraul: 9, ruecken: 6.5, tauchen: 3.4, treten: 2.6 }[style]) * (0.6 + Math.min(1, sp / 80) * 0.7);
    p.moving = moved; p.x = p.x; SW.trail(p, dt, sp, style);
    // Bahnen
    if (pool) { const left = p.x < pool.x0 + 26, right = p.x > pool.x1 - 26; if (left) { if (s.side === 'r') { s.laps++; SW.lapFx(g, s, p); } s.side = 'l'; } else if (right) { if (s.side === 'l') { s.laps++; SW.lapFx(g, s, p); } s.side = 'r'; } }
    // Ringe
    for (const r of SW.rings) if (!r.got && s.dive > 0.6 && Math.hypot(r.x - p.x, r.y - p.y) < 22) { r.got = true; s.rings++; SW.sfx('good'); SW.splash(r.x, r.y, 0.5); S.apply(c, { mood: 2 }); if (SW.rings.every(q => q.got)) { s.ringSets++; s.rings = 0; S.apply(c, { mood: 6 }); UI.toast('Alle drei Tauchringe geborgen! Kurti klatscht am Beckenrand.', 'good'); SW.sfx('cheer'); s.ringT = 12; } }
    if (s.ringT > 0) { s.ringT -= dt; if (s.ringT <= 0 && pool) SW.newRings(pool); }
    // Bedürfnisse
    const dm = dt * (g.timeScale || 1), eff = style === 'kraul' ? 1.9 : style === 'tauchen' ? 1.2 : style === 'treten' ? 0.5 : style === 'ruecken' ? 0.7 : 1;
    S.apply(c, { energy: -0.1 * eff * dm, hygiene: 0.5 * dm, mood: 0.1 * dm, stress: -0.22 * dm, thirst: -0.05 * dm });
    if (c.needs.energy <= 8 && !s.tiredWarn) { s.tiredWarn = true; UI.toast('Du bist ziemlich erschöpft – Zeit, aus dem Wasser zu steigen.', 'info'); }
    if (c.needs.energy <= 3) SW.exit(g, 'Erschöpft.');
    else if (!SIL.isOpen('bad', S.weekday(g), g.min)) SW.exit(g, 'Bademeister Kurti: „Feierabend, Herrschaften!“');
    return moved;
  };
  SW.lapFx = function (g, s, p) { SW.splash(p.x, p.y, 0.9); SW.sfx('splash'); UI.toast('Bahn ' + s.laps + ' · ' + s.laps * 25 + ' m', 'info'); if (s.laps % 5 === 0) { S.apply(g.cur, { mood: 3 }); } };
  SW.trail = function (p, dt, sp, style) {
    p._rt = (p._rt || 0) - dt;
    if (sp > 6 && p._rt <= 0 && style !== 'tauchen') { p._rt = style === 'kraul' ? 0.09 : 0.16; SW.ripples.push({ x: p.x - Math.cos(p.swim.hd) * 10, y: p.y - Math.sin(p.swim.hd) * 10, r: 3, a: 0.45 }); if (style === 'kraul' && Math.random() < 0.6) SW.splashes.push({ x: p.x - Math.cos(p.swim.hd) * 14, y: p.y - Math.sin(p.swim.hd) * 14, vx: rnd(-20, 20), vy: rnd(-20, 20), z: 0, vz: rnd(30, 60), t: 0.35 }); }
    else if (style === 'treten' && p._rt <= 0) { p._rt = 0.7; SW.ripples.push({ x: p.x, y: p.y, r: 4, a: 0.3 }); }
  };

  /* ---------- Leben im Bad (NPCs) ---------- */
  SW.populate = function (g, sc) {
    const pool = poolOf(sc); if (!pool) return; const N = SIL.NPCs;
    const guests = (sc.npcs || []).filter(p => { const r = N.recs.find(x => x.p === p); return r && !N.staffHere(r, sc.placeId); });
    const lanes = [0, 1, 2, 3].sort(() => Math.random() - 0.5); let swimmers = 0, sitters = 0, treaders = 0;
    const nSw = Math.min(4, Math.ceil(guests.length * 0.5)), nSit = guests.length >= 6 ? 2 : guests.length >= 3 ? 1 : 0, nTr = guests.length >= 6 ? 2 : 0;
    guests.forEach(p => {
      p.swim = null; p.sit = null;
      if (swimmers < nSw) { const ln = lanes[swimmers % 4], y = pool.y0 + 20 + ln * 40, dirx = Math.random() < 0.5 ? 1 : -1; p.x = rnd(pool.x0 + 40, pool.x1 - 40); p.y = y; p.swim = { npc: true, mode: 'lap', base: ['brust', 'kraul', 'brust', 'ruecken'][Math.floor(Math.random() * 4)], style: 'brust', ph: rnd(0, 6), hd: dirx > 0 ? 0 : Math.PI, dive: 0, spd: 0, sp: rnd(38, 78), dirx, lane: y, pause: rnd(0, 2), diveT: 0, talkCd: rnd(4, 10) }; swimmers++; }
      else if (sitters < nSit) { const north = sitters % 2 === 0; p.sit = { north }; p.x = pool.x0 + 80 + sitters * 190 + rnd(0, 60); p.y = north ? pool.y0 - 10 : pool.y1 + 10; p.dir = north ? 'd' : 'u'; sitters++; }
      else if (treaders < nTr) { const px = pool.x0 + 24 + (treaders ? 34 : 0) + rnd(0, 6); p.x = px + 160; p.y = pool.y1 - 22 - (treaders ? 4 : 0); p.swim = { npc: true, mode: 'tread', style: 'treten', ph: rnd(0, 6), hd: Math.PI / 2 * (treaders ? -1 : 1) - 0.4, dive: 0, spd: 0, talkCd: rnd(3, 8) }; treaders++; }
    });
  };
  SW.updateNpcs = function (g, dt, sc) {
    const pool = poolOf(sc), pp = g.curP(); if (!pool) return;
    for (const p of sc.npcs || []) {
      const w = p.swim; if (!w || !w.npc) continue; p.moving = false;
      if (w.mode === 'lap') {
        if (w.pause > 0) { w.pause -= dt; w.style = 'treten'; w.spd += (0 - w.spd) * Math.min(1, dt * 3); }
        else {
          w.style = w.diveT > 0 ? 'tauchen' : w.base; w.spd += (w.sp * (w.style === 'tauchen' ? 0.8 : 1) - w.spd) * Math.min(1, dt * 3); p.x += w.dirx * w.spd * dt; p.y = w.lane + Math.sin(SW.t * 0.8 + w.ph) * 3; p.moving = true;
          w.hd = w.dirx > 0 ? 0 : Math.PI;
          if (w.diveT > 0) w.diveT -= dt; else if (Math.random() < dt * 0.025) w.diveT = rnd(2, 4);
          if (p.x > pool.x1 - 18 || p.x < pool.x0 + 18) { p.x = U.clamp(p.x, pool.x0 + 18, pool.x1 - 18); w.dirx *= -1; w.pause = rnd(0.6, 3.5); SW.splash(p.x, p.y, 0.4); if (Math.random() < 0.3) w.base = ['brust', 'kraul', 'ruecken'][Math.floor(Math.random() * 3)]; w.sp = rnd(38, 78); }
        }
      } else w.spd = 0;
      w.dive += ((w.diveT > 0 ? 1 : 0) - w.dive) * Math.min(1, dt * 3); w.ph += dt * ({ brust: 4.2, kraul: 9, ruecken: 6.5, tauchen: 3.4, treten: 2.6 }[w.style] || 3) * (0.6 + Math.min(1, w.spd / 80) * 0.7);
      SW.trail(p, dt, w.spd, w.style);
      if (w.diveT > 0 && Math.random() < dt * 4) SW.bubbles.push({ x: p.x + rnd(-3, 3), y: p.y + rnd(-3, 3), r: rnd(1.5, 3), t: 0, life: rnd(0.7, 1.2), dx: rnd(-6, 6) });
      w.talkCd -= dt; if (w.talkCd <= 0 && !p.bubble) { w.talkCd = rnd(9, 20); const near = Math.hypot(pp.x - p.x, pp.y - p.y) < 220; if (near || w.mode === 'tread') p.say(U.pick(Math.random, w.mode === 'tread' ? ['Wie war dein Tag?', 'Herrlich warm heute.', 'Hast du das auch gehört?', 'Ach, das tut gut.'] : ['Das Wasser ist heute herrlich!', 'Noch zehn Bahnen …', 'Prust!', 'Hallo da!']), 3); }
    }
    for (const p of sc.npcs || []) if (p.sit && Math.random() < dt * 0.15 && !p.bubble) p.say(U.pick(Math.random, ['Die Füße im Wasser – so soll’s sein.', 'Schöner Abend.', 'Ich schau nur zu.']), 3);
  };

  /* ---------- Update / Zeichnen ---------- */
  SW.update = function (g, dt) {
    const sc = g.scene; if (!poolOf(sc) || g.mode !== 'play') { if (g.swim && !poolOf(sc)) { g.swim = null; const p = g.curP(); if (p) p.swim = null; } return; }
    SW.t += dt; SW.updateNpcs(g, dt, sc);
    for (const r of SW.ripples) { r.r += (r.big ? 55 : 22) * dt; r.a -= dt * (r.big ? 0.8 : 0.5); } SW.ripples = SW.ripples.filter(r => r.a > 0).slice(-80);
    for (const b of SW.bubbles) { b.t += dt; b.y -= 10 * dt; b.x += b.dx * dt; } SW.bubbles = SW.bubbles.filter(b => b.t < b.life).slice(-60);
    for (const s of SW.splashes) { s.t -= dt; s.x += s.vx * dt; s.y += s.vy * dt * 0.5; s.z += s.vz * dt; s.vz -= 200 * dt; } SW.splashes = SW.splashes.filter(s => s.t > 0 && s.z > -2).slice(-120);
  };
  SW.drawWater = function (ctx, sc) {
    const pool = poolOf(sc); if (!pool) return; const t = SW.t, w = pool.x1 - pool.x0, h = pool.y1 - pool.y0, g = G(), dive = g.swim ? g.swim.dive : 0;
    ctx.save(); ctx.beginPath(); ctx.rect(pool.x0, pool.y0, w, h); ctx.clip();
    const gr = ctx.createLinearGradient(0, pool.y0, 0, pool.y1); gr.addColorStop(0, '#3fb2dc'); gr.addColorStop(1, '#2a8fbe'); ctx.fillStyle = gr; ctx.fillRect(pool.x0, pool.y0, w, h);
    // Fliesen am Beckenboden
    ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.lineWidth = 1; for (let x = pool.x0; x <= pool.x1; x += 40) { ctx.beginPath(); ctx.moveTo(x, pool.y0); ctx.lineTo(x, pool.y1); ctx.stroke(); } for (let y = pool.y0; y <= pool.y1; y += 40) { ctx.beginPath(); ctx.moveTo(pool.x0, y); ctx.lineTo(pool.x1, y); ctx.stroke(); }
    // Bahnlinien am Boden
    ctx.fillStyle = 'rgba(20,50,90,.35)'; for (let i = 0; i < 4; i++) ctx.fillRect(pool.x0, pool.y0 + 20 + i * 40 - 1.5, w, 3); ctx.fillRect(pool.x0 + 6, pool.y0, 3, h); ctx.fillRect(pool.x1 - 9, pool.y0, 3, h);
    // Lichtreflexe (Kaustik)
    for (let i = 0; i < 26; i++) { const x = pool.x0 + ((i * 97 + t * 14 * (1 + (i % 3) * 0.3)) % w), y = pool.y0 + ((i * 53 + Math.sin(t * 0.7 + i) * 20 + 400) % h); ctx.fillStyle = 'rgba(255,255,255,' + (0.07 + 0.05 * Math.sin(t * 2 + i)) + ')'; ctx.beginPath(); ctx.ellipse(x, y, 14 + (i % 4) * 4, 5 + (i % 3) * 2, 0.3 * Math.sin(t + i), 0, TAU); ctx.fill(); }
    // Tauchringe auf dem Grund
    for (const r of SW.rings) if (!r.got) { const a = 0.3 + 0.55 * dive + 0.1 * Math.sin(t * 3 + r.ph); ctx.strokeStyle = 'rgba(255,214,90,' + a + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(r.x, r.y, 11, 0, TAU); ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,' + a * 0.5 + ')'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(r.x, r.y, 14, 0, TAU); ctx.stroke(); }
    // Leinen
    for (let i = 0; i < 3; i++) { const y = pool.y0 + 40 + i * 40; for (let x = pool.x0 + 6; x < pool.x1; x += 14) { ctx.fillStyle = (x / 14 | 0) % 2 ? '#e8e8e8' : '#d8402f'; ctx.beginPath(); ctx.arc(x, y + Math.sin(t * 1.5 + x * 0.08) * 1.5, 3.2, 0, TAU); ctx.fill(); } }
    // Wellen
    ctx.lineWidth = 1.5; for (let j = 0; j < 8; j++) { ctx.strokeStyle = 'rgba(255,255,255,' + (0.12 + (j % 2) * 0.06) + ')'; ctx.beginPath(); for (let x = pool.x0; x <= pool.x1; x += 8) { const y = pool.y0 + 12 + j * 20 + Math.sin(x * 0.045 + t * 1.6 + j) * 3; x === pool.x0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.stroke(); }
    ctx.restore();
    // Rand
    ctx.strokeStyle = '#e8f1f5'; ctx.lineWidth = 5; ctx.strokeRect(pool.x0 - 2, pool.y0 - 2, w + 4, h + 4); ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = 2; ctx.strokeRect(pool.x0 + 1, pool.y0 + 1, w - 2, h - 2);
    // Startblöcke / Leitern
    for (const lx of [pool.x0 + 30, pool.x1 - 30]) { ctx.strokeStyle = '#b9c6cc'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(lx, pool.y0 - 6); ctx.lineTo(lx, pool.y0 + 12); ctx.moveTo(lx + 8, pool.y0 - 6); ctx.lineTo(lx + 8, pool.y0 + 12); ctx.stroke(); }
  };
  // Welle, Spritzer, Blasen: über Figuren, unter Bildschirm-UI
  SW.drawFx = function (ctx, sc) {
    const pool = poolOf(sc); if (!pool) return; ctx.save(); ctx.beginPath(); ctx.rect(pool.x0 - 10, pool.y0 - 10, pool.x1 - pool.x0 + 20, pool.y1 - pool.y0 + 20); ctx.clip();
    for (const r of SW.ripples) { ctx.strokeStyle = 'rgba(255,255,255,' + Math.max(0, r.a) + ')'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.7, 0, 0, TAU); ctx.stroke(); }
    for (const b of SW.bubbles) { ctx.strokeStyle = 'rgba(255,255,255,' + (1 - b.t / b.life) * 0.8 + ')'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(b.x, b.y - b.t * 6, b.r, 0, TAU); ctx.stroke(); }
    for (const s of SW.splashes) { ctx.fillStyle = 'rgba(255,255,255,' + Math.min(1, s.t * 2) * 0.85 + ')'; ctx.beginPath(); ctx.arc(s.x, s.y - s.z * 0.5, 2, 0, TAU); ctx.fill(); }
    ctx.restore();
    const g = G(); if (g.swim && g.swim.dive > 0.05) { ctx.fillStyle = 'rgba(10,60,110,' + 0.28 * g.swim.dive + ')'; ctx.fillRect(pool.x0, pool.y0, pool.x1 - pool.x0, pool.y1 - pool.y0); }
  };

  SW.draw = function (ctx, p) {
    const w = p.swim, L = p.look || {}, skin = L.skin || '#e8b896', hair = L.hair || '#5a3b24', suit = L.top || '#5577aa';
    const st = w.style, ph = w.ph, dive = w.dive || 0, sub = dive > 0.5;
    ctx.save(); ctx.translate(Math.round(p.x), Math.round(p.y)); ctx.rotate(w.hd); ctx.scale(1.25, 1.25); ctx.globalAlpha = 1 - dive * 0.38;
    const back = st === 'ruecken', bob = st === 'brust' ? Math.sin(ph) * 0.9 : 0;
    ctx.fillStyle = 'rgba(0,40,80,.2)'; ctx.beginPath(); ctx.ellipse(0, 1, 17, 8, 0, 0, TAU); ctx.fill();
    // Beine
    const kick = st === 'treten' ? 0 : Math.sin(ph * 2) * 3.4; ctx.fillStyle = skin;
    if (st === 'brust') { const o = Math.abs(Math.sin(ph)) * 4; ctx.beginPath(); ctx.ellipse(-15, -2 - o, 6, 2.4, -0.25 - o * 0.04, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(-15, 2 + o, 6, 2.4, 0.25 + o * 0.04, 0, TAU); ctx.fill(); }
    else if (st !== 'treten') { ctx.beginPath(); ctx.ellipse(-15, -2 + kick, 6, 2.2, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(-15, 2 - kick, 6, 2.2, 0, 0, TAU); ctx.fill(); }
    // Rumpf (Badeanzug)
    ctx.fillStyle = back ? skin : suit; ctx.beginPath(); ctx.ellipse(-2, 0, 12, 6.2 + bob * 0.3, 0, 0, TAU); ctx.fill(); if (!back) { ctx.fillStyle = skin; ctx.beginPath(); ctx.ellipse(-3, -0.2, 5, 5.4, 0, 0, TAU); ctx.fill(); ctx.fillStyle = suit; ctx.beginPath(); ctx.ellipse(-8, 0, 5, 5.8, 0, 0, TAU); ctx.fill(); } else { ctx.fillStyle = suit; ctx.beginPath(); ctx.ellipse(-6, 0, 6, 5.6, 0, 0, TAU); ctx.fill(); }
    // Arme
    ctx.strokeStyle = skin; ctx.lineCap = 'round'; ctx.lineWidth = 3.4;
    const arm = (side, a) => { const sx = 4, sy = 5.5 * side; ctx.beginPath(); ctx.moveTo(sx, sy); const ex = sx + Math.cos(a) * 11, ey = sy + Math.sin(a) * 9 * side; ctx.lineTo(ex, ey); ctx.stroke(); ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(ex, ey, 2, 0, TAU); ctx.fill(); if (st === 'kraul' || st === 'ruecken') { const up = Math.sin(a) * side < 0; if (Math.cos(a) > 0.3) { ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.arc(ex + 2, ey, 2.2, 0, TAU); ctx.fill(); } } };
    if (st === 'kraul') { arm(-1, ph); arm(1, ph + Math.PI); }
    else if (st === 'ruecken') { arm(-1, -ph + 3); arm(1, -ph + 3 + Math.PI); }
    else if (st === 'brust') { const s2 = Math.sin(ph), a = 0.2 + (s2 * 0.5 + 0.5) * 1.0; arm(-1, -a + 0.2); arm(1, a - 0.2); }
    else if (st === 'tauchen') { arm(-1, 0.15 + Math.sin(ph) * 0.15); arm(1, -0.15 - Math.sin(ph) * 0.15); }
    else { arm(-1, 1.6 + Math.sin(ph) * 0.7); arm(1, -1.6 - Math.sin(ph) * 0.7); }
    // Kopf mit Badekappe
    const hy = st === 'brust' ? Math.sin(ph + 1.2) * 1.4 : 0; ctx.fillStyle = back ? skin : skin; ctx.beginPath(); ctx.arc(11, hy, 5.2, 0, TAU); ctx.fill();
    ctx.fillStyle = back ? '#e8e8f0' : hair; ctx.beginPath(); ctx.arc(10.4, hy, 5.2, Math.PI * 0.62, Math.PI * 1.38, true); ctx.fill(); if (back) { ctx.fillStyle = '#e8e8f0'; ctx.beginPath(); ctx.arc(10.4, hy, 5, 0, TAU); ctx.fill(); }
    if (!back && st !== 'tauchen') { ctx.fillStyle = 'rgba(40,20,10,.6)'; ctx.fillRect(14, hy - 2.4, 1.4, 1.4); ctx.fillRect(14, hy + 1, 1.4, 1.4); }
    ctx.restore();
    // Wasserlinie über dem Körper (taucht ein): helle Schicht
    ctx.save(); ctx.translate(Math.round(p.x), Math.round(p.y)); ctx.rotate(w.hd); ctx.fillStyle = 'rgba(70,170,215,' + (0.15 + dive * 0.3) + ')'; ctx.beginPath(); ctx.ellipse(-4, 0, 17, 8, 0, 0, TAU); ctx.fill(); ctx.restore();
  };
  SW.drawSitter = function (ctx, p) {
    const L = p.look || {}, skin = L.skin || '#e8b896', hair = L.hair || '#5a3b24', top = L.top || '#556', sg = p.sit.north ? 1 : -1, t = SW.t;
    ctx.save(); ctx.translate(Math.round(p.x), Math.round(p.y)); ctx.scale(1, 1);
    // Beine im Wasser (plätschern)
    for (const dx of [-4, 4]) { const k = Math.sin(t * 2.2 + dx) * 2; ctx.fillStyle = 'rgba(60,150,200,.35)'; ctx.beginPath(); ctx.ellipse(dx, sg * (14 + k), 7, 10, 0, 0, TAU); ctx.fill(); ctx.fillStyle = skin; ctx.fillRect(dx - 2.5, sg > 0 ? 2 : -18 - k, 5, 16 + k); ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(dx, sg * (18 + k), 6 + Math.sin(t * 2 + dx) * 2, 3, 0, 0, TAU); ctx.stroke(); }
    // Rumpf
    ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(0, -sg * 3, 11, 4, 0, 0, TAU); ctx.fill(); ctx.fillStyle = top; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-8, -sg * 16 - (sg > 0 ? 0 : 0) - 2, 16, 18, 5) : ctx.rect(-8, -16, 16, 18); ctx.fill();
    ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(0, -sg * 21, 6, 0, TAU); ctx.fill(); ctx.fillStyle = hair; ctx.beginPath(); ctx.arc(0, -sg * 22.5, 6, Math.PI, 0); ctx.fill();
    ctx.restore();
  };

  /* ---------- Anzeige ---------- */
  SW.hud = function (ctx, W, H) {
    const g = G(), s = g.swim; if (!s) return; const nm = { brust: 'Brustschwimmen', kraul: 'Kraulen', ruecken: 'Rückenschwimmen', tauchen: 'Tauchen', treten: 'Wasser treten' }[s.style] || '';
    ctx.save(); ctx.font = '600 14px system-ui'; ctx.fillStyle = 'rgba(8,24,40,.7)'; const y0 = H - 130; ctx.fillRect(10, y0, 210, s.dive > 0.05 || s.air < 10 ? 92 : 74); ctx.fillStyle = '#fff'; ctx.textAlign = 'left';
    ctx.fillText('🏊 ' + nm, 20, y0 + 22); ctx.font = '13px system-ui'; ctx.fillText('Bahnen: ' + s.laps + ' (' + s.laps * 25 + ' m)', 20, y0 + 42); ctx.fillText('Ringe: ' + (SW.rings.filter(r => r.got).length) + ' / 3', 130, y0 + 42);
    if (s.dive > 0.05 || s.air < 10) { ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.fillRect(20, y0 + 62, 180, 8); ctx.fillStyle = s.air < 3 ? '#e0574c' : '#6ad0ff'; ctx.fillRect(20, y0 + 62, 180 * Math.max(0, s.air) / 10, 8); ctx.fillStyle = '#fff'; ctx.fillText('Luft', 20, y0 + 58); }
    ctx.restore();
  };
})();
