/* Minispiel „Verfolgungsjagd“: seitlich scrollende Top-Down-Fahrt über eine kurvige Straße.
   opts: { title, brief, scene:'night'|'rain'|'day'|'forest'|'city', vehicle:'hatch'|'van'|'bike'|'truck', color, dist (px), curve (0..1),
           pursuers:[{at,type,color,kind:'ram'|'shoot'|'police'|'block',hp}], traffic:0..1, obstacles:0..1, cargoLimit (0..100, optional),
           timeLimit (s), armor (0..1), grip (0..1), checkpoints:[x…], shakeMode:true, bumper, done }
   Ergebnis: { win, dmg, cargo, time, aborted, reason } */
(function () {
  'use strict';
  const SIL = window.SIL, U = SIL.util, M = SIL.mini, D = SIL.draw;
  const W = 960, H = 540, RW = 128;           // Straßen-Halbbreite
  const hash = n => { const s = Math.sin(n * 12.9898) * 43758.5453; return s - Math.floor(s); };

  M.games.chase = function (opts) {
    const dist = opts.dist || 4200, curve = opts.curve != null ? opts.curve : 0.6, armor = opts.armor || 0, gripK = 1 + (opts.grip || 0) * 0.35, scene = opts.scene || 'night';
    const bike = opts.vehicle === 'bike';
    const cy = x => 270 + Math.sin(x / 520) * 95 * curve + Math.sin(x / 233 + 1) * 38 * curve;
    const slope = x => (cy(x + 4) - cy(x - 4)) / 8;
    const car = { x: 120, y: cy(120), a: 0, v: 0, type: bike ? 'bike' : (opts.vehicle || 'hatch'), color: opts.color || '#1a1c1f', dmg: 0, cargo: 0, steer: 0, drift: 0, smoke: 0, vy: 0 };
    const dims = t => t === 'bike' ? { L: 40, W: 14 } : (D.carTypes[t] || D.carTypes.hatch);
    let t = 0, phase = 'brief', ps = [], obs = [], bul = [], parts = [], msg = '', msgT = 0, shake = 0, fallT = 0, cpDone = 0, time = opts.timeLimit || 0, safeT = 0, wreck = false, fell = 0, assist = opts.assist || 0, godMode = false, zero = 0;
    const cps = (opts.checkpoints || []).map(x => ({ x, got: false })); let spawns = [];
    const mkP = (o, i) => ({ x: car.x - (o.at || 300) , y: cy(car.x - (o.at || 300)) + (i % 2 ? 40 : -40), a: 0, v: 0, type: o.type || 'police', color: o.color || '#1b1b1b', kind: o.kind || 'ram', hp: o.hp || 90, cd: 1 + Math.random(), spin: 0, siren: o.kind === 'police', yaw: 0, off: o.off != null ? o.off : (i % 2 ? 1 : -1) * 28 });
    const reset = () => {
      Object.assign(car, { x: 120, y: cy(120), a: 0, v: 0, dmg: 0, cargo: 0, steer: 0, drift: 0, vy: 0 });
      ps = (opts.pursuers || []).map(mkP); spawns = (opts.spawns || []).map(o => Object.assign({ done: false }, o)); bul = []; parts = []; cpDone = 0; for (const c of cps) c.got = false; time = opts.timeLimit || 0; safeT = 0; wreck = false; zero = 0;
      // Hindernisse deterministisch
      obs = []; const dn = (opts.obstacles != null ? opts.obstacles : 0.5) * 0.9, tn = (opts.traffic != null ? opts.traffic : 0.4);
      for (let x = 650; x < dist - 300; x += 190) { const r = hash(x * 0.37 + 3), r2 = hash(x * 0.11 + 9); if (r < dn * 0.55) obs.push({ k: 'crate', x, y: cy(x) + (r2 - 0.5) * (RW * 1.5), w: 34, h: 30, hp: 1 }); else if (r < dn * 0.55 + tn * 0.35) obs.push({ k: 'car', x, y: cy(x) + (r2 < 0.5 ? -1 : 1) * 52, a: 0, v: 130 + r2 * 90, type: r2 < 0.2 ? 'truck' : r2 < 0.5 ? 'van' : 'hatch', color: ['#c9c9c9', '#3d6a45', '#8a2a2a', '#2b3d57', '#a68a4a'][Math.floor(r * 50) % 5] }); }
      for (const c of cps) if (c.x) { /* Marker nur zeichnen */ }
    };
    const say = (s, d) => { msg = s; msgT = d || 2.4; };
    const dmgPlayer = (d, src) => {
      if (godMode) return; d *= (1 - armor * 0.5) * (1 - 0.5 * assist); car.dmg = Math.min(100, car.dmg + d); if (opts.cargoLimit != null) car.cargo = Math.min(100, car.cargo + d * 0.9); shake = Math.max(shake, Math.min(10, 2 + d * 0.5));
      M.sfx('hit'); for (let i = 0; i < 4; i++) parts.push({ x: car.x, y: car.y, vx: (Math.random() - .5) * 140, vy: (Math.random() - .5) * 140, t: 0.4, c: '#ffd36b' });
    };
    const circ = (a, b) => { const A = dims(a.type), B = dims(b.type); return Math.hypot((a.x - b.x) * 0.9, (a.y - b.y) * 1.5) < (A.L * 0.42 + B.L * 0.42) && Math.abs(a.y - b.y) < (A.W + B.W) * 0.55 && Math.abs(a.x - b.x) < (A.L + B.L) * 0.5; };

    return {
      title: opts.title || 'Verfolgungsjagd', music: opts.music || 'epic',
      init() { reset(); },
      state() { return { phase, x: car.x, y: car.y, v: car.v, dmg: car.dmg, cargo: car.cargo, time, pursuers: ps.length, cp: cpDone, dist, car, ps, obs }; },
      api: { godMode: () => { godMode = true; }, cy, tp: x => { car.x = x; car.y = cy(x); }, win: () => { phase = 'win'; fallT = 0; } },
      update(dt) {
        t += dt; if (msgT > 0) msgT -= dt; shake = Math.max(0, shake - dt * 14);
        if (phase === 'brief') { if (M.button('Los!', W / 2 - 80, 440, 160, 48) || M.anyHit(['Space', 'Enter', 'KeyE'])) { phase = 'play'; t = 0; say(opts.shakeMode ? 'Hänge die Verfolger ab!' : 'Gib Gas – bring es durch!', 2.5); } return; }
        if (phase === 'win' || phase === 'lose') {
          fallT += dt;
          if (phase === 'win' && fallT > 1 && (M.ptr.clicked || M.anyHit(['Space', 'Enter', 'KeyE']) || fallT > 3.5)) M.end({ win: true, dmg: car.dmg, cargo: car.cargo, time: t });
          if (phase === 'lose' && fallT > 0.8) {
            if (M.button('Nochmal versuchen', W / 2 - 200, 380, 190, 46) || M.hit('KeyR')) { assist = Math.min(0.9, assist + 0.25); reset(); phase = 'play'; t = 0; say('Neuer Versuch – etwas leichter.', 2); }
            if (M.button('Aufgeben', W / 2 + 10, 380, 190, 46)) M.end({ win: false, aborted: true, reason: wreck ? 'wreck' : 'fail' });
          }
          return;
        }
        /* ---- Fahrphysik ---- */
        const up = M.key('KeyW') || M.key('ArrowUp') || (SIL.input.device === 'touch' && opts.autoGas), dn = M.key('KeyS') || M.key('ArrowDown'), hb = M.key('Space');
        const lf = (M.key('KeyA') || M.key('ArrowLeft') ? 1 : 0), rt = (M.key('KeyD') || M.key('ArrowRight') ? 1 : 0);
        const vmax = (bike ? 560 : opts.vehicle === 'van' || opts.vehicle === 'truck' ? 430 : 480) * (1 - car.dmg / 260);
        const off = Math.abs(car.y - cy(car.x)) - RW, onRoad = off < 0;
        if (up) car.v += (bike ? 330 : 270) * dt * (1 - car.v / (vmax * 1.1)); else if (!dn) car.v -= (50 + car.v * 0.2) * dt; if (dn) car.v -= (car.v > 0 ? 520 : 150) * dt; if (hb) car.v -= Math.min(car.v, 260 * dt);
        if (!onRoad) car.v = Math.min(car.v, vmax * 0.6); car.v = U.clamp(car.v, -90, vmax);
        const target = (rt - lf); car.steer += (target - car.steer) * Math.min(1, dt * 8);
        const spd = Math.abs(car.v), turn = car.steer * (bike ? 2.6 : 2.1) * gripK * Math.min(1, spd / 90) / (1 + spd / 520);
        car.a = U.clamp(car.a + turn * dt * (car.v >= 0 ? 1 : -1) * (hb ? 1.6 : 1), -0.9, 0.9); car.a *= (1 - Math.min(1, dt * (target ? 0.6 : 2.2)));
        car.x += Math.cos(car.a) * car.v * dt; car.y += Math.sin(car.a) * car.v * dt;
        // Wände (Wald) am Straßenrand
        const wall = RW + 70, dy = car.y - cy(car.x);
        if (Math.abs(dy) > wall) { car.y = cy(car.x) + Math.sign(dy) * wall; car.a *= -0.3; if (spd > 60) { dmgPlayer(Math.min(12, spd * 0.03), 'wall'); car.v *= 0.6; } }
        if (car.x < 40) { car.x = 40; car.v = 0; }
        if (!onRoad && spd > 120 && Math.random() < 0.3) parts.push({ x: car.x - 20, y: car.y, vx: -spd * 0.4, vy: (Math.random() - .5) * 60, t: 0.5, c: '#8a7a55' });
        /* ---- Hindernisse ---- */
        for (const o of obs) {
          if (o.k === 'car') o.x += o.v * dt;
          if (Math.abs(o.x - car.x) > 120) continue;
          if (o.k === 'crate') { if (Math.abs(o.x - car.x) < 20 + o.w / 2 && Math.abs(o.y - car.y) < 14 + o.h / 2) { if (o.hp) { dmgPlayer(Math.min(14, 3 + spd * 0.022)); o.hp = 0; car.v *= 0.72; for (let i = 0; i < 8; i++) parts.push({ x: o.x, y: o.y, vx: (Math.random() - .5) * 200, vy: (Math.random() - .5) * 200, t: 0.6, c: '#a0743c' }); M.sfx('wood'); } } }
          else if (circ(o, car)) { const rel = Math.abs(car.v - o.v); dmgPlayer(Math.min(16, 2 + rel * 0.03)); car.v = Math.min(car.v, o.v) * 0.8; car.y += (car.y > o.y ? 1 : -1) * 6; o.v *= 1.1; }
        }
        obs = obs.filter(o => o.hp !== 0);
        /* ---- Verfolger ---- */
        for (const sp of spawns) if (!sp.done && t >= sp.t) { sp.done = true; ps.push(mkP(Object.assign({ at: 650 }, sp), ps.length)); if (sp.msg) say(sp.msg, 2.6); if (sp.kind === 'police' || sp.siren) M.sfx('bell'); }
        let nearest = 1e9;
        for (const p of ps) {
          if (p.spin > 0) { p.spin -= dt; p.a += 10 * dt; p.v *= 0.97; p.x += Math.cos(p.a) * p.v * dt * 0.3; p.y += (p.yaw || 0) * dt; if (p.spin <= 0) p.dead = true; continue; }
          if (p.kind === 'flee') {
            const fv = (opts.fleeSpeed || 0.8) * vmax * (p.type === 'truck' || p.type === 'van' ? 0.92 : 1); p.v += U.clamp(fv - p.v, -300 * dt, 200 * dt); p.x += p.v * dt;
            const ty2 = cy(p.x) + Math.sin(t * 0.9 + p.off) * 55; p.y += U.clamp(ty2 - p.y, -1, 1) * Math.min(Math.abs(ty2 - p.y) * 2, 90) * dt; p.a = Math.atan2(ty2 - p.y, 80) * 0.6;
            if (opts.fleeShoot && car.x > p.x - 600 && car.x < p.x + 200) { p.cd -= dt; if (p.cd <= 0) { p.cd = 1.4 + Math.random(); const a = Math.atan2(car.y - p.y, car.x - p.x); bul.push({ x: p.x - 30, y: p.y, vx: Math.cos(a) * 480 + p.v * 0.3, vy: Math.sin(a) * 480, t: 1.3 }); try { SIL.audio.sfx('shot'); } catch (e) { /* */ } } }
            if (circ(p, car)) { const side = car.y >= p.y ? 1 : -1; p.hp -= 30 + (opts.bumper ? 14 : 0); dmgPlayer(Math.min(8, 2 + Math.abs(car.v - p.v) * 0.02)); car.y += side * 8; p.y -= side * 8; car.v *= 0.95; p.v *= 0.9; M.sfx('wood'); if (p.hp <= 0) { p.spin = 1.1; p.yaw = -side * 160; M.sfx('capture'); say('Fahrzeug ausgeschaltet!', 1.2); } }
            if (p.x >= dist) { phase = 'lose'; fallT = 0; M.sfx('lose'); say('Sie sind entkommen!', 2); }
            continue;
          }
          const gap = car.x - p.x, tgtV = U.clamp(car.v + gap * 0.5, 80, vmax * 1.04 + (p.kind === 'police' ? 10 : 0));
          p.v += U.clamp(tgtV - p.v, -400 * dt, 240 * dt * (1 - 0.15 * assist)); if (p.kind === 'block' && gap < 0) p.v = Math.max(p.v, car.v * 0.6);
          const ty = p.kind === 'ram' || p.kind === 'police' ? car.y + (Math.abs(gap) < 160 ? (p.off) : 0) : cy(p.x) + p.off; const dyy = ty - p.y;
          p.y += U.clamp(dyy, -1, 1) * Math.min(Math.abs(dyy) * 2.2, 110) * dt; p.a = Math.atan2(dyy * 0.8, Math.max(60, p.v)); p.x += p.v * dt;
          if (Math.abs(p.y - cy(p.x)) > RW + 60) p.y = cy(p.x) + Math.sign(p.y - cy(p.x)) * (RW + 60);
          if (circ(p, car)) {
            const imp = Math.abs(p.v - car.v) * 0.5 + 30; dmgPlayer(Math.min(14, imp * 0.16)); p.hp -= 14 + (bike ? 6 : 0) + (opts.bumper ? 8 : 0); const side = car.y >= p.y ? 1 : -1; car.y += side * 9; p.y -= side * 9; car.v *= 0.93; p.v *= 0.86; M.sfx('wood');
            if (p.hp <= 0) { p.spin = 1.1; p.yaw = -side * 140; M.sfx('capture'); say('Verfolger abgeschüttelt!', 1.2); }
          }
          if (p.kind === 'shoot' && gap > -200 && gap < 700) { p.cd -= dt; if (p.cd <= 0) { p.cd = 1.2 + Math.random(); const a = Math.atan2(car.y - p.y, car.x - p.x + car.v * 0.3); bul.push({ x: p.x + 20, y: p.y, vx: Math.cos(a) * 520 + p.v * 0.5, vy: Math.sin(a) * 520, t: 1.2 }); try { SIL.audio.sfx('shot'); } catch (e) { /* */ } } }
          nearest = Math.min(nearest, gap);
        }
        ps = ps.filter(p => !p.dead);
        if (opts.ramMode && !ps.length && phase === 'play') { phase = 'win'; fallT = 0; M.sfx('win'); }
        for (const b of bul) { b.x += b.vx * dt; b.y += b.vy * dt; b.t -= dt; if (Math.abs(b.x - car.x) < 24 && Math.abs(b.y - car.y) < 16) { b.t = 0; dmgPlayer(opts.cargoLimit != null ? 5 : 4); } } bul = bul.filter(b => b.t > 0);
        parts = parts.filter(p => (p.t -= dt) > 0); for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; }
        /* ---- Ziele ---- */
        for (const c of cps) if (!c.got && car.x > c.x) { c.got = true; cpDone++; M.sfx('good'); say('Übergabe ' + cpDone + '/' + cps.length + ' ✔', 1.6); if (opts.cpBonus) time += opts.cpBonus; }
        if (opts.timeLimit) { time -= dt; if (time <= 0) { phase = 'lose'; fallT = 0; wreck = false; M.sfx('lose'); say('Zeit abgelaufen', 2); } }
        if (opts.shakeMode) { if (!ps.length || nearest > 650) safeT += dt; else safeT = Math.max(0, safeT - dt); if (safeT > (opts.shakeTime || 5)) { phase = 'win'; fallT = 0; M.sfx('win'); } }
        if (opts.catchMode) { if (ps.some(p => Math.abs(p.x - car.x) < 70 && Math.abs(p.y - car.y) < 40) && car.v < 60) { zero += dt; if (zero > 2) { phase = 'lose'; fallT = 0; M.sfx('lose'); } } else zero = Math.max(0, zero - dt); }
        if (car.x >= dist && !opts.shakeMode && !opts.ramMode) { if (cps.length && cpDone < cps.length) { say('Du hast eine Übergabe verpasst!', 1.5); car.x = dist - 5; car.v *= 0.5; } else { phase = 'win'; fallT = 0; M.sfx('win'); } }
        if (opts.shakeMode && car.x >= dist) { phase = 'win'; fallT = 0; M.sfx('win'); }
        if (car.dmg >= 100) { wreck = true; phase = 'lose'; fallT = 0; M.sfx('lose'); say('Totalschaden!', 2); }
        if (opts.cargoLimit != null && car.cargo >= opts.cargoLimit) { phase = 'lose'; fallT = 0; wreck = false; M.sfx('lose'); say('Die Ladung ist ruiniert!', 2); }
      },
      draw(c) {
        const cx = car.x - 280; c.save(); if (shake > 0) c.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake);
        const night = scene === 'night' || scene === 'rain' || scene === 'forest';
        if (!M.v3d) {
        c.fillStyle = scene === 'day' || scene === 'city' ? '#4d7a3d' : scene === 'forest' ? '#1d2f20' : '#243126'; c.fillRect(-10, -10, W + 20, H + 20);
        // Bäume am Rand
        for (let x = Math.floor(cx / 60) * 60 - 60; x < cx + W + 120; x += 60) for (let k = 0; k < 4; k++) { const r = hash(x * 0.17 + k * 5.3); const side = k % 2 ? 1 : -1; const y = cy(x) + side * (RW + 90 + r * 130); const rad = 18 + r * 20; c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.arc(x - cx + 4, y + 5, rad, 0, 7); c.fill(); c.fillStyle = scene === 'day' || scene === 'city' ? (r < 0.5 ? '#2f6a35' : '#3d7d3a') : (r < 0.5 ? '#16301d' : '#1d3b25'); c.beginPath(); c.arc(x - cx, y, rad, 0, 7); c.fill(); }
        // Straße
        c.beginPath(); for (let sx = -20; sx <= W + 20; sx += 20) { const y = cy(cx + sx) - RW - 8; sx === -20 ? c.moveTo(sx, y) : c.lineTo(sx, y); } for (let sx = W + 20; sx >= -20; sx -= 20) c.lineTo(sx, cy(cx + sx) + RW + 8); c.closePath(); c.fillStyle = '#6b6252'; c.fill();
        c.beginPath(); for (let sx = -20; sx <= W + 20; sx += 20) { const y = cy(cx + sx) - RW; sx === -20 ? c.moveTo(sx, y) : c.lineTo(sx, y); } for (let sx = W + 20; sx >= -20; sx -= 20) c.lineTo(sx, cy(cx + sx) + RW); c.closePath(); c.fillStyle = scene === 'rain' ? '#2f3338' : night ? '#34383e' : '#4a4d53'; c.fill();
        c.strokeStyle = '#d9d2b5'; c.lineWidth = 3; c.setLineDash([36, 30]); c.beginPath(); for (let sx = -20; sx <= W + 20; sx += 10) { const y = cy(cx + sx); sx === -20 ? c.moveTo(sx, y) : c.lineTo(sx, y); } c.stroke(); c.setLineDash([]);
        c.strokeStyle = '#e8e4d0'; c.lineWidth = 3; for (const s of [-1, 1]) { c.beginPath(); for (let sx = -20; sx <= W + 20; sx += 10) { const y = cy(cx + sx) + s * (RW - 8); sx === -20 ? c.moveTo(sx, y) : c.lineTo(sx, y); } c.stroke(); }
        for (const cp of cps) if (!cp.got && cp.x - cx > -50 && cp.x - cx < W + 50) { c.fillStyle = 'rgba(80,220,120,.45)'; c.fillRect(cp.x - cx - 6, cy(cp.x) - RW, 12, RW * 2); M.text('ÜBERGABE', cp.x - cx, cy(cp.x) - RW - 12, 12, '#7fe3a0', 'center'); }
        if (dist - cx > -50 && dist - cx < W + 50) { c.fillStyle = 'rgba(242,201,76,.5)'; c.fillRect(dist - cx - 6, cy(dist) - RW, 12, RW * 2); M.text(opts.finishLabel || 'ZIEL', dist - cx, cy(dist) - RW - 12, 13, '#f2c94c', 'center'); }
        for (const o of obs) { const ox = o.x - cx; if (ox < -120 || ox > W + 120) continue; if (o.k === 'crate') { c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(ox - 15, o.y - 11, o.w, o.h); c.fillStyle = '#a0743c'; c.fillRect(ox - o.w / 2, o.y - o.h / 2, o.w, o.h); c.strokeStyle = '#6d4c26'; c.lineWidth = 2; c.strokeRect(ox - o.w / 2 + 2, o.y - o.h / 2 + 2, o.w - 4, o.h - 4); c.beginPath(); c.moveTo(ox - o.w / 2, o.y - o.h / 2); c.lineTo(ox + o.w / 2, o.y + o.h / 2); c.stroke(); } else D.car(c, { x: ox, y: o.y, a: o.a || 0, type: o.type, color: o.color }, night); }
        const drawBike = (x, y, a, col) => { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(-18, -5, 38, 14); c.fillStyle = '#111'; c.fillRect(-20, -3, 40, 6); c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, 14, 5, 0, 0, 7); c.fill(); c.fillStyle = '#d6a583'; c.beginPath(); c.arc(-1, 0, 5.5, 0, 7); c.fill(); c.fillStyle = '#c8372d'; c.beginPath(); c.arc(-2, 0, 6.5, Math.PI * 0.6, Math.PI * 1.4); c.fill(); if (night) { c.fillStyle = 'rgba(255,240,180,.25)'; c.beginPath(); c.moveTo(20, 0); c.lineTo(150, -40); c.lineTo(150, 40); c.closePath(); c.fill(); } c.restore(); };
        for (const p of ps) { const px = p.x - cx; if (px < -200 || px > W + 200) continue; D.car(c, { x: px, y: p.y, a: p.a, type: p.type, color: p.color }, true); if (p.kind === 'police') { const on = Math.floor(t * 6) % 2; c.fillStyle = on ? '#ff3030' : '#3060ff'; c.beginPath(); c.arc(px - 2, p.y - 6, 4, 0, 7); c.fill(); c.fillStyle = on ? '#3060ff' : '#ff3030'; c.beginPath(); c.arc(px - 2, p.y + 6, 4, 0, 7); c.fill(); c.fillStyle = on ? 'rgba(255,40,40,.12)' : 'rgba(40,80,255,.12)'; c.beginPath(); c.arc(px, p.y, 70, 0, 7); c.fill(); } if (p.spin > 0) M.text('💥', px, p.y - 22, 20, '#fff', 'center'); }
        if (bike) drawBike(car.x - cx, car.y, car.a, car.color); else D.car(c, { x: car.x - cx, y: car.y, a: car.a, type: car.type, color: car.color }, true);
        if (!bike && night) { c.fillStyle = 'rgba(255,245,200,.14)'; c.save(); c.translate(car.x - cx, car.y); c.rotate(car.a); c.beginPath(); c.moveTo(34, -10); c.lineTo(260, -70); c.lineTo(260, 70); c.lineTo(34, 10); c.closePath(); c.fill(); c.restore(); }
        if (car.dmg > 55) { c.fillStyle = 'rgba(220,220,220,' + (0.2 + Math.random() * 0.2) + ')'; c.beginPath(); c.arc(car.x - cx - 30, car.y + (Math.random() - .5) * 8, 7 + Math.random() * 6, 0, 7); c.fill(); }
        for (const b of bul) { c.fillStyle = '#ff8a5a'; c.beginPath(); c.arc(b.x - cx, b.y, 3, 0, 7); c.fill(); }
        for (const p of parts) { c.fillStyle = p.c; c.globalAlpha = Math.min(1, p.t * 2); c.fillRect(p.x - cx, p.y, 4, 4); c.globalAlpha = 1; }
        if (scene === 'rain') { c.strokeStyle = 'rgba(190,210,230,.35)'; c.lineWidth = 1; for (let i = 0; i < 110; i++) { const x = (i * 97 + t * 500) % (W + 60) - 30, y = (i * 53 + t * 800) % (H + 40) - 20; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 6, y + 16); c.stroke(); } }
        if (night) { c.fillStyle = 'rgba(4,8,20,.28)'; c.fillRect(0, 0, W, H); }
        }
        c.restore();
        M.panel(10, 10, 250, 74); M.text('Tempo ' + Math.round(Math.abs(car.v) * 0.27) + ' km/h', 22, 26, 14, '#fff'); M.text('Fahrzeug', 22, 46, 12, '#ddd'); M.bar(80, 40, 168, 10, 1 - car.dmg / 100, car.dmg > 70 ? '#e74c3c' : '#7fd16b');
        if (opts.cargoLimit != null) { M.text('Ladung', 22, 68, 12, '#ddd'); M.bar(80, 62, 168, 10, 1 - car.cargo / 100, car.cargo > opts.cargoLimit * 0.7 ? '#e74c3c' : '#f2c94c'); }
        M.panel(W - 270, 10, 260, 50); M.bar(W - 258, 24, 236, 8, car.x / dist, '#f2c94c'); M.text(opts.ramMode ? 'Ziele: ' + ps.length : opts.shakeMode ? 'Verfolger: ' + ps.length + (safeT > 0.3 ? ' · Abstand ' + Math.round(safeT / (opts.shakeTime || 5) * 100) + '%' : '') : (opts.checkpoints ? 'Übergaben ' + cpDone + '/' + cps.length : 'Noch ' + Math.max(0, Math.round((dist - car.x) * 0.1)) + ' m'), W - 258, 46, 13, '#ffe9a0');
        if (opts.timeLimit) { M.panel(W / 2 - 60, 10, 120, 34); M.text(Math.max(0, Math.ceil(time)) + ' s', W / 2, 28, 18, time < 10 ? '#e74c3c' : '#fff', 'center'); }
        if (msgT > 0 && msg) { M.panel(W / 2 - 200, H - 70, 400, 40); M.text(msg, W / 2, H - 50, 16, '#fff', 'center'); }
        if (phase === 'brief') { c.fillStyle = 'rgba(8,10,16,.82)'; c.fillRect(0, 0, W, H); M.text(opts.title || 'Verfolgungsjagd', W / 2, 120, 34, '#f2c94c', 'center'); M.wrap(opts.brief || '', 190, 170, 580, 26, 19, '#fff'); M.text('W/↑ Gas · S/↓ Bremse · A/D lenken · Leertaste Handbremse', W / 2, 410, 14, '#bbb', 'center'); }
        if (phase === 'win') { c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(0, 0, W, H); M.text('Geschafft!', W / 2, 220, 40, '#7fd16b', 'center'); M.text('Schaden am Fahrzeug: ' + Math.round(car.dmg) + ' %' + (opts.cargoLimit != null ? ' · Ladung: ' + Math.round(100 - car.cargo) + ' % heil' : ''), W / 2, 270, 18, '#fff', 'center'); }
        if (phase === 'lose') { c.fillStyle = 'rgba(40,0,0,.55)'; c.fillRect(0, 0, W, H); M.text(msg || 'Gescheitert', W / 2, 250, 34, '#e74c3c', 'center'); }
      },
      scene3d() { return { kind: 'chase', car, ps, obs, bul, cps, dist, cy, RW, scene, bike, t, phase, hash, opts }; },
      quit() { M.end({ win: false, aborted: true }); }
    };
  };
})();
