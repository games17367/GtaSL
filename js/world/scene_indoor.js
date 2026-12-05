/* Innenraum-Szene: ASCII-Kacheln → Wände, Möbel, Kollision, Interaktionspunkte */
(function () {
  'use strict';
  const SIL = window.SIL, U = SIL.util, D = SIL.draw;
  const TS = 40;
  const SOLID = new Set('#CSTcBFKWLZPAXRaYJ');
  const ACT = { c: 'chair', C: 'counter', S: 'shelf', B: 'bed', F: 'fridge', K: 'cook', W: 'shower', L: 'sink', Z: 'sofa', A: 'atm', R: 'stairs', D: 'exit', X: 'special', Y: 'special', J: 'special' };

  class Furn {
    constructor(c, tx, ty, tpl, scene) { this.c = c; this.tx = tx; this.ty = ty; this.x = tx * TS; this.y = ty * TS; this.sy = this.y + TS - 1; this.tpl = tpl; this.scene = scene; }
    draw(ctx) {
      const x = this.x, y = this.y, c = this.c, r = D.rr;
      const sh = (a, b, w, h) => { ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.fillRect(a + 2, b + 3, w, h); };
      switch (c) {
        case 'C': sh(x, y + 6, TS, 28); ctx.fillStyle = '#7a5434'; ctx.fillRect(x, y + 6, TS, 30); ctx.fillStyle = '#a77b4f'; ctx.fillRect(x, y + 4, TS, 10); break;
        case 'S': sh(x + 2, y + 4, TS - 4, 32); ctx.fillStyle = '#6b4a2e'; ctx.fillRect(x + 2, y + 2, TS - 4, 36); ctx.fillStyle = '#8a643d'; ctx.fillRect(x + 4, y + 4, TS - 8, 7); ctx.fillRect(x + 4, y + 16, TS - 8, 7); ctx.fillRect(x + 4, y + 28, TS - 8, 7);
          for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) { ctx.fillStyle = ['#c8372d', '#e8b64a', '#5aa6d6', '#5fb37a', '#f0e6d0'][(this.tx * 3 + this.ty + i * 2 + j) % 5]; ctx.fillRect(x + 6 + j * 7, y + 5 + i * 12, 5, 6); } break;
        case 'T': sh(x + 2, y + 8, TS - 4, 26); ctx.fillStyle = '#8a643d'; r(ctx, x + 2, y + 6, TS - 4, 28, 4); ctx.fill(); ctx.fillStyle = '#a77b4f'; r(ctx, x + 4, y + 8, TS - 8, 18, 3); ctx.fill(); break;
        case 'c': ctx.fillStyle = '#5a3d25'; r(ctx, x + 10, y + 10, 20, 20, 4); ctx.fill(); ctx.fillStyle = '#6d4a2d'; ctx.fillRect(x + 11, y + 8, 18, 6); break;
        case 'B': sh(x + 2, y + 2, TS - 4, TS - 4); ctx.fillStyle = '#e6e0d2'; r(ctx, x + 2, y + 2, TS - 4, TS - 4, 5); ctx.fill(); ctx.fillStyle = '#5a7fb0'; ctx.fillRect(x + 3, y + 16, TS - 6, TS - 18); ctx.fillStyle = '#fff'; r(ctx, x + 6, y + 5, 12, 9, 3); ctx.fill(); break;
        case 'F': sh(x + 4, y + 2, TS - 8, TS - 4); ctx.fillStyle = '#e8ecef'; r(ctx, x + 4, y + 2, TS - 8, TS - 3, 3); ctx.fill(); ctx.fillStyle = '#9ba5ad'; ctx.fillRect(x + 6, y + 18, TS - 12, 2); ctx.fillRect(x + TS - 12, y + 8, 2, 7); ctx.fillRect(x + TS - 12, y + 22, 2, 9); break;
        case 'K': sh(x, y + 4, TS, TS - 6); ctx.fillStyle = '#d6d2c6'; ctx.fillRect(x, y + 4, TS, TS - 6); ctx.fillStyle = '#5a5e63'; ctx.fillRect(x + 4, y + 8, TS - 8, TS - 14); ctx.fillStyle = '#222'; for (const [a, b] of [[10, 14], [26, 14], [10, 26], [26, 26]]) { ctx.beginPath(); ctx.arc(x + a, y + b, 4.5, 0, 6.3); ctx.fill(); } break;
        case 'W': sh(x + 2, y + 2, TS - 4, TS - 4); ctx.fillStyle = '#cfe6ee'; ctx.fillRect(x + 2, y + 2, TS - 4, TS - 4); ctx.strokeStyle = '#8fb0be'; ctx.lineWidth = 2; ctx.strokeRect(x + 3, y + 3, TS - 6, TS - 6); ctx.fillStyle = '#888'; ctx.beginPath(); ctx.arc(x + TS / 2, y + 10, 4, 0, 6.3); ctx.fill(); break;
        case 'L': sh(x + 6, y + 6, TS - 12, TS - 14); ctx.fillStyle = '#f4f6f8'; r(ctx, x + 6, y + 6, TS - 12, TS - 12, 6); ctx.fill(); break;
        case 'Z': sh(x, y + 6, TS, TS - 8); ctx.fillStyle = '#8a4a3a'; r(ctx, x, y + 6, TS, TS - 8, 6); ctx.fill(); ctx.fillStyle = '#a05c49'; r(ctx, x + 3, y + 8, TS - 6, 14, 5); ctx.fill(); break;
        case 'P': ctx.fillStyle = '#7c4d2e'; r(ctx, x + 11, y + 22, 18, 14, 3); ctx.fill(); ctx.fillStyle = '#3f8a45'; for (const [a, b] of [[20, 14], [13, 20], [27, 20], [20, 6]]) { ctx.beginPath(); ctx.arc(x + a, y + b, 8, 0, 6.3); ctx.fill(); } break;
        case 'A': sh(x + 6, y + 4, TS - 12, TS - 8); ctx.fillStyle = '#2e4a7a'; r(ctx, x + 6, y + 4, TS - 12, TS - 6, 3); ctx.fill(); ctx.fillStyle = '#8fd0ff'; ctx.fillRect(x + 10, y + 8, TS - 20, 11); ctx.fillStyle = '#ccc'; ctx.fillRect(x + 12, y + 24, TS - 24, 5); break;
        case 'R': ctx.fillStyle = '#6a5a48'; ctx.fillRect(x + 2, y + 2, TS - 4, TS - 4); ctx.strokeStyle = '#3d3226'; ctx.lineWidth = 2; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x + 2, y + 6 + i * 9); ctx.lineTo(x + TS - 2, y + 6 + i * 9); ctx.stroke(); } break;
        case 'a': sh(x, y + 6, TS, 28); ctx.fillStyle = '#d8d0bc'; ctx.fillRect(x, y + 6, TS, 30); ctx.fillStyle = '#e8b64a'; ctx.fillRect(x + TS / 2 - 3, y - 6, 6, 18); ctx.fillRect(x + TS / 2 - 8, y, 16, 5); break;
        case 'X': this.drawSpecial(ctx, x, y); break;
        case 'Y': case 'J': this.drawSpecial(ctx, x, y, (this.tpl.xKinds || {})[c]); break;
        case 'D': break;
      }
    }
    drawSpecial(ctx, x, y, kind) {
      const k = kind || this.tpl.xKind, r = D.rr;
      if (k === 'family') { ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.fillRect(x + 2, y + 8, TS, 28); ctx.fillStyle = '#9a6e43'; r(ctx, x, y + 6, TS, 28, 4); ctx.fill(); ctx.fillStyle = '#f5efe0'; ctx.fillRect(x + 8, y + 10, 24, 14); ctx.fillStyle = '#c8372d'; ctx.fillRect(x + 10, y + 12, 6, 4); }
      else if (k === 'vault') { ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(x + 1, y + 6, TS, TS - 4); ctx.fillStyle = '#4a5560'; r(ctx, x - 2, y - 2, TS + 2, TS + 2, 3); ctx.fill(); ctx.fillStyle = '#8f9aa3'; r(ctx, x + 2, y + 2, TS - 6, TS - 6, 3); ctx.fill(); ctx.fillStyle = '#b8c2ca'; ctx.beginPath(); ctx.arc(x + TS / 2 - 1, y + TS / 2 - 1, 10, 0, 6.3); ctx.fill(); ctx.strokeStyle = '#3b444c'; ctx.lineWidth = 2; ctx.stroke(); for (let i = 0; i < 6; i++) { const a = i * 1.047; ctx.beginPath(); ctx.moveTo(x + TS / 2 - 1, y + TS / 2 - 1); ctx.lineTo(x + TS / 2 - 1 + Math.cos(a) * 9, y + TS / 2 - 1 + Math.sin(a) * 9); ctx.stroke(); } ctx.fillStyle = '#d9b34a'; ctx.beginPath(); ctx.arc(x + TS / 2 - 1, y + TS / 2 - 1, 3, 0, 6.3); ctx.fill(); }
      else if (k === 'safe') { ctx.fillStyle = '#555c63'; r(ctx, x + 2, y + 4, TS - 4, TS - 6, 3); ctx.fill(); ctx.fillStyle = '#aab3ba'; ctx.beginPath(); ctx.arc(x + TS / 2, y + TS / 2, 8, 0, 6.3); ctx.fill(); ctx.fillStyle = '#333'; ctx.fillRect(x + TS / 2 - 1, y + 12, 2, 8); }
      else if (k === 'crate') { ctx.fillStyle = '#7a5a36'; ctx.fillRect(x + 3, y + 6, TS - 6, TS - 8); ctx.strokeStyle = '#4a3720'; ctx.lineWidth = 2; ctx.strokeRect(x + 3, y + 6, TS - 6, TS - 8); ctx.fillStyle = '#fff'; ctx.fillRect(x + 8, y + 16, 24, 3); }
      else if (k === 'bowl') { // Kegelbahn: Kegel am Bahnende
        ctx.fillStyle = '#3a2a1c'; ctx.fillRect(x, y, TS, TS); ctx.fillStyle = '#f4efe2';
        for (const [a, b] of [[20, 10], [13, 18], [27, 18], [20, 26]]) { ctx.beginPath(); ctx.ellipse(x + a, y + b, 3.6, 5.5, 0, 0, 6.3); ctx.fill(); ctx.fillStyle = '#c8372d'; ctx.fillRect(x + a - 3, y + b - 2, 6, 2); ctx.fillStyle = '#f4efe2'; } }
      else if (k === 'screen') { ctx.fillStyle = '#17141a'; ctx.fillRect(x, y, TS, TS); ctx.fillStyle = '#e9edf2'; ctx.fillRect(x, y + 8, TS, TS - 14); ctx.fillStyle = 'rgba(120,150,200,.25)'; ctx.fillRect(x, y + 8, TS, 10); }
      else if (k === 'darts') { ctx.fillStyle = '#2b2a30'; ctx.fillRect(x + 4, y + 4, TS - 8, TS - 8); ctx.fillStyle = '#e8e2d0'; ctx.beginPath(); ctx.arc(x + TS / 2, y + TS / 2, 13, 0, 6.3); ctx.fill(); ctx.fillStyle = '#c8372d'; ctx.beginPath(); ctx.arc(x + TS / 2, y + TS / 2, 9, 0, 6.3); ctx.fill(); ctx.fillStyle = '#e8e2d0'; ctx.beginPath(); ctx.arc(x + TS / 2, y + TS / 2, 5, 0, 6.3); ctx.fill(); ctx.fillStyle = '#2b9a4a'; ctx.beginPath(); ctx.arc(x + TS / 2, y + TS / 2, 2, 0, 6.3); ctx.fill(); }
      else if (k === 'chess') { ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.fillRect(x + 3, y + 8, TS - 2, TS - 8); ctx.fillStyle = '#6b4a2c'; r(ctx, x + 1, y + 4, TS - 2, TS - 8, 4); ctx.fill(); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { ctx.fillStyle = (i + j) % 2 ? '#e8d3a8' : '#8a5a34'; ctx.fillRect(x + 5 + i * 7.5, y + 7 + j * 6.5, 7.5, 6.5); } ctx.fillStyle = '#f7f1e0'; ctx.beginPath(); ctx.arc(x + 12, y + 14, 3, 0, 6.3); ctx.fill(); ctx.fillStyle = '#2b2724'; ctx.beginPath(); ctx.arc(x + 28, y + 22, 3, 0, 6.3); ctx.fill(); }
      else if (k === 'jukebox') { ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(x + 4, y + 4, TS - 4, TS - 2); ctx.fillStyle = '#7a2438'; r(ctx, x + 3, y - 2, TS - 6, TS - 2, 9); ctx.fill(); ctx.fillStyle = '#f2b84b'; ctx.beginPath(); ctx.arc(x + TS / 2, y + 12, 9, Math.PI, 0); ctx.lineTo(x + TS / 2 + 9, y + 20); ctx.lineTo(x + TS / 2 - 9, y + 20); ctx.fill(); const t2 = (SIL.engine && SIL.engine.time || Date.now()) / 300; ctx.fillStyle = ['#44d0ff', '#ff5ab0', '#7fd16b'][Math.floor(t2) % 3]; ctx.fillRect(x + 8, y + 24, 6, 4); ctx.fillStyle = '#ffd85a'; ctx.fillRect(x + 26, y + 24, 6, 4); }
      else if (k === 'dance') { ctx.fillStyle = '#1b1722'; ctx.fillRect(x, y + 4, TS, TS - 4); ctx.fillStyle = '#44d0ff'; ctx.fillRect(x + 4, y + 10, 6, 4); ctx.fillStyle = '#ff5ab0'; ctx.fillRect(x + 16, y + 10, 6, 4); ctx.fillStyle = '#ffd85a'; ctx.fillRect(x + 28, y + 10, 6, 4); ctx.fillStyle = '#555'; ctx.fillRect(x + 6, y + 22, TS - 12, 6); }
      else if (k === 'pool') { const t = (SIL.engine && SIL.engine.time || 0) / 600; ctx.fillStyle = '#3aa6d4'; ctx.fillRect(x, y, TS, TS); ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2; ctx.beginPath(); for (let i = 0; i < 3; i++) { ctx.moveTo(x + 4, y + 8 + i * 12); ctx.quadraticCurveTo(x + 14, y + 4 + i * 12, x + 22, y + 8 + i * 12); ctx.quadraticCurveTo(x + 30, y + 12 + i * 12, x + 36, y + 8 + i * 12); } ctx.stroke();
        if ((this.tx + this.ty) % 5 === 0) { ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.fillRect(x, y + TS - 3, TS, 3); } }
      else { ctx.fillStyle = '#2a2f36'; ctx.fillRect(x, y, TS, TS); ctx.fillStyle = '#e8b64a'; ctx.fillRect(x + 4, y + 4, TS - 8, TS - 8); ctx.fillStyle = '#222'; ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('Gleis', x + TS / 2, y + TS / 2 + 3); }
    }
  }

  class IndoorScene {
    constructor(id, placeId) {
      this.kind = 'in'; this.id = id; this.placeId = placeId;
      const def = SIL.data.interiors[id] || SIL.data.interiors.office;
      const tpl = this.tpl = SIL.data.interiorTemplates[def.t]; this.def = def;
      this.rows = tpl.rows; this.cols = tpl.rows[0].length; this.rowsN = tpl.rows.length; this.w = this.cols * TS; this.h = this.rowsN * TS;
      this.furn = []; this.npcSpots = []; this.guestSpots = []; this.exit = null; this.exitTile = null; this.stairs = null; this.special = null;
      if (tpl.xKind === 'pool') { let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1; this.rows.forEach((row, ty) => [...row].forEach((c, tx) => { if (c === 'X') { x0 = Math.min(x0, tx); x1 = Math.max(x1, tx); y0 = Math.min(y0, ty); y1 = Math.max(y1, ty); } })); this.pool = { x0: x0 * TS, y0: y0 * TS, x1: (x1 + 1) * TS, y1: (y1 + 1) * TS }; }
      this.rows.forEach((row, ty) => [...row].forEach((c, tx) => {
        if (c === 'N') this.npcSpots.push({ x: tx * TS + TS / 2, y: ty * TS + TS / 2 });
        if (c === 'g') this.guestSpots.push({ x: tx * TS + TS / 2, y: ty * TS + TS / 2 });
        if (c === tpl.exitChar) { this.exitTile = { tx, ty }; }
        if (c === 'D' || c === 'R') { /* Tür / Treppe */ }
        if (SOLID.has(c) && c !== '#' && !(this.pool && c === 'X')) this.furn.push(new Furn(c, tx, ty, tpl, this));
        else if (c === 'D') { this.exitDoor = { x: tx * TS + TS / 2, y: ty * TS + TS / 2 }; }
      }));
      this.lamps = []; this.doors = [];
      const isHome = tpl === SIL.data.interiorTemplates.home, freeT = (tx, ty) => { const c = this.tileAt(tx, ty); return (c === '.' || c === ',') && !this.furn.some(f => f.tx === tx && f.ty === ty); };
      if (isHome) {   // Stehlampen neben Sofa und Bett, Zimmertüren in Wandlücken
        const used = new Set();
        for (const f of this.furn) if (f.c === 'Z' || f.c === 'B') {
          const key = f.c + ':' + f.ty + ':' + (f.tx - (this.tileAt(f.tx - 1, f.ty) === f.c ? 1 : 0)); if (used.has(key)) continue;
          let a0 = f.tx, a1 = f.tx; while (this.tileAt(a0 - 1, f.ty) === f.c) a0--; while (this.tileAt(a1 + 1, f.ty) === f.c) a1++;
          const cand = [[a0 - 1, f.ty], [a1 + 1, f.ty]].filter(([x, y]) => freeT(x, y) && !this.lamps.some(l => l.tx === x && l.ty === y));
          if (cand.length) { used.add(f.c + ':' + f.ty + ':' + a0); this.lamps.push({ tx: cand[0][0], ty: cand[0][1], x: cand[0][0] * TS + TS / 2, y: cand[0][1] * TS + TS / 2, kind: f.c === 'B' ? 'bed' : 'floor' }); }
        }
        for (let ty = 1; ty < this.rowsN - 1; ty++) for (let tx = 1; tx < this.cols - 1; tx++) {
          const c = this.tileAt(tx, ty); if (c === '#' || SOLID.has(c) || c === 'D') continue;
          if (this.tileAt(tx - 1, ty) === '#' && this.tileAt(tx + 1, ty) === '#') this.doors.push({ tx, ty, v: false, ang: 0, x: tx * TS + TS / 2, y: ty * TS + TS / 2 });
          else if (this.tileAt(tx, ty - 1) === '#' && this.tileAt(tx, ty + 1) === '#') this.doors.push({ tx, ty, v: true, ang: 0, x: tx * TS + TS / 2, y: ty * TS + TS / 2 });
        }
      }
      this.cam = { bounds: { x: 0, y: 0, w: this.w, h: this.h } };
      this.spawn = this.spawnNear(this.exitTile);
      this.makeCache();
    }
    tileAt(tx, ty) { if (ty < 0 || ty >= this.rowsN || tx < 0 || tx >= this.cols) return '#'; return this.rows[ty][tx] || '#'; }
    spawnNear(t, prefer) {
      const cand = [[0, -1], [-1, 0], [1, 0], [0, 1]];
      for (const [dx, dy] of cand) { const c = this.tileAt(t.tx + dx, t.ty + dy); if (!SOLID.has(c)) return { x: (t.tx + dx) * TS + TS / 2, y: (t.ty + dy) * TS + TS / 2 }; }
      return { x: t.tx * TS + TS / 2, y: t.ty * TS + TS / 2 };
    }
    spawnAt(ch) { for (let ty = 0; ty < this.rowsN; ty++) { const tx = this.rows[ty].indexOf(ch); if (tx >= 0) return this.spawnNear({ tx, ty }); } return this.spawn; }
    blocked(x, y, r) {
      if (this.pool && SIL.G && SIL.G.swim && SIL.G.swim.on) { const q = this.pool, m = r - 3; return !(x - m >= q.x0 && x + m <= q.x1 && y - m >= q.y0 && y + m <= q.y1); }
      const x0 = Math.floor((x - r) / TS), x1 = Math.floor((x + r) / TS), y0 = Math.floor((y - r) / TS), y1 = Math.floor((y + r) / TS);
      for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
        const c = this.tileAt(tx, ty); if (!SOLID.has(c)) continue;
        const rx = tx * TS, ry = ty * TS; const nx = U.clamp(x, rx, rx + TS), ny = U.clamp(y, ry, ry + TS);
        if ((nx - x) * (nx - x) + (ny - y) * (ny - y) < r * r) return true;
      }
      return false;
    }
    // nächstes interaktives Objekt (Mittelpunkt-Abstand)
    nearest(x, y, maxD) {
      let best = null, bd = maxD || 56;
      if (this.pool) { const q = this.pool, sw = SIL.G && SIL.G.swim && SIL.G.swim.on; if (sw) { const m = Math.min(x - q.x0, q.x1 - x, y - q.y0, q.y1 - y); return m < 30 ? { act: 'special', special: 'poolexit' } : null; } const dx = Math.max(q.x0 - x, 0, x - q.x1), dy = Math.max(q.y0 - y, 0, y - q.y1); if (Math.hypot(dx, dy) < 34) best = { act: 'special', special: 'pool' }, bd = 34; }
      const test = (cx, cy, obj) => { const d = Math.hypot(cx - x, cy - y); if (d < bd) { bd = d; best = obj; } };
      for (const f of this.furn) { const a = ACT[f.c]; if (a) { if (f.c === 'c' || f.c === 'X' || f.c === 'Y' || f.c === 'J' || f.c === 'S' || f.c === 'C' || f.c === 'F' || f.c === 'K' || f.c === 'B' || f.c === 'W' || f.c === 'L' || f.c === 'Z' || f.c === 'A' || f.c === 'R') test(f.x + TS / 2, f.y + TS / 2 + 4, { act: a, f, special: f.c === 'X' ? this.tpl.xKind || 'special' : (f.c === 'Y' || f.c === 'J') ? (this.tpl.xKinds || {})[f.c] || 'special' : null }); } }
      for (const l of this.lamps || []) test(l.x, l.y, { act: 'lamp', lamp: l });
      if (this.exitDoor) test(this.exitDoor.x, this.exitDoor.y, { act: 'exit' });
      return best;
    }
    makeCache() {
      const c = this.cache = document.createElement('canvas'); c.width = this.w; c.height = this.h; const g = c.getContext('2d'), t = this.tpl;
      for (let ty = 0; ty < this.rowsN; ty++) for (let tx = 0; tx < this.cols; tx++) {
        const ch = this.rows[ty][tx];
        if (ch === '#') continue;
        g.fillStyle = ch === ',' ? t.floor[1] : t.floor[0]; g.fillRect(tx * TS, ty * TS, TS, TS);
        g.fillStyle = 'rgba(0,0,0,.05)'; if ((tx + ty) % 2 === 0) g.fillRect(tx * TS, ty * TS, TS, TS);
        if (t.floorFx === 'disco' && ch === ',') { g.fillStyle = ['#5a2a8a', '#2a5a9a', '#8a2a6a', '#2a8a7a'][(tx * 3 + ty * 5) % 4]; g.fillRect(tx * TS, ty * TS, TS, TS); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(tx * TS + 4, ty * TS + 4, TS - 8, TS - 8); }
        if (ch === 'g' && t.gDraw === 'cinema') { g.fillStyle = '#8a1f2f'; g.beginPath(); g.roundRect ? g.roundRect(tx * TS + 6, ty * TS + 8, TS - 12, TS - 14, 6) : g.rect(tx * TS + 6, ty * TS + 8, TS - 12, TS - 14); g.fill(); g.fillStyle = '#a62a3c'; g.fillRect(tx * TS + 8, ty * TS + 6, TS - 16, 8); }
        if (ch === 'g' && t.gDraw === 'deck') { g.fillStyle = '#e8b64a'; g.fillRect(tx * TS + 6, ty * TS + 10, TS - 12, TS - 18); g.fillStyle = '#fff'; g.fillRect(tx * TS + 6, ty * TS + 16, TS - 12, 4); }
        g.strokeStyle = 'rgba(0,0,0,.06)'; g.strokeRect(tx * TS + .5, ty * TS + .5, TS - 1, TS - 1);
        if (ch === 'D') { g.fillStyle = '#5b4a3a'; g.fillRect(tx * TS, ty * TS, TS, TS); g.fillStyle = '#e8b64a'; g.fillRect(tx * TS + 8, ty * TS + 6, TS - 16, 5); }
      }
      for (let ty = 0; ty < this.rowsN; ty++) for (let tx = 0; tx < this.cols; tx++) {
        if (this.rows[ty][tx] !== '#') continue;
        const south = this.tileAt(tx, ty + 1) !== '#';
        g.fillStyle = t.wall; g.fillRect(tx * TS, ty * TS, TS, TS);
        g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(tx * TS, ty * TS, TS, 6);
        if (south) { g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(tx * TS, ty * TS + TS - 10, TS, 10); }
      }
    }
    collect(v, out) { for (const f of this.furn) out.push(f); }
    render(ctx, cam, env) {
      ctx.fillStyle = '#10151b'; ctx.fillRect(cam.x - cam.vw, cam.y - cam.vh, cam.vw * 2 + this.w, cam.vh * 2 + this.h);
      ctx.drawImage(this.cache, 0, 0);
      if (this.pool && SIL.swim) SIL.swim.drawWater(ctx, this);
    }
    overlay(ctx, W, H, env) {
      if (this.pool && SIL.swim && SIL.swim.active()) SIL.swim.hud(ctx, W, H);
      const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75);
      g.addColorStop(0, 'rgba(255,225,170,0)'); g.addColorStop(1, 'rgba(10,6,0,.5)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
  }
  SIL.IndoorScene = IndoorScene;
})();
