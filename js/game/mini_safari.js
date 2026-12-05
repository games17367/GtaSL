/* Fotosafari / Aussicht: Wildtiere in den Bergen beobachten und mit dem Sucher fotografieren.
   Zeiger oder Pfeiltasten schwenken die Kamera, Klick/Leertaste löst aus. M.games.safari({tod, snow, secs}) → {photos, score, species, rare, minutes} */
(function () {
  'use strict';
  const SIL = window.SIL, U = SIL.util, M = SIL.mini, TAU = Math.PI * 2;
  const WORLD = 1500, VW = 960, VH = 540;
  const SPECIES = [
    { id: 'murmel', name: 'Murmeltier', pts: 60, kind: 'murmel', s: 1.9, pose: 'idle', sp: 0, y: [380, 470], w: 5, sfx: 'pop' },
    { id: 'steinbock', name: 'Gams', pts: 90, kind: 'goat', s: 1.8, pose: 'idle', sp: 14, y: [345, 400], w: 3, sfx: 'cowbell' },
    { id: 'hirsch', name: 'Hirsch', pts: 110, kind: 'deer', s: 1.6, pose: 'walk', sp: 28, y: [360, 420], w: 3, sfx: 'wood' },
    { id: 'fuchs', name: 'Fuchs', pts: 130, kind: 'fox', s: 1.5, pose: 'run', sp: 85, y: [390, 480], w: 2, sfx: 'bark' },
    { id: 'kuh', name: 'Almkuh', pts: 40, kind: 'cow', s: 1.6, pose: 'idle', sp: 0, y: [400, 480], w: 3, sfx: 'cowbell' },
    { id: 'adler', name: 'Steinadler', pts: 220, kind: 'bird', s: 3.2, pose: 'fly', sp: 120, y: [90, 190], w: 1, rare: true, sfx: 'whoosh' },
    { id: 'eule', name: 'Uhu', pts: 200, kind: 'owl', s: 2.2, pose: 'idle', sp: 0, y: [250, 320], w: 1, rare: true, night: true, sfx: 'bell' }
  ];
  M.games.safari = function (opts) {
    const tod = opts.tod != null ? opts.tod : 0.1, snow = !!opts.snow, night = tod > 0.65, total = opts.secs || 75;
    const st = { t: 0, cam: 300, vx: 0, animals: [], spawnT: 1, photos: [], score: 0, flashT: 0, msg: '', msgT: 0, shots: 0, ended: false, seen: new Set(), left: total, popups: [] };
    const g = { title: 'Fotosafari', music: 'heimat', state: st };
    const pool = SPECIES.filter(s => night ? s.night || s.id === 'fuchs' || s.id === 'hirsch' : !s.night);
    function spawn() {
      const live = st.animals.filter(a => a.life > 0).length; if (live >= 4) return;
      let tot = 0; for (const s of pool) tot += s.w; let r = Math.random() * tot, sp = pool[0]; for (const s of pool) { r -= s.w; if (r <= 0) { sp = s; break; } }
      const x = 120 + Math.random() * (WORLD - 240), y = sp.y[0] + Math.random() * (sp.y[1] - sp.y[0]), dir = Math.random() < 0.5 ? -1 : 1;
      st.animals.push({ sp, x: sp.pose === 'fly' ? (dir > 0 ? -120 : WORLD + 120) : x, y, dir, life: sp.pose === 'fly' ? 16 : 7 + Math.random() * 6, t: 0, shot: false, spook: 0 });
    }
    g.quit = MM => { if (st.photos.length) g.finish(MM); else MM.end({ aborted: true }); };
    g.finish = function (MM) { if (st.ended) return; st.ended = true; MM.end({ photos: st.photos.length, score: Math.round(st.score), species: st.seen.size, rare: st.photos.filter(p => p.rare).length, minutes: Math.round(total / 75 * 70) + 10 }); };
    g.update = function (dt, MM) {
      st.t += dt; st.left -= dt; st.flashT = Math.max(0, st.flashT - dt * 3); st.msgT = Math.max(0, st.msgT - dt); st.popups.forEach(p => p.t += dt); st.popups = st.popups.filter(p => p.t < 1.2);
      // Kamera schwenken
      let want = 0; if (MM.key('ArrowLeft') || MM.key('KeyA')) want = -1; if (MM.key('ArrowRight') || MM.key('KeyD')) want = 1;
      if (MM.ptr.x > 0 && (MM.ptr.x < 130 || MM.ptr.x > VW - 130) && !MM.key('ArrowLeft') && !MM.key('ArrowRight')) want = MM.ptr.x < 130 ? -(130 - MM.ptr.x) / 130 : (MM.ptr.x - (VW - 130)) / 130;
      st.vx += (want * 360 - st.vx) * Math.min(1, dt * 6); st.cam = U.clamp(st.cam + st.vx * dt, 0, WORLD - VW);
      st.spawnT -= dt; if (st.spawnT <= 0) { st.spawnT = 1.6 + Math.random() * 2.4; spawn(); }
      for (const a of st.animals) { a.t += dt; a.life -= dt; if (a.sp.sp) { const v = a.sp.sp * (a.spook > 0 ? 2 : 1); a.x += a.dir * v * dt; if (a.sp.pose !== 'fly' && (a.x < 40 || a.x > WORLD - 40)) a.dir *= -1; } a.spook = Math.max(0, a.spook - dt); }
      st.animals = st.animals.filter(a => a.life > -0.1 && a.x > -240 && a.x < WORLD + 240);
      if (MM.ptr.clicked && MM.ptr.y < VH - 8 || MM.hit('Space') || MM.hit('Enter')) g.shoot();
      if (st.left <= 0 && !st.ended) g.finish(MM);
    };
    g.shoot = function () {
      st.shots++; st.flashT = 1; M.sfx('hit'); const cx = VW / 2, cy = 250; let best = null, bd = 1e9;
      for (const a of st.animals) { if (a.shot || a.life <= 0) continue; const sx = a.x - st.cam, d = Math.hypot(sx - cx, a.y - 40 * a.sp.s * 0.8 - cy); if (d < bd) { bd = d; best = a; } }
      if (best && bd < 190) {
        const q = bd < 55 ? 'Meisterfoto!' : bd < 110 ? 'Gutes Foto' : 'Knapp im Bild', mult = bd < 55 ? 1.5 : bd < 110 ? 1 : 0.6, pts = Math.round(best.sp.pts * mult); best.shot = true; best.spook = 2.5; best.dir = -best.dir; st.score += pts;
        st.photos.push({ id: best.sp.id, rare: !!best.sp.rare, pts }); st.seen.add(best.sp.id); st.msg = q + ' – ' + best.sp.name + ' (+' + pts + ')'; st.msgT = 2.2; M.sfx(best.sp.sfx); setTimeout(() => M.sfx('good'), 150);
      } else { st.msg = 'Nichts im Bild.'; st.msgT = 1; }
    };
    g.draw = function (c, MM) {
      const FA = SIL.filmArt, sc = VW / 800;
      c.save(); c.scale(sc, VH / 450); const off = (st.cam * 0.12 / sc) % 800; for (const dx of [-off, 800 - off]) { c.save(); c.translate(dx, 0); c.beginPath(); c.rect(0, 0, 800, 450); c.clip(); FA.bg(c, 'alm', st.t, { tod, snow }); c.restore(); } c.restore();
      // Tiere
      const list = st.animals.slice().sort((p, q) => p.y - q.y);
      for (const a of list) { const x = a.x - st.cam; if (x < -140 || x > VW + 140) continue; const pose = a.sp.pose === 'fly' ? 'fly' : a.spook > 0 ? 'run' : a.sp.pose; FA.thing(c, a.sp.kind, x, a.y + (a.sp.pose === 'fly' ? Math.sin(a.t * 2) * 10 : 0), a.sp.s, pose, a.t, null, a.dir < 0); }
      if (night) { c.fillStyle = 'rgba(5,10,30,.35)'; c.fillRect(0, 0, VW, VH); }
      // Sucher
      const cx = VW / 2, cy = 250; c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 2; const L = 90; for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { c.beginPath(); c.moveTo(cx + sx * L, cy + sy * (L - 30)); c.lineTo(cx + sx * L, cy + sy * L * 0.9); c.lineTo(cx + sx * (L - 36), cy + sy * L * 0.9); c.stroke(); } c.beginPath(); c.arc(cx, cy, 5, 0, TAU); c.stroke();
      c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(0, 0, VW, 40); c.fillRect(0, VH - 52, VW, 52);
      M.text('📷 ' + st.photos.length + ' Fotos · ' + Math.round(st.score) + ' Punkte', 20, 20, 18, '#fff'); M.text('Zeit ' + Math.max(0, Math.ceil(st.left)) + ' s', VW - 130, 20, 18, '#ffd23f');
      M.text('Zeiger an den Rand oder ← → schwenken · Klick / Leertaste = Foto', VW / 2, VH - 26, 15, '#e6edf3', 'center');
      c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(20, VH - 46, 160, 8); c.fillStyle = '#f2b84b'; c.fillRect(20 + 160 * st.cam / (WORLD - VW) - 4, VH - 48, 8, 12);
      if (st.msgT > 0) { c.globalAlpha = Math.min(1, st.msgT); M.text(st.msg, VW / 2, 90, 26, '#fff27a', 'center'); c.globalAlpha = 1; }
      if (st.flashT > 0) { c.fillStyle = 'rgba(255,255,255,' + st.flashT * 0.8 + ')'; c.fillRect(0, 0, VW, VH); }
    };
    return g;
  };
})();
