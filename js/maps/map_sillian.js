/* Kartendaten Sillian (stilisierte Nachbildung, 10000 × 7200 px).
   Grundlage: recherchierte Lage der Einrichtungen (Siedlung nördlich der Drau, Bahnhof + Gewerbe südlich,
   Polizei am Gerberbach, Billa im Osten der Hauptstraße, Villgratental nach Norden, Thurntaler im Norden, Karnischer Kamm im Süden).
   TODO (spätere Sitzung): echte OSM-Daten importieren – Schnittstelle: dieselbe Datenstruktur wie hier zurückgegeben wird. */
(function () {
  'use strict';
  const SIL = window.SIL, U = SIL.util, P = SIL.data.places;

  SIL.maps.sillian = function build() {
    const W = 10000, H = 7200, SEED = 11;
    const rng = U.rng(20261);
    const map = {
      id: 'sillian', name: 'Sillian', w: W, h: H, seed: SEED, river: null, roads: [], rails: null, bridges: [],
      buildings: [], areas: [], props: [], cars: [], crosswalks: [], fields: [], trees: [], busStops: [], candidates: [],
      exits: { east: { x: W - 60 }, west: { x: 60 } }, elev: (x, y) => SIL.terrain.sillianElev(x, y, SEED)
    };

    /* ---------- Fluss, Bahn ---------- */
    map.river = { pts: U.spline([[-300, 4500], [900, 4430], [2000, 4330], [3000, 4400], [4000, 4500], [5000, 4420], [6000, 4370], [7000, 4330], [8200, 4400], [9200, 4500], [10300, 4450]], 30), w: 84 };
    map.rails = { pts: U.spline([[-300, 5030], [2000, 5010], [4000, 4990], [6000, 4970], [8000, 4990], [10300, 5020]], 60) };

    /* ---------- Straßen ---------- */
    const road = (id, name, type, w0, pts, extra) => { const w = type === 'main' ? Math.round(w0 * 1.2) : type === 'street' ? Math.round(w0 * 1.3) : w0; const r = Object.assign({ id, name, type, w, hw: w / 2, pts: U.spline(pts, 30) }, extra || {}); r.cum = U.cum(r.pts); map.roads.push(r); return r; };
    const b100 = road('b100', 'Drautalstraße (B100)', 'main', 90, [[-300, 3960], [700, 3920], [1500, 3860], [2300, 3800], [3000, 3740], [3700, 3690], [4400, 3650], [5000, 3620], [5700, 3590], [6400, 3560], [7200, 3520], [8000, 3460], [8800, 3380], [9500, 3310], [10300, 3280]], { sidewalks: true });
    road('bahnhofstr', 'Bahnhofstraße', 'street', 60, [[5000, 3620], [5000, 3900], [5000, 4200], [5000, 4400], [5000, 4620], [5000, 4770]], { sidewalks: true });
    road('gewerbestr', 'Gewerbestraße', 'street', 48, [[5000, 4690], [4600, 4700], [4100, 4720], [3600, 4740]], { sidewalks: true });
    road('villgraten', 'Villgratentalstraße', 'street', 54, [[7200, 3520], [7230, 3150], [7330, 2700], [7450, 2200], [7560, 1700], [7640, 1350]], { sidewalks: true });
    road('bergbahn', 'Bergbahnstraße', 'street', 50, [[4620, 3640], [4640, 3300], [4640, 2900], [4600, 2550], [4580, 2250], [4600, 1980]], { sidewalks: true });
    road('schulstr', 'Schulstraße', 'street', 44, [[4100, 3668], [4100, 3250], [4115, 3000]], { sidewalks: true });
    road('gerberbach', 'Gerberbachweg', 'street', 44, [[3200, 3735], [3200, 3400], [3185, 3100], [3200, 2800]], { sidewalks: true });
    road('kirchweg', 'Kirchweg', 'street', 44, [[5660, 3575], [5680, 3300], [5710, 3000], [5740, 2700]], { sidewalks: true });
    road('sillianberg', 'Sillianberger Straße', 'street', 40, [[4640, 2900], [5000, 2750], [5400, 2650], [5800, 2600]], { sidewalks: true });
    road('koeckberg', 'Köckbergweg', 'street', 40, [[4640, 2900], [4300, 2800], [3900, 2700], [3500, 2650]], { sidewalks: true });
    road('drauweg', 'Drauweg', 'street', 40, [[5660, 3590], [5640, 3850], [5670, 4100], [5650, 4210]], { sidewalks: true });
    road('arnbacher', 'Arnbacher Weg', 'street', 40, [[1640, 3850], [1640, 3500], [1600, 3200]], { sidewalks: true });
    road('ostweg', 'Ostweg', 'street', 40, [[6700, 3560], [6710, 3300], [6730, 3100], [6760, 2900]], { sidewalks: true });
    road('asthofweg', 'Asthofweg', 'street', 44, [[8000, 3470], [8000, 3800], [8000, 4150], [8000, 4440], [8000, 4700], [8000, 5000], [7930, 5250], [7860, 5450]], { sidewalks: true });
    road('laerchenweg', 'Lärchenweg', 'street', 40, [[2400, 3790], [2410, 3500], [2380, 3200], [2400, 2950]], { sidewalks: true });
    road('sonnenweg', 'Sonnenweg', 'street', 40, [[900, 3920], [920, 3600], [880, 3300]], { sidewalks: true });
    road('ostweg2', 'Feldweg Ost', 'street', 40, [[7800, 3480], [7790, 3200], [7820, 2900]], { sidewalks: true });
    road('wiesenweg', 'Wiesenweg', 'street', 40, [[8700, 3400], [8690, 3150], [8720, 2900]], { sidewalks: true });
    road('drauradweg', 'Drauradweg', 'cycle', 16, [[0, 4210], [1500, 4150], [3000, 4260], [4500, 4330], [6000, 4210], [7500, 4170], [9000, 4250], [10000, 4300]]);
    road('steg', 'Fußgängersteg', 'path', 20, [[6400, 4200], [6400, 4330], [6400, 4440], [6400, 4560], [6400, 4900]]);
    road('wanderweg1', 'Thurntaler-Weg', 'hike', 14, [[4600, 1980], [4550, 1700], [4620, 1400], [4700, 1150]]);
    road('wanderweg2', 'Sillianberger Höhenweg', 'hike', 12, [[5800, 2600], [6100, 2300], [6300, 1900], [6350, 1500]]);
    road('wanderweg3', 'Karnischer Höhenweg', 'hike', 12, [[7860, 5450], [7850, 5800], [7700, 6150]]);
    road('almweg', 'Puschtra-Almweg', 'hike', 14, [[1600, 3200], [1650, 2950], [1750, 2750], [1850, 2450]]);
    road('parkweg', 'Wichtelpark-Weg', 'path', 12, [[6140, 4000], [6420, 4000], [6420, 4110], [6140, 4110], [6140, 4000]]);
    road('parkweg2', 'Parkzugang', 'path', 12, [[6280, 4110], [6280, 4205]]);
    // Zweite Straßenzeile südlich der B100 (Uferstraße) mit Verbindungen – damit auch die Südseite bebaut werden kann
    const by = x => { const p = b100.pts; for (let i = 0; i < p.length - 1; i++) { if (x >= p[i][0] && x <= p[i + 1][0]) return p[i][1] + (p[i + 1][1] - p[i][1]) * (x - p[i][0]) / ((p[i + 1][0] - p[i][0]) || 1); } return p[p.length - 1][1]; };
    const UF = 280, ufPts = (x0, x1) => { const a = []; for (let x = x0; x <= x1; x += 250) a.push([x, Math.round(by(x) + UF)]); if (a[a.length - 1][0] < x1) a.push([x1, Math.round(by(x1) + UF)]); return a; };
    road('uferstr', 'Uferstraße', 'street', 44, ufPts(2000, 5450), { sidewalks: true });
    road('uferstr2', 'Uferstraße Ost', 'street', 44, ufPts(6500, 8000), { sidewalks: true });
    for (const x of [2480, 3400, 4180, 4550, 6700, 7250]) road('verb' + x, 'Verbindungsweg', 'street', 40, [[x, Math.round(by(x))], [x + 6, Math.round(by(x + 6) + UF)]], { sidewalks: true });
    map.bridges.push({ x: 4955, y: 4362, w: 90, h: 130, id: 'draubruecke' }, { x: 6382, y: 4306, w: 36, h: 118, id: 'steg' }, { x: 7950, y: 4336, w: 100, h: 130, id: 'asthofbruecke' });

    /* ---------- Hilfsfunktionen ---------- */
    const b100pts = b100.pts;
    const yAtX = (r, x) => {
      const p = r.pts;
      for (let i = 0; i < p.length - 1; i++) {
        const a = p[i], b = p[i + 1];
        if ((x >= a[0] && x <= b[0]) || (x <= a[0] && x >= b[0])) { const t = (x - a[0]) / ((b[0] - a[0]) || 1); return a[1] + (b[1] - a[1]) * t; }
      }
      return p[p.length - 1][1];
    };
    const b100y = x => yAtX(b100, x);
    const topOf = (r, x0, x1) => { let m = 1e9; for (let x = x0; x <= x1; x += 20) m = Math.min(m, yAtX(r, x)); return m - r.hw; };
    const botOf = (r, x0, x1) => { let m = -1e9; for (let x = x0; x <= x1; x += 20) m = Math.max(m, yAtX(r, x)); return m + r.hw; };

    // Segment-Index für schnelle Straßenabstände
    const CELL = 256, cols = Math.ceil(W / CELL) + 1, rows = Math.ceil(H / CELL) + 1;
    const segGrid = new Array(cols * rows);
    const segs = [];
    for (const r of map.roads) {
      for (let i = 0; i < r.pts.length - 1; i++) {
        const a = r.pts[i], b = r.pts[i + 1], s = { r, ax: a[0], ay: a[1], bx: b[0], by: b[1] };
        segs.push(s);
        const x0 = Math.floor((Math.min(a[0], b[0]) - 280) / CELL), x1 = Math.floor((Math.max(a[0], b[0]) + 280) / CELL);
        const y0 = Math.floor((Math.min(a[1], b[1]) - 280) / CELL), y1 = Math.floor((Math.max(a[1], b[1]) + 280) / CELL);
        for (let cy = Math.max(0, y0); cy <= Math.min(rows - 1, y1); cy++) for (let cx = Math.max(0, x0); cx <= Math.min(cols - 1, x1); cx++) (segGrid[cy * cols + cx] = segGrid[cy * cols + cx] || []).push(s);
      }
    }
    // Abstand zur Straßenkante (negativ = auf der Straße)
    const roadGap = (x, y, only) => {
      const list = segGrid[Math.floor(U.clamp(y, 0, H - 1) / CELL) * cols + Math.floor(U.clamp(x, 0, W - 1) / CELL)];
      let best = 1e9, bs = null;
      if (list) for (const s of list) {
        if (only && !only(s.r)) continue;
        const d = U.segDist(x, y, s.ax, s.ay, s.bx, s.by);
        const g = d.d - s.r.hw;
        if (g < best) { best = g; bs = { r: s.r, x: d.x, y: d.y }; }
      }
      return { gap: best, seg: bs };
    };
    const riverGap = (x, y) => { const n = U.nearestOnPoly(map.river.pts, x, y); return n.d - 42; };
    map.roadGap = roadGap; map.riverGap = riverGap;
    // Endpunkt des Hauszugangs: Mitte des Gehsteigs (nicht in die Fahrbahn hinein)
    map.stubEnd = (door, seg) => { const hw = seg.r.hw + 11, vx = door.x - seg.x, vy = door.y + 14 - seg.y, L = Math.hypot(vx, vy) || 1; return L > hw ? { ex: seg.x + vx / L * hw, ey: seg.y + vy / L * hw } : { ex: door.x, ey: door.y + 14 }; };

    const rectPts = (r, pad) => [[r.x - pad, r.y - pad], [r.x + r.w + pad, r.y - pad], [r.x - pad, r.y + r.h + pad], [r.x + r.w + pad, r.y + r.h + pad], [r.x + r.w / 2, r.y - pad], [r.x + r.w / 2, r.y + r.h + pad], [r.x - pad, r.y + r.h / 2], [r.x + r.w + pad, r.y + r.h / 2], [r.x + r.w / 2, r.y + r.h / 2]];
    const occupied = (rect, pad) => {
      for (const b of map.buildings) if (U.rectsOverlap(rect, b, pad)) return true;
      for (const a of map.areas) if (a.solid !== false && U.rectsOverlap(rect, a, pad - 8)) return true;
      for (const c of map.cars) if (U.rectsOverlap(rect, c.rect, 8)) return true;
      return false;
    };
    const rectClear = (rect, roadPad, riverPad) => {
      if (rect.x < 140 || rect.y < 300 || rect.x + rect.w > W - 140 || rect.y + rect.h > H - 300) return false;
      for (const p of rectPts(rect, 0)) { if (roadGap(p[0], p[1]).gap < roadPad) return false; if (riverGap(p[0], p[1]) < riverPad) return false; }
      return true;
    };

    /* ---------- Look-Paletten ---------- */
    const WALLS = ['#eadfc8', '#f1ece0', '#e6d6b0', '#dccfb4', '#efe3cf', '#d9c9a8', '#e9e2d3', '#cdbd9c'];
    const ROOFS = ['#9a4a32', '#8a4030', '#6f4e37', '#5d6168', '#a5532f', '#6b3d2e', '#4e5258'];
    const TRIMS = ['#fffdf5', '#e8dcc4', '#6b4a30'];
    const DOORS = ['#5b3a24', '#3d5a44', '#7a2a24', '#2f4358'];
    const lookHouse = () => ({ type: 'gable', wall: U.pick(rng, WALLS), roof: U.pick(rng, ROOFS), trim: U.pick(rng, TRIMS), door: U.pick(rng, DOORS) });
    const KIND_LOOK = {
      shop: { type: 'flat', wall: '#ece6da', roof: '#7b8188', trim: '#fff' }, bank: { type: 'gable', wall: '#f4ecc4', roof: '#8a4030', trim: '#fff' },
      gov: { type: 'gable', wall: '#e0cfa4', roof: '#6b3d2e', trim: '#fff' }, food: { type: 'gable', wall: '#efdcc0', roof: '#a5532f', trim: '#6b4a30' },
      civic: { type: 'flat', wall: '#f2f2ee', roof: '#6a6f75', trim: '#d92626' }, school: { type: 'gable', wall: '#e8cf94', roof: '#9a4a32', trim: '#fff' },
      church: { type: 'church', wall: '#efe9d8', roof: '#8a6a52', trim: '#fff' }, transport: { type: 'gable', wall: '#e9d9a0', roof: '#8a3f2b', trim: '#fff' },
      fuel: { type: 'flat', wall: '#e8ecef', roof: '#6a7076', trim: '#1b4fa0' }, garage: { type: 'flat', wall: '#c9ccce', roof: '#5f656b', trim: '#444' },
      hotel: { type: 'gable', wall: '#e9dcc0', roof: '#6f4e37', trim: '#6b4a30' }, lift: { type: 'flat', wall: '#cfd3d6', roof: '#555b61', trim: '#444' },
      hall: { type: 'flat', wall: '#c4c8ca', roof: '#6d7379', trim: '#444' }
    };
    let bid = 0;
    const addBuilding = (o) => {
      const b = Object.assign({ id: 'b' + (bid++), fh: 26, door: { x: o.w / 2 }, kind: 'house' }, o);
      if (b.place && !b.look) {
        const pl = P[b.place];
        b.look = Object.assign({}, KIND_LOOK[pl.kind] || KIND_LOOK.hall);
        b.sign = pl.sign;
        b.signColor = pl.color;
        if (pl.kind === 'shop' || pl.kind === 'fuel') b.awning = pl.color;
        b.kind = pl.kind; b.lit = true; b.chimney = false;
      }
      if (!b.look) b.look = lookHouse();
      if (b.place === 'kirche' || b.place === 'arnbach_kirche') { b.look.type = 'church'; }
      map.buildings.push(b); return b;
    };
    const poiS = (place, x, w, h, gap, opts) => { const uf = map.roads.find(r => r.id === (x > 6000 ? 'uferstr2' : 'uferstr')); const y = topOf(uf, x, x + w) - gap - h; return addBuilding(Object.assign({ place, x, y, w, h }, opts)); };
    const poi = (place, x, w, h, gap, opts) => { const y = topOf(b100, x, x + w) - gap - h; return addBuilding(Object.assign({ place, x, y, w, h }, opts)); };

    /* ---------- Marktplatz (zuerst: Basis für die Nachbargebäude) ---------- */
    const plazaBottom = topOf(b100, 4860, 5240) - 24;
    const plaza = { id: 'plaza', type: 'plaza', x: 4860, y: plazaBottom - 170, w: 380, h: 170, walk: true, solid: false };
    map.areas.push(plaza);

    /* ---------- Einrichtungen entlang der B100 ---------- */
    poi('alpenhotel', 1180, 240, 150, 34); poi('arnbach_kirche', 1470, 110, 120, 44);
    poi('omv', 1760, 190, 110, 30);
    poi('disco', 2445, 175, 130, 30); poiS('kino', 2650, 200, 130, 28); poiS('bad', 2150, 220, 130, 24);
    poi('gasthof', 3790, 190, 120, 30); poiS('bar', 4000, 110, 95, 28); poi('cafe', 4135, 115, 95, 28);
    poi('polizei', 3260, 190, 130, 30); poiS('mpreis', 3520, 230, 140, 28);
    poiS('sparkasse', 4260, 140, 100, 28); poi('apotheke', 4440, 130, 95, 28);
    poiS('bank', 4700, 150, 120, 28);
    addBuilding({ place: 'gemeinde', x: 4900, y: plaza.y - 8 - 150, w: 170, h: 150 });
    addBuilding({ place: 'casale', x: 5085, y: plaza.y - 8 - 130, w: 150, h: 130 });
    poi('spar', 5280, 190, 120, 26); poi('baeckerei', 5485, 110, 95, 26);
    poi('feuerwehr', 5760, 230, 170, 28); poi('billa', 6120, 250, 150, 28);
    poiS('hofer', 6800, 240, 140, 28); poi('tankstelle_ost', 7290, 190, 110, 30);
    // freistehende Einrichtungen
    addBuilding({ place: 'kirche', x: 5440, y: 2930, w: 150, h: 200 });
    addBuilding({ place: 'schule', x: 3820, y: 2900, w: 240, h: 150 });
    addBuilding({ place: 'volksschule', x: 4175, y: 3050, w: 190, h: 130 });
    addBuilding({ place: 'rotkreuz', x: 4400, y: 3190, w: 160, h: 110 });
    addBuilding({ place: 'sporthotel', x: 4300, y: 2250, w: 220, h: 140 });
    addBuilding({ place: 'talstation', x: 4560, y: 1860, w: 200, h: 120, door: { x: 40 } });
    addBuilding({ place: 'puschtra', x: 1700, y: 3150, w: 120, h: 90 });
    addBuilding({ place: 'bahnhof', x: 4880, y: 4800, w: 240, h: 130 });
    // Gewerbegebiet (nördlich der Gewerbestraße, Türen nach Süden)
    const gw = [['saegewerk', 3330, 220], ['werkstatt', 3600, 200], ['schrottplatz', 3830, 170], ['zollhaus', 4030, 220], ['lagerhaus', 4280, 190], ['forstdepot', 4500, 150], ['autohaus', 4700, 210]];
    const gr = map.roads.find(r => r.id === 'gewerbestr');
    for (const [pl, x, w] of gw) {
      const y = topOf(gr, x, x + w) - 26 - 90;
      addBuilding(pl ? { place: pl, x, y, w, h: 90, noEnter: pl !== 'werkstatt' && pl !== 'autohaus' } : { x, y, w, h: 90, kind: 'hall', look: Object.assign({}, KIND_LOOK.hall), chimney: false, door: { x: w / 2 }, noEnter: true });
    }

    /* ---------- Kandidaten für das Familienhaus ---------- */
    const CAND = [
      { hid: 'h1', name: 'Haus am Gerberbach', x: 2980, y: 3400, desc: 'Ruhige Lage im Westen des Ortes, nahe Polizei und MPREIS. Garage, kleiner Garten. Kurzer Weg zur B100 (Pendeln nach Lienz).', stats: { Schule: 'mittel', Arbeitsweg: 'kurz', Garten: 'klein', Garage: 'ja' } },
      { hid: 'h2', name: 'Haus an der Drau', x: 5780, y: 3860, desc: 'Südlich der B100 am Drauweg, nahe Wichtelpark und Drauradweg. Großer Garten, Blick auf den Fluss.', stats: { Schule: 'mittel', Arbeitsweg: 'mittel', Garten: 'groß', Garage: 'nein' } },
      { hid: 'h3', name: 'Haus in Sillianberg', x: 4950, y: 2570, desc: 'Am Hang Richtung Thurntaler. Weite Aussicht, ein großer Keller – aber ein längerer Weg ins Zentrum.', stats: { Schule: 'weit', Arbeitsweg: 'mittel', Garten: 'mittel', Garage: 'ja' } },
      { hid: 'h4', name: 'Haus in Arnbach', x: 1740, y: 3380, desc: 'Ruhiger Ortsteil im Westen, nahe der Tankstelle und der Grenze. Großer Garten, weiter Schulweg.', stats: { Schule: 'weit', Arbeitsweg: 'lang', Garten: 'groß', Garage: 'ja' } },
      { hid: 'h5', name: 'Haus an der Villgratentalstraße', x: 7450, y: 2700, desc: 'Im Osten, Richtung Lienz. Kurzer Arbeitsweg, nahe Tankstelle und Hofer, etwas abgelegen.', stats: { Schule: 'weit', Arbeitsweg: 'sehr kurz', Garten: 'mittel', Garage: 'nein' } }
    ];
    for (const c of CAND) {
      const b = addBuilding({ x: c.x, y: c.y, w: 150, h: 125, kind: 'house', candidate: c.hid, look: { type: 'gable', wall: '#efe6d2', roof: '#9a4a32', trim: '#fffdf5', door: '#5b3a24' } });
      map.candidates.push({ id: c.hid, name: c.name, desc: c.desc, stats: c.stats, bid: b.id });
    }

    /* ---------- Wohnhäuser generieren ---------- */
    const streets = map.roads.filter(r => r.sidewalks && r.id !== 'gewerbestr' && r.id !== 'bahnhofstr');
    const stubOK = (door, rect) => {
      const n = roadGap(door.x, door.y + 12, r => r.sidewalks || r.type === 'path');
      if (!n.seg || n.gap > 210) return null;
      const tx = n.seg.x, ty = n.seg.y;
      const mid = { x: door.x, y: door.y + 14 };
      for (const b of map.buildings) { if (b.noStub) continue; if (U.segHitsRect(mid.x, mid.y, tx, ty, b, 5) && b !== rect) return null; }
      if (U.segHitsRect(mid.x, mid.y, tx, ty, rect, 2)) return null;
      return Object.assign({ x: tx, y: ty, gap: n.gap }, map.stubEnd(door, n.seg));
    };
    for (const r of streets) {
      const step = r.id === 'b100' ? 110 : 95;
      for (let s = 90; s < r.cum[r.cum.length - 1] - 90; s += step) {
        const pt = U.pointAt(r.pts, r.cum, s);
        const nx = -Math.sin(pt.a), ny = Math.cos(pt.a);
        for (const side of [-1, 1]) {
          if (rng() < 0.08) continue;
          for (let attempt = 0; attempt < 3; attempt++) {
            const w = 96 + Math.floor(rng() * 56), h = 88 + Math.floor(rng() * 36);
            const off = r.hw + 28 + attempt * 26 + (Math.abs(nx) * w + Math.abs(ny) * h) / 2 + rng() * 24;
            const cx = pt.x + nx * side * off, cy = pt.y + ny * side * off;
            const rect = { x: Math.round(cx - w / 2), y: Math.round(cy - h / 2), w, h };
            if (!rectClear(rect, 32, 80)) continue;
            if (map.elev(cx, cy) > 0.3) continue;
            if (occupied(rect, 18)) continue;
            const door = { x: rect.x + w / 2, y: rect.y + h };
            const stub = stubOK(door, rect);
            if (!stub) continue;
            const hb = addBuilding({ x: rect.x, y: rect.y, w, h, kind: 'house', generated: true });
            hb.stub = stub;
            break;
          }
        }
      }
    }
    // Stubs für Kandidaten und Einrichtungen
    for (const b of map.buildings) {
      if (b.stub || b.noStub) continue;
      const door = { x: b.x + b.door.x, y: b.y + b.h };
      const st = roadGap(door.x, door.y + 12, r => r.sidewalks || r.type === 'path');
      if (st.seg && st.gap > 22 && st.gap < 400) b.stub = Object.assign({ x: st.seg.x, y: st.seg.y, gap: st.gap }, map.stubEnd(door, st.seg));
    }

    /* ---------- Plätze, Parkplätze, Sport, Park ---------- */
    const area = (id, type, x, y, w, h, extra) => { const a = Object.assign({ id, type, x, y, w, h }, extra || {}); map.areas.push(a); return a; };
    const southLot = area('lot_spar', 'parking', 5330, botOf(b100, 5330, 5560) + 26, 230, 90);
    const billaLot = area('lot_billa', 'parking', 6390, topOf(b100, 6390, 6660) - 26 - 100, 270, 100);
    area('lot_bahnhof', 'parking', 5160, 4810, 290, 120);
    area('platform', 'platform', 4640, 4944, 720, 26, { walk: true, solid: false });
    area('pitch', 'pitch', 3480, 2900, 300, 200, { walk: true });
    area('park', 'park', 6120, 3940, 320, 190, { walk: true, solid: false });
    area('churchyard', 'churchyard', 5400, 2900, 230, 280, { solid: false });
    area('bahnhof_area', 'plazaflat', 4640, 4770, 760, 174, { walk: true, solid: false, hidden: true, avoid: map.buildings.find(b => b.place === 'bahnhof') });
    area('pumps_omv', 'pumps', 1975, topOf(b100, 1975, 2110) - 30 - 66, 140, 66, { solid: false });
    area('pumps_ost', 'pumps', 7500, topOf(b100, 7500, 7640) - 30 - 66, 140, 66, { solid: false });

    /* ---------- Felder ---------- */
    for (let n = 0; n < 160 && map.fields.length < 34; n++) {
      const w = 180 + Math.floor(rng() * 260), h = 100 + Math.floor(rng() * 110);
      const x = Math.floor(rng() * (W - 400)) + 150, y = 3050 + Math.floor(rng() * 1080);
      const rect = { x, y, w, h };
      if (!rectClear(rect, 24, 120) || occupied(rect, 26)) continue;
      if (map.fields.some(f => U.rectsOverlap(rect, f, 12))) continue;
      map.fields.push({ x, y, w, h, c1: rng() < 0.5 ? '#b3b878' : '#a2b36e', c2: rng() < 0.5 ? '#bcbf84' : '#aebb76', vert: rng() < 0.5 });
    }

    /* ---------- Requisiten ---------- */
    const P_ = (t, x, y, extra) => map.props.push(Object.assign({ t, x, y }, extra || {}));
    for (let x = 2900; x < 7700; x += 250) {
      const north = ((x / 250) | 0) % 2 === 0;
      const ly = north ? b100y(x) - b100.hw - 10 : b100y(x) + b100.hw + 10;   // am Gehsteigrand der B100
      // nie in einer Querstraße/Zufahrt aufstellen: Lampe ausfallen lassen, wenn sie in oder knapp neben einer Straße stünde
      if (roadGap(x, ly, r => r.type === 'main' || r.type === 'street').gap < 6) continue;
      P_('lamp', x, ly);
    }
    P_('fountain', plaza.x + plaza.w / 2, plaza.y + plaza.h / 2 - 6, { solid: true, r: 34 });
    for (const [dx, dy] of [[-120, -50], [120, -50], [-120, 40], [120, 40]]) P_('bench', plaza.x + plaza.w / 2 + dx, plaza.y + plaza.h / 2 + dy, { sit: true });
    P_('flower', plaza.x + 40, plaza.y + 30); P_('flower', plaza.x + plaza.w - 40, plaza.y + 30);
    /* Bus-Linie: echte Haltestellen entlang der B100 (abwechselnd Nord-/Südseite) und der Bahnhofstraße.
       Haltepunkt = Fahrspur vor dem Wartehäuschen; nie in Kreuzungen, Zebrastreifen oder bei Gebäuden. */
    const stopOk = (x, y, sx, sy) => {
      if ([5050, 4070, 6290, 3820].some(c => Math.abs(c - x) < 110 && y < 4000)) return false;                          // Zebrastreifen
      if (map.busStops.some(b => Math.hypot(b.x - x, b.y - y) < 380)) return false;                                      // Mindestabstand
      if (occupied({ x: sx - 30, y: sy - 14, w: 60, h: 28 }, 6)) return false;                                            // Wartehäuschen frei
      return true;
    };
    const addStop = (x, y, sx, sy, dir, name) => { if (!stopOk(x, y, sx, sy)) return false; P_('busstop', sx, sy); map.busStops.push({ x, y, dir, name }); return true; };
    const junc = [];   // x-Lagen, an denen Querstraßen die B100 treffen
    for (const r of map.roads) if (r !== b100 && r.type === 'street') for (const e of [r.pts[0], r.pts[r.pts.length - 1]]) if (Math.abs(e[1] - b100y(e[0])) < 140) junc.push(e[0]);
    const BX = [5260, 4780, 3000, 3560, 3960, 4400, 5500, 5900, 6500, 6900, 7400, 7800, 2500, 2100];
    BX.forEach((x0, i) => {
      let x = x0, placed = false;
      for (let k = 0; k < 14 && !placed; k++) {
        const xx = x0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 30; if (junc.some(j => Math.abs(j - xx) < 120)) continue;
        const north = i === 0 ? true : i === 1 ? false : i % 2 === 0;   // 5260 Nord (Ost), 4780 Süd (West), sonst abwechselnd
        const yy = b100y(xx), hw = b100.hw;
        placed = addStop(xx, north ? yy - 28 : yy + 28, xx, north ? yy - hw - 16 : yy + hw + 16, north ? 1 : -1);
      }
    });
    // Bahnhofstraße: Bahnhof (Ost-/Westseite der Fahrspur)
    { const br = map.roads.find(r => r.id === 'bahnhofstr'), bhw = br.hw; addStop(5000 + 20, 4180, 5000 + bhw + 16, 4180, 1, 'Bahnhofstraße'); addStop(5000 - 20, 4480, 5000 - bhw - 16, 4480, -1, 'Bahnhofstraße'); }
    for (const x of [2010, 2060]) P_('pump', x, topOf(b100, 1975, 2110) - 30 - 40, { fuel: 'omv' });
    for (const x of [7540, 7590]) P_('pump', x, topOf(b100, 7500, 7640) - 30 - 40, { fuel: 'tankstelle_ost' });
    P_('ticket', 4980, 4948); P_('bench', 4760, 4936, { sit: true }); P_('bench', 5240, 4936, { sit: true });
    P_('goal', 3480 + 150, 2900 + 6); P_('goal', 3480 + 150, 2900 + 194);
    for (const [x, y] of [[6180, 4040], [6380, 4040], [6250, 4080], [6330, 3990]]) P_('bench', x, y, { sit: true });
    P_('sign', 4800, 4780, { txt: 'P', c: '#2d6cb5' });
    // Zebrastreifen
    for (const x of [5050, 4070, 6290, 3820]) { const y = b100y(x), y2 = b100y(x + 20); map.crosswalks.push({ x, y, a: Math.atan2(y2 - y, 20), len: 90 }); }
    // Parkplatz-Autos
    const COLORS = ['#c0c4c8', '#2e3a4a', '#a52a2a', '#e8e4d8', '#3b5b3b', '#1f1f23', '#8f9aa6', '#c2a43a', '#2d4f8f'];
    for (const lot of [southLot, billaLot, map.areas.find(a => a.id === 'lot_bahnhof')]) {
      for (let x = lot.x + 12; x + 36 < lot.x + lot.w; x += 52) {
        if (rng() < 0.55) map.cars.push({ x: x + 18, y: lot.y + 8 + 35, a: Math.PI / 2, type: 'hatch', color: U.pick(rng, COLORS), rect: { x, y: lot.y + 8, w: 36, h: 70 } });
      }
    }
    for (const b of map.buildings) {
      if (b.kind !== 'house' || !b.generated || rng() < 0.5) continue;
      const rect = { x: b.x + b.w + 14, y: b.y + b.h - 70, w: 36, h: 70 };
      if (!rectClear(rect, 12, 60) || occupied(rect, 6)) continue;
      map.cars.push({ x: rect.x + 18, y: rect.y + 35, a: Math.PI / 2, type: rng() < 0.2 ? 'van' : 'hatch', color: U.pick(rng, COLORS), rect });
    }

    /* ---------- Bäume ---------- */
    const treeBlocked = (x, y) => {
      const rg = roadGap(x, y);
      if (rg.gap < 34) return true;
      if (riverGap(x, y) < 14) return true;
      for (const b of map.buildings) if (x > b.x - 36 && x < b.x + b.w + 36 && y > b.y - 40 && y < b.y + b.h + 36) return true;
      for (const a of map.areas) if (a.type !== 'churchyard' && x > a.x - 12 && x < a.x + a.w + 12 && y > a.y - 12 && y < a.y + a.h + 12) return true;
      for (const c of map.cars) if (x > c.rect.x - 20 && x < c.rect.x + c.rect.w + 20 && y > c.rect.y - 20 && y < c.rect.y + c.rect.h + 20) return true;
      for (const f of map.fields) if (x > f.x - 6 && x < f.x + f.w + 6 && y > f.y - 6 && y < f.y + f.h + 6) return true;
      return false;
    };
    const addTree = (x, y, k, v, s) => map.trees.push({ x: Math.round(x), y: Math.round(y), k, v, s });
    for (let gy = 320; gy < H - 300; gy += 52) for (let gx = 80; gx < W - 80; gx += 52) {
      const x = gx + (rng() - 0.5) * 46, y = gy + (rng() - 0.5) * 46;
      const e = map.elev(x, y);
      const dens = SIL.terrain.forestDensity(e, x, y, SEED);
      let place = rng() < dens * 0.95;
      let kind = null;
      if (place) {
        const larch = U.step(0.12, 0.4, e) * 0.34;
        kind = rng() < larch ? 'larch' : (e < 0.14 && rng() < 0.35 ? (rng() < 0.5 ? 'bare' : 'leafy') : 'spruce');
      } else if (e < 0.1) {
        const rg = riverGap(x, y);
        if (rg > 16 && rg < 150 && rng() < 0.2) { place = true; kind = rng() < 0.5 ? 'leafy' : 'bare'; }
        else if (rng() < 0.012) { place = true; kind = 'leafy'; }
      }
      if (!place || treeBlocked(x, y)) continue;
      addTree(x, y, kind, Math.floor(rng() * 3), 0.85 + rng() * 0.5);
    }
    // Freizeitpark-Gelände (5480..6320 x 5130..5690) bleibt baumfrei
    { const PARK_RECT = { x0: 5440, y0: 5090, x1: 6360, y1: 5730 }; map.trees = map.trees.filter(t => !(t.x > PARK_RECT.x0 && t.x < PARK_RECT.x1 && t.y > PARK_RECT.y0 && t.y < PARK_RECT.y1)); }
    // Obstbäume an Häusern
    for (const b of map.buildings) {
      if (b.kind !== 'house' || rng() < 0.4) continue;
      const side = rng() < 0.5 ? -1 : 1, x = side < 0 ? b.x - 40 : b.x + b.w + 40, y = b.y + b.h * 0.3 + rng() * 30;
      if (!treeBlocked(x, y) && !occupied({ x: x - 16, y: y - 16, w: 32, h: 32 }, 4)) addTree(x, y, rng() < 0.5 ? 'leafy' : 'bare', Math.floor(rng() * 3), 0.7 + rng() * 0.3);
    }
    // Kirchhof-Bäume
    for (const [x, y] of [[5420, 2930], [5420, 3100], [5620, 3140], [5440, 3190]]) addTree(x, y, 'spruce', 1, 0.8);

    /* ---------- Verkehrsrouten ---------- */
    map.routes = {
      b100: { pts: b100pts, cum: b100.cum, hw: b100.hw },
      bahnhof: { pts: map.roads.find(r => r.id === 'bahnhofstr').pts, cum: map.roads.find(r => r.id === 'bahnhofstr').cum, hw: map.roads.find(r => r.id === 'bahnhofstr').hw }
    };
    map.b100y = b100y;
    map.speedZones = [{ x0: 3000, x1: 6700, kmh: 50 }, { x0: -1e9, x1: 1e9, kmh: 80 }];
    map.radars = [{ x: 3300, dir: 0 }, { x: 6700, dir: 0 }];
    return map;
  };
})();
