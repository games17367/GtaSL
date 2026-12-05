/* Zusätzliche prozedurale Stücke: Volksmusik (Polka, Walzer, Heimat), Schlager, Rock, Ballade, Disco, Hallenbad
   und Film-Scores (Western, Komödie, Sci-Fi, Romanze). Ergänzt SIL.music.TR – keine Dateien, keine Keys. */
(function () {
  'use strict';
  const SIL = window.SIL, M = SIL.music, TR = M.TR, V = M.V, mtof = M.mtof, noiseHit = M.noiseHit, osc = M.osc, envG = M.envG;
  const ctx = () => M.getCtx();
  /* zusätzliche Stimmen */
  const filt = (c, type, f, q) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q) b.Q.value = q; return b; };
  V.accordion = function (bus, m, t, dur, vol) { const c = ctx(), g = c.createGain(), f = filt(c, 'bandpass', 1400, 0.8); envG(g, t, 0.03, dur, 0.08, vol); f.connect(g); g.connect(bus); const lf = c.createOscillator(), lg = c.createGain(); lf.frequency.value = 5.5; lg.gain.value = 6; lf.connect(lg); lf.start(t); lf.stop(t + dur + 0.2); for (const d of [-7, 7]) { const o = osc('sawtooth', mtof(m), t, t + dur + 0.2, d, f); lg.connect(o.detune); } osc('square', mtof(m + 12), t, t + dur + 0.2, 0, f); };
  V.tuba = function (bus, m, t, dur, vol) { const c = ctx(), g = c.createGain(), f = filt(c, 'lowpass', 420); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); f.connect(g); g.connect(bus); osc('sawtooth', mtof(m), t, t + dur + 0.05, 0, f); osc('sine', mtof(m), t, t + dur + 0.05, 0, g); };
  V.clarinet = function (bus, m, t, dur, vol) { const c = ctx(), g = c.createGain(), f = filt(c, 'lowpass', 1800); envG(g, t, 0.04, dur, 0.1, vol); f.connect(g); g.connect(bus); osc('square', mtof(m), t, t + dur + 0.2, 0, f); osc('triangle', mtof(m) * 3, t, t + dur + 0.2, 0, f); };
  V.zither = function (bus, m, t, dur, vol) { const c = ctx(), g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); g.connect(bus); osc('triangle', mtof(m), t, t + dur + 0.05, 0, g); osc('sine', mtof(m) * 2.0, t, t + dur * 0.6, 4, g); osc('sine', mtof(m) * 4.02, t, t + 0.15, 0, g); };
  V.twang = function (bus, m, t, dur, vol) { const c = ctx(), g = c.createGain(), f = filt(c, 'lowpass', 2600); f.frequency.setValueAtTime(3200, t); f.frequency.exponentialRampToValueAtTime(700, t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); f.connect(g); g.connect(bus); osc('sawtooth', mtof(m), t, t + dur + 0.05, 0, f); osc('square', mtof(m) * 2, t, t + dur * 0.5, 3, f); };
  V.synth = function (bus, m, t, dur, vol) { const c = ctx(), g = c.createGain(), f = filt(c, 'lowpass', 600, 4); f.frequency.setValueAtTime(3600, t); f.frequency.exponentialRampToValueAtTime(500, t + Math.max(0.1, dur)); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.05); f.connect(g); g.connect(bus); osc('sawtooth', mtof(m), t, t + dur + 0.1, -6, f); osc('sawtooth', mtof(m), t, t + dur + 0.1, 6, f); };
  V.power = function (bus, m, t, dur, vol) { const c = ctx(), g = c.createGain(), f = filt(c, 'lowpass', 2200); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(vol * 0.5, t + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); f.connect(g); g.connect(bus); for (const k of [0, 7, 12]) osc('sawtooth', mtof(m + k), t, t + dur + 0.05, k ? 4 : -4, f); };
  V.marimba = function (bus, m, t, dur, vol) { const c = ctx(), g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.min(dur, 0.5)); g.connect(bus); osc('sine', mtof(m), t, t + 0.6, 0, g); osc('sine', mtof(m) * 4, t, t + 0.12, 0, g); };
  V.tom = function (bus, m, t, dur, vol) { const c = ctx(), g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35); g.connect(bus); const o = c.createOscillator(); o.frequency.setValueAtTime(mtof(m) * 1.6, t); o.frequency.exponentialRampToValueAtTime(mtof(m), t + 0.15); o.connect(g); o.start(t); o.stop(t + 0.4); };
  V.clap = function (bus, m, t, dur, vol) { noiseHit(bus, t, 0.12, vol, 1500, 'bandpass'); noiseHit(bus, t + 0.012, 0.1, vol * 0.7, 2000, 'bandpass'); };

  /* Hilfen */
  const triad = (r, q) => q === 'm' ? [r, r + 3, r + 7] : [r, r + 4, r + 7];
  const MAJ = [0, 2, 4, 5, 7, 9, 11], MIN = [0, 2, 3, 5, 7, 8, 10];
  const note = (root, q, deg) => { const sc = q === 'm' ? MIN : MAJ, o = Math.floor(deg / 7), d = ((deg % 7) + 7) % 7; return root + sc[d] + 12 * o; };
  const C = (r, q) => { const a = triad(r, q); a.root = r; a.q = q; return a; };
  const rnd = a => a[Math.floor(Math.random() * a.length)];
  const pickPat = (arr, s) => arr[Math.floor(s / 16) % arr.length];
  // Melodiephrasen: Schritt → Grad (relativ zur Tonart); null = Pause
  const phrase = (pats, deg0) => (s, fn) => { const p = pats[Math.floor(s / 8) % pats.length], i = s % p.length; if (p[i] !== null && p[i] !== undefined) fn(p[i] + deg0); };

  /* ---------- Volksmusik ---------- */
  // Polka (2/4): Tuba auf 1 & 3 (Grundton/Quinte), Akkordeon/Klarinette nachschlagend, Melodie in Achteln
  const polkaMel = [[7, null, 9, null, 11, 9, 7, 5], [4, 5, 7, null, 9, null, 7, null], [7, 7, 9, 11, 12, 11, 9, 7], [5, null, 4, null, 2, 4, 5, null]];
  TR.polka = { bpm: 126, prog: [C(48, 'M'), C(53, 'M'), C(55, 'M'), C(48, 'M')], bars: 1, wet: 0.3, step(s, t, ch, L, bus) {
    const b = s % 4; if (b === 0) V.tuba(bus, ch.root - 12, t, 0.3, 0.2); if (b === 2) V.tuba(bus, ch.root - 5, t, 0.3, 0.17);
    if (b === 1 || b === 3) for (const n of ch) V.accordion(bus, n + 12, t, 0.16, 0.022);
    const pat = polkaMel[Math.floor(s / 8) % 4], x = pat[s % 8]; if (x !== null) { const n = note(60, 'M', x - 7 + (ch.root === 53 ? 3 : ch.root === 55 ? 4 : 0) - (x > 9 ? 0 : 0)); V.clarinet(bus, n + 12, t, 0.2, 0.05); if (s % 2 === 0) V.accordion(bus, n, t, 0.2, 0.025); }
    if (b === 2) noiseHit(bus, t, 0.04, 0.04, 5000, 'highpass'); if (b === 0) V.kick(bus, 0, t, 0, 0.1); if (b === 2) V.snare(bus, 0, t, 0, 0.03); } };
  // Walzer (3/4): 6 Achtel pro Takt, 3 Takte pro Akkordblock
  TR.walzer = { bpm: 150, prog: [C(50, 'm'), C(55, 'm'), C(48, 'M'), C(50, 'm')], bars: 3, wet: 0.5, step(s, t, ch, L, bus) {
    const b = s % 6; if (b === 0) V.tuba(bus, ch.root - 12, t, 0.5, 0.17); if (b === 2 || b === 4) for (const n of ch) V.accordion(bus, n + 12, t, 0.28, 0.02);
    const mel = [[7, null, 9, 8, null, null], [10, null, 9, 7, null, 6], [5, null, 7, 9, null, null], [7, null, 6, 4, null, 2]][Math.floor(s / 6) % 4], x = mel[b];
    if (x !== null) V.accordion(bus, note(57, 'm', x - 5), t, 0.5, 0.04); if (b === 0 && (Math.floor(s / 18) % 2)) V.strings(bus, ch[0] + 12, t, 1.6, 0.012); } };
  // Heimat (ruhig, Zither + Streicher)
  TR.heimat = { bpm: 72, prog: [C(50, 'M'), C(55, 'M'), C(57, 'm'), C(50, 'M')], bars: 2, wet: 0.7, step(s, t, ch, L, bus) {
    if (s % 16 === 0) for (const n of ch) V.pad(bus, n, t, 7, 0.02);
    if (s % 2 === 0) V.zither(bus, ch[[0, 1, 2, 1][(s / 2) % 4]] + 12 + ((s % 16) > 7 ? 12 : 0), t, 1.6, 0.045);
    if (s % 8 === 0) V.bass(bus, ch.root - 12, t, 1.6, 0.09); if (s % 32 === 0) V.strings(bus, ch[2] + 12, t, 8, 0.014); } };

  /* ---------- Schlager / Rock / Ballade ---------- */
  const schMel = [[0, null, 2, 4, null, 4, 2, null], [3, null, 2, 0, null, 2, 4, null], [4, null, 5, 4, null, 2, 0, null], [2, null, 0, -1, null, 0, null, null]];
  TR.schlager = { bpm: 112, prog: [C(48, 'M'), C(57, 'm'), C(53, 'M'), C(55, 'M')], bars: 2, wet: 0.45, step(s, t, ch, L, bus) {
    const b = s % 8; if (b === 0 || b === 3 || b === 4) V.bass(bus, ch.root - 12 + (b === 3 ? 7 : 0), t, 0.3, 0.13);
    if (b === 0 || b === 4) V.kick(bus, 0, t, 0, 0.16); if (b === 2 || b === 6) V.snare(bus, 0, t, 0, 0.05); if (s % 2 === 1) V.hat(bus, 0, t, 0, 0.02);
    if (b === 0 || b === 4) for (const n of ch) V.piano(bus, n + 12, t, 0.8, 0.035); if (b === 2 || b === 6) for (const n of ch) V.pluck(bus, n + 24, t, 0.2, 0.02);
    const x = schMel[Math.floor(s / 8) % 4][b]; if (x !== null) V.accordion(bus, note(72, 'M', x), t, 0.4, 0.035);
    if (s % 32 === 0) V.strings(bus, ch[1] + 12, t, 7, 0.015); } };
  TR.rock = { bpm: 128, prog: [C(45, 'm'), C(41, 'M'), C(48, 'M'), C(43, 'M')], bars: 2, wet: 0.25, step(s, t, ch, L, bus) {
    const b = s % 8; if (b % 2 === 0) V.power(bus, ch.root, t, 0.22, 0.05); V.bass(bus, ch.root - 12, t, 0.2, 0.15);
    if (b === 0 || b === 3 || b === 4) V.kick(bus, 0, t, 0, 0.28); if (b === 2 || b === 6) V.snare(bus, 0, t, 0, 0.1); V.hat(bus, 0, t, 0, 0.03);
    if (s % 16 >= 8 && b % 2 === 1) V.twang(bus, note(ch.root + 24, ch.q, [0, 2, 4, 2][(s >> 1) % 4]), t, 0.2, 0.05); } };
  TR.ballade = { bpm: 66, prog: [C(48, 'M'), C(55, 'M'), C(57, 'm'), C(53, 'M')], bars: 2, wet: 0.85, step(s, t, ch, L, bus) {
    if (s % 16 === 0) { for (const n of ch) V.strings(bus, n, t, 8, 0.02); V.bass(bus, ch.root - 12, t, 5, 0.09); }
    if (s % 2 === 0) V.piano(bus, ch[[0, 1, 2, 1, 2, 1, 0, 1][(s / 2) % 8]] + 12, t, 2.2, 0.05);
    if (s % 16 === 8) V.piano(bus, note(ch.root + 24, ch.q, 4), t, 3.5, 0.05); } };

  /* ---------- Disco / Hallenbad ---------- */
  TR.disco = { bpm: 128, prog: [C(45, 'm'), C(41, 'M'), C(48, 'M'), C(43, 'M')], bars: 2, wet: 0.35, step(s, t, ch, L, bus) {
    const b = s % 8; if (b % 2 === 0) V.kick(bus, 0, t, 0, 0.4); if (b === 4) V.clap(bus, 0, t, 0, 0.12); if (b % 2 === 1) V.hat(bus, 0, t, 0, 0.05);
    V.bass(bus, ch.root - 12 + (b % 4 === 3 ? 12 : 0), t, 0.2, b % 2 === 1 ? 0.2 : 0.07);
    const ar = [0, 2, 4, 7, 4, 2, 7, 4][b]; V.synth(bus, note(ch.root + 24, ch.q, ar), t, 0.18, 0.05);
    if (s % 16 === 0) for (const n of ch) V.pad(bus, n + 12, t, 4, 0.025); if (s % 64 >= 32 && b === 0) V.synth(bus, ch.root + 36, t, 1.2, 0.04); } };
  TR.pool = { bpm: 78, prog: [C(48, 'M'), C(53, 'M'), C(55, 'M'), C(57, 'm')], bars: 2, wet: 0.9, step(s, t, ch, L, bus) {
    if (s % 16 === 0) for (const n of ch) V.pad(bus, n + 12, t, 8, 0.02); if (s % 8 === 0) V.bass(bus, ch.root - 12, t, 2, 0.08);
    if (s % 2 === 0 && Math.random() < 0.55) V.marimba(bus, note(ch.root + 24, ch.q, rnd([0, 2, 4, 5, 7])), t, 0.5, 0.05); } };

  /* ---------- Film-Scores ---------- */
  TR.f_western = { bpm: 96, prog: [C(45, 'm'), C(45, 'm'), C(41, 'M'), C(40, 'M')], bars: 2, wet: 0.7, step(s, t, ch, L, bus) {
    if (s % 8 === 0) V.tom(bus, ch.root - 12, t, 0, 0.2); if (s % 8 === 4) V.tom(bus, ch.root - 7, t, 0, 0.12);
    if (s % 8 === 0) V.twang(bus, ch.root + 12, t, 1.4, 0.07); if (s % 16 === 6) V.twang(bus, ch.root + 19, t, 1.2, 0.06); if (s % 16 === 12) V.twang(bus, ch.root + 15, t, 1.4, 0.05);
    if (s % 32 === 0) V.strings(bus, ch.root + 12, t, 8, 0.02); if (s % 4 === 2) V.hat(bus, 0, t, 0, 0.015); } };
  TR.f_komoedie = { bpm: 144, prog: [C(48, 'M'), C(55, 'M'), C(53, 'M'), C(48, 'M')], bars: 1, wet: 0.25, step(s, t, ch, L, bus) {
    const b = s % 8; if (b % 2 === 0) V.pluck(bus, ch.root - (b === 4 ? 5 : 0), t, 0.18, 0.1); if (b % 2 === 1) V.pluck(bus, ch[1] + 12, t, 0.1, 0.045);
    const m = [0, null, 2, null, 4, 2, null, 0][b]; if (m !== null && s % 16 < 12) V.marimba(bus, note(72, 'M', m), t, 0.2, 0.06); if (b === 6) V.hat(bus, 0, t, 0, 0.03); } };
  TR.f_scifi = { bpm: 100, prog: [C(45, 'm'), C(41, 'M'), C(43, 'M'), C(40, 'm')], bars: 2, wet: 0.75, step(s, t, ch, L, bus) {
    if (s % 16 === 0) for (const n of ch) V.pad(bus, n, t, 8, 0.03); const ar = [0, 4, 7, 11, 7, 4, 12, 7][s % 8]; V.synth(bus, ch.root + 24 + ar - (ar > 8 ? 0 : 0), t, 0.2, 0.035);
    if (s % 8 === 0) V.bass(bus, ch.root - 12, t, 2.6, 0.12); if (s % 8 === 0) V.kick(bus, 0, t, 0, 0.18); } };
  TR.f_romanze = { bpm: 72, prog: [C(48, 'M'), C(57, 'm'), C(53, 'M'), C(55, 'M')], bars: 2, wet: 0.85, step(s, t, ch, L, bus) {
    if (s % 16 === 0) { for (const n of ch) V.strings(bus, n + 12, t, 8, 0.02); V.bass(bus, ch.root - 12, t, 6, 0.08); }
    const m = [0, 2, 4, 7, 4, 2, 4, 2][s % 8]; if (s % 2 === 0) V.piano(bus, note(ch.root + 24, ch.q, m), t, 1.8, 0.05);
    if (s % 32 === 8) V.strings(bus, note(ch.root + 24, ch.q, 4), t, 5, 0.03); } };
  TR.f_thriller = { bpm: 90, prog: [C(43, 'm'), C(43, 'm'), C(41, 'M'), C(42, 'm')], bars: 2, wet: 0.7, step(s, t, ch, L, bus) {
    if (s % 2 === 0) V.bass(bus, ch.root - 12, t, 0.3, 0.1 + (s % 8 === 0 ? 0.08 : 0)); if (s % 16 === 0) V.strings(bus, ch.root + 12, t, 7, 0.03); if (s % 16 === 0) V.strings(bus, ch.root + 13, t, 7, 0.02);
    if (s % 4 === 0) V.kick(bus, 0, t, 0, 0.12); if (s % 8 === 6 && Math.random() < 0.6) V.piano(bus, ch.root + 36, t, 2.5, 0.03); } };
  TR.f_abenteuer = { bpm: 116, prog: [C(48, 'M'), C(55, 'M'), C(57, 'm'), C(53, 'M')], bars: 2, wet: 0.6, step(s, t, ch, L, bus) {
    const b = s % 8; if (b === 0) V.timp(bus, ch.root - 12, t, 1, 0.2); if (b === 4) V.timp(bus, ch.root - 5, t, 1, 0.12); if (s % 16 === 0) V.strings(bus, ch[0] + 12, t, 7, 0.03);
    const m = [0, 2, 4, 2, 4, 7, 4, 2][b]; V.pluck(bus, note(ch.root + 24, ch.q, m), t, 0.4, 0.05); if (s % 16 >= 8 && b % 4 === 0) V.brass(bus, ch.root + 12, t, 1.4, 0.04); } };
})();
