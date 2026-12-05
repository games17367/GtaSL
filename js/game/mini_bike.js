/* Radtour: Feldweg-Strecke von der Seite. Springen (Leertaste/↑/rechte Bildschirmhälfte), Ducken (↓/linke Hälfte),
   Steine, Pfützen und Äste meiden, Brezen sammeln. M.games.bike({tod, snow}) → {dist, coins, hits, secs, minutes} */
(function () {
  'use strict';
  const SIL = window.SIL, U = SIL.util, M = SIL.mini, TAU = Math.PI * 2;
  const GOAL = 24000, GY = 430, RX = 230;
  M.games.bike = function (opts) {
    const tod = opts.tod != null ? opts.tod : 0.1, snow = !!opts.snow;
    const st = { t: 0, x: 0, v: 300, jy: 0, vy: 0, duck: false, obs: [], next: 700, coins: 0, hits: 0, stun: 0, wob: 0, crank: 0, msg: '', msgT: 0, done: false, flash: 0, air: 0, parts: [] };
    const g = { title: 'Radtour', music: 'f_abenteuer', state: st };
    // Strecke vorab erzeugen
    let px = 900, i = 0; const kinds = ['stone', 'puddle', 'branch', 'stone', 'coins', 'puddle', 'branch', 'coins'];
    while (px < GOAL - 600) { const k = kinds[(i * 7 + (i >> 1)) % kinds.length], r = (i * 2654435761 % 1000) / 1000; st.obs.push({ k, x: px, got: false, hit: false, h: k === 'coins' ? 5 : 0 }); px += 380 + r * 360 - Math.min(160, px / 200); i++; }
    g.quit = MM => MM.end({ aborted: true });
    g.jump = function () { if (st.jy <= 1 && st.stun <= 0) { st.vy = 560; M.sfx('bike'); } };
    g.update = function (dt, MM) {
      st.t += dt; st.msgT = Math.max(0, st.msgT - dt); st.stun = Math.max(0, st.stun - dt); st.flash = Math.max(0, st.flash - dt * 3);
      if (st.done) return;
      const jumpIn = MM.hit('Space') || MM.hit('ArrowUp') || MM.hit('KeyW') || (MM.ptr.clicked && MM.ptr.x >= 480), downIn = MM.key('ArrowDown') || MM.key('KeyS') || (MM.ptr.down && MM.ptr.x < 480);
      if (jumpIn) g.jump(); st.duck = downIn && st.jy < 2;
      st.vy -= 1500 * dt; st.jy = Math.max(0, st.jy + st.vy * dt); if (st.jy === 0 && st.vy < 0) { if (st.air > 0.25) M.sfx('step'); st.vy = 0; } st.air = st.jy > 1 ? st.air + dt : 0;
      const target = 300 + Math.min(150, st.x / 120) - (st.stun > 0 ? 170 : 0); st.v += (target - st.v) * Math.min(1, dt * 2.2); st.x += st.v * dt; st.crank += st.v * dt * 0.05; st.wob = Math.max(0, st.wob - dt);
      if (Math.floor(st.crank / 3) !== Math.floor((st.crank - st.v * dt * 0.05) / 3)) M.sfx('bike');
      for (const o of st.obs) {
        if (o.hit || o.got) continue; const rx = o.x - st.x + RX;
        if (rx < RX - (o.k === 'coins' ? 200 : 80) || rx > RX + 70) continue;
        if (o.k === 'stone' && rx > RX - 22 && rx < RX + 24 && st.jy < 30) { o.hit = true; g.crash('Stein! Autsch.', 'wood'); }
        else if (o.k === 'puddle' && rx > RX - 50 && rx < RX + 50 && st.jy < 10) { o.hit = true; st.stun = 0.7; st.msg = 'Pfütze! Spritz …'; st.msgT = 1.2; M.sfx('splash'); for (let k = 0; k < 14; k++) st.parts.push({ x: RX + 20, y: GY, vx: 60 + Math.random() * 160, vy: -(120 + Math.random() * 260), t: 0 }); }
        else if (o.k === 'branch' && rx > RX - 30 && rx < RX + 30 && !st.duck && st.jy < 70) { o.hit = true; g.crash('Ast im Gesicht!', 'hit'); }
        else if (o.k === 'coins') { for (let k = 0; k < 3; k++) { const cx = o.x + k * 48, cy = GY - 90 - Math.sin(k * 1.6) * 40; if (Math.abs(cx - st.x - 10) < 30 && Math.abs(cy - (GY - st.jy - 70)) < 55 && !(o['c' + k])) { o['c' + k] = true; st.coins++; M.sfx('good'); } } if (o.c0 && o.c1 && o.c2) o.got = true; }
      }
      for (const p of st.parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 900 * dt; } st.parts = st.parts.filter(p => p.t < 0.8);
      if (st.x >= GOAL && !st.done) { st.done = true; M.sfx('win'); setTimeout(() => M.sfx('cheer'), 200); st.res = { dist: Math.round(GOAL / 10), coins: st.coins, hits: st.hits, secs: Math.round(st.t), minutes: 45 + Math.round(st.t / 2) }; }
    };
    g.crash = function (m, s) { st.hits++; st.stun = 1.1; st.wob = 1; st.flash = 1; st.msg = m; st.msgT = 1.4; M.sfx(s); M.sfx('groan'); };
    function wheel(c, x, y, a) { c.strokeStyle = '#222'; c.lineWidth = 5; c.beginPath(); c.arc(x, y, 26, 0, TAU); c.stroke(); c.lineWidth = 1.5; c.strokeStyle = '#999'; for (let i = 0; i < 6; i++) { const q = a + i * TAU / 6; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(q) * 25, y + Math.sin(q) * 25); c.stroke(); } }
    function rider(c, x, y, t, duck, wob) {
      c.save(); c.translate(x, y); c.rotate(Math.sin(t * 40) * wob * 0.08 - wob * 0.05); const a = st.crank; wheel(c, -34, -26, a * 2); wheel(c, 38, -26, a * 2);
      c.strokeStyle = '#c0392b'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(-34, -26); c.lineTo(-6, -58); c.lineTo(22, -58); c.lineTo(38, -26); c.moveTo(-6, -58); c.lineTo(0, -26); c.lineTo(-34, -26); c.moveTo(0, -26); c.lineTo(22, -58); c.stroke(); c.lineWidth = 4; c.beginPath(); c.moveTo(22, -58); c.lineTo(26, -74); c.lineTo(36, -74); c.stroke();
      const px0 = 0 + Math.cos(a) * 11, py0 = -26 + Math.sin(a) * 11, px1 = 0 - Math.cos(a) * 11, py1 = -26 - Math.sin(a) * 11, hipY = duck ? -78 : -92, hx = -12;
      c.strokeStyle = '#3b3f52'; c.lineWidth = 8; for (const [fx, fy] of [[px1, py1], [px0, py0]]) { const mx = (hx + fx) / 2 + 12, my = (hipY + fy) / 2; c.beginPath(); c.moveTo(hx, hipY); c.lineTo(mx, my); c.lineTo(fx, fy); c.stroke(); }
      c.strokeStyle = '#4a6fa5'; c.lineWidth = 15; c.beginPath(); c.moveTo(hx, hipY); c.lineTo(duck ? 22 : 14, duck ? -96 : -128); c.stroke(); c.lineWidth = 6; c.strokeStyle = '#e2ad84'; c.beginPath(); c.moveTo(duck ? 22 : 14, duck ? -92 : -120); c.lineTo(34, -76); c.stroke();
      c.fillStyle = '#f1c9a5'; c.beginPath(); c.arc(duck ? 32 : 20, duck ? -106 : -142, 11, 0, TAU); c.fill(); c.fillStyle = '#d83a3a'; c.beginPath(); c.arc(duck ? 32 : 20, duck ? -110 : -146, 12, Math.PI, TAU); c.fill(); c.restore();
    }
    g.draw = function (c, MM) {
      const FA = SIL.filmArt, sc = 960 / 800;
      c.save(); c.scale(sc, 540 / 450); FA.bg(c, 'road', st.x / 190, { tod, snow }); c.restore();
      // Weg (Textur läuft mit)
      c.fillStyle = snow ? '#e8eef4' : '#b69a72'; c.fillRect(0, GY - 2, 960, 120); c.fillStyle = 'rgba(0,0,0,.12)'; for (let k = 0; k < 24; k++) c.fillRect(((k * 120 - st.x) % 960 + 960) % 960, GY + 20 + (k % 4) * 22, 50, 4);
      // Hindernisse
      for (const o of st.obs) {
        const sx = o.x - st.x + RX; if (sx < -140 || sx > 1100) continue;
        if (o.k === 'stone' && !o.hit) { c.fillStyle = '#7a756d'; c.beginPath(); c.ellipse(sx, GY - 8, 26, 22, 0, Math.PI, TAU); c.fill(); c.fillStyle = '#9a958d'; c.beginPath(); c.ellipse(sx - 6, GY - 14, 12, 8, 0, Math.PI, TAU); c.fill(); }
        else if (o.k === 'puddle') { c.fillStyle = 'rgba(80,130,190,.85)'; c.beginPath(); c.ellipse(sx, GY + 6, 56, 9, 0, 0, TAU); c.fill(); }
        else if (o.k === 'branch') { c.strokeStyle = '#4a3220'; c.lineWidth = 8; c.beginPath(); c.moveTo(sx - 70, GY - 150); c.lineTo(sx + 70, GY - 128); c.stroke(); c.fillStyle = '#2f6a38'; for (let k = 0; k < 6; k++) { c.beginPath(); c.ellipse(sx - 50 + k * 22, GY - 140 + k, 14, 9, 0.3, 0, TAU); c.fill(); } c.strokeStyle = '#3a2a1a'; c.lineWidth = 3; c.beginPath(); c.moveTo(sx - 70, GY - 150); c.lineTo(sx - 70, 0); c.stroke(); }
        else if (o.k === 'coins') for (let k = 0; k < 3; k++) if (!o['c' + k]) { const cx = sx + k * 48, cy = GY - 90 - Math.sin(k * 1.6) * 40; c.fillStyle = '#d8962a'; c.beginPath(); c.arc(cx, cy, 14, 0, TAU); c.fill(); c.strokeStyle = '#8a5a14'; c.lineWidth = 3; c.stroke(); c.beginPath(); c.arc(cx - 5, cy, 4, 0, TAU); c.arc(cx + 5, cy, 4, 0, TAU); c.stroke(); }
      }
      rider(c, RX, GY - st.jy, st.t, st.duck, st.wob); for (const p of st.parts) { c.fillStyle = 'rgba(120,170,230,' + (1 - p.t / 0.8) + ')'; c.fillRect(p.x, p.y, 4, 4); }
      if (snow) FA.fx(c, 'snow', st.t, 1.2); if (tod > 0.6) { c.fillStyle = 'rgba(5,10,30,.35)'; c.fillRect(0, 0, 960, 540); }
      // HUD
      M.panel(14, 12, 260, 66); M.text('Strecke ' + Math.round(st.x / 10) + ' / ' + Math.round(GOAL / 10) + ' m', 28, 32, 18, '#fff'); M.text('Brezen ' + st.coins + ' · Stürze ' + st.hits, 28, 60, 16, '#ffd23f'); M.bar(300, 24, 360, 10, st.x / GOAL, '#7fd16b');
      M.text('Leertaste/↑ = Springen · ↓ = Ducken (oder rechte/linke Bildschirmhälfte)', 480, 515, 15, '#e6edf3', 'center');
      if (st.msgT > 0) { c.globalAlpha = Math.min(1, st.msgT); M.text(st.msg, 480, 110, 30, '#fff27a', 'center'); c.globalAlpha = 1; }
      if (st.flash > 0) { c.fillStyle = 'rgba(255,60,40,' + st.flash * 0.3 + ')'; c.fillRect(0, 0, 960, 540); }
      if (st.done) { M.panel(300, 130, 360, 270, 'rgba(8,10,18,.92)'); M.text('Ziel erreicht!', 480, 176, 32, '#7fd16b', 'center'); M.text(st.res.dist + ' m in ' + st.res.secs + ' s', 480, 228, 22, '#fff', 'center'); M.text('Brezen ' + st.res.coins + ' · Stürze ' + st.res.hits, 480, 262, 18, '#ffd23f', 'center'); if (M.button('Fertig', 380, 320, 200, 46)) MM.end(st.res); }
    };
    return g;
  };
})();
