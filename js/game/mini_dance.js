/* Disco-Rhythmusspiel "Almrausch": vier Pfeile (← ↓ ↑ → bzw. A S W D oder Antippen der Felder), Noten fallen im Takt.
   Die Musik wird live im Takt der Noten erzeugt (Beat, Bass, Akkorde); jeder Treffer spielt einen Melodieton.
   M.games.dance(opts) → Ergebnis {score, acc, perfect, good, miss, maxCombo, stars, song, minutes} */
(function () {
  'use strict';
  const SIL = window.SIL, U = SIL.util, M = SIL.mini, A = SIL.audio, TAU = Math.PI * 2;
  const tone = (f, d, t, v, s, dl) => A.tone && A.tone(f, d, t, v, s, dl), noise = (d, v, f, dl) => A.noise && A.noise(d, v, f, dl);
  const SONGS = [
    { id: 'schlager', name: 'Schlager-Sause', sub: 'Gemütlich · 100 BPM', bpm: 100, bars: 24, dens: 0.42, hue: 330, fx: 1 },
    { id: 'euro', name: 'Eurodance-Express', sub: 'Mittel · 124 BPM', bpm: 124, bars: 28, dens: 0.58, hue: 190, fx: 2 },
    { id: 'techno', name: 'Techno-Marathon', sub: 'Schwer · 140 BPM', bpm: 140, bars: 32, dens: 0.78, hue: 275, fx: 3 }
  ];
  const CH = [{ r: 220, t: 3 }, { r: 174.61, t: 4 }, { r: 261.63, t: 4 }, { r: 196, t: 4 }]; // Am F C G
  const LANES = [{ k: ['ArrowLeft', 'KeyA'], c: '#ff5a9e', n: '←' }, { k: ['ArrowDown', 'KeyS'], c: '#4ad0ff', n: '↓' }, { k: ['ArrowUp', 'KeyW'], c: '#7fe05a', n: '↑' }, { k: ['ArrowRight', 'KeyD'], c: '#ffd23f', n: '→' }];
  const LX = 560, LW = 86, HIT_Y = 452, TOP_Y = 40, FALL = 1.55; // Fallzeit in Sekunden
  const W_PERF = 0.075, W_GOOD = 0.15;
  const pitch = (bar, lane) => { const c = CH[bar % 4], off = [0, c.t, 7, 12][lane]; return c.r * 2 * Math.pow(2, off / 12); };
  const rng = seed => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };

  function chart(song) {
    const r = rng(song.id.length * 977 + song.bpm), beat = 60 / song.bpm, notes = []; let last = -1, rep = 0;
    const steps = song.bars * 8;
    for (let s = 8; s < steps - 4; s++) { // 1 Takt Vorlauf, 1/2 Takt Ausklang
      const on = s % 2 === 0, strong = s % 8 === 0, p = song.dens * (on ? 1 : 0.55) * (strong ? 1.3 : 1) * ((Math.floor(s / 32) % 2) ? 1.15 : 0.9);
      if (r() > p) continue;
      let lane = Math.floor(r() * 4); if (lane === last && ++rep > 1) { lane = (lane + 1 + Math.floor(r() * 3)) % 4; rep = 0; } if (lane !== last) rep = 0; last = lane;
      const t = s * beat / 2, bar = Math.floor(s / 8); notes.push({ t, lane, bar, hit: false, miss: false, rate: '' });
      if (song.dens > 0.7 && s > 40 && s % 16 === 12 && r() < 0.5) notes.push({ t, lane: (lane + 2) % 4, bar, hit: false, miss: false, rate: '' });
    }
    return notes;
  }

  M.games.dance = function (opts) {
    const st = { stage: 'select', t: 0, song: null, notes: [], score: 0, combo: 0, maxCombo: 0, perf: 0, good: 0, miss: 0, mood: 0.5, flash: [0, 0, 0, 0], pops: [], sched: 0, lastHit: -1, lean: 0, beatPulse: 0, msg: '', msgT: 0, sound: true, idx: 0 };
    const dancers = [{ x: 90, y: 400, o: { top: '#e8c050', pants: '#2c4a7a', hair: '#8a4a2a', long: true }, ph: 0 }, { x: 200, y: 440, o: { top: '#cc6a3a', pants: '#3a4a6a', hair: '#4a3020' }, ph: 1.2 }, { x: 330, y: 410, o: { top: '#a83a3a', pants: '#3a3040', hair: '#6a3a1a', hat: 'kopftuch' }, ph: 2.1 }, { x: 440, y: 440, o: { top: '#3a8ac8', pants: '#5a5a3a', hair: '#7a5a3a' }, ph: 0.6 }];
    const g = {
      title: 'Almrausch – Tanzfläche', music: 'disco', state: st,
      init() { },
      quit(MM) { MM.end({ aborted: true }); },
      begin(id) { st.song = SONGS.find(s => s.id === id) || SONGS[0]; st.notes = chart(st.song); st.stage = 'play'; if (SIL.music) SIL.music.play(null); st.t = -60 / st.song.bpm * 2; st.sched = Math.floor(st.t / (30 / st.song.bpm)); st.total = st.song.bars * 8 * 30 / st.song.bpm; },
      finish() {
        const n = st.notes.length || 1, acc = (st.perf + st.good * 0.6) / n, stars = acc > 0.9 ? 5 : acc > 0.78 ? 4 : acc > 0.6 ? 3 : acc > 0.4 ? 2 : 1;
        st.res = { score: Math.round(st.score), acc, perfect: st.perf, good: st.good, miss: st.miss, maxCombo: st.maxCombo, stars, song: st.song.name, minutes: Math.round(st.total / 60 * 30) + 15 }; st.stage = 'result'; M.sfx(stars >= 3 ? 'win' : 'draw');
      },
      press(lane) {
        st.flash[lane] = 0.18; let best = null;
        for (const n of st.notes) { if (n.hit || n.miss || n.lane !== lane) continue; const d = Math.abs(n.t - st.t); if (d < W_GOOD && (!best || d < Math.abs(best.t - st.t))) best = n; }
        if (!best) { st.mood = Math.max(0, st.mood - 0.01); return; }
        const d = Math.abs(best.t - st.t), perf = d < W_PERF; best.hit = true; best.rate = perf ? 'perfect' : 'good'; if (perf) st.perf++; else st.good++;
        st.combo++; st.maxCombo = Math.max(st.maxCombo, st.combo); const mult = 1 + Math.min(1, Math.floor(st.combo / 10) * 0.25); st.score += (perf ? 100 : 50) * mult; st.mood = Math.min(1, st.mood + (perf ? 0.035 : 0.02));
        st.pops.push({ x: LX + lane * LW + LW / 2, y: HIT_Y - 20, t: 0, txt: perf ? 'PERFEKT' : 'GUT', col: perf ? '#fff27a' : '#9fe8ff' }); st.lean = lane - 1.5; st.lastHit = lane;
        tone(pitch(best.bar, lane), 0.22, 'triangle', 0.1, 1, 0); tone(pitch(best.bar, lane) * 2, 0.1, 'sine', 0.04, 1, 0.01); if (perf) noise(0.04, 0.05, 6000);
        if (st.combo > 0 && st.combo % 25 === 0) { M.sfx('cheer'); st.msg = st.combo + 'er Combo!'; st.msgT = 1.6; }
      },
      backing(dt) { // Beat und Bass im Takt live erzeugen
        const sp = 30 / st.song.bpm, ahead = st.t + 0.22; // Achtelraster
        while (st.sched * sp < ahead) {
          const s = st.sched, tt = s * sp, dl = Math.max(0, tt - st.t); st.sched++; if (s < 0) { if (s % 2 === 0) tone(1800, 0.03, 'square', 0.04, 1, dl); continue; }
          const bar = Math.floor(s / 8), q = s % 8, c = CH[bar % 4];
          if (q % 2 === 0) { tone(120, 0.16, 'sine', 0.3, 0.35, dl); noise(0.05, 0.05, 150, dl); } // Kick auf Viertel
          if (q % 2 === 1) noise(0.04, 0.07, 7500, dl); // Hi-Hat auf Achteln
          if (q === 2 || q === 6) { noise(0.1, 0.12, 2200, dl); tone(190, 0.08, 'triangle', 0.07, 0.6, dl); } // Clap
          if (q % 2 === 1 || q === 0) tone(c.r / 2, 0.2, 'sawtooth', 0.06, 1, dl); // Bass
          if (q === 0) { tone(c.r, 1.2, 'triangle', 0.025, 1, dl); tone(c.r * Math.pow(2, c.t / 12), 1.2, 'triangle', 0.02, 1, dl); tone(c.r * 1.498, 1.2, 'triangle', 0.02, 1, dl); }
          if (st.song.fx >= 2 && q === 4) tone(c.r * 4, 0.08, 'square', 0.015, 1, dl);
        }
      },
      update(dt, MM) {
        for (const k of Object.keys(st.flash)) st.flash[k] = Math.max(0, st.flash[k] - dt); st.pops.forEach(p => p.t += dt); st.pops = st.pops.filter(p => p.t < 0.8); st.msgT = Math.max(0, st.msgT - dt); st.lean *= Math.pow(0.02, dt); st.beatPulse = Math.max(0, st.beatPulse - dt * 3);
        if (st.stage !== 'play') return;
        const bt = 60 / st.song.bpm, before = Math.floor(st.t / bt); st.t += dt; if (Math.floor(st.t / bt) !== before) st.beatPulse = 1;
        g.backing(dt);
        for (let l = 0; l < 4; l++) if (MM.anyHit(LANES[l].k)) g.press(l);
        if (MM.ptr.clicked && MM.ptr.x >= LX && MM.ptr.x <= LX + LW * 4 && MM.ptr.y > 120) g.press(Math.min(3, Math.floor((MM.ptr.x - LX) / LW)));
        for (const n of st.notes) if (!n.hit && !n.miss && st.t - n.t > W_GOOD) { n.miss = true; st.miss++; st.combo = 0; st.mood = Math.max(0, st.mood - 0.05); tone(130, 0.12, 'sawtooth', 0.04, 0.7, 0); }
        if (st.t > st.total + 1.5) g.finish();
      },
      draw(c, MM) {
        const hue = st.song ? st.song.hue : 280, t = MM.t, beat = st.beatPulse;
        // Tanzfläche
        c.fillStyle = '#100c1a'; c.fillRect(0, 0, 960, 540);
        for (let y = 0; y < 8; y++) for (let x = 0; x < 9; x++) { const k = (Math.sin(t * 2 + x * 0.9 + y * 1.3) + 1) / 2, on = ((x + y + Math.floor(t * (st.song ? st.song.bpm / 60 / 2 : 1))) % 3) === 0; c.fillStyle = 'hsla(' + ((hue + x * 24 + y * 12) % 360) + ',80%,' + (on ? 35 + beat * 16 : 14 + k * 6) + '%,1)'; c.fillRect(x * 62, 200 + y * 42, 60, 40); }
        const gr = c.createLinearGradient(0, 0, 0, 260); gr.addColorStop(0, '#0a0814'); gr.addColorStop(1, 'rgba(10,8,20,0)'); c.fillStyle = gr; c.fillRect(0, 0, 560, 260);
        // Lichtkegel
        c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 4; i++) { const a = Math.sin(t * 0.9 + i * 1.6) * 0.5, col = 'hsla(' + ((hue + i * 70) % 360) + ',90%,60%,' + (0.1 + beat * 0.08) + ')'; c.fillStyle = col; c.beginPath(); c.moveTo(100 + i * 120, 0); c.lineTo(100 + i * 120 + Math.tan(a) * 420 - 70, 430); c.lineTo(100 + i * 120 + Math.tan(a) * 420 + 70, 430); c.closePath(); c.fill(); } c.restore();
        // Discokugel
        c.strokeStyle = '#999'; c.lineWidth = 2; c.beginPath(); c.moveTo(280, 0); c.lineTo(280, 46); c.stroke(); const bg = c.createRadialGradient(272, 62, 4, 280, 70, 28); bg.addColorStop(0, '#fff'); bg.addColorStop(1, '#777'); c.fillStyle = bg; c.beginPath(); c.arc(280, 70, 26 + beat * 2, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.7)'; for (let i = 0; i < 14; i++) { const a = i * 0.9 + t * 1.5; c.fillRect(280 + Math.cos(a) * 20 * Math.abs(Math.sin(a * 0.7)) - 1, 70 + Math.sin(a) * 22 - 1, 3, 3); }
        // Tänzer: NPCs reagieren auf die Stimmung, Spielerfigur in der Mitte
        const dm = st.stage === 'play' ? st.mood : 0.6;
        for (const d of dancers) { const hop = Math.abs(Math.sin(t * (st.song ? st.song.bpm / 60 * Math.PI : 6) + d.ph)) * (6 + dm * 18); c.save(); c.translate(d.x, d.y - hop); c.rotate(Math.sin(t * 3 + d.ph) * (0.05 + dm * 0.12)); SIL.filmArt.person(c, 0, 0, 1.5, d.o, dm > 0.55 ? 'cheer' : 'idle', t + d.ph, d.x > 280); c.restore(); }
        { const pl = dm > 0.3 ? 1 : 0, hop = Math.abs(Math.sin(t * (st.song ? st.song.bpm / 60 * Math.PI : 5))) * (8 + dm * 16); c.save(); c.translate(270, 470 - hop); c.rotate(st.lean * 0.09 + Math.sin(t * 6) * 0.03); SIL.filmArt.person(c, 0, 0, 1.9, { top: '#4a6fa5', pants: '#3b3f52', hair: '#5a3b24' }, st.lastHit >= 0 && st.stage === 'play' ? 'cheer' : 'wave', t, st.lean < 0); c.restore(); }
        // Spielfeld
        c.fillStyle = 'rgba(8,6,16,.88)'; c.fillRect(LX - 10, 0, LW * 4 + 20, 540);
        for (let l = 0; l < 4; l++) { const x = LX + l * LW; c.fillStyle = l % 2 ? 'rgba(255,255,255,.04)' : 'rgba(255,255,255,.07)'; c.fillRect(x, 0, LW, 540); c.fillStyle = LANES[l].c; c.globalAlpha = 0.35 + st.flash[l] * 4; c.fillRect(x + 4, HIT_Y - 22, LW - 8, 44); c.globalAlpha = 1; M.text(LANES[l].n, x + LW / 2, HIT_Y, 30, '#fff', 'center'); }
        c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(LX - 10, HIT_Y - 24, LW * 4 + 20, 2);
        if (st.stage === 'play') for (const n of st.notes) {
          if (n.hit) continue; const y = HIT_Y - (n.t - st.t) / FALL * (HIT_Y - TOP_Y); if (y < -30 || y > 560) continue; const x = LX + n.lane * LW + LW / 2;
          c.globalAlpha = n.miss ? 0.25 : 1; c.fillStyle = LANES[n.lane].c; M.rr(c, x - 32, y - 16, 64, 32, 10); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke(); M.text(LANES[n.lane].n, x, y, 24, '#111', 'center', { shadow: false }); c.globalAlpha = 1;
        }
        for (const p of st.pops) { c.globalAlpha = 1 - p.t / 0.8; M.text(p.txt, p.x, p.y - p.t * 60, 17, p.col, 'center'); c.globalAlpha = 1; }
        // HUD
        if (st.stage === 'play') {
          M.panel(12, 10, 250, 78); M.text(st.song.name, 24, 28, 17, '#fff'); M.text('Punkte ' + Math.round(st.score), 24, 52, 19, '#ffd23f'); M.text(st.combo > 4 ? st.combo + ' Combo' : '', 24, 74, 15, '#9fe8ff');
          M.text('Stimmung', 280, 22, 14, '#ccc'); M.bar(280, 32, 200, 12, st.mood, st.mood > 0.6 ? '#7fd16b' : st.mood > 0.3 ? '#f2b84b' : '#e0553f');
          M.bar(12, 524, 540, 6, U.clamp(st.t / st.total, 0, 1), '#c77dff');
          if (st.msgT > 0) { c.globalAlpha = Math.min(1, st.msgT); M.text(st.msg, 280, 150 - (1.6 - st.msgT) * 20, 34, '#fff27a', 'center'); c.globalAlpha = 1; }
          if (st.t < 0) M.text(String(Math.ceil(-st.t / (60 / st.song.bpm))), LX + LW * 2, 220, 70, '#fff', 'center');
          if (st.t > 0 && st.t < 3) M.text('← ↓ ↑ → oder A S W D – oder Felder antippen', 280, 120, 17, '#cfd8e0', 'center');
        }
        if (st.stage === 'select') {
          M.panel(60, 50, 440, 400, 'rgba(8,6,16,.9)'); M.text('Wähle den Song', 280, 86, 28, '#fff', 'center');
          SONGS.forEach((s, i) => { if (M.button('♪ ' + s.name, 90, 120 + i * 88, 380, 52, { hot: '#f2b84b', size: 20 })) g.begin(s.id); M.text(s.sub, 280, 120 + i * 88 + 66, 14, '#aab', 'center'); });
          if (M.button('Gehen', 190, 392, 180, 40, { size: 16 })) M.end({ aborted: true });
          M.text('Trifft den Takt, dann tanzt der ganze Saal mit.', 280, 436, 14, '#aab', 'center');
        }
        if (st.stage === 'result') {
          const r = st.res; M.panel(110, 70, 340, 380, 'rgba(8,6,16,.92)'); M.text('Das war ein Abend!', 280, 106, 26, '#fff', 'center'); M.text('★'.repeat(r.stars) + '☆'.repeat(5 - r.stars), 280, 152, 36, '#ffd23f', 'center');
          M.text('Punkte: ' + r.score, 280, 200, 20, '#fff', 'center'); M.text('Perfekt ' + r.perfect + ' · Gut ' + r.good + ' · Daneben ' + r.miss, 280, 232, 16, '#cfd8e0', 'center'); M.text('Längste Combo: ' + r.maxCombo, 280, 258, 16, '#cfd8e0', 'center'); M.text('Trefferquote: ' + Math.round(r.acc * 100) + ' %', 280, 284, 16, '#cfd8e0', 'center');
          if (M.button('Fertig', 190, 330, 180, 44)) M.end(r);
        }
      }
    };
    return g;
  };
})();
