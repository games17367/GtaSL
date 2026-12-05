/* Prozedurale Musik (Filmscore, Erkundung, Spannung) – keine Dateien, keine Keys */
(function () {
  'use strict';
  const SIL = window.SIL, A = SIL.audio;
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  const M = SIL.music = { want: null, cur: null, vol: 0.6, intensity: 0, cueT: 0 };
  let ctx = null, out = null, duck = null, rev = null, revGain = null, trk = null, nextT = 0, step = 0, timer = 0;

  /* ---------- Audio-Graph ---------- */
  function ensure() {
    if (!A.ctx) return false; if (ctx === A.ctx) return true;
    ctx = A.ctx; out = ctx.createGain(); duck = ctx.createGain(); out.gain.value = M.vol * 1.5; duck.gain.value = 1;
    out.connect(duck); duck.connect(A.master);
    // Hall (erzeugte Impulsantwort)
    const len = Math.floor(ctx.sampleRate * 2.6), ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    rev = ctx.createConvolver(); rev.buffer = ir; revGain = ctx.createGain(); revGain.gain.value = 0.55; rev.connect(revGain); revGain.connect(out);
    return true;
  }
  function newBus(wet) { const g = ctx.createGain(); g.gain.value = 0; g.connect(out); const s = ctx.createGain(); s.gain.value = wet; g.connect(s); s.connect(rev); return g; }
  function env(g, t, a, hold, rel, vol) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + Math.max(0.005, a)); g.gain.setValueAtTime(Math.max(0.0002, vol), t + a + hold); g.gain.exponentialRampToValueAtTime(0.0001, t + a + hold + rel); }

  /* ---------- Stimmen (Instrumente) ---------- */
  function osc(type, f, t, end, det, dst) { const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (det) o.detune.value = det; o.connect(dst); o.start(t); o.stop(end); return o; }
  const V = {
    pad(bus, m, t, dur, vol) { const g = ctx.createGain(), f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; env(g, t, 0.9, dur, 1.4, vol); f.connect(g); g.connect(bus); for (const d of [-8, 0, 8]) osc('sawtooth', mtof(m), t, t + dur + 2.6, d, f); },
    strings(bus, m, t, dur, vol) { const g = ctx.createGain(), f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(700, t); f.frequency.linearRampToValueAtTime(2200, t + Math.min(dur, 2)); env(g, t, 0.45, dur, 0.9, vol); f.connect(g); g.connect(bus); for (const d of [-10, 0, 9]) osc('sawtooth', mtof(m), t, t + dur + 1.6, d, f); const v = ctx.createOscillator(), vg = ctx.createGain(); v.frequency.value = 5.2; vg.gain.value = 5; v.connect(vg); v.start(t); v.stop(t + dur + 1.6); },
    pluck(bus, m, t, dur, vol) { const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); g.connect(bus); osc('triangle', mtof(m), t, t + dur + 0.05, 0, g); osc('sine', mtof(m) * 2, t, t + dur * 0.5, 0, g); },
    piano(bus, m, t, dur, vol) { const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(vol * 0.35, t + 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); g.connect(bus); osc('triangle', mtof(m), t, t + dur + 0.05, 0, g); osc('sine', mtof(m) * 2.01, t, t + dur * 0.4, 0, g); osc('sine', mtof(m) * 3, t, t + 0.3, 0, g); },
    bass(bus, m, t, dur, vol) { const g = ctx.createGain(), f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 240; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); f.connect(g); g.connect(bus); osc('sawtooth', mtof(m), t, t + dur + 0.05, 0, f); osc('sine', mtof(m), t, t + dur + 0.05, 0, g); },
    brass(bus, m, t, dur, vol) { const g = ctx.createGain(), f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(350, t); f.frequency.exponentialRampToValueAtTime(2400, t + 0.7); env(g, t, 0.55, dur, 0.8, vol); f.connect(g); g.connect(bus); for (const d of [-6, 6]) osc('sawtooth', mtof(m), t, t + dur + 1.6, d, f); },
    choir(bus, m, t, dur, vol) { const g = ctx.createGain(); env(g, t, 1.1, dur, 1.2, vol); g.connect(bus); for (const fr of [700, 1150, 2600]) { const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = fr; b.Q.value = 6; b.connect(g); for (const d of [-9, 0, 9]) osc('sawtooth', mtof(m), t, t + dur + 2.4, d, b); } },
    timp(bus, m, t, dur, vol) { const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + (dur || 1.1)); g.connect(bus); const o = ctx.createOscillator(); o.frequency.setValueAtTime(mtof(m) * 1.8, t); o.frequency.exponentialRampToValueAtTime(mtof(m), t + 0.12); o.connect(g); o.start(t); o.stop(t + 1.3); noiseHit(bus, t, 0.12, vol * 0.8, 260, 'lowpass'); },
    kick(bus, m, t, dur, vol) { const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3); g.connect(bus); const o = ctx.createOscillator(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.22); o.connect(g); o.start(t); o.stop(t + 0.35); },
    hat(bus, m, t, dur, vol) { noiseHit(bus, t, 0.05, vol, 7000, 'highpass'); },
    snare(bus, m, t, dur, vol) { noiseHit(bus, t, 0.18, vol, 1800, 'bandpass'); }
  };
  function noiseHit(bus, t, d, vol, fr, type) { if (!A.noiseBuf) return; const s = ctx.createBufferSource(); s.buffer = A.noiseBuf; const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = fr; const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(f); f.connect(g); g.connect(bus); s.start(t, Math.random()); s.stop(t + d + 0.05); }

  /* ---------- Stücke ---------- (Schritt = Achtel, 8 pro Takt) */
  const Am = [57, 60, 64], F = [53, 57, 60], C = [55, 60, 64], G = [55, 59, 62], Dm = [50, 57, 62], Em = [52, 59, 64], E = [52, 56, 59], Gm = [55, 58, 62];
  const root = c => c[0] - 24;
  // Hauptthema (a-Moll, heroisch): pro Akkord eine Phrase [Schritt, Note, Länge in Achteln]
  const THEME = { Am: [[0, 76, 4], [4, 74, 2], [6, 72, 2], [8, 69, 6], [14, 72, 2]], F: [[0, 77, 4], [4, 76, 2], [6, 72, 2], [8, 69, 6], [14, 72, 2]], C: [[0, 76, 4], [4, 79, 2], [6, 76, 2], [8, 72, 6], [14, 74, 2]], G: [[0, 79, 4], [4, 76, 2], [6, 74, 2], [8, 71, 6], [14, 74, 2]], Dm: [[0, 77, 4], [4, 76, 2], [6, 74, 2], [8, 69, 6], [14, 74, 2]], E: [[0, 76, 4], [4, 80, 2], [6, 76, 2], [8, 71, 8]] };
  const NAME = new Map([[Am, 'Am'], [F, 'F'], [C, 'C'], [G, 'G'], [Dm, 'Dm'], [E, 'E']]);
  function theme(ch, s, fn) { const ph = THEME[NAME.get(ch)]; if (!ph) return; const sb = s % 16; for (const n of ph) if (n[0] === sb) fn(n[1], n[2]); }
  function swell(bus, t, vol) { if (!A.noiseBuf) return; const sr = ctx.createBufferSource(); sr.buffer = A.noiseBuf; sr.loop = true; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 5200; f.Q.value = 0.6; const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 1.4); g.gain.exponentialRampToValueAtTime(0.0001, t + 3.6); sr.connect(f); f.connect(g); g.connect(bus); sr.start(t); sr.stop(t + 3.8); }
  const TR = {
    title: { bpm: 60, prog: [Am, F, C, G], bars: 2, wet: 0.7, step(s, t, ch, L, bus, k) {
      if (s % 16 === 0) for (const n of ch) V.pad(bus, n, t, 7, 0.045);
      if (s % 8 === 0) V.bass(bus, root(ch), t, 2.2, 0.16);
      if (s % 2 === 0) V.piano(bus, ch[[0, 1, 2, 1][(s / 2) % 4]] + 12, t, 2.4, 0.07);
      if (s % 32 === 16) V.strings(bus, ch[0] + 12, t, 6, 0.03);
      theme(ch, s, (m, l) => { V.strings(bus, m, t, l * 0.5 + 0.8, 0.035); V.piano(bus, m + 12, t, 3, 0.05); }); } },
    explore: { bpm: 76, prog: [C, G, Am, F], bars: 2, wet: 0.5, step(s, t, ch, L, bus, k) {
      if (s % 16 === 0) for (const n of ch) V.pad(bus, n, t, 7.5, 0.028);
      if (s % 8 === 0) V.bass(bus, root(ch), t, 1.6, 0.1);
      if ((s % 4 === 0 || s % 8 === 3) && Math.random() < 0.8) V.pluck(bus, ch[Math.floor(Math.random() * 3)] + 12 + (Math.random() < 0.3 ? 12 : 0), t, 1.6, 0.045);
      if (s % 32 === 0) V.strings(bus, ch[0] + 12, t, 8, 0.018); } },
    night: { bpm: 58, prog: [Am, Em, F, Dm], bars: 2, wet: 0.8, step(s, t, ch, L, bus, k) {
      if (s % 16 === 0) for (const n of ch) V.pad(bus, n - 12, t, 8, 0.04);
      if (s % 16 === 0) V.bass(bus, root(ch), t, 4, 0.14);
      if (s % 8 === 4 && Math.random() < 0.7) V.piano(bus, ch[Math.floor(Math.random() * 3)] + 12, t, 3.2, 0.055); } },
    tense: { bpm: 100, prog: [Am, Am, F, E], bars: 2, wet: 0.45, step(s, t, ch, L, bus, k) {
      if (s % 16 === 0) { V.strings(bus, ch[0] + 12, t, 7, 0.03); V.strings(bus, ch[1] + 12, t, 7, 0.02); }
      V.bass(bus, root(ch), t, 0.28, s % 2 === 0 ? 0.15 : 0.08);
      if (s % 8 === 0) V.kick(bus, 0, t, 0, 0.3); if (s % 8 === 3) V.kick(bus, 0, t, 0, 0.18);
      if (s % 2 === 1) V.hat(bus, 0, t, 0, 0.022);
      if (s % 32 === 24 && Math.random() < 0.6) V.piano(bus, ch[2] + 24, t, 2.5, 0.04); } },
    epic: { bpm: 84, prog: [Am, F, C, G, Am, F, Dm, E], bars: 2, wet: 0.9, step(s, t, ch, L, bus, k) {
      const sb = s % 8, e8 = dur8();
      if (s % 16 === 0) { for (const n of ch) V.strings(bus, n, t, 7, 0.02 + 0.035 * L); V.pad(bus, root(ch), t, 8, 0.08); V.bass(bus, root(ch), t, 6, 0.12 + 0.08 * L); }
      if (s % 32 === 0 && L > 0.4) swell(bus, t, 0.05 + 0.1 * L);
      if (sb === 0) V.timp(bus, root(ch) + 12, t, 1.5, 0.24 + 0.34 * L);
      if (L > 0.35 && sb === 4) V.timp(bus, root(ch) + 12, t, 1.1, 0.2 + 0.18 * L);
      if (L > 0.65 && (sb === 3 || sb === 6)) V.kick(bus, 0, t, 0, 0.22 * L);
      if (L > 0.2) V.strings(bus, [ch[0], ch[2], ch[0] + 12, ch[2]][sb % 4] + 12, t, e8 * 1.1, 0.026 * L + 0.01);   // Streicher-Ostinato
      if (L > 0.3) theme(ch, s, (m, l) => { V.strings(bus, m, t, l * e8 + 0.6, 0.05 * L); if (L > 0.5) V.brass(bus, m - 12, t, l * e8 + 0.5, 0.055 * L); if (L > 0.8 && l >= 4) V.choir(bus, m, t, l * e8 + 1, 0.04); });
      if (s % 16 === 0 && L > 0.75) for (const n of ch) V.choir(bus, n + 12, t, 6, 0.03);
      if (L > 0.5 && sb % 2 === 1) V.hat(bus, 0, t, 0, 0.02 * L);
      if (L > 0.6 && sb === 4) V.snare(bus, 0, t, 0, 0.07 * L); } },
    sad: { bpm: 54, prog: [Am, Em, F, C], bars: 2, wet: 0.95, step(s, t, ch, L, bus, k) {
      if (s % 16 === 0) { for (const n of ch) V.strings(bus, n, t, 8, 0.025); V.bass(bus, root(ch), t, 5, 0.12); }
      if (s % 4 === 0) V.piano(bus, ch[[0, 2, 1, 2][(s / 4) % 4]] + 12, t, 3.5, 0.07);
      if (s % 32 === 0) V.piano(bus, ch[2] + 24, t, 4, 0.05); } }
  };

  M.TR = TR; M.V = V; M.mtof = mtof; M.noiseHit = noiseHit; M.osc = osc; M.envG = env; M.getCtx = () => ctx; M.newBus = newBus;
  const dur8 = () => (trk ? 60 / trk.d.bpm / 2 : 0.35);
  /* ---------- Planer ---------- */
  function tick() {
    if (!ensure()) return;
    const now = ctx.currentTime;
    if (M.want !== M.cur) {
      const old = trk; if (old) { old.bus.gain.cancelScheduledValues(now); old.bus.gain.setTargetAtTime(0, now, 0.5); setTimeout(() => { try { old.bus.disconnect(); } catch (e) { /* weg */ } }, 3500); }
      M.cur = M.want; trk = null;
      if (M.cur && TR[M.cur]) { const d = TR[M.cur]; trk = { d, bus: newBus(d.wet) }; trk.bus.gain.setTargetAtTime(1, now, M.cur === 'epic' ? 1.2 : 0.8); nextT = now + 0.15; step = 0; M.cueT = 0; }
    }
    // Lautstärke / Ducking (Sprache leiser, Musik aus bei Ton aus)
    out.gain.setTargetAtTime(A.enabled ? M.vol * 1.5 : 0, now, 0.2);
    duck.gain.setTargetAtTime(1, now, 0.25);
    if (!trk || !A.enabled || M.vol <= 0) { nextT = Math.max(nextT, now); return; }
    const d = trk.d, dur = 60 / d.bpm / 2;
    while (nextT < now + 0.4) {
      const per = 8 * d.bars, ci = Math.floor(step / per) % d.prog.length;
      const L = M.cur === 'epic' ? Math.min(1, (M.cueT + (nextT - now)) / (M.rampS || 28)) : M.intensity;
      try { d.step(step, nextT, d.prog[ci], L, trk.bus, step); } catch (e) { /* Ton darf das Spiel nie stoppen */ }
      step++; nextT += dur; M.cueT += dur;
    }
  }
  M.start = function () { if (!timer) timer = setInterval(tick, 90); };
  M.play = function (name, o) { M.want = name || null; M.rampS = o && o.ramp; M.start(); };
  M.setVolume = function (v) { M.vol = v; };

  /* ---------- Einzelne Filmeffekte ---------- */
  M.hit = function (name) {
    if (M.vol <= 0 || !ensure()) return; const t = ctx.currentTime + 0.02, b = newBus(0.9); b.gain.value = 1; setTimeout(() => { try { b.disconnect(); } catch (e) { /* */ } }, 6000);
    if (name === 'boom') {
      const g = ctx.createGain(); g.gain.setValueAtTime(0.9, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 3); g.connect(b); const o = ctx.createOscillator(); o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(30, t + 1.6); o.connect(g); o.start(t); o.stop(t + 3.1);
      noiseHit(b, t, 1.4, 0.5, 400, 'lowpass'); V.timp(b, 33, t, 2, 0.6); V.brass(b, 57, t, 2.2, 0.1); V.brass(b, 64, t, 2.2, 0.08); V.brass(b, 69, t + 0.02, 2.2, 0.08);
    } else if (name === 'sting') { for (const n of [60, 61, 66, 72]) V.strings(b, n, t, 1.6, 0.05); V.timp(b, 36, t, 1.6, 0.3); }
    else if (name === 'riser') { const g = ctx.createGain(), f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 2; f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(5000, t + 3.2); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 3.1); g.gain.exponentialRampToValueAtTime(0.0001, t + 3.4); const s = ctx.createBufferSource(); s.buffer = A.noiseBuf; s.loop = true; s.connect(f); f.connect(g); g.connect(b); s.start(t); s.stop(t + 3.5); }
  };
  // zusätzliche Soundeffekte für A.sfx (Default-Zweig)
  A.sfxExtra = function (name) {
    if (!A.ctx) return;
    if (name === 'boom' || name === 'sting' || name === 'riser') M.hit(name);
    else if (name === 'whoosh') { A.noise(0.9, 0.22, 900); A.noise(0.7, 0.15, 2400, 0.15); }
    else if (name === 'thunder') { A.noise(2.4, 0.4, 160); A.tone(48, 1.8, 'sawtooth', 0.15, 0.6); }
    else if (name === 'carstart') { A.tone(70, 0.5, 'sawtooth', 0.12, 1.1); A.noise(0.5, 0.1, 300); A.tone(55, 0.8, 'sawtooth', 0.1, 1.4, 0.45); }
    else if (name === 'siren') { for (let i = 0; i < 4; i++) A.tone(i % 2 ? 640 : 860, 0.38, 'square', 0.06, 1, i * 0.4); }
    else if (name === 'wind') { A.noise(3, 0.12, 380); A.noise(3, 0.08, 700, 0.5); }
    else if (name === 'ring') { for (let i = 0; i < 4; i++) { A.tone(1180, 0.08, 'square', 0.07, 1, i * 0.14); A.tone(1480, 0.08, 'square', 0.07, 1, i * 0.14 + 0.07); } }
  };

})();
