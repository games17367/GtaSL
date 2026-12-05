/* Prozeduraler Ton (WebAudio) – keine Audiodateien nötig */
(function () {
  'use strict';
  const SIL = window.SIL;
  const A = SIL.audio = { ctx: null, master: null, enabled: true, volume: 0.55 };
  let noiseBuf = null, engine = null, amb = null, musicTimer = 0, lastBird = 0;

  A.init = function () {
    if (A.ctx) { if (A.ctx.state === 'suspended') A.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      A.ctx = new AC();
      A.master = A.ctx.createGain();
      A.master.gain.value = A.enabled ? A.volume : 0;
      A.master.connect(A.ctx.destination);
      const len = A.ctx.sampleRate * 2;
      noiseBuf = A.ctx.createBuffer(1, len, A.ctx.sampleRate); A.noiseBuf = noiseBuf;
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      // Umgebungsrauschen (Wind/Regen)
      const src = A.ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
      const filt = A.ctx.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 500;
      const g = A.ctx.createGain(); g.gain.value = 0;
      src.connect(filt); filt.connect(g); g.connect(A.master); src.start();
      amb = { filt, g };
    } catch (e) { A.ctx = null; }
  };
  A.setEnabled = function (on) {
    A.enabled = on;
    if (A.master) A.master.gain.value = on ? A.volume : 0;
    SIL.save.setOpt('sound', on);
  };
  A.setVolume = function (v) { A.volume = v; if (A.master && A.enabled) A.master.gain.value = v; SIL.save.setOpt('volume', v); };

  function tone(freq, dur, type, vol, slide, delay) {
    if (!A.ctx || !A.enabled) return;
    const t0 = A.ctx.currentTime + (delay || 0);
    const o = A.ctx.createOscillator(), g = A.ctx.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.2, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(A.master); o.start(t0); o.stop(t0 + dur + 0.05);
  }
  function noise(dur, vol, freq, delay) {
    if (!A.ctx || !A.enabled) return;
    const t0 = A.ctx.currentTime + (delay || 0);
    const s = A.ctx.createBufferSource(); s.buffer = noiseBuf;
    const f = A.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq || 1200;
    const g = A.ctx.createGain();
    g.gain.setValueAtTime(vol || 0.2, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(A.master); s.start(t0); s.stop(t0 + dur + 0.05);
  }

  A.sfx = function (name) {
    if (!A.ctx) return;
    switch (name) {
      case 'click': tone(620, 0.05, 'square', 0.06); break;
      case 'select': tone(440, 0.07, 'triangle', 0.1); tone(660, 0.09, 'triangle', 0.1, 1, 0.05); break;
      case 'coin': tone(988, 0.08, 'square', 0.08); tone(1319, 0.18, 'square', 0.08, 1, 0.07); break;
      case 'buy': tone(520, 0.06, 'triangle', 0.12); tone(780, 0.12, 'triangle', 0.12, 1, 0.06); break;
      case 'pickup': tone(700, 0.1, 'sine', 0.14, 1.6); break;
      case 'error': tone(180, 0.18, 'sawtooth', 0.12, 0.7); break;
      case 'notify': tone(880, 0.12, 'sine', 0.14); tone(1175, 0.2, 'sine', 0.14, 1, 0.12); break;
      case 'door': noise(0.12, 0.25, 300); tone(110, 0.14, 'sine', 0.2, 0.6); break;
      case 'horn': tone(392, 0.4, 'sawtooth', 0.14); tone(494, 0.4, 'sawtooth', 0.1); break;
      case 'crash': noise(0.3, 0.5, 220); tone(80, 0.3, 'sawtooth', 0.25, 0.4); break;
      case 'eat': noise(0.07, 0.2, 2200); noise(0.07, 0.2, 1800, 0.12); noise(0.07, 0.2, 2000, 0.24); break;
      case 'water': noise(0.5, 0.12, 3200); break;
      case 'step': noise(0.04, 0.05, 400); break;
      case 'phone': for (let i = 0; i < 3; i++) { tone(1200, 0.07, 'square', 0.06, 1, i * 0.12); } break;
      case 'fine': tone(300, 0.2, 'square', 0.12); tone(220, 0.3, 'square', 0.12, 1, 0.2); break;
      case 'heartbeat': tone(60, 0.12, 'sine', 0.35, 0.6); tone(55, 0.14, 'sine', 0.3, 0.6, 0.16); break;
      case 'chapter': tone(196, 1.2, 'triangle', 0.14); tone(247, 1.2, 'triangle', 0.1, 1, 0.2); tone(294, 1.6, 'triangle', 0.1, 1, 0.4); break;
      default: if (A.sfxExtra) A.sfxExtra(name); break;
    }
  };
  A.tone = tone; A.noise = noise;

  // Motorgeräusch: speedNorm 0..1, on = Fahrer im Auto
  A.engine = function (on, speedNorm) {
    if (!A.ctx) return;
    if (on && !engine) {
      const o = A.ctx.createOscillator(), o2 = A.ctx.createOscillator(), g = A.ctx.createGain(), f = A.ctx.createBiquadFilter();
      o.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 380; g.gain.value = 0;
      o.connect(f); o2.connect(f); f.connect(g); g.connect(A.master); o.start(); o2.start();
      engine = { o, o2, g, f };
    }
    if (engine) {
      const t = A.ctx.currentTime;
      const target = on ? 0.05 + 0.05 * speedNorm : 0;
      engine.g.gain.setTargetAtTime(A.enabled ? target : 0, t, 0.08);
      engine.o.frequency.setTargetAtTime(38 + speedNorm * 90, t, 0.1);
      engine.o2.frequency.setTargetAtTime(19 + speedNorm * 45, t, 0.1);
      engine.f.frequency.setTargetAtTime(260 + speedNorm * 700, t, 0.1);
    }
  };

  // Polizeisirene (Martinshorn zweitönig), vol 0..1
  let siren = null;
  A.siren = function (on, vol) {
    if (!A.ctx) return;
    if (on && !siren) { const o = A.ctx.createOscillator(), g = A.ctx.createGain(), f = A.ctx.createBiquadFilter(); o.type = 'square'; f.type = 'lowpass'; f.frequency.value = 1500; g.gain.value = 0; o.connect(f); f.connect(g); g.connect(A.master); o.start(); siren = { o, g }; }
    if (siren) {
      const t = A.ctx.currentTime, hi = Math.floor(A.ctx.currentTime * 1.7) % 2 === 0;
      siren.o.frequency.setTargetAtTime(hi ? 912 : 683, t, 0.012);
      siren.g.gain.setTargetAtTime(on && A.enabled ? 0.035 * Math.min(1, vol * 1.4) : 0, t, 0.08);
    }
  };

  // Atmosphäre: weather 'clear'|'rain'|'snow'|'fog'|'cloudy', night 0..1, tension 0..1, indoors bool
  A.ambience = function (weather, night, tension, indoors, dt) {
    if (!A.ctx || !amb) return;
    const t = A.ctx.currentTime;
    let vol = 0.025 + (weather === 'rain' ? 0.07 : 0) + (weather === 'snow' ? 0.02 : 0) + tension * 0.03;
    if (indoors) vol *= 0.35;
    amb.g.gain.setTargetAtTime(A.enabled ? vol : 0, t, 0.5);
    amb.filt.frequency.setTargetAtTime(weather === 'rain' ? 1800 : 420 + tension * 200, t, 0.5);
    // Vögel am Tag
    lastBird -= dt;
    if (!indoors && night < 0.3 && weather !== 'rain' && lastBird <= 0) {
      lastBird = 2 + Math.random() * 7;
      const f = 2200 + Math.random() * 1400;
      tone(f, 0.08, 'sine', 0.035, 1.3); tone(f * 1.1, 0.07, 'sine', 0.03, 1.2, 0.1);
    }
    // sparsame Klangflächen
    musicTimer -= dt;
    if (!SIL.music && musicTimer <= 0 && A.enabled) {
      musicTimer = 5 + Math.random() * 6;
      const minor = tension > 0.45;
      const root = [110, 98, 123.5, 87.3][Math.floor(Math.random() * 4)];
      const ratios = minor ? [1, 1.189, 1.498, 1.78] : [1, 1.26, 1.498, 2];
      const n = 2 + Math.floor(Math.random() * 2);
      for (let i = 0; i < n; i++) tone(root * ratios[Math.floor(Math.random() * 4)], 4.5, 'triangle', 0.028 + tension * 0.02, 1, i * 0.4);
    }
  };
})();
