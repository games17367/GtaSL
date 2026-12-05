/* Außenszene: Kollision, Masken (Wasser/Untergrund/Fels), Rendering der Karte */
(function () {
  'use strict';
  const SIL = window.SIL, U = SIL.util, D = SIL.draw;
  const TAU = Math.PI * 2;
  const CELL = 256, MC = 8; // Hash-Zelle, Masken-Zelle

  class Tree { constructor(t) { Object.assign(this, t); this.sort = true; } draw(ctx, env) { D.drawTree(ctx, this, env.snow); } }
  class Prop { constructor(p) { Object.assign(this, p); } draw(ctx, env) { D.prop(ctx, this, env); } }
  class StaticCar { constructor(c) { Object.assign(this, c); this.dmg = 0; } draw(ctx) { D.car(ctx, this); } }

  class OutdoorScene {
    constructor(map, opts) {
      opts = opts || {};
      this.kind = 'out'; this.map = map; this.id = map.id; this.w = map.w; this.h = map.h;
      this.tex = null; this.detail = null;
      this.rects = []; this.grid = new Map(); this.treeGrid = new Map();
      this.sortables = [];
      this.buildings = map.buildings;
      for (const b of map.buildings) { this.addRect(b); b.sortY = b.y + b.h; }
      this.trees = map.trees.map(t => new Tree(t));
      for (const t of this.trees) { this.putGrid(this.treeGrid, t.x, t.y, t); }
      this.props = map.props.map(p => new Prop(p));
      for (const p of this.props) { if (p.solid) this.addRect({ x: p.x - (p.r || 14), y: p.y - (p.r || 14), w: (p.r || 14) * 2, h: (p.r || 14) * 2 }); if (p.t === 'pump') this.addRect({ x: p.x - 8, y: p.y - 20, w: 16, h: 24 }); }
      this.cars = map.cars.map((c, i) => new StaticCar(Object.assign({}, c, c.type === 'hatch' ? (i % 19 === 3 ? { type: 'sport', color: ['#c21f1f', '#e8c21a', '#1f5fb0', '#f2f2f2', '#15171a'][i % 5] } : i % 6 === 1 ? { type: 'suv', color: ['#2b3d57', '#555', '#e6e6e0', '#3d6a45', '#222'][i % 5] } : i % 7 === 4 ? { type: 'sedan', color: ['#8a2a2a', '#c9c9c9', '#223', '#a68a4a'][i % 4] } : {}) : {})));
      for (const c of this.cars) this.addRect(c.rect);
      this.buildMasks();
      this.nav = SIL.Nav.build(map);
      this.doors = map.doors;
      this.bldById = {}; for (const b of map.buildings) this.bldById[b.id] = b;
      if (opts.texture !== false && typeof document !== 'undefined') this.buildTexture();
    }
    addRect(r) {
      this.rects.push(r);
      for (let cy = Math.floor(r.y / CELL); cy <= Math.floor((r.y + r.h) / CELL); cy++) for (let cx = Math.floor(r.x / CELL); cx <= Math.floor((r.x + r.w) / CELL); cx++) {
        const k = cx + ',' + cy; let l = this.grid.get(k); if (!l) { l = []; this.grid.set(k, l); } l.push(r);
      }
    }
    removeRect(r) {
      const i = this.rects.indexOf(r); if (i >= 0) this.rects.splice(i, 1);
      for (let cy = Math.floor(r.y / CELL); cy <= Math.floor((r.y + r.h) / CELL); cy++) for (let cx = Math.floor(r.x / CELL); cx <= Math.floor((r.x + r.w) / CELL); cx++) { const l = this.grid.get(cx + ',' + cy); if (l) { const j = l.indexOf(r); if (j >= 0) l.splice(j, 1); } }
    }
    putGrid(g, x, y, o) { const k = Math.floor(x / CELL) + ',' + Math.floor(y / CELL); let l = g.get(k); if (!l) { l = []; g.set(k, l); } l.push(o); }

    buildMasks() {
      const m = this.map, gw = Math.ceil(this.w / MC), gh = Math.ceil(this.h / MC);
      this.gw = gw; this.gh = gh;
      this.water = new Uint8Array(gw * gh); this.surf = new Uint8Array(gw * gh);
      const stamp = (mask, x, y, r, v, onlyLower) => {
        const x0 = Math.max(0, Math.floor((x - r) / MC)), x1 = Math.min(gw - 1, Math.floor((x + r) / MC));
        const y0 = Math.max(0, Math.floor((y - r) / MC)), y1 = Math.min(gh - 1, Math.floor((y + r) / MC));
        for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) {
          const dx = cx * MC + MC / 2 - x, dy = cy * MC + MC / 2 - y;
          if (dx * dx + dy * dy <= r * r) { const i = cy * gw + cx; if (!onlyLower || mask[i] < v) mask[i] = v; }
        }
      };
      const walk = (pts, step, fn) => { const cum = U.cum(pts), tot = cum[cum.length - 1]; for (let s = 0; s <= tot; s += step) { const p = U.pointAt(pts, cum, s); fn(p.x, p.y); } };
      walk(m.river.pts, 8, (x, y) => stamp(this.water, x, y, m.river.w / 2, 1));
      for (const b of m.bridges) { const x0 = Math.floor(b.x / MC), x1 = Math.floor((b.x + b.w) / MC), y0 = Math.floor(b.y / MC), y1 = Math.floor((b.y + b.h) / MC); for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) if (cx >= 0 && cy >= 0 && cx < gw && cy < gh) this.water[cy * gw + cx] = 0; }
      // Untergrund: 2 = Gehsteig/Weg/Platz, 1 = Asphalt, 3 = Parkplatz
      for (const r of m.roads) if (r.sidewalks) walk(r.pts, 8, (x, y) => stamp(this.surf, x, y, r.hw + 22, 2));
      for (const r of m.roads) if (!(r.type === 'main' || r.type === 'street')) walk(r.pts, 8, (x, y) => stamp(this.surf, x, y, r.hw + 1, 2));
      for (const r of m.roads) if (r.type === 'main' || r.type === 'street') walk(r.pts, 8, (x, y) => stamp(this.surf, x, y, r.hw, 1));
      for (const a of m.areas) { if (a.type === 'plaza' || a.type === 'platform' || a.type === 'plazaflat' || a.type === 'parking' || a.type === 'pumps') { for (let y = a.y; y < a.y + a.h; y += MC) for (let x = a.x; x < a.x + a.w; x += MC) { const cx = Math.floor(x / MC), cy = Math.floor(y / MC); if (cx >= 0 && cy >= 0 && cx < gw && cy < gh) this.surf[cy * gw + cx] = a.type === 'parking' || a.type === 'pumps' ? 3 : 2; } } }
      // Fels / unpassierbares Gelände (grob, 32-px-Raster)
      const RC = 32, rw = Math.ceil(this.w / RC), rh = Math.ceil(this.h / RC);
      this.rc = RC; this.rw = rw; this.rh = rh; this.rock = new Uint8Array(rw * rh);
      for (let cy = 0; cy < rh; cy++) for (let cx = 0; cx < rw; cx++) { const e = m.elev(cx * RC + RC / 2, cy * RC + RC / 2); this.rock[cy * rw + cx] = e > 0.7 ? 1 : 0; }
    }
    buildTexture() {
      const m = this.map;
      this.tex = SIL.terrain.make({ w: m.w, h: m.h, scale: 8, seed: m.seed, elev: m.elev });
    }
    waterAt(x, y) { const cx = Math.floor(x / MC), cy = Math.floor(y / MC); if (cx < 0 || cy < 0 || cx >= this.gw || cy >= this.gh) return false; return this.water[cy * this.gw + cx] === 1; }
    surfaceAt(x, y) { const cx = Math.floor(x / MC), cy = Math.floor(y / MC); if (cx < 0 || cy < 0 || cx >= this.gw || cy >= this.gh) return 0; return this.surf[cy * this.gw + cx]; }
    rockAt(x, y) { const cx = Math.floor(x / this.rc), cy = Math.floor(y / this.rc); if (cx < 0 || cy < 0 || cx >= this.rw || cy >= this.rh) return true; return this.rock[cy * this.rw + cx] === 1; }

    blocked(x, y, r, ignoreRect) {
      if (x < r + 24 || y < r + 24 || x > this.w - r - 24 || y > this.h - r - 24) return true;
      if (y < 330 || y > this.h - 330) return true;
      if (this.rockAt(x, y)) return true;
      if (this.waterAt(x, y) || (r > 4 && (this.waterAt(x + r, y) || this.waterAt(x - r, y) || this.waterAt(x, y + r) || this.waterAt(x, y - r)))) return true;
      const x0 = Math.floor((x - r) / CELL), x1 = Math.floor((x + r) / CELL), y0 = Math.floor((y - r) / CELL), y1 = Math.floor((y + r) / CELL);
      for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) {
        const k = cx + ',' + cy;
        const rl = this.grid.get(k);
        if (rl) for (const rc of rl) {
          if (rc === ignoreRect) continue;
          const nx = x < rc.x ? rc.x : x > rc.x + rc.w ? rc.x + rc.w : x, ny = y < rc.y ? rc.y : y > rc.y + rc.h ? rc.y + rc.h : y;
          if ((nx - x) * (nx - x) + (ny - y) * (ny - y) < r * r) return true;
        }
        const tl = this.treeGrid.get(k);
        if (tl) for (const t of tl) { const dx = t.x - x, dy = t.y - y, rr = r + 6; if (dx * dx + dy * dy < rr * rr) return true; }
      }
      return false;
    }

    // Sortierbare Objekte im Sichtfeld sammeln
    collect(v, out) {
      const x0 = Math.floor((v.x0 - 100) / CELL), x1 = Math.floor((v.x1 + 100) / CELL), y0 = Math.floor((v.y0 - 140) / CELL), y1 = Math.floor((v.y1 + 140) / CELL);
      for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) {
        const tl = this.treeGrid.get(cx + ',' + cy);
        if (tl) for (const t of tl) if (t.x > v.x0 - 80 && t.x < v.x1 + 80 && t.y > v.y0 - 80 && t.y < v.y1 + 120) { t.sy = t.y; out.push(t); }
      }
      for (const p of this.props) if (p.x > v.x0 - 80 && p.x < v.x1 + 80 && p.y > v.y0 - 80 && p.y < v.y1 + 120) { p.sy = p.y + 2; out.push(p); }
      for (const c of this.cars) if (c.x > v.x0 - 100 && c.x < v.x1 + 100 && c.y > v.y0 - 100 && c.y < v.y1 + 100) { c.sy = c.y; out.push(c); }
    }

    /* ---------------- Rendering ---------------- */
    render(ctx, cam, env) {
      const v = cam.view(80), m = this.map;
      // Boden
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      if (this.tex) {
        const s = this.tex.scale, sx = Math.max(0, Math.floor(v.x0 / s) - 1), sy = Math.max(0, Math.floor(v.y0 / s) - 1);
        const ex = Math.min(this.tex.w, Math.ceil(v.x1 / s) + 1), ey = Math.min(this.tex.h, Math.ceil(v.y1 / s) + 1);
        if (ex > sx && ey > sy) ctx.drawImage(this.tex.canvas, sx, sy, ex - sx, ey - sy, sx * s, sy * s, (ex - sx) * s, (ey - sy) * s);
      } else { ctx.fillStyle = '#9aab6b'; ctx.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0); }
      if (!this.detail) this.detail = SIL.terrain.detailPattern(ctx, 5);
      if (cam.zoom > 0.7) { ctx.fillStyle = this.detail; ctx.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0); }
      // Felder
      for (const f of m.fields) {
        if (f.x > v.x1 || f.x + f.w < v.x0 || f.y > v.y1 || f.y + f.h < v.y0) continue;
        ctx.fillStyle = f.c1; ctx.fillRect(f.x, f.y, f.w, f.h);
        ctx.fillStyle = f.c2;
        if (f.vert) for (let x = f.x; x < f.x + f.w; x += 28) ctx.fillRect(x, f.y, 14, f.h); else for (let y = f.y; y < f.y + f.h; y += 28) ctx.fillRect(f.x, y, f.w, 14);
        ctx.strokeStyle = 'rgba(70,90,40,.35)'; ctx.lineWidth = 2; ctx.strokeRect(f.x, f.y, f.w, f.h);
      }
      // Schnee auf dem Boden
      if (env.snow > 0.04) { ctx.fillStyle = 'rgba(244,247,252,' + (env.snow * 0.62) + ')'; ctx.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0); }
      // Fluss
      const rp = m.river.pts;
      const stroke = (pts, w, col, dash) => { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.lineWidth = w; ctx.strokeStyle = col; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.setLineDash(dash || []); ctx.stroke(); ctx.setLineDash([]); };
      const vis = pts => { // sichtbare Teilkette (grob)
        let a = 0, b = pts.length - 1; while (a < pts.length - 1 && pts[a + 1][0] < v.x0 - 200) a++; while (b > 0 && pts[b - 1][0] > v.x1 + 200) b--; return pts.slice(Math.max(0, a - 1), Math.min(pts.length, b + 2));
      };
      if (v.y1 > 4100 && v.y0 < 4800) {
        const seg = vis(rp);
        stroke(seg, 118, 'rgba(176,164,128,.8)'); stroke(seg, 96, '#8fa9a0'); stroke(seg, 84, '#5ea9b6');
        stroke(seg, 56, 'rgba(120,200,210,.55)'); stroke(seg, 3, 'rgba(255,255,255,.55)', [26, 40]);
        ctx.lineDashOffset = -env.t * 18; stroke(seg, 2, 'rgba(255,255,255,.4)', [14, 60]); ctx.lineDashOffset = 0;
      }
      // Gleis
      if (v.y1 > 4850 && v.y0 < 5150) {
        const seg = vis(m.rails.pts);
        stroke(seg, 56, 'rgba(110,104,92,.9)'); stroke(seg, 40, '#8d887a'); stroke(seg, 30, '#5b5348', [4, 12]);
        const off = (pts, d) => pts.map(p => [p[0], p[1] + d]);
        stroke(off(seg, -7), 2.5, '#d0d3d6'); stroke(off(seg, 7), 2.5, '#d0d3d6');
      }
      // Straßen: Gehsteig, Einfassung, Asphalt
      const roads = m.roads;
      const roadVis = r => { for (const p of r.pts) if (p[0] > v.x0 - 150 && p[0] < v.x1 + 150 && p[1] > v.y0 - 150 && p[1] < v.y1 + 150) return true; return false; };
      const visible = roads.filter(roadVis);
      // Reihenfolge: erst Rad-/Fuß-/Wanderwege, dann Gehsteige, Einfassung, Asphalt – so liegen Straßen immer OBEN und Wege laufen nie über die Fahrbahn
      const isCar = r => r.type === 'main' || r.type === 'street';
      for (const r of visible) {
        if (isCar(r)) continue;
        if (r.type === 'cycle') { stroke(r.pts, r.w + 4, 'rgba(70,60,40,.35)'); stroke(r.pts, r.w, '#b98a6a'); }
        else if (r.type === 'path') stroke(r.pts, r.w, '#c4b79a');
        else stroke(r.pts, r.w, '#a8946a');
      }
      for (const r of visible) if (r.sidewalks) stroke(r.pts, r.w + 22, env.snow > 0.1 ? '#d5d8d8' : '#b9b5aa');
      for (const r of visible) if (isCar(r)) stroke(r.pts, r.w + 5, '#474a4f');
      for (const r of visible) {
        if (r.type === 'main') stroke(r.pts, r.w, env.wet ? '#4a4e55' : '#5d6168');
        else if (r.type === 'street') stroke(r.pts, r.w, env.wet ? '#5a5e64' : '#6e7278');
      }
      // Markierungen
      for (const r of visible) {
        if (r.type === 'main') { stroke(r.pts, 3.5, 'rgba(255,255,255,.95)', [38, 30]); stroke(r.pts.map(p => p), 0, 'rgba(0,0,0,0)'); }
        if (r.type === 'street' && r.w >= 44) stroke(r.pts, 2, 'rgba(255,255,255,.55)', [20, 26]);
      }
      if (visible.some(r => r.type === 'main')) this.edgeLines(ctx, roads[0], v);
      // Flächen
      for (const a of m.areas) {
        if (a.x > v.x1 || a.x + a.w < v.x0 || a.y > v.y1 || a.y + a.h < v.y0 || a.hidden) continue;
        this.drawArea(ctx, a, env, cam);
      }
      // Brücken
      for (const b of m.bridges) {
        if (b.x > v.x1 || b.x + b.w < v.x0 || b.y > v.y1 || b.y + b.h < v.y0) continue;
        ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.fillRect(b.x + 5, b.y + 6, b.w, b.h);
        ctx.fillStyle = b.w > 60 ? '#6d7177' : '#a8998a'; ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.fillStyle = '#c9c9c4'; ctx.fillRect(b.x - 2, b.y, 5, b.h); ctx.fillRect(b.x + b.w - 3, b.y, 5, b.h);
      }
      // Zebrastreifen
      for (const c of m.crosswalks) {
        if (c.x < v.x0 - 80 || c.x > v.x1 + 80 || c.y < v.y0 - 80 || c.y > v.y1 + 80) continue;
        ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.a); ctx.fillStyle = 'rgba(255,255,255,.88)';
        for (let i = -c.len / 2 + 4; i < c.len / 2; i += 12) ctx.fillRect(-9, i, 18, 6.5);
        ctx.restore();
      }
      // Hauszugänge
      ctx.strokeStyle = '#b9b3a4'; ctx.lineWidth = 11; ctx.lineCap = 'round';
      for (const b of this.buildings) {
        if (!b.stub || b.x > v.x1 || b.x + b.w < v.x0 || b.y > v.y1 + 300 || b.y + b.h < v.y0 - 300) continue;
        const dx = b.x + b.door.x, dy = b.y + b.h;
        ctx.beginPath(); ctx.moveTo(dx, dy); ctx.lineTo(dx, dy + 14); ctx.lineTo(b.stub.ex != null ? b.stub.ex : b.stub.x, b.stub.ey != null ? b.stub.ey : b.stub.y); ctx.stroke();
      }
      // Gebäude (nach Unterkante sortiert)
      if (this.groundOnly) return;
      const bl = [];
      for (const b of this.buildings) if (b.x < v.x1 + 40 && b.x + b.w > v.x0 - 40 && b.y < v.y1 + 60 && b.y + b.h > v.y0 - 80) bl.push(b);
      bl.sort((a, b) => a.sortY - b.sortY);
      for (const b of bl) { D.building(ctx, b, env); this.extra(ctx, b, env); }
    }
    edgeLines(ctx, r, v) {
      const pts = r.pts; const L = [], R = [];
      for (let i = 0; i < pts.length; i++) {
        if (pts[i][0] < v.x0 - 200 || pts[i][0] > v.x1 + 200) continue;
        const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
        const nx = -Math.sin(ang), ny = Math.cos(ang), o = r.hw - 5;
        L.push([pts[i][0] + nx * o, pts[i][1] + ny * o]); R.push([pts[i][0] - nx * o, pts[i][1] - ny * o]);
      }
      for (const arr of [L, R]) { if (arr.length < 2) continue; ctx.beginPath(); ctx.moveTo(arr[0][0], arr[0][1]); for (let i = 1; i < arr.length; i++) ctx.lineTo(arr[i][0], arr[i][1]); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.stroke(); }
    }
    extra(ctx, b, env) {
      if (b.place === 'bahnhof') { /* Vordach */ ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.fillRect(b.x - 6, b.y + b.h, b.w + 12, 12); }
    }
    drawArea(ctx, a, env, cam) {
      switch (a.type) {
        case 'plaza': {
          ctx.fillStyle = env.snow > 0.2 ? '#e4e3de' : '#cfc7b6'; ctx.fillRect(a.x, a.y, a.w, a.h);
          ctx.strokeStyle = 'rgba(120,110,90,.35)'; ctx.lineWidth = 1;
          for (let x = a.x; x <= a.x + a.w; x += 38) { ctx.beginPath(); ctx.moveTo(x, a.y); ctx.lineTo(x, a.y + a.h); ctx.stroke(); }
          for (let y = a.y; y <= a.y + a.h; y += 38) { ctx.beginPath(); ctx.moveTo(a.x, y); ctx.lineTo(a.x + a.w, y); ctx.stroke(); }
          break;
        }
        case 'parking': {
          ctx.fillStyle = '#6a6e74'; ctx.fillRect(a.x, a.y, a.w, a.h);
          ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 2;
          for (let x = a.x + 6; x <= a.x + a.w; x += 52) { ctx.beginPath(); ctx.moveTo(x, a.y + 4); ctx.lineTo(x, a.y + 84); ctx.stroke(); }
          break;
        }
        case 'platform': ctx.fillStyle = '#b4b1a8'; ctx.fillRect(a.x, a.y, a.w, a.h); ctx.fillStyle = '#f2c200'; ctx.fillRect(a.x, a.y + a.h - 4, a.w, 3); break;
        case 'pitch': {
          ctx.fillStyle = '#5f9a4a'; ctx.fillRect(a.x, a.y, a.w, a.h);
          ctx.fillStyle = '#69a554'; for (let x = a.x; x < a.x + a.w; x += 50) ctx.fillRect(x, a.y, 25, a.h);
          ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 2; ctx.strokeRect(a.x + 8, a.y + 8, a.w - 16, a.h - 16);
          ctx.beginPath(); ctx.moveTo(a.x + a.w / 2, a.y + 8); ctx.lineTo(a.x + a.w / 2, a.y + a.h - 8); ctx.stroke(); ctx.beginPath(); ctx.arc(a.x + a.w / 2, a.y + a.h / 2, 28, 0, TAU); ctx.stroke();
          break;
        }
        case 'park': ctx.fillStyle = env.snow > 0.2 ? '#dfe8d8' : '#9ab86f'; ctx.fillRect(a.x, a.y, a.w, a.h); ctx.strokeStyle = 'rgba(80,60,30,.6)'; ctx.lineWidth = 4; ctx.strokeRect(a.x, a.y, a.w, a.h); break;
        case 'churchyard': ctx.fillStyle = 'rgba(170,160,140,.55)'; ctx.fillRect(a.x, a.y, a.w, a.h); ctx.strokeStyle = '#6b5b4a'; ctx.lineWidth = 3; ctx.strokeRect(a.x, a.y, a.w, a.h); break;
        case 'pumps': {
          ctx.fillStyle = '#8b8f94'; ctx.fillRect(a.x, a.y, a.w, a.h);
          ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(a.x + 8, a.y + 8, a.w - 4, 30);
          break;
        }
        default: break;
      }
    }

    // Vereinfachte Karte für Minimap / Kartenansicht
    buildMini(scale) {
      const m = this.map, cv = document.createElement('canvas');
      cv.width = Math.ceil(m.w * scale); cv.height = Math.ceil(m.h * scale);
      const c = cv.getContext('2d'); c.scale(scale, scale);
      if (this.tex) { c.imageSmoothingEnabled = true; c.drawImage(this.tex.canvas, 0, 0, m.w, m.h); } else { c.fillStyle = '#9aab6b'; c.fillRect(0, 0, m.w, m.h); }
      c.fillStyle = 'rgba(30,70,40,.55)'; for (const t of this.trees) { if (t.k === 'spruce') c.fillRect(t.x - 12, t.y - 12, 24, 24); }
      const stroke = (pts, w, col) => { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.lineWidth = w; c.strokeStyle = col; c.lineJoin = 'round'; c.stroke(); };
      stroke(m.river.pts, 90, '#5ea9b6');
      stroke(m.rails.pts, 14, '#6b665c');
      const mw = r => Math.max(r.w + 16, 24 / Math.max(scale * 8, 1));
      for (const r of m.roads) if (r.type !== 'main' && r.type !== 'street') stroke(r.pts, mw(r), '#d8c9a0');   // Wege zuerst, Straßen liegen darüber
      for (const r of m.roads) if (r.type === 'street') stroke(r.pts, mw(r), '#ffffff');
      for (const r of m.roads) if (r.type === 'main') stroke(r.pts, mw(r), '#f1d98a');
      for (const a of m.areas) if (!a.hidden && a.type !== 'churchyard') { c.fillStyle = a.type === 'park' ? '#7fa65a' : a.type === 'pitch' ? '#4f8f3e' : '#d4cfc4'; c.fillRect(a.x, a.y, a.w, a.h); }
      for (const b of m.buildings) { c.fillStyle = b.place ? (SIL.data.places[b.place].color || '#a55') : '#b9a58c'; c.fillRect(b.x - 6, b.y - 6, b.w + 12, b.h + 12); }
      return cv;
    }
  }
  SIL.OutdoorScene = OutdoorScene;
})();
