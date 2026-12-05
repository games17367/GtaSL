/* Kino-Filmplayer: spielt skriptgesteuerte, selbst gezeichnete Filme (SIL.filmData[id]) im Kinosaal ab.
   Keine synthetische Sprache: Dialoge als Untertitel, dazu Geräusche (sfx), Dauer-Atmosphäre (amb) und Filmmusik (f_*).
   Film = { id, title, genre, music, shots:[ shot ] }
   shot = { d: Sekunden, bg: 'alm'|…, o: {Hintergrund-Optionen}, fx: [['snow',1]], a: [actor], sub: [[at, wer, text, dauer]], s: [[at, 'sfx']],
            cam: [zoom0, zoom1, panx0, panx1], card: {t, sub}, amb: 'wind', cut: true, shake: 0..1, flash: [at], tint: 'rgba()' }
   actor = { k: 'p:hias'|'murmel'|…, x, y, x2, y2, s, p: pose, o: opts, f: flip, t0, t1 (Zeitfenster, Sekunden) } */
(function () {
  'use strict';
  const SIL = window.SIL, U = SIL.util, M = SIL.mini, FA = SIL.filmArt, TAU = Math.PI * 2;
  const F = SIL.film = { active: false };
  SIL.filmData = SIL.filmData || {};
  const SX = 80, SY = 14, FW = 800, FH = 450;
  const A = SIL.audio;
  const tone = (f, d, t, v, s, dl) => A.tone && A.tone(f, d, t, v, s, dl), noise = (d, v, f, dl) => A.noise && A.noise(d, v, f, dl);

  /* ---------- Film-Geräusche (zusätzlich zu M.SFX) ---------- */
  const X = M.SFX;
  Object.assign(X, {
    shot() { noise(0.5, 0.5, 1400); noise(0.9, 0.25, 300, 0.05); tone(90, 0.4, 'sine', 0.3, 0.4); },
    thunder() { noise(2.2, 0.35, 160); noise(1.6, 0.25, 90, 0.3); tone(48, 1.8, 'sine', 0.25, 0.6); },
    door() { noise(0.1, 0.35, 500); tone(110, 0.2, 'triangle', 0.25, 0.6); },
    creak() { tone(220, 0.7, 'sawtooth', 0.04, 1.6); tone(260, 0.5, 'sawtooth', 0.03, 0.7, 0.2); },
    engine() { tone(60, 0.5, 'sawtooth', 0.07, 1.2); noise(0.5, 0.06, 200); },
    honk() { tone(420, 0.3, 'square', 0.08); tone(330, 0.3, 'square', 0.06); },
    boom() { noise(1.0, 0.4, 200); tone(55, 0.9, 'sine', 0.35, 0.5); },
    whoosh() { noise(0.6, 0.15, 900); tone(300, 0.5, 'sine', 0.05, 2.2); },
    zap() { tone(1800, 0.25, 'sawtooth', 0.07, 0.2); noise(0.2, 0.15, 5000); },
    alarm() { for (let i = 0; i < 4; i++) tone(i % 2 ? 880 : 660, 0.22, 'square', 0.06, 1, i * 0.25); },
    heart() { tone(55, 0.12, 'sine', 0.4); tone(48, 0.14, 'sine', 0.35, 1, 0.18); },
    wolf() { tone(380, 1.4, 'sine', 0.06, 1.5); tone(400, 1.2, 'sine', 0.04, 0.8, 0.3); },
    bark() { noise(0.12, 0.25, 700); tone(300, 0.14, 'sawtooth', 0.1, 0.6); tone(280, 0.12, 'sawtooth', 0.08, 0.7, 0.18); },
    moo() { tone(150, 1.0, 'sawtooth', 0.06, 0.8); tone(155, 0.8, 'triangle', 0.05, 0.8, 0.1); },
    cowbell() { tone(900, 0.3, 'triangle', 0.06); tone(1180, 0.25, 'triangle', 0.05, 1, 0.12); },
    birds() { for (let i = 0; i < 6; i++) tone(2400 + Math.random() * 1600, 0.07, 'sine', 0.04, 1.3, i * 0.11); },
    laugh() { for (let i = 0; i < 5; i++) tone(260 + Math.random() * 60, 0.09, 'triangle', 0.06, 1, i * 0.12); },
    kiss() { tone(900, 0.1, 'sine', 0.05, 1.3); },
    crash() { noise(0.9, 0.4, 2500); noise(0.6, 0.3, 500, 0.05); tone(100, 0.5, 'square', 0.12, 0.5); },
    glass() { for (let i = 0; i < 6; i++) tone(2200 + Math.random() * 2500, 0.08, 'triangle', 0.05, 1, i * 0.04); },
    sled() { noise(0.9, 0.08, 1800); },
    snowcrunch() { noise(0.1, 0.1, 1500); },
    knock() { for (let i = 0; i < 3; i++) { noise(0.06, 0.3, 400, i * 0.16); tone(140, 0.08, 'triangle', 0.2, 0.6, i * 0.16); } },
    phone() { for (let i = 0; i < 4; i++) { tone(1400, 0.07, 'square', 0.05, 1, i * 0.1); tone(1750, 0.07, 'square', 0.05, 1, i * 0.1 + 0.05); } },
    drum() { tone(70, 0.3, 'sine', 0.4, 0.5); noise(0.1, 0.2, 300); },
    sting() { tone(110, 0.8, 'sawtooth', 0.09, 0.6); tone(116, 0.8, 'sawtooth', 0.08, 0.6); tone(220, 0.4, 'square', 0.05, 0.5, 0.05); },
    fanfare() { [392, 523, 659, 784].forEach((f, i) => tone(f, 0.22, 'triangle', 0.1, 1, i * 0.13)); tone(1047, 0.6, 'triangle', 0.1, 1, 0.55); },
    sparkle() { [1568, 1976, 2349, 2637].forEach((f, i) => tone(f, 0.18, 'sine', 0.05, 1, i * 0.07)); },
    pop() { tone(700, 0.06, 'sine', 0.1, 0.4); },
    splash2() { X.splash(); },
    clink() { tone(2400, 0.1, 'sine', 0.06); tone(3100, 0.12, 'sine', 0.04, 1, 0.03); },
    fall() { tone(500, 0.7, 'sine', 0.08, 0.2); },
    fire() { noise(0.7, 0.18, 1800); tone(120, 0.5, 'sawtooth', 0.05, 0.6); },
    wind() { noise(1.4, 0.07, 450); }
  });

  /* ---------- Dauer-Atmosphäre ---------- */
  const AMB = {
    wind(dt, st) { st.t -= dt; if (st.t <= 0) { st.t = 0.55; noise(0.9, 0.05 + Math.random() * 0.03, 350 + Math.random() * 400); } },
    rain(dt, st) { st.t -= dt; if (st.t <= 0) { st.t = 0.12; noise(0.2, 0.05, 3200 + Math.random() * 1500); } },
    fire(dt, st) { st.t -= dt; if (st.t <= 0) { st.t = 0.12 + Math.random() * 0.4; noise(0.05, 0.12, 2000 + Math.random() * 3000); } },
    night(dt, st) { st.t -= dt; if (st.t <= 0) { st.t = 0.22; tone(4300, 0.06, 'sine', 0.012, 1); } },
    engine(dt, st) { st.t -= dt; if (st.t <= 0) { st.t = 0.14; tone(52 + Math.random() * 8, 0.18, 'sawtooth', 0.035, 1); noise(0.15, 0.02, 180); } },
    crowd(dt, st) { st.t -= dt; if (st.t <= 0) { st.t = 0.35; noise(0.4, 0.035, 500 + Math.random() * 600); } },
    heart(dt, st) { st.t -= dt; if (st.t <= 0) { st.t = 0.9; X.heart(); } },
    space(dt, st) { st.t -= dt; if (st.t <= 0) { st.t = 1.2; tone(45, 1.4, 'sine', 0.05, 1); } },
    birds(dt, st) { st.t -= dt; if (st.t <= 0) { st.t = 1.2 + Math.random() * 2; X.birds(); } },
    forest(dt, st) { AMB.night(dt, st); if (Math.random() < dt * 0.15) tone(900 + Math.random() * 300, 0.4, 'sine', 0.02, 1.2); },
    stream(dt, st) { st.t -= dt; if (st.t <= 0) { st.t = 0.2; noise(0.3, 0.03, 2200 + Math.random() * 1200); } },
    alarm(dt, st) { st.t -= dt; if (st.t <= 0) { st.t = 1.3; X.alarm(); } }
  };

  /* ---------- Hilfsfunktionen ---------- */
  const ease = k => k < 0 ? 0 : k > 1 ? 1 : k * k * (3 - 2 * k);
  const colFor = (() => { const m = {}, pal = ['#ffd27a', '#8fd3ff', '#ffa0b8', '#b6f0a0', '#e0b0ff', '#ffb870', '#9fe8d8']; let n = 0; return w => m[w] || (m[w] = pal[n++ % pal.length]); })();
  F.shotAt = (film, t) => { let a = 0; for (let i = 0; i < film.shots.length; i++) { const d = film.shots[i].d; if (t < a + d) return { i, lt: t - a, s: film.shots[i] }; a += d; } return null; };
  F.total = film => film.shots.reduce((s, x) => s + x.d, 0);

  function drawShot(c, sh, lt, t) {
    const k = lt / sh.d, o = Object.assign({}, sh.o || {});
    c.save(); c.beginPath(); c.rect(0, 0, FW, FH); c.clip();
    const cam = sh.cam || [1, 1, 0, 0], z = cam[0] + (cam[1] - cam[0]) * k, px = (cam[2] || 0) + ((cam[3] || 0) - (cam[2] || 0)) * k;
    let shx = 0, shy = 0; if (sh.shake) { const q = sh.shake * (sh.shakeT ? ((lt >= sh.shakeT[0] && lt <= sh.shakeT[1]) ? 1 : 0) : 1); shx = (Math.random() - 0.5) * 12 * q; shy = (Math.random() - 0.5) * 10 * q; }
    c.translate(FW / 2 + px + shx, FH / 2 + shy); c.scale(z, z); c.translate(-FW / 2, -FH / 2);
    if (sh.card) { c.fillStyle = sh.card.bg || '#000'; c.fillRect(-100, -100, FW + 200, FH + 200); }
    else {
      FA.bg(c, sh.bg || 'alm', t, o);
      for (const a of (sh.pre || [])) drawActor(c, a, lt, sh.d, t);
      for (const a of (sh.a || [])) drawActor(c, a, lt, sh.d, t);
      for (const f of (sh.fx || [])) FA.fx(c, f[0], t, f[1], f[2]);
    }
    c.restore();
    if (sh.tint) { c.fillStyle = sh.tint; c.fillRect(0, 0, FW, FH); }
    if (sh.card) {
      c.textAlign = 'center'; c.fillStyle = sh.card.col || '#f2e8c8'; c.font = '700 ' + (sh.card.size || 44) + 'px Georgia,serif'; c.textBaseline = 'middle';
      const al = Math.min(1, lt / 0.8, (sh.d - lt) / 0.8); c.globalAlpha = Math.max(0, al); c.fillText(sh.card.t, FW / 2, FH / 2 - (sh.card.sub ? 18 : 0));
      if (sh.card.sub) { c.font = 'italic 22px Georgia,serif'; c.fillStyle = 'rgba(240,230,200,.85)'; c.fillText(sh.card.sub, FW / 2, FH / 2 + 34); } c.globalAlpha = 1;
    }
    if (sh.flash) for (const at of sh.flash) { const q = lt - at; if (q >= 0 && q < 0.35) { c.fillStyle = 'rgba(255,255,255,' + (1 - q / 0.35) + ')'; c.fillRect(0, 0, FW, FH); } }
    FA.fx(c, 'vig', t, 0.8);
  }
  function drawActor(c, a, lt, d, t) {
    const t0 = a.t0 || 0, t1 = a.t1 != null ? a.t1 : d; if (lt < t0 || lt > t1) return;
    const k = ease((lt - t0) / Math.max(0.01, (a.dur || (t1 - t0)))), x = a.x + ((a.x2 != null ? a.x2 : a.x) - a.x) * k, y = a.y + ((a.y2 != null ? a.y2 : a.y) - a.y) * k;
    const bob = a.bob ? Math.sin(t * a.bob) * (a.amp || 6) : 0, flip = a.f != null ? a.f : (a.x2 != null && a.x2 < a.x);
    const pose = typeof a.p === 'function' ? a.p(lt) : a.p;
    c.save(); if (a.rot) { c.translate(x, y + bob); c.rotate(a.rot * Math.PI / 180); c.translate(-x, -(y + bob)); }
    FA.thing(c, a.k, x, y + bob, a.s || 1, pose || 'idle', t + (a.ph || 0), a.o, flip); c.restore();
  }

  /* ---------- Kinosaal ---------- */
  const crowd = []; for (let i = 0; i < 26; i++) crowd.push({ x: 40 + i * 36 + ((i * 53) % 17), y: 506 + ((i * 7) % 3) * 12 - (i % 2) * 14, r: 15 + (i % 3) * 2, c: ['#1a1620', '#161a22', '#201a1a', '#14181a'][i % 4], ph: i * 0.9 });
  function drawHall(c, M0, st, light) {
    c.fillStyle = '#07070d'; c.fillRect(0, 0, 960, 540);
    c.fillStyle = '#17121c'; c.fillRect(0, SY + FH + 4, 960, 540); // Boden
    const g = c.createRadialGradient(480, SY + FH / 2, 100, 480, SY + FH / 2, 520); g.addColorStop(0, 'rgba(' + light + ',.18)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, 960, 540);
    c.fillStyle = '#2a1018'; c.fillRect(0, 0, SX - 6, 540); c.fillRect(SX + FW + 6, 0, 120, 540); // Vorhänge
    for (let i = 0; i < 6; i++) { c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(i * 14, 0, 4, 540); c.fillRect(SX + FW + 8 + i * 14, 0, 4, 540); }
    c.strokeStyle = '#3a2a1a'; c.lineWidth = 6; c.strokeRect(SX - 3, SY - 3, FW + 6, FH + 6);
  }
  function drawCrowd(c, t, mood) {
    for (const p of crowd) { const sw = Math.sin(t * 1.3 + p.ph) * 1.5 * (1 + mood * 2), up = mood > 0.5 ? Math.abs(Math.sin(t * 5 + p.ph)) * 3 : 0; c.fillStyle = p.c; c.beginPath(); c.arc(p.x + sw, p.y - up, p.r, 0, TAU); c.fill(); c.fillRect(p.x - p.r - 4 + sw, p.y + 4 - up, p.r * 2 + 8, 40); }
    if (mood > 0.1) { c.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 5; i++) c.fillRect(((t * 90 + i * 183) % 1000), 4 + (i % 3) * 3, 3, 3); }
  }

  /* ---------- Spiel-Objekt ---------- */
  M.games.film = function (opts) {
    const film = SIL.filmData[opts.film]; if (!film) return null;
    const st = { t: 0, fast: false, paused: false, shot: -1, subs: [], cues: {}, amb: null, ambSt: { t: 0 }, total: F.total(film), intro: 3.2, outro: 4, started: false, ended: false, mood: 0, ui: 0, hold: 0 };
    const g = {
      title: film.title, music: film.music || null, state: st,
      init() { F.active = true; st.t = -st.intro; M.sfx('bell'); },
      quit(MM) { if (st.ended) return; st.ended = true; F.active = false; const fr = U.clamp(st.t / st.total, 0, 1); MM.end({ aborted: st.t < st.total - 1, film: film.id, frac: fr, minutes: fr > 0.04 ? 1 : 0 }); },
      update(dt, MM) {
        if (MM.hit('Space') || MM.hit('KeyP')) st.paused = !st.paused;
        if (MM.hit('KeyF') || MM.hit('ArrowRight')) st.fast = !st.fast;
        st.ui = MM.ptr.y > 470 || MM.ptr.clicked ? 3 : Math.max(0, st.ui - dt);
        const clk = st.paused ? 0 : dt * (st.fast ? 2 : 1);
        if (!st.paused) { st.t += clk; st.hold += dt; }
        // Ereignisse
        const cur = F.shotAt(film, Math.max(0, st.t));
        if (st.t >= 0 && cur) {
          if (cur.i !== st.shot) { st.shot = cur.i; st.cues = {}; st.ambSt = { t: 0 }; st.amb = cur.s.amb || null; if (cur.s.mood != null) st.mood = cur.s.mood; if (!st.started) st.started = true; }
          const sh = cur.s;
          for (let i = 0; i < (sh.s || []).length; i++) { const q = sh.s[i]; if (cur.lt >= q[0] && !st.cues[i]) { st.cues[i] = 1; if (cur.lt - q[0] < 1) M.sfx(q[1]); } }
          for (let i = 0; i < (sh.sub || []).length; i++) { const q = sh.sub[i]; if (cur.lt >= q[0] && !st.cues['s' + i]) { st.cues['s' + i] = 1; st.subs.push({ who: q[1], text: q[2], until: st.t + (q[3] || 3.2), at: st.t }); if (q[1] && q[1] !== '–') { /* kein Sprachklang */ } } }
          st.light = sh.light || '255,235,200';
        }
        st.subs = st.subs.filter(s => s.until > st.t);
        if (!st.paused && st.amb && AMB[st.amb]) AMB[st.amb](clk, st.ambSt);
        if (st.t >= st.total + st.outro && !st.ended) { st.ended = true; F.active = false; MM.end({ aborted: false, film: film.id, frac: 1, minutes: 1 }); }
      },
      draw(c, MM) {
        const t = Math.max(0, st.t), cur = F.shotAt(film, t);
        drawHall(c, MM, st, (cur && cur.s.light) || '255,235,200');
        c.save(); c.translate(SX, SY);
        if (st.t < 0) { // Vorspann
          c.fillStyle = '#000'; c.fillRect(0, 0, FW, FH); const a = Math.min(1, (st.t + st.intro) / 1.2, (-st.t) / 0.8 + 0.2); c.globalAlpha = U.clamp(a, 0, 1); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#f2e8c8'; c.font = '700 46px Georgia,serif'; c.fillText(film.title, FW / 2, FH / 2 - 10); c.font = 'italic 22px Georgia,serif'; c.fillStyle = 'rgba(240,230,200,.8)'; c.fillText(film.genre + ' · ' + (film.tag || ''), FW / 2, FH / 2 + 38); c.globalAlpha = 1;
          if (!st.musicOn) { st.musicOn = true; if (film.music && SIL.music) SIL.music.play(film.music); }
        } else if (cur) {
          if (!st.musicOn) { st.musicOn = true; if (film.music && SIL.music) SIL.music.play(film.music); }
          drawShot(c, cur.s, cur.lt, MM.t);
          // Überblendung
          const fi = Math.min(1, cur.lt / 0.45), fo = Math.min(1, (cur.s.d - cur.lt) / 0.45); const al = cur.s.cut ? 1 : Math.min(fi, cur.i === film.shots.length - 1 ? fo : 1);
          if (al < 1) { c.fillStyle = 'rgba(0,0,0,' + (1 - al) + ')'; c.fillRect(0, 0, FW, FH); }
        } else { c.fillStyle = '#000'; c.fillRect(0, 0, FW, FH); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#f2e8c8'; c.font = '700 54px Georgia,serif'; c.globalAlpha = Math.min(1, (st.t - st.total) / 1.2); c.fillText('ENDE', FW / 2, FH / 2); c.globalAlpha = 1; }
        // Untertitel
        let sy = FH - 24; for (const s of st.subs.slice(-2).reverse()) {
          c.font = '600 21px system-ui,sans-serif'; const label = s.who && s.who !== '–' ? s.who + ': ' : '', w = c.measureText(label + s.text).width, al = Math.min(1, (st.t - s.at) / 0.2 + 0.2, (s.until - st.t) / 0.3);
          c.globalAlpha = U.clamp(al, 0, 1); c.fillStyle = 'rgba(0,0,0,.62)'; M.rr(c, FW / 2 - w / 2 - 14, sy - 17, w + 28, 34, 8); c.fill(); c.textAlign = 'left'; c.textBaseline = 'middle';
          let x = FW / 2 - w / 2; if (label) { c.fillStyle = colFor(s.who); c.fillText(label, x, sy); x += c.measureText(label).width; } c.fillStyle = s.who === '–' ? '#cfd8e0' : '#fff'; c.font = (s.who === '–' ? 'italic ' : '') + '600 21px system-ui,sans-serif'; c.fillText(s.text, x, sy); c.globalAlpha = 1; sy -= 40;
        }
        c.restore();
        drawCrowd(c, MM.t, st.mood);
        // Bedienung
        const prog = U.clamp(st.t / st.total, 0, 1); M.bar(SX, SY + FH + 10, FW, 5, prog, '#f2b84b');
        if (st.ui > 0 || st.paused) {
          if (MM.button(st.paused ? '▶ Weiter' : '⏸ Pause', 300, 482, 110, 40, { size: 16 })) st.paused = !st.paused;
          if (MM.button(st.fast ? '⏩ 2× an' : '⏩ 2×', 420, 482, 110, 40, { size: 16, color: st.fast ? '#5a4a1a' : undefined })) st.fast = !st.fast;
          if (MM.button('Gehen', 540, 482, 110, 40, { size: 16 })) g.quit(MM);
        }
        const mn = Math.max(0, Math.floor(st.t)), tot = Math.floor(st.total); M.text(Math.floor(mn / 60) + ':' + String(mn % 60).padStart(2, '0') + ' / ' + Math.floor(tot / 60) + ':' + String(tot % 60).padStart(2, '0'), 910, 520, 14, '#9aa', 'right');
        if (st.paused) M.text('Pause', 480, SY + 26, 20, '#fff', 'center');
      }
    };
    return g;
  };
})();
