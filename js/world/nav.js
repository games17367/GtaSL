/* Fußgänger-Navigationsgraph: Gehsteige entlang der Straßen, Gitter auf Plätzen, Türknoten – A*-Wegfindung */
(function () {
  'use strict';
  const SIL = window.SIL, U = SIL.util;

  class Nav {
    constructor() { this.x = []; this.y = []; this.adj = []; this.tag = []; this.grid = new Map(); }
    add(x, y, tag) {
      const i = this.x.length; this.x.push(x); this.y.push(y); this.adj.push([]); this.tag.push(tag || '');
      const k = Math.floor(x / 160) + ',' + Math.floor(y / 160);
      let l = this.grid.get(k); if (!l) { l = []; this.grid.set(k, l); } l.push(i);
      return i;
    }
    link(a, b) {
      if (a === b || a < 0 || b < 0) return;
      for (const e of this.adj[a]) if (e.n === b) return;
      const w = Math.hypot(this.x[a] - this.x[b], this.y[a] - this.y[b]);
      this.adj[a].push({ n: b, w }); this.adj[b].push({ n: a, w });
    }
    near(x, y, maxD, filter) {
      maxD = maxD || 400;
      let best = -1, bd = maxD;
      const cx = Math.floor(x / 160), cy = Math.floor(y / 160), R = Math.ceil(maxD / 160);
      for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
        const l = this.grid.get((cx + dx) + ',' + (cy + dy)); if (!l) continue;
        for (const i of l) {
          if (filter && !filter(i)) continue;
          const d = Math.hypot(this.x[i] - x, this.y[i] - y);
          if (d < bd) { bd = d; best = i; }
        }
      }
      return best;
    }
    nearN(x, y, maxD, n) {
      const out = [];
      const cx = Math.floor(x / 160), cy = Math.floor(y / 160), R = Math.ceil(maxD / 160);
      for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
        const l = this.grid.get((cx + dx) + ',' + (cy + dy)); if (!l) continue;
        for (const i of l) { const d = Math.hypot(this.x[i] - x, this.y[i] - y); if (d < maxD) out.push([d, i]); }
      }
      out.sort((a, b) => a[0] - b[0]);
      return out.slice(0, n).map(o => o[1]);
    }
    // Liefert Liste von [x,y] oder null
    path(sx, sy, tx, ty) {
      const s = this.near(sx, sy, 600), t = this.near(tx, ty, 600);
      if (s < 0 || t < 0) return null;
      const N = this.x.length, g = new Float32Array(N).fill(1e9), from = new Int32Array(N).fill(-1), closed = new Uint8Array(N);
      const heap = [[0, s]]; g[s] = 0;
      const h = i => Math.hypot(this.x[i] - this.x[t], this.y[i] - this.y[t]);
      const push = it => { heap.push(it); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
      const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { let l = 2 * i + 1, r = l + 1, m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
      let found = false;
      while (heap.length) {
        const [, c] = pop();
        if (closed[c]) continue; closed[c] = 1;
        if (c === t) { found = true; break; }
        for (const e of this.adj[c]) {
          const ng = g[c] + e.w;
          if (ng < g[e.n]) { g[e.n] = ng; from[e.n] = c; push([ng + h(e.n), e.n]); }
        }
      }
      if (!found) return null;
      const pts = []; for (let c = t; c >= 0; c = from[c]) pts.push([this.x[c], this.y[c]]);
      pts.reverse();
      pts.unshift([sx, sy]); pts.push([tx, ty]);
      return pts;
    }
  }

  Nav.build = function (map) {
    const nav = new Nav();
    const chains = {};
    for (const r of map.roads) {
      const total = r.cum[r.cum.length - 1];
      const n = Math.max(2, Math.round(total / 95));
      const sides = r.sidewalks ? [-1, 1] : [0];
      const ids = { '-1': [], '0': [], '1': [] };
      for (let i = 0; i <= n; i++) {
        const p = U.pointAt(r.pts, r.cum, total * i / n);
        const nx = -Math.sin(p.a), ny = Math.cos(p.a);
        for (const sd of sides) {
          const off = sd * (r.hw + 11);
          ids[sd].push(nav.add(p.x + nx * off, p.y + ny * off, r.id));
        }
        if (r.sidewalks && i % 3 === 0 && i > 0 && i < n) nav.link(ids[-1][i], ids[1][i]);
      }
      for (const sd of sides) for (let i = 1; i < ids[sd].length; i++) nav.link(ids[sd][i - 1], ids[sd][i]);
      if (r.sidewalks) { nav.link(ids[-1][0], ids[1][0]); nav.link(ids[-1][n], ids[1][n]); }
      chains[r.id] = ids;
    }
    // Straßen verschweißen
    for (let i = 0; i < nav.x.length; i++) {
      for (const j of nav.nearN(nav.x[i], nav.y[i], 66, 6)) if (nav.tag[j] !== nav.tag[i]) nav.link(i, j);
    }
    // Gitter auf begehbaren Flächen
    const inSolid = (x, y, a) => {
      for (const b of map.buildings) if (U.pointInRect(x, y, b, 14)) return true;
      if (a.avoid && U.pointInRect(x, y, a.avoid, 14)) return true;
      for (const p of map.props) if (p.solid && Math.hypot(p.x - x, p.y - y) < (p.r || 20) + 18) return true;
      return false;
    };
    for (const a of map.areas) {
      if (!a.walk) continue;
      const sp = 70, ids = new Map();
      for (let y = a.y + 30; y <= a.y + a.h - 10; y += sp) for (let x = a.x + 30; x <= a.x + a.w - 10; x += sp) {
        if (inSolid(x, y, a)) continue;
        ids.set(Math.round((x - a.x) / sp) + ',' + Math.round((y - a.y) / sp), nav.add(x, y, 'area:' + a.id));
      }
      for (const [k, id] of ids) {
        const [gx, gy] = k.split(',').map(Number);
        for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) { const o = ids.get((gx + dx) + ',' + (gy + dy)); if (o !== undefined) nav.link(id, o); }
        for (const j of nav.nearN(nav.x[id], nav.y[id], 90, 4)) if (nav.tag[j].indexOf('area:') !== 0) nav.link(id, j);
      }
      a.nodes = Array.from(ids.values());
    }
    // Türen
    map.doors = [];
    for (const b of map.buildings) {
      const dx = b.x + b.door.x, dy = b.y + b.h + 24;
      const id = nav.add(dx, dy, 'door');
      b.doorNode = id; b.front = { x: dx, y: dy };
      if (b.stub) {
        const sx = b.stub.ex != null ? b.stub.ex : b.stub.x, sy = b.stub.ey != null ? b.stub.ey : b.stub.y; const s = nav.add(sx, sy, 'stub');
        nav.link(id, s);
        for (const j of nav.nearN(sx, sy, 110, 6).filter(j => nav.tag[j] !== 'stub' && nav.tag[j] !== 'door').slice(0, 2)) nav.link(s, j);
      }
      for (const j of nav.nearN(dx, dy, 150, 2)) nav.link(id, j);
      map.doors.push({ b, x: dx, y: dy });
    }
    // größte zusammenhängende Komponente bestimmen -> b.reachable
    const comp = new Int32Array(nav.x.length).fill(-1), sizes = [];
    for (let i = 0; i < nav.x.length; i++) if (comp[i] < 0) {
      const st = [i]; comp[i] = sizes.length; let c = 0;
      while (st.length) { const a = st.pop(); c++; for (const e of nav.adj[a]) if (comp[e.n] < 0) { comp[e.n] = comp[i]; st.push(e.n); } }
      sizes.push(c);
    }
    const main = sizes.indexOf(Math.max.apply(null, sizes));
    for (const b of map.buildings) b.reachable = comp[b.doorNode] === main;
    return nav;
  };

  SIL.Nav = Nav;
})();
