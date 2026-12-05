/* Minispiel „Hacken & Handeln“: Nadines Terminal (Kameras, Flutlicht, Schranken, Funk) und Tasten-Hämmern (Rettungsaktionen).
   Modus 'cams': opts { title, brief, tiles:[{id,label,icon}], tasks:[{tile,label,time}], alarmMax }  – das leuchtende Ziel in der Zeit anklicken (oder Ziffer 1–9).
   Modus 'mash': opts { mash:{label, time, need} } – E / Leertaste / Tippen schnell wiederholen.
   Ergebnis: { win, alarm, aborted } */
(function () {
  'use strict';
  const SIL = window.SIL, U = SIL.util, M = SIL.mini;
  const W = 960, H = 540;
  M.games.hack = function (opts) {
    const mash = opts.mash, tiles = opts.tiles || [], tasks = (opts.tasks || []).slice();
    let phase = 'brief', ti = 0, left = 0, alarm = 0, t = 0, fallT = 0, flash = {}, msg = '', msgT = 0, prog = 0, done = 0, assist = opts.assist || 0, tl = 0;
    const startTask = () => { left = (tasks[ti] && tasks[ti].time || 4) * (1 + assist * 0.6); };
    const say = (s, d) => { msg = s; msgT = d || 1.6; };
    const reset = () => { ti = 0; alarm = 0; prog = 0; done = 0; tl = mash ? mash.time : 0; startTask(); };
    const geo = i => { const cols = 3, w = 250, h = 130, gx = 36, gy = 24, x0 = (W - (cols * w + (cols - 1) * gx)) / 2; return { x: x0 + (i % cols) * (w + gx), y: 130 + Math.floor(i / cols) * (h + gy), w, h }; };
    return {
      title: opts.title || 'Terminal', music: opts.music || 'tense',
      init() { reset(); },
      state() { return { phase, ti, alarm, prog, done, total: tasks.length }; },
      api: { solve: () => { if (mash) { prog = mash.need; } else { ti = tasks.length; } }, current: () => tasks[ti] },
      update(dt) {
        t += dt; if (msgT > 0) msgT -= dt;
        if (phase === 'brief') { if (M.button('Los!', W / 2 - 80, 440, 160, 48) || M.anyHit(['Space', 'Enter', 'KeyE'])) { phase = 'play'; t = 0; } return; }
        if (phase === 'win' || phase === 'lose') {
          fallT += dt;
          if (phase === 'win' && fallT > 0.8 && (M.ptr.clicked || M.anyHit(['Space', 'Enter', 'KeyE']) || fallT > 3)) M.end({ win: true, alarm });
          if (phase === 'lose' && fallT > 0.6) {
            if (M.button('Nochmal versuchen', W / 2 - 200, 380, 190, 46) || M.hit('KeyR')) { assist = Math.min(0.9, assist + 0.25); reset(); phase = 'play'; fallT = 0; }
            if (M.button('Aufgeben', W / 2 + 10, 380, 190, 46)) M.end({ win: false, aborted: true });
          }
          return;
        }
        for (const k in flash) if ((flash[k] -= dt) <= 0) delete flash[k];
        if (mash) {
          tl -= dt; prog = Math.max(0, prog - dt * 0.8 * (1 + 0.2 * (1 - assist)));
          if (M.anyHit(['KeyE', 'Space', 'Enter']) || M.ptr.clicked) { prog += 1; M.sfx('click'); }
          if (prog >= mash.need) { phase = 'win'; fallT = 0; M.sfx('win'); } else if (tl <= 0) { phase = 'lose'; fallT = 0; M.sfx('lose'); }
          return;
        }
        if (ti >= tasks.length) { phase = 'win'; fallT = 0; M.sfx('win'); return; }
        left -= dt; const cur = tasks[ti];
        let pick = -1; tiles.forEach((tl2, i) => { const g = geo(i); if (M.ptr.clicked && M.inRect(g.x, g.y, g.w, g.h)) pick = i; if (M.hit('Digit' + (i + 1))) pick = i; });
        if (pick >= 0) {
          if (tiles[pick].id === cur.tile) { done++; flash[pick] = 0.4; ti++; M.sfx('check'); say(cur.label + ' ✔', 1.2); startTask(); }
          else { alarm += 18; M.sfx('miss'); flash[pick] = -0.4; say('Falsches Ziel! Alarmstufe steigt.', 1.2); }
        }
        if (left <= 0) { alarm += 25; M.sfx('miss'); say('Zu langsam! Nochmal!', 1.2); startTask(); }
        if (alarm >= (opts.alarmMax || 100)) { phase = 'lose'; fallT = 0; M.sfx('lose'); }
      },
      draw(c) {
        c.fillStyle = '#0a1410'; c.fillRect(0, 0, W, H); c.strokeStyle = 'rgba(60,200,120,.08)'; c.lineWidth = 1; for (let y = 0; y < H; y += 4) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
        M.text('> ' + (opts.title || 'TERMINAL'), 30, 34, 22, '#4be08a', 'left', { font: 'monospace' });
        if (mash) {
          M.text(mash.label, W / 2, 190, 26, '#fff', 'center'); M.bar(180, 250, 600, 40, prog / mash.need, '#f2c94c'); M.text('E / Leertaste / Tippen – schnell!', W / 2, 330, 18, '#ddd', 'center'); M.text(Math.max(0, Math.ceil(tl)) + ' s', W / 2, 380, 30, tl < 3 ? '#e74c3c' : '#fff', 'center');
        } else {
          tiles.forEach((tl2, i) => { const g = geo(i), cur = tasks[ti], on = phase === 'play' && cur && cur.tile === tl2.id, f = flash[i]; c.fillStyle = f > 0 ? '#1f7a45' : f < 0 ? '#7a1f1f' : on ? 'rgba(242,201,76,' + (0.25 + 0.15 * Math.sin(t * 8)) + ')' : 'rgba(20,50,35,.9)'; M.rr(c, g.x, g.y, g.w, g.h, 14); c.fill(); c.lineWidth = on ? 4 : 2; c.strokeStyle = on ? '#f2c94c' : '#2f8a5a'; c.stroke(); M.text(tl2.icon || '▣', g.x + g.w / 2, g.y + 46, 34, '#cfe', 'center'); M.text(tl2.label, g.x + g.w / 2, g.y + 92, 18, '#cfe', 'center'); M.text('[' + (i + 1) + ']', g.x + 12, g.y + 16, 12, '#7c9', 'left'); });
          const cur = tasks[ti]; if (cur && phase === 'play') { M.panel(30, 60, W - 60, 50); M.text('Auftrag: ' + cur.label, 48, 85, 20, '#ffe9a0'); M.bar(W - 260, 78, 200, 14, left / ((cur.time || 4) * (1 + assist * 0.6)), left < 1.5 ? '#e74c3c' : '#4be08a'); }
          M.text('Alarmstufe', 30, 505, 14, '#ddd'); M.bar(130, 498, 300, 14, alarm / (opts.alarmMax || 100), alarm > 60 ? '#e74c3c' : '#f2c94c'); M.text(done + '/' + tasks.length + ' erledigt', W - 40, 505, 16, '#cfe', 'right');
        }
        if (msgT > 0 && msg) M.text(msg, W / 2, 470, 18, '#fff', 'center');
        if (phase === 'brief') { c.fillStyle = 'rgba(8,10,16,.88)'; c.fillRect(0, 0, W, H); M.text(opts.title || 'Terminal', W / 2, 120, 34, '#4be08a', 'center'); M.wrap(opts.brief || '', 190, 170, 580, 26, 19, '#fff'); M.text(mash ? 'E / Leertaste / Tippen' : 'Leuchtendes Ziel anklicken (oder Ziffer 1–' + tiles.length + ')', W / 2, 410, 14, '#bbb', 'center'); }
        if (phase === 'win') { c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(0, 0, W, H); M.text('Geschafft!', W / 2, 250, 40, '#7fd16b', 'center'); }
        if (phase === 'lose') { c.fillStyle = 'rgba(40,0,0,.6)'; c.fillRect(0, 0, W, H); M.text(mash ? 'Zu spät!' : 'Alarm ausgelöst!', W / 2, 250, 36, '#e74c3c', 'center'); }
      },
      quit() { M.end({ win: false, aborted: true }); }
    };
  };
})();
