/* Kleine Lienz-Karte (stilisiert, 4200 × 3000 px): Kroll-Büro, Lager, Bahnhof, Imbiss.
   Erreichbar über die B100 nach Osten (Auto) oder per Zug. */
(function () {
  'use strict';
  const SIL = window.SIL, U = SIL.util;
  SIL.maps.lienz = function build() {
    const W = 4200, H = 3000, SEED = 31, rng = U.rng(4242);
    const map = {
      id: 'lienz', name: 'Lienz', w: W, h: H, seed: SEED, river: null, roads: [], rails: null, bridges: [], buildings: [], areas: [], props: [], cars: [], crosswalks: [], fields: [], trees: [], busStops: [], candidates: [],
      exits: { west: { x: 60 } }, elev: (x, y) => { const e = 0.16 + 0.5 * Math.max(0, (700 - y) / 700) + 0.4 * Math.max(0, (y - 2300) / 700); return U.clamp(e + (U.vnoise(x / 400, y / 400, SEED) - 0.5) * 0.12, 0.02, 0.95); }
    };
    map.river = { pts: U.spline([[-300, 2520], [1200, 2480], [2400, 2540], [3600, 2500], [4500, 2520]], 30), w: 84 };
    map.rails = { pts: U.spline([[-300, 2080], [1500, 2070], [3000, 2080], [4500, 2075]], 60) };
    const road = (id, name, type, w0, pts, extra) => { const w = type === 'main' ? Math.round(w0 * 1.2) : type === 'street' ? Math.round(w0 * 1.3) : w0; const r = Object.assign({ id, name, type, w, hw: w / 2, pts: U.spline(pts, 30) }, extra || {}); r.cum = U.cum(r.pts); map.roads.push(r); return r; };
    const b100 = road('b100', 'Drautalstraße (B100)', 'main', 90, [[-300, 1330], [1000, 1320], [2000, 1310], [3000, 1320], [4500, 1330]]);
    road('bahnhofstr', 'Bahnhofstraße', 'street', 56, [[1900, 1330], [1900, 1700], [1900, 1980]], { sidewalks: true });
    road('firmastr', 'Gewerbestraße', 'street', 48, [[3000, 1330], [3000, 1700], [3000, 1950]], { sidewalks: true });
    road('nord1', 'Hauptplatz-Gasse', 'street', 44, [[1300, 1330], [1300, 1000], [1300, 700]], { sidewalks: true });
    road('nord2', 'Kirchgasse', 'street', 44, [[2300, 1330], [2300, 1000], [2300, 700]], { sidewalks: true });
    road('lagerstr', 'Lagerweg', 'street', 44, [[3000, 1790], [3400, 1800], [3800, 1810]], { sidewalks: true });
    // Straßen-Segmente für roadGap
    const segs = []; for (const r of map.roads) for (let i = 0; i < r.pts.length - 1; i++) segs.push({ r, ax: r.pts[i][0], ay: r.pts[i][1], bx: r.pts[i + 1][0], by: r.pts[i + 1][1] });
    map.roadGap = (x, y, only) => { let best = 1e9, bs = null; for (const s of segs) { if (only && !only(s.r)) continue; const d = U.segDist(x, y, s.ax, s.ay, s.bx, s.by); const g = d.d - s.r.hw; if (g < best) { best = g; bs = { r: s.r, x: d.x, y: d.y }; } } return { gap: best, seg: bs }; };
    map.riverGap = (x, y) => U.nearestOnPoly(map.river.pts, x, y).d - 42;
    const yAt = x => { const p = b100.pts; for (let i = 0; i < p.length - 1; i++) { if (x >= p[i][0] && x <= p[i + 1][0]) { const t = (x - p[i][0]) / ((p[i + 1][0] - p[i][0]) || 1); return p[i][1] + (p[i + 1][1] - p[i][1]) * t; } } return 1330; };
    map.b100y = yAt;
    const WALLS = ['#eadfc8', '#f1ece0', '#e6d6b0', '#dccfb4', '#efe3cf'], ROOFS = ['#9a4a32', '#8a4030', '#6f4e37', '#5d6168', '#a5532f'];
    let nid = 0;
    const occ = [];
    const free = r => !occ.some(o => U.rectsOverlap(o, r, 14)) && map.roadGap(r.x + r.w / 2, r.y + r.h / 2).gap > 24 && map.roadGap(r.x, r.y).gap > 16 && map.roadGap(r.x + r.w, r.y + r.h).gap > 16 && map.roadGap(r.x + r.w, r.y).gap > 16 && map.roadGap(r.x, r.y + r.h).gap > 16 && map.riverGap(r.x + r.w / 2, r.y + r.h / 2) > 60;
    const addB = o => {
      const b = Object.assign({ id: 'l' + (nid++), fh: 26, kind: 'house', door: { x: o.w / 2 }, look: { type: 'gable', wall: U.pick(rng, WALLS), roof: U.pick(rng, ROOFS), trim: '#fffdf5', door: '#5b3a24' }, chimney: rng() < 0.5 }, o);
      occ.push({ x: b.x, y: b.y, w: b.w, h: b.h }); map.buildings.push(b); return b;
    };
    const cx = (x, w) => x - w / 2;
    // Orte
    const firma = addB({ place: 'firma', kind: 'office', x: cx(2740, 260), y: 1330 + 45 + 70, w: 260, h: 120, look: { type: 'flat', wall: '#d8dadc', roof: '#6d7379', trim: '#c8372d' }, sign: 'Kroll Bau & Logistik', signColor: '#c8372d', lit: true, chimney: false, door: { x: 215 } });
    const lager = addB({ place: 'lager', kind: 'hall', x: 3150, y: 1560, w: 420, h: 150, look: { type: 'flat', wall: '#c4c8ca', roof: '#6d7379', trim: '#444' }, sign: 'Kroll Lager', signColor: '#c8372d', chimney: false, door: { x: 90 } });
    const bahnhof = addB({ place: 'lienz_bahnhof', kind: 'transport', x: cx(1900, 240) + 250, y: 1880, w: 240, h: 110, look: { type: 'gable', wall: '#e9d9a0', roof: '#8a3f2b', trim: '#fff' }, sign: 'Bahnhof Lienz', signColor: '#8a3f2b', lit: true, chimney: false, door: { x: 120 } });
    const imbiss = addB({ place: 'lienz_imbiss', kind: 'food', x: cx(1500, 150), y: 1330 + 45 + 60, w: 150, h: 100, look: { type: 'gable', wall: '#f0e0b8', roof: '#a5532f', trim: '#fff' }, sign: 'Imbiss', signColor: '#b5532f', lit: true, chimney: true, door: { x: 75 } });
    // Story-Orte (nicht betretbar): Parkdeck, Café, Rathaus, Polizeipräsidium
    for (const [pl, tx, north, w, h, wall, roof] of [['parkdeck_lienz', 1180, false, 200, 110, '#9aa0a6', '#5d6168'], ['cafe_lienz', 1900, true, 150, 100, '#f2d9c0', '#a5532f'], ['rathaus_lienz', 2300, true, 230, 120, '#e9e2cf', '#6f4e37'], ['revier_lienz', 3050, true, 250, 120, '#c9d3e0', '#2b4a7a']]) {
      let placed = false;
      for (let dx = 0; dx < 700 && !placed; dx += 30) for (const sg of [1, -1]) {
        const x = tx + sg * dx, y = north ? yAt(x) - 45 - 70 - h - 8 : yAt(x) + 45 + 66; const r = { x, y, w, h };
        if (!free(r) || y < 360 || y + h > 1990) continue;
        addB({ place: pl, kind: 'office', x, y, w, h, noEnter: true, look: { type: 'flat', wall, roof, trim: '#fff' }, sign: (SIL.data.places[pl] || {}).sign || pl, signColor: '#2b4a7a', lit: true, chimney: false, door: { x: w / 2 } }); placed = true; break;
      }
    }
    // Wohn-/Geschäftshäuser nördlich und südlich der B100
    for (let k = 0; k < 220 && map.buildings.length < 46; k++) {
      const x = 200 + rng() * (W - 400), north = rng() < 0.55, w = 110 + rng() * 60, h = 90 + rng() * 40;
      const y = north ? yAt(x) - 45 - 70 - h - rng() * 30 : yAt(x) + 45 + 60 + rng() * 40;
      const r = { x, y, w, h }; if (!free(r) || y < 360 || y + h > 1990) continue;
      addB(Object.assign(r, { door: { x: w / 2 } }));
    }
    const stubEnd = (door, seg) => { const hw = (seg.r.hw || 30) + 11, vx = door.x - seg.x, vy = door.y + 14 - seg.y, L = Math.hypot(vx, vy) || 1; return L > hw ? { ex: seg.x + vx / L * hw, ey: seg.y + vy / L * hw } : { ex: door.x, ey: door.y + 14 }; };
    for (const b of map.buildings) { const d = map.roadGap(b.x + b.door.x, b.y + b.h + 26); if (d.seg) b.stub = Object.assign({ x: d.seg.x, y: d.seg.y, gap: d.gap }, stubEnd({ x: b.x + b.door.x, y: b.y + b.h }, d.seg)); }
    map.areas.push({ id: 'bahnhof_area', type: 'plazaflat', x: 1700, y: 1990, w: 700, h: 70, walk: true, solid: false, hidden: true });
    // Bäume
    for (let i = 0; i < 700; i++) {
      const x = rng() * W, y = rng() * H; if (y < 340 || y > H - 340) continue;
      if (map.roadGap(x, y).gap < 36 || map.riverGap(x, y) < 70 || occ.some(o => x > o.x - 30 && x < o.x + o.w + 30 && y > o.y - 40 && y < o.y + o.h + 30)) continue;
      const edge = y < 900 || y > 2350; if (!edge && rng() < 0.82) continue;
      map.trees.push({ x: Math.round(x), y: Math.round(y), k: y < 800 ? 'spruce' : (rng() < 0.5 ? 'leafy' : 'bare'), v: Math.floor(rng() * 3), s: 0.8 + rng() * 0.5 });
    }
    for (let x = 300; x < W - 200; x += 260) { const n = rng() < 0.5; map.props.push({ t: 'lamp', x, y: n ? yAt(x) - 53 : yAt(x) + 53 }); }
    map.props.push({ t: 'bench', x: 1700, y: 1960, sit: true }, { t: 'ticket', x: 2020, y: 1972 });
    map.busStops.push({ x: 2000, y: yAt(2000) + 28, dir: 1 });
    map.routes = { b100: { pts: b100.pts, cum: b100.cum, hw: b100.hw } };
    map.speedZones = [{ x0: -1e9, x1: 1e9, kmh: 50 }]; map.radars = [];
    return map;
  };
})();
