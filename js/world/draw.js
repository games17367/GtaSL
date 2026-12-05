/* Prozedurale 2D-Grafik: Personen, Fahrzeuge, Gebäude, Bäume, Requisiten, Porträts */
(function () {
  'use strict';
  const SIL = window.SIL, U = SIL.util;
  const D = SIL.draw = {};
  const TAU = Math.PI * 2;

  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }
  D.rr = rr;

  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16);
    let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    if (f >= 0) { r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f; }
    else { r *= 1 + f; g *= 1 + f; b *= 1 + f; }
    return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')';
  }
  D.shade = shade;

  /* ---------------- Personen ---------------- */
  D.person = function (ctx, p) {
    const L = p.look || {}, s = p.scale || 1, dir = p.dir || 'd';
    const moving = p.moving, ph = p.anim || 0;
    const sw = moving ? Math.sin(ph) * 4.2 : 0;
    const bob = moving ? -Math.abs(Math.cos(ph)) * 1.4 : 0;
    ctx.save();
    if (p.lift) { ctx.fillStyle = 'rgba(0,0,0,.16)'; ctx.beginPath(); ctx.ellipse(Math.round(p.x), Math.round(p.y) + 9, 9, 3.5, 0, 0, TAU); ctx.fill(); }
    ctx.translate(Math.round(p.x), Math.round(p.y - (p.lift || 0))); ctx.scale(s, s);
    if (!p.lift) { ctx.fillStyle = 'rgba(0,0,0,.24)'; ctx.beginPath(); ctx.ellipse(0, 9, 10, 4, 0, 0, TAU); ctx.fill(); }
    const skin = L.skin || '#e8b896', hair = L.hair || '#5a3b24', top = L.top || '#556', pants = L.pants || '#334', shoes = L.shoes || '#222';
    const side = dir === 'l' || dir === 'r', f = dir === 'r' ? 1 : -1;
    // Beine
    ctx.fillStyle = pants;
    if (!side) {
      rr(ctx, -6, 0 + sw * 0.5, 5, 9 - sw * 0.5, 2); ctx.fill(); rr(ctx, 1, 0 - sw * 0.5, 5, 9 + sw * 0.5, 2); ctx.fill();
      ctx.fillStyle = shoes; ctx.fillRect(-6, 8 + sw * 0.5, 5, 3); ctx.fillRect(1, 8 - sw * 0.5, 5, 3);
    } else {
      rr(ctx, -2 + sw, 0, 5, 9, 2); ctx.fill(); rr(ctx, -2 - sw, 0, 5, 9, 2); ctx.fill();
      ctx.fillStyle = shoes; ctx.fillRect(-2 + sw + (f > 0 ? 1 : -1), 8, 5, 3); ctx.fillRect(-2 - sw + (f > 0 ? 1 : -1), 8, 5, 3);
    }
    ctx.translate(0, bob);
    // Oberkörper und Arme
    if (!side) {
      ctx.fillStyle = shade(top, -0.18);
      rr(ctx, -10.5, -9 - sw * 0.3, 4, 10, 2); ctx.fill(); rr(ctx, 6.5, -9 + sw * 0.3, 4, 10, 2); ctx.fill();
      ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(-8.5, 2 - sw * 0.3, 2, 0, TAU); ctx.arc(8.5, 2 + sw * 0.3, 2, 0, TAU); ctx.fill();
      ctx.fillStyle = top; rr(ctx, -8, -11, 16, 14, 4); ctx.fill();
      if (L.vest) { ctx.fillStyle = L.vest; ctx.fillRect(-8, -3, 16, 3); }
      if (dir === 'd' && L.collar) { ctx.fillStyle = L.collar; ctx.fillRect(-3, -11, 6, 3); }
    } else {
      ctx.fillStyle = top; rr(ctx, -6, -11, 12, 14, 4); ctx.fill();
      ctx.fillStyle = shade(top, -0.2); rr(ctx, -2 + sw * 0.8, -9, 4, 10, 2); ctx.fill();
      ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(sw * 0.8, 2, 2, 0, TAU); ctx.fill();
    }
    // Kopf
    ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(0, -16, 7.2, 0, TAU); ctx.fill();
    const style = L.style || 'short';
    ctx.fillStyle = hair;
    if (dir === 'u') {
      ctx.beginPath(); ctx.arc(0, -16, 7.4, 0, TAU); ctx.fill();
      if (style === 'bun') { ctx.beginPath(); ctx.arc(0, -23, 3.6, 0, TAU); ctx.fill(); }
      if (style === 'pony') { rr(ctx, -2, -12, 4, 11, 2); ctx.fill(); }
      if (style === 'long') { rr(ctx, -7, -16, 14, 14, 5); ctx.fill(); }
    } else if (dir === 'd') {
      ctx.beginPath(); ctx.arc(0, -17.5, 7.4, Math.PI, TAU); ctx.fill();
      if (style === 'long') { ctx.fillRect(-7.4, -17.5, 3, 10); ctx.fillRect(4.4, -17.5, 3, 10); }
      if (style === 'bun') { ctx.beginPath(); ctx.arc(0, -24, 3.4, 0, TAU); ctx.fill(); }
      if (style === 'bald') { ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(0, -17.5, 7.2, Math.PI, TAU); ctx.fill(); ctx.fillStyle = hair; ctx.fillRect(-7.2, -18, 2.4, 3); ctx.fillRect(4.8, -18, 2.4, 3); }
      ctx.fillStyle = '#1b1b1b'; ctx.fillRect(-3.8, -16, 1.8, 2.2); ctx.fillRect(2, -16, 1.8, 2.2);
      if (L.beard) { ctx.fillStyle = L.beard; ctx.beginPath(); ctx.arc(0, -13.8, 5, 0.1, Math.PI - 0.1); ctx.fill(); }
      if (L.glasses) { ctx.strokeStyle = '#222'; ctx.lineWidth = 1; ctx.strokeRect(-5, -17, 4, 3.4); ctx.strokeRect(1, -17, 4, 3.4); }
    } else {
      ctx.beginPath(); ctx.arc(-f * 1.5, -17.2, 7.3, f > 0 ? Math.PI * 0.4 : -Math.PI * 0.4 + Math.PI * 0.2, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(-f * 2, -17, 6.6, 0, TAU); ctx.fill();
      if (style === 'bun') { ctx.beginPath(); ctx.arc(-f * 6, -22, 3.4, 0, TAU); ctx.fill(); }
      if (style === 'pony') { rr(ctx, f > 0 ? -9 : 5, -15, 4, 11, 2); ctx.fill(); }
      if (style === 'long') { rr(ctx, f > 0 ? -9 : 3, -17, 6, 13, 3); ctx.fill(); }
      ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(f * 7, -15.5, 1.6, 0, TAU); ctx.fill();
      ctx.fillStyle = '#1b1b1b'; ctx.fillRect(f * 3.4 - 0.9, -16.4, 1.8, 2.2);
      if (L.beard) { ctx.fillStyle = L.beard; ctx.beginPath(); ctx.arc(f * 2, -13.6, 4, 0.2, Math.PI - 0.2); ctx.fill(); }
    }
    // Kopfbedeckung
    if (L.cap) {
      ctx.fillStyle = L.cap;
      if (dir === 'd') { ctx.beginPath(); ctx.arc(0, -18, 7.6, Math.PI, TAU); ctx.fill(); ctx.fillRect(-7.6, -19, 15.2, 2.5); rr(ctx, -6, -17.5, 12, 3, 1.5); ctx.fill(); }
      else if (dir === 'u') { ctx.beginPath(); ctx.arc(0, -17, 7.6, Math.PI * 0.95, TAU * 1.02); ctx.fill(); }
      else { ctx.beginPath(); ctx.arc(-f * 1.5, -18, 7.6, Math.PI, TAU); ctx.fill(); rr(ctx, f > 0 ? 3 : -11, -18.5, 8, 2.8, 1.4); ctx.fill(); }
    }
    if (L.hat) { ctx.fillStyle = L.hat; ctx.beginPath(); ctx.ellipse(0, -21.5, 9, 3.4, 0, 0, TAU); ctx.fill(); rr(ctx, -5.4, -28, 10.8, 8, 3); ctx.fill(); if (L.hatBand) { ctx.fillStyle = L.hatBand; ctx.fillRect(-5.4, -23, 10.8, 2); } }
    if (L.hood) { ctx.fillStyle = L.hood; ctx.beginPath(); ctx.arc(0, -16, 8, Math.PI * 0.85, TAU * 1.02); ctx.fill(); }
    ctx.restore();
  };

  D.avatarCache = {};
  D.avatar = function (look, size) {
    size = size || 72;
    const key = JSON.stringify(look) + size;
    if (D.avatarCache[key]) return D.avatarCache[key];
    const cv = document.createElement('canvas'); cv.width = cv.height = size;
    const c = cv.getContext('2d'); const k = size / 72;
    const g = c.createLinearGradient(0, 0, 0, size); g.addColorStop(0, '#46586b'); g.addColorStop(1, '#2b3846');
    c.fillStyle = g; c.fillRect(0, 0, size, size);
    c.scale(k, k);
    const skin = look.skin || '#e8b896', hair = look.hair || '#5a3b24', top = look.top || '#556';
    c.fillStyle = top; c.beginPath(); c.ellipse(36, 78, 30, 24, 0, Math.PI, TAU); c.fill();
    c.fillStyle = skin; c.fillRect(30, 46, 12, 12);
    c.beginPath(); c.ellipse(36, 34, 15, 18, 0, 0, TAU); c.fill();
    c.fillStyle = hair;
    const st = look.style || 'short';
    c.beginPath(); c.ellipse(36, 27, 16.5, 14, 0, Math.PI, TAU); c.fill();
    if (st === 'long') { c.fillRect(19.5, 26, 6, 26); c.fillRect(46.5, 26, 6, 26); }
    if (st === 'bun') { c.beginPath(); c.arc(36, 11, 7, 0, TAU); c.fill(); }
    if (st === 'pony') { c.fillRect(48, 24, 7, 24); }
    if (st === 'bald') { c.fillStyle = skin; c.beginPath(); c.ellipse(36, 28, 15.5, 12, 0, Math.PI, TAU); c.fill(); c.fillStyle = hair; c.fillRect(20, 28, 4, 8); c.fillRect(48, 28, 4, 8); }
    c.fillStyle = '#1d1d1d'; c.beginPath(); c.arc(30, 35, 1.9, 0, TAU); c.arc(42, 35, 1.9, 0, TAU); c.fill();
    c.strokeStyle = '#8a4a3a'; c.lineWidth = 1.6; c.beginPath(); c.arc(36, 43, 4.5, 0.2, Math.PI - 0.2); c.stroke();
    if (look.beard) { c.fillStyle = look.beard; c.beginPath(); c.ellipse(36, 44, 10, 8, 0, 0.1, Math.PI - 0.1); c.fill(); }
    if (look.glasses) { c.strokeStyle = '#222'; c.lineWidth = 1.4; c.strokeRect(24, 31, 10, 8); c.strokeRect(38, 31, 10, 8); c.beginPath(); c.moveTo(34, 35); c.lineTo(38, 35); c.stroke(); }
    if (look.cap) { c.fillStyle = look.cap; c.beginPath(); c.ellipse(36, 22, 17, 11, 0, Math.PI, TAU); c.fill(); c.fillRect(19, 21, 34, 4); }
    if (look.hat) { c.fillStyle = look.hat; c.beginPath(); c.ellipse(36, 20, 22, 6, 0, 0, TAU); c.fill(); rr(c, 24, 4, 24, 17, 5); c.fill(); }
    D.avatarCache[key] = cv.toDataURL();
    return D.avatarCache[key];
  };

  /* ---------------- Fahrzeuge ---------------- */
  D.carTypes = {
    hatch: { L: 70, W: 36 }, sedan: { L: 80, W: 36 }, suv: { L: 78, W: 42 }, sport: { L: 76, W: 41 }, van: { L: 86, W: 40 }, bus: { L: 176, W: 46 }, police: { L: 74, W: 38 },
    tractor: { L: 62, W: 36 }, truck: { L: 150, W: 46 }, ambulance: { L: 84, W: 40 }, firetruck: { L: 120, W: 46 }
  };
  D.car = function (ctx, v, lights) {
    const T = D.carTypes[v.type] || D.carTypes.hatch, L = T.L, W = T.W;
    const col = v.color || '#cccccc';
    ctx.save();
    ctx.translate(v.x + 3, v.y + 5); ctx.rotate(v.a);
    ctx.fillStyle = 'rgba(0,0,0,.26)'; rr(ctx, -L / 2, -W / 2, L, W, 10); ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.translate(v.x, v.y); ctx.rotate(v.a);
    // Räder
    ctx.fillStyle = '#17181a';
    const wx = v.type === 'bus' ? [-L * 0.32, L * 0.3] : v.type === 'truck' || v.type === 'firetruck' ? [-L * 0.34, -L * 0.2, L * 0.3] : [-L * 0.3, L * 0.3];
    for (const x of wx) { ctx.fillRect(x - 7, -W / 2 - 2, 14, 5); ctx.fillRect(x - 7, W / 2 - 3, 14, 5); }
    if (v.type === 'tractor') { ctx.fillStyle = '#17181a'; rr(ctx, -L / 2 - 4, -W / 2 - 6, 26, 12, 4); ctx.fill(); rr(ctx, -L / 2 - 4, W / 2 - 6, 26, 12, 4); ctx.fill(); }
    if (v.type === 'tractor') {
      ctx.fillStyle = col; rr(ctx, -L / 2 + 6, -W / 2 + 4, L - 14, W - 8, 6); ctx.fill();
      ctx.fillStyle = shade(col, -0.25); ctx.fillRect(L * 0.12, -W * 0.3, L * 0.34, W * 0.6);
      ctx.fillStyle = '#2a3b4d'; rr(ctx, -L * 0.2, -W * 0.3, L * 0.26, W * 0.6, 4); ctx.fill();
      ctx.fillStyle = shade(col, 0.2); rr(ctx, -L * 0.18, -W * 0.26, L * 0.2, W * 0.52, 3); ctx.fill();
      ctx.restore(); return;
    }
    // Karosserie
    ctx.fillStyle = col; rr(ctx, -L / 2, -W / 2, L, W, v.type === 'bus' ? 8 : 10); ctx.fill();
    if (v.type === 'truck' || v.type === 'firetruck') {
      ctx.fillStyle = v.type === 'firetruck' ? '#d92626' : (v.box || '#e6e8ea'); rr(ctx, -L / 2 + 2, -W / 2 + 2, L * 0.64, W - 4, 4); ctx.fill();
      ctx.fillStyle = shade(col, -0.2); ctx.fillRect(-L / 2 + 2, -1, L * 0.64, 2);
      ctx.fillStyle = col; rr(ctx, L * 0.16, -W / 2, L * 0.34, W, 8); ctx.fill();
      ctx.fillStyle = '#2a3b4d'; rr(ctx, L * 0.3, -W * 0.38, L * 0.14, W * 0.76, 4); ctx.fill();
    } else if (v.type === 'bus') {
      ctx.fillStyle = '#f4f4f2'; rr(ctx, -L / 2 + 3, -W / 2 + 3, L - 6, W - 6, 6); ctx.fill();
      ctx.fillStyle = col; ctx.fillRect(-L / 2 + 3, -4, L - 6, 8);
      ctx.fillStyle = '#2a3b4d'; for (let i = 0; i < 7; i++) ctx.fillRect(-L / 2 + 12 + i * 21, -W / 2 + 2, 15, 3.5), ctx.fillRect(-L / 2 + 12 + i * 21, W / 2 - 5.5, 15, 3.5);
      ctx.fillRect(L / 2 - 14, -W * 0.38, 8, W * 0.76);
    } else {
      ctx.fillStyle = shade(col, -0.12); rr(ctx, L * 0.22, -W / 2 + 2, L * 0.26, W - 4, 6); ctx.fill();
      const wl = v.type === 'van' || v.type === 'ambulance';
      ctx.fillStyle = '#2a3b4d'; rr(ctx, L * 0.1, -W * 0.38, L * 0.15, W * 0.76, 4); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(L * 0.13, -W * 0.34, 3, W * 0.5);
      ctx.fillStyle = shade(col, wl ? 0.02 : 0.16); rr(ctx, -L * 0.3, -W * 0.4, L * 0.4, W * 0.8, 6); ctx.fill();
      ctx.fillStyle = '#26364a'; rr(ctx, -L * 0.41, -W * 0.34, L * 0.1, W * 0.68, 3); ctx.fill();
    }
    if (v.type === 'police') {
      ctx.fillStyle = '#1c4fb8'; ctx.fillRect(-L * 0.28, -W / 2 + 1, L * 0.5, 4); ctx.fillRect(-L * 0.28, W / 2 - 5, L * 0.5, 4);
      const fl = Math.floor((performance.now() / 180)) % 2;
      ctx.fillStyle = fl ? '#ff2020' : '#2060ff'; ctx.fillRect(-4, -9, 8, 8); ctx.fillStyle = fl ? '#2060ff' : '#ff2020'; ctx.fillRect(-4, 1, 8, 8);
    }
    if (v.type === 'ambulance') { ctx.fillStyle = '#d92626'; ctx.fillRect(-L * 0.3, -3, L * 0.5, 6); ctx.fillRect(-L * 0.05, -W * 0.3, 6, W * 0.6); }
    // Lichter
    ctx.fillStyle = '#fff4c0'; ctx.fillRect(L / 2 - 4, -W * 0.38, 4, 7); ctx.fillRect(L / 2 - 4, W * 0.38 - 7, 4, 7);
    ctx.fillStyle = v.braking ? '#ff3030' : '#a41818'; ctx.fillRect(-L / 2, -W * 0.4, 3.5, 8); ctx.fillRect(-L / 2, W * 0.4 - 8, 3.5, 8);
    if (v.hazard && Math.floor(performance.now() / 350) % 2) { ctx.fillStyle = '#ffa500'; ctx.fillRect(-L / 2 - 1, -W / 2, 5, 6); ctx.fillRect(-L / 2 - 1, W / 2 - 6, 5, 6); ctx.fillRect(L / 2 - 4, -W / 2, 5, 6); ctx.fillRect(L / 2 - 4, W / 2 - 6, 5, 6); }
    ctx.fillStyle = '#1a1a1a'; ctx.fillRect(L * 0.1 - 2, -W / 2 - 3, 5, 3); ctx.fillRect(L * 0.1 - 2, W / 2, 5, 3);
    if (v.dmg > 40) { ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(L * 0.3, -W * 0.2); ctx.lineTo(L * 0.4, 0); ctx.lineTo(L * 0.34, W * 0.18); ctx.stroke(); }
    ctx.restore();
  };

  D.train = function (ctx, tr) {
    ctx.save(); ctx.translate(tr.x, tr.y);
    if (tr.dir < 0) ctx.scale(-1, 1);
    const L = tr.len, W = 56;
    ctx.fillStyle = 'rgba(0,0,0,.28)'; rr(ctx, -L / 2 + 4, -W / 2 + 6, L, W, 10); ctx.fill();
    for (let k = 0; k < 2; k++) {
      const cx = -L / 2 + k * (L / 2 + 2), cl = L / 2 - 4;
      ctx.fillStyle = '#e9ebee'; rr(ctx, cx, -W / 2, cl, W, 8); ctx.fill();
      ctx.fillStyle = '#c8102e'; ctx.fillRect(cx + 2, -W / 2 + 12, cl - 4, W - 24);
      ctx.fillStyle = '#9ca3aa'; rr(ctx, cx + 8, -W / 2 + 4, cl - 16, 8, 3); ctx.fill(); rr(ctx, cx + 8, W / 2 - 12, cl - 16, 8, 3); ctx.fill();
      ctx.fillStyle = '#1f2a36'; for (let i = 0; i < 6; i++) ctx.fillRect(cx + 10 + i * ((cl - 20) / 6), -W / 2 + 14, (cl - 20) / 6 - 6, 6);
      for (let i = 0; i < 6; i++) ctx.fillRect(cx + 10 + i * ((cl - 20) / 6), W / 2 - 20, (cl - 20) / 6 - 6, 6);
    }
    ctx.fillStyle = '#fff6c8'; ctx.fillRect(L / 2 - 3, -W / 2 + 8, 3, 8); ctx.fillRect(L / 2 - 3, W / 2 - 16, 3, 8);
    ctx.restore();
  };

  /* ---------------- Bäume ---------------- */
  const treeCache = {};
  function makeTree(kind, v) {
    const r = U.rng(kind.length * 977 + v * 131 + kind.charCodeAt(0));
    const R = kind === 'spruce' ? 26 + v * 4 : kind === 'larch' ? 22 + v * 3 : 24 + v * 3;
    const S = Math.ceil(R * 2 + 14);
    const cv = document.createElement('canvas'); cv.width = cv.height = S; const c = cv.getContext('2d'); c.translate(S / 2, S / 2);
    c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(5, 7, R * 0.92, R * 0.8, 0, 0, TAU); c.fill();
    const star = (rad, n, jit, col, ox, oy) => {
      c.fillStyle = col; c.beginPath();
      for (let i = 0; i < n * 2; i++) {
        const a = (i / (n * 2)) * TAU, rd = (i % 2 ? rad * (0.72 + r() * 0.08) : rad * (0.95 + r() * jit));
        const x = ox + Math.cos(a) * rd, y = oy + Math.sin(a) * rd;
        if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
      }
      c.closePath(); c.fill();
    };
    if (kind === 'spruce') {
      star(R, 11, 0.12, '#1f3d2a', 0, 0); star(R * 0.78, 10, 0.1, '#2b5636', -2, -3); star(R * 0.5, 9, 0.1, '#3a6e45', -4, -5); star(R * 0.2, 6, 0.1, '#4f8a58', -5, -7);
    } else if (kind === 'larch') {
      star(R, 12, 0.14, '#9a7a1f', 0, 0); star(R * 0.78, 11, 0.1, '#c49a2b', -2, -3); star(R * 0.5, 10, 0.1, '#dcb84a', -4, -5);
      c.fillStyle = '#6c8a42'; c.beginPath(); c.arc(-R * 0.1, -R * 0.2, R * 0.18, 0, TAU); c.fill();
    } else if (kind === 'bare') {
      c.strokeStyle = '#5c4d3f'; c.lineWidth = 2;
      for (let i = 0; i < 14; i++) { const a = r() * TAU, l = R * (0.5 + r() * 0.45); c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * l * 0.5, Math.sin(a) * l * 0.5); c.lineTo(Math.cos(a + (r() - 0.5)) * l, Math.sin(a + (r() - 0.5)) * l); c.stroke(); }
      c.fillStyle = 'rgba(200,120,40,.7)'; for (let i = 0; i < 10; i++) { c.beginPath(); c.arc((r() - 0.5) * R * 1.4, (r() - 0.5) * R * 1.4, 2 + r() * 2, 0, TAU); c.fill(); }
    } else { // leafy (Herbst)
      const cols = ['#b5611f', '#c98a2a', '#9c3d1c', '#d4a43a'];
      for (let i = 0; i < 9; i++) { const a = r() * TAU, d = r() * R * 0.5; c.fillStyle = cols[i % 4]; c.beginPath(); c.arc(Math.cos(a) * d, Math.sin(a) * d, R * (0.38 + r() * 0.2), 0, TAU); c.fill(); }
      c.fillStyle = 'rgba(255,230,160,.18)'; c.beginPath(); c.arc(-R * 0.25, -R * 0.3, R * 0.4, 0, TAU); c.fill();
    }
    return cv;
  }
  D.treeSprite = function (kind, v) {
    const k = kind + v;
    return treeCache[k] || (treeCache[k] = makeTree(kind, v));
  };
  D.drawTree = function (ctx, t, snow) {
    const sp = D.treeSprite(t.k, t.v), sz = sp.width * t.s;
    ctx.drawImage(sp, t.x - sz / 2, t.y - sz / 2 - 14 * t.s, sz, sz);
  };

  /* ---------------- Gebäude ---------------- */
  D.building = function (ctx, b, env) {
    const x = b.x, y = b.y, w = b.w, h = b.h, fh = b.fh || 26, rh = h - fh;
    const look = b.look, snow = env && env.snow || 0;
    // Schatten
    ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.moveTo(x + w, y + 8); ctx.lineTo(x + w + 14, y + 20); ctx.lineTo(x + w + 14, y + h + 8); ctx.lineTo(x + 12, y + h + 8); ctx.lineTo(x + w, y + h); ctx.closePath(); ctx.fill();
    // Fassade
    ctx.fillStyle = look.wall; ctx.fillRect(x, y + rh, w, fh);
    ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(x, y + rh, w, 4);
    ctx.fillStyle = 'rgba(0,0,0,.1)'; ctx.fillRect(x, y + h - 4, w, 4);
    const night = env && env.night || 0;
    const nw = Math.max(2, Math.floor((w - 30) / 46));
    for (let i = 0; i < nw; i++) {
      const wxp = x + 14 + i * ((w - 28) / nw) + ((w - 28) / nw - 20) / 2;
      if (b.door && Math.abs(wxp + 10 - (x + b.door.x)) < 26) continue;
      ctx.fillStyle = night > 0.35 && b.lit ? '#ffd877' : '#3b4a5a'; ctx.fillRect(wxp, y + rh + 6, 20, 13);
      ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.fillRect(wxp, y + rh + 6, 20, 4);
      ctx.fillStyle = look.trim; ctx.fillRect(wxp - 1.5, y + rh + 19, 23, 2.5);
    }
    if (b.door) {
      const dx = x + b.door.x - 17, dw = 34;
      ctx.fillStyle = look.door || '#5b3a24'; ctx.fillRect(dx, y + h - 24, dw, 24);
      ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(dx + 3, y + h - 21, dw - 6, 10);
      ctx.fillStyle = '#d9b24a'; ctx.fillRect(dx + dw - 8, y + h - 12, 3, 3);
      if (b.awning) { ctx.fillStyle = b.awning; ctx.fillRect(dx - 6, y + h - 30, dw + 12, 7); ctx.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 6; i++) ctx.fillRect(dx - 6 + i * ((dw + 12) / 6), y + h - 30, (dw + 12) / 12, 7); }
    }
    // Dach
    const o = 5; // Dachüberstand
    ctx.fillStyle = look.roof;
    if (look.type === 'flat') {
      ctx.fillStyle = look.roof; ctx.fillRect(x - 2, y, w + 4, rh + 2);
      ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(x - 2, y + rh - 3, w + 4, 5);
      ctx.fillStyle = shade(look.roof, 0.14); for (let i = 0; i < Math.max(1, Math.floor(w / 90)); i++) ctx.fillRect(x + 14 + i * 80, y + 12, 34, 22);
      ctx.fillStyle = shade(look.roof, -0.15); ctx.fillRect(x + w - 40, y + 10, 24, 24);
    } else if (look.type === 'church') {
      ctx.fillStyle = look.roof; ctx.fillRect(x - 3, y + 50, w + 6, rh - 46);
      ctx.fillStyle = shade(look.roof, -0.18); ctx.fillRect(x - 3, y + 50, (w + 6) / 2, rh - 46);
      ctx.fillStyle = '#8f8a82'; ctx.fillRect(x + w / 2 - 26, y - 2, 52, 56);
      ctx.fillStyle = '#4a6a58'; ctx.beginPath(); ctx.moveTo(x + w / 2 - 28, y + 54); ctx.lineTo(x + w / 2 + 28, y + 54); ctx.lineTo(x + w / 2, y - 26); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#3b5648'; ctx.beginPath(); ctx.moveTo(x + w / 2, y - 26); ctx.lineTo(x + w / 2 + 28, y + 54); ctx.lineTo(x + w / 2, y + 54); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#d9b24a'; ctx.fillRect(x + w / 2 - 1.5, y - 40, 3, 16); ctx.fillRect(x + w / 2 - 6, y - 35, 12, 3);
    } else {
      const horiz = w >= rh;
      const x0 = x - o, y0 = y - o * 0.6, w0 = w + o * 2, h0 = rh + o * 1.2;
      if (horiz) {
        ctx.fillStyle = shade(look.roof, 0.1); ctx.fillRect(x0, y0, w0, h0 / 2);
        ctx.fillStyle = shade(look.roof, -0.2); ctx.fillRect(x0, y0 + h0 / 2, w0, h0 / 2);
        ctx.fillStyle = 'rgba(0,0,0,.12)'; for (let i = 0; i < h0 / 2; i += 7) { ctx.fillRect(x0, y0 + i, w0, 1); ctx.fillRect(x0, y0 + h0 / 2 + i, w0, 1); }
        ctx.fillStyle = shade(look.roof, 0.28); ctx.fillRect(x0, y0 + h0 / 2 - 1.5, w0, 3);
        if (snow > 0.15) { ctx.fillStyle = 'rgba(248,250,255,' + Math.min(0.95, snow * 0.9) + ')'; ctx.fillRect(x0, y0, w0, h0 / 2 - 1); }
      } else {
        ctx.fillStyle = shade(look.roof, 0.1); ctx.fillRect(x0, y0, w0 / 2, h0);
        ctx.fillStyle = shade(look.roof, -0.2); ctx.fillRect(x0 + w0 / 2, y0, w0 / 2, h0);
        ctx.fillStyle = shade(look.roof, 0.28); ctx.fillRect(x0 + w0 / 2 - 1.5, y0, 3, h0);
        if (snow > 0.15) { ctx.fillStyle = 'rgba(248,250,255,' + Math.min(0.95, snow * 0.9) + ')'; ctx.fillRect(x0, y0, w0 / 2 - 1, h0); }
      }
      if (b.chimney !== false) { ctx.fillStyle = '#6e5a4b'; ctx.fillRect(x + w * 0.7, y + 6, 12, 14); ctx.fillStyle = '#3a2e27'; ctx.fillRect(x + w * 0.7 + 2, y + 8, 8, 8); }
    }
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(x - o, y + rh - 1 + o * 0.6, w + o * 2, 4);
    if (b.sign && env && env.zoom > 0.75) {
      ctx.font = 'bold 11px system-ui, sans-serif'; ctx.textAlign = 'center';
      const tw = ctx.measureText(b.sign).width + 12;
      ctx.fillStyle = b.signColor || 'rgba(20,28,36,.85)'; rr(ctx, x + w / 2 - tw / 2, y + rh + 1, tw, 15, 4); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillText(b.sign, x + w / 2, y + rh + 12);
    }
  };

  /* ---------------- Requisiten ---------------- */
  D.prop = function (ctx, o, env) {
    const night = env && env.night || 0;
    switch (o.t) {
      case 'bench': ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.fillRect(o.x - 14, o.y + 3, 30, 6); ctx.fillStyle = '#7a5a3a'; ctx.fillRect(o.x - 15, o.y - 4, 30, 8); ctx.fillStyle = '#5a4028'; ctx.fillRect(o.x - 15, o.y - 8, 30, 3); break;
      case 'lamp': ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.fillRect(o.x + 2, o.y - 2, 12, 4); ctx.fillStyle = '#2c3138'; ctx.fillRect(o.x - 2, o.y - 34, 4, 36); ctx.fillStyle = night > 0.3 ? '#ffe9a8' : '#cfd6dc'; ctx.beginPath(); ctx.arc(o.x, o.y - 36, 5, 0, TAU); ctx.fill(); break;
      case 'mailbox': ctx.fillStyle = '#2c3138'; ctx.fillRect(o.x - 1.5, o.y - 12, 3, 14); ctx.fillStyle = '#e8b800'; rr(ctx, o.x - 7, o.y - 22, 14, 11, 3); ctx.fill(); break;
      case 'pump': ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.fillRect(o.x - 8, o.y + 2, 20, 6); ctx.fillStyle = '#c8372d'; rr(ctx, o.x - 8, o.y - 20, 16, 24, 3); ctx.fill(); ctx.fillStyle = '#cfe6f0'; ctx.fillRect(o.x - 5, o.y - 16, 10, 7); break;
      case 'busstop': ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(o.x - 30, o.y - 4, 66, 18); ctx.fillStyle = '#3b4a58'; ctx.fillRect(o.x - 32, o.y - 16, 64, 12); ctx.fillStyle = 'rgba(180,220,240,.5)'; ctx.fillRect(o.x - 30, o.y - 14, 60, 8); ctx.fillStyle = '#f2c200'; ctx.fillRect(o.x + 34, o.y - 30, 4, 28); ctx.beginPath(); ctx.arc(o.x + 36, o.y - 32, 8, 0, TAU); ctx.fill(); break;
      case 'sign': ctx.fillStyle = '#4a4f55'; ctx.fillRect(o.x - 1.5, o.y - 22, 3, 24); ctx.fillStyle = o.c || '#2d6cb5'; rr(ctx, o.x - 12, o.y - 36, 24, 16, 3); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = 'bold 10px system-ui'; ctx.textAlign = 'center'; ctx.fillText(o.txt || 'P', o.x, o.y - 24); break;
      case 'fountain': ctx.fillStyle = '#9aa0a6'; ctx.beginPath(); ctx.arc(o.x, o.y, 34, 0, TAU); ctx.fill(); ctx.fillStyle = '#6fb6cf'; ctx.beginPath(); ctx.arc(o.x, o.y, 28, 0, TAU); ctx.fill(); ctx.fillStyle = '#b8bcc0'; ctx.beginPath(); ctx.arc(o.x, o.y, 8, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(o.x, o.y, 14 + Math.sin(env.t * 2) * 2, 0, TAU); ctx.stroke(); break;
      case 'haybale': ctx.fillStyle = '#d6b24a'; ctx.beginPath(); ctx.arc(o.x, o.y, 12, 0, TAU); ctx.fill(); ctx.strokeStyle = '#a8862a'; ctx.beginPath(); ctx.arc(o.x, o.y, 7, 0, TAU); ctx.stroke(); break;
      case 'leaves': ctx.fillStyle = '#b5611f'; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(o.x + Math.cos(i * 2.4) * 9, o.y + Math.sin(i * 2.4) * 6, 6, 0, TAU); ctx.fill(); } ctx.fillStyle = '#d4a43a'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(o.x + Math.cos(i * 3.9) * 5, o.y + Math.sin(i * 3.9) * 4, 4, 0, TAU); ctx.fill(); } break;
      case 'cat': ctx.fillStyle = '#d9822b'; ctx.beginPath(); ctx.ellipse(o.x, o.y, 9, 6, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(o.x + 8, o.y - 3, 4.5, 0, TAU); ctx.fill(); ctx.fillRect(o.x - 14, o.y - 1, 8, 2.5); ctx.fillStyle = '#1b1b1b'; ctx.fillRect(o.x + 9, o.y - 4, 1.6, 1.6); break;
      case 'purse': ctx.fillStyle = '#5a2a1a'; rr(ctx, o.x - 7, o.y - 4, 14, 9, 2); ctx.fill(); ctx.fillStyle = '#d9b24a'; ctx.fillRect(o.x - 1, o.y - 2, 2, 5); break;
      case 'parcel': ctx.fillStyle = '#b88a52'; ctx.fillRect(o.x - 10, o.y - 8, 20, 16); ctx.fillStyle = '#8a6636'; ctx.fillRect(o.x - 1.5, o.y - 8, 3, 16); break;
      case 'crate': ctx.fillStyle = '#9a6a3a'; ctx.fillRect(o.x - 12, o.y - 12, 24, 24); ctx.strokeStyle = '#6a4522'; ctx.lineWidth = 2; ctx.strokeRect(o.x - 12, o.y - 12, 24, 24); ctx.beginPath(); ctx.moveTo(o.x - 12, o.y - 12); ctx.lineTo(o.x + 12, o.y + 12); ctx.stroke(); break;
      case 'ticket': ctx.fillStyle = '#2c3138'; ctx.fillRect(o.x - 8, o.y - 22, 16, 26); ctx.fillStyle = '#4fb0d6'; ctx.fillRect(o.x - 5, o.y - 19, 10, 9); break;
      case 'meter': ctx.fillStyle = '#4a4f55'; ctx.fillRect(o.x - 2, o.y - 14, 4, 16); ctx.fillStyle = '#2d6cb5'; rr(ctx, o.x - 6, o.y - 24, 12, 11, 3); ctx.fill(); break;
      case 'goal': ctx.strokeStyle = '#f2f2f2'; ctx.lineWidth = 3; ctx.strokeRect(o.x - 24, o.y - 10, 48, 20); break;
      case 'flower': ctx.fillStyle = '#6a4a30'; ctx.fillRect(o.x - 14, o.y - 5, 28, 10); ctx.fillStyle = '#c04a8c'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(o.x - 10 + i * 5, o.y - 3 + (i % 2) * 3, 3, 0, TAU); ctx.fill(); } break;
      default: break;
    }
  };
})();
