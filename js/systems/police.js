/* Polizei- und Fahndungssystem: Zeugen, 5 Sterne, KI-Streifenwagen (Straßennetz), Fußpolizisten, Festnahme mit Wache und Strafe,
   Suchphase (Polizei findet den Spieler nicht automatisch), Passanten-Reaktionen, Sirene und Blaulicht (Rendering in game.js / render3d.js). */
(function () {
  'use strict';
  const SIL = window.SIL, U = SIL.util;
  const P = SIL.police = { level: 0, heat: 0, state: 'none', units: [], people: [], pending: [], lastSeen: null, searchT: 0, loseT: 0, seenNow: false, spawnT: 0, id: 0, frozen: false, arrestBusy: false, stats: { arrests: 0, crimes: 0 } };
  const G = () => SIL.G;
  const STAR = [0, 40, 80, 120, 160];                     // Fahndungspunkte ab denen Stern n erreicht ist
  const DESIRED = [0, 1, 2, 3, 4, 6];                       // gewünschte Streifenwagen je Stufe
  const OFFICERS = [0, 1, 1, 2, 2, 2];                      // Beamte pro Streifenwagen
  const lvlOf = h => h <= 0 ? 0 : Math.min(5, STAR.filter(s => h > s).length);
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const ang = d => { while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
  const fx = (id, t) => { try { SIL.audio.sfx(id); } catch (e) { /* kein Ton */ } };

  /* ---------------- Straßennetz für Fahrzeug-KI ---------------- */
  const graphs = {};
  function graphOf(sc) {
    if (graphs[sc.id]) return graphs[sc.id];
    const g = { x: [], y: [], adj: [], cell: new Map(), road: [] };
    const key = (x, y) => Math.floor(x / 70) + ',' + Math.floor(y / 70);
    const add = (x, y, r) => { const i = g.x.length; g.x.push(x); g.y.push(y); g.adj.push([]); g.road.push(r); const k = key(x, y); let l = g.cell.get(k); if (!l) { l = []; g.cell.set(k, l); } l.push(i); return i; };
    const link = (a, b) => { const w = Math.hypot(g.x[a] - g.x[b], g.y[a] - g.y[b]); g.adj[a].push({ n: b, w }); g.adj[b].push({ n: a, w }); };
    const roads = (sc.map.roads || []).filter(r => r.type === 'main' || r.type === 'street');
    if (!roads.length && sc.map.routes && sc.map.routes.b100) roads.push(sc.map.routes.b100);
    roads.forEach((r, ri) => { if (!r.pts || r.pts.length < 2) return; let prev = -1, lx = -1e9, ly = -1e9; r.pts.forEach((q, i) => { if (prev >= 0 && i < r.pts.length - 1 && Math.hypot(q[0] - lx, q[1] - ly) < 22) return; const n = add(q[0], q[1], ri); if (prev >= 0) link(prev, n); prev = n; lx = q[0]; ly = q[1]; }); });
    for (let i = 0; i < g.x.length; i++) {         // Kreuzungen: Knoten verschiedener Straßen in der Nähe verbinden
      const cx = Math.floor(g.x[i] / 70), cy = Math.floor(g.y[i] / 70);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const l = g.cell.get((cx + dx) + ',' + (cy + dy)); if (!l) continue; for (const j of l) if (j > i && g.road[j] !== g.road[i] && Math.hypot(g.x[i] - g.x[j], g.y[i] - g.y[j]) < 46 && !g.adj[i].some(e => e.n === j)) link(i, j); }
    }
    graphs[sc.id] = g; return g;
  }
  function nearNode(g, x, y, maxD) {
    let best = -1, bd = maxD || 400; const R = Math.ceil(bd / 70), cx = Math.floor(x / 70), cy = Math.floor(y / 70);
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) { const l = g.cell.get((cx + dx) + ',' + (cy + dy)); if (!l) continue; for (const i of l) { const d = Math.hypot(g.x[i] - x, g.y[i] - y); if (d < bd) { bd = d; best = i; } } }
    return best;
  }
  function astar(g, s, t) {
    if (s < 0 || t < 0) return null; if (s === t) return [[g.x[s], g.y[s]]];
    const N = g.x.length, gs = new Float32Array(N).fill(1e9), from = new Int32Array(N).fill(-1), closed = new Uint8Array(N), heap = [[0, s]]; gs[s] = 0;
    const h = i => Math.hypot(g.x[i] - g.x[t], g.y[i] - g.y[t]);
    const push = it => { heap.push(it); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; const tmp = heap[p]; heap[p] = heap[i]; heap[i] = tmp; i = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; const tmp = heap[m]; heap[m] = heap[i]; heap[i] = tmp; i = m; } } return top; };
    let found = false;
    while (heap.length) { const c = pop()[1]; if (closed[c]) continue; closed[c] = 1; if (c === t) { found = true; break; } for (const e of g.adj[c]) { const ng = gs[c] + e.w; if (ng < gs[e.n]) { gs[e.n] = ng; from[e.n] = c; push([ng + h(e.n), e.n]); } } }
    if (!found) return null; const out = []; for (let c = t; c >= 0; c = from[c]) out.push([g.x[c], g.y[c]]); return out.reverse();
  }

  /* ---------------- Sichtlinie ---------------- */
  function los(sc, a, b) {
    const d = dist(a, b), n = Math.max(2, Math.ceil(d / 28));
    for (let i = 1; i < n; i++) { const t = i / n, x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t; if (sc.blocked(x, y, 1, null)) return false; }
    return true;
  }
  const sightR = () => (G().env.night > 0.5 ? 300 : 420) * (G().env.fog ? 0.6 : 1);

  /* ---------------- Hilfs-Entitäten ---------------- */
  function mkPerson(name, x, y, look) {
    const info = (SIL.stage && SIL.stage.lookFor(look || name)) || { look: {}, scale: 1 };
    const p = new SIL.Person({ id: 'pol_' + (++P.id), name, look: info.look, scale: info.scale || 1 }); p.x = x; p.y = y; p.loc = { s: 'out', map: G().outMap }; p.pol = true; return p;
  }
  P.vehicles = () => P.units.map(u => u.veh).concat(P.parked || [], SIL.gang ? SIL.gang.vehicles() : []);
  P.allPeople = () => P.people;
  P.reset = function () {
    P.level = 0; P.heat = 0; P.state = 'none'; P.units = []; P.people = []; P.pending = []; P.lastSeen = null; P.searchT = 0; P.loseT = 0; P.frozen = false; P.arrestBusy = false; P.parked = [];
    P.setStars(); try { SIL.audio.siren(false, 0); } catch (e) { /* */ }
  };

  /* ---------------- Straftaten & Zeugen ---------------- */
  const POINTS = { theft: 35, jack: 55, hit: 60, ram: 25, crash: 8, assault: 50 };
  P.crime = function (kind, pos, o) {
    o = o || {}; const g = G(), sc = g.scene; if (!sc || sc.kind !== 'out') return;
    P.stats.crimes++;
    const pts = o.points || POINTS[kind] || 30; const pp = { x: pos.x, y: pos.y };
    // Polizei sieht es selbst?
    let copSees = false;
    for (const u of P.units) if (dist(u.veh, pp) < sightR() && los(sc, u.veh, pp)) copSees = true;
    for (const c of P.people) if (c.cop && dist(c, pp) < sightR() && los(sc, c, pp)) copSees = true;
    const tr = g.traffic[g.outMap]; if (tr) for (const c of tr.cars) if (c.type === 'police' && dist(c, pp) < 300 && los(sc, c, pp)) copSees = true;
    if (copSees) { P.raise(pts, pp, true); return; }
    // Zeugen
    const wit = [];
    for (const r of SIL.NPCs.recs) { if (r.state !== 'walking' && r.state !== 'idle') continue; if (g.scenes[r.map] !== sc || r.p.hidden) continue; if (dist(r.p, pp) < 330 && los(sc, r.p, pp)) wit.push(r); }
    for (const q of P.people) if (q.witness && dist(q, pp) < 330) wit.push({ p: q, fake: true });
    if (!wit.length) { if (o.quiet !== true) SIL.ui.toast('Niemand hat dich gesehen.', 'info'); return; }
    wit.slice(0, 3).forEach((r, i) => { r.p.say(i === 0 ? '📞 Hallo? Polizei! Da stiehlt jemand ein Auto!' : (kind === 'hit' ? 'Hilfe! Ein Unfall!' : 'Haltet den Dieb!'), 4); if (!r.fake) { r.fleeT = 3 + Math.random() * 2; r.fleeFrom = { x: pp.x, y: pp.y }; } });
    P.pending.push({ t: 3.6, pts, pos: pp });
  };
  P.raise = function (pts, pos, seen) {
    P.heat = Math.min(220, P.heat + pts); const old = P.level; P.level = lvlOf(P.heat);
    P.lastSeen = { x: pos.x, y: pos.y }; P.loseT = 0;
    if (seen) { P.state = 'chase'; P.seenNow = true; } else if (P.state === 'none') P.state = 'search';
    if (P.state !== 'chase') P.searchT = 14 + 7 * P.level;
    if (P.level > old) { SIL.ui.toast('Fahndung: ' + '★'.repeat(P.level) + ' – ' + (P.level === 1 ? 'Die Polizei sucht dich.' : P.level === 2 ? 'Streifenwagen verfolgen dich!' : P.level === 3 ? 'Mehrere Einheiten im Einsatz!' : P.level === 4 ? 'Intensive Fahndung!' : 'Maximale Polizeipräsenz!'), 'bad'); fx('fine'); }
    P.setStars();
  };
  P.onCollide = function (a, b, imp) {
    const g = G(); const pl = g.drivingVeh; if (!pl) return;
    const pa = P.units.some(u => u.veh === a || u.veh === b), isPl = a === pl || b === pl;
    if (isPl && (a.type === 'police' || b.type === 'police') && !pa) P.crime('ram', pl, { points: 25, quiet: true });
    else if (isPl && pa && imp > 90 && P.level > 0) { P.heat = Math.min(220, P.heat + 6); P.level = lvlOf(P.heat); P.setStars(); }
  };

  /* ---------------- Sterne-Anzeige ---------------- */
  P.setStars = function () {
    const host = document.getElementById('ui'); if (!host) return;
    let e = document.getElementById('wanted');
    if (!e) { e = document.createElement('div'); e.id = 'wanted'; host.appendChild(e); }
    const l = P.level; e.className = (l ? 'on ' : '') + (P.state === 'search' ? 'search' : '');
    e.innerHTML = l ? ('<span class="st">' + '★'.repeat(l) + '<i>' + '★'.repeat(5 - l) + '</i></span><small>' + (P.state === 'search' ? 'Gesucht – verstecken!' : P.state === 'chase' ? 'Polizei sieht dich' : 'Fahndung') + '</small>') : '';
  };

  /* ---------------- Einheiten ---------------- */
  function findSpawn(sc, pl) {
    const g = graphOf(sc); if (g.x.length < 8) return null; const view = 760;
    const cand = [];
    for (let i = 0; i < g.x.length; i += 3) { const d = Math.hypot(g.x[i] - pl.x, g.y[i] - pl.y); if (d > 820 && d < 1500) cand.push(i); }
    if (!cand.length) for (let i = 0; i < g.x.length; i += 3) { const d = Math.hypot(g.x[i] - pl.x, g.y[i] - pl.y); if (d > 520 && d < 2600) cand.push(i); }
    if (!cand.length) return null;
    for (let k = 0; k < 8; k++) {
      const i = cand[Math.floor(Math.random() * cand.length)], j = g.adj[i][0] ? g.adj[i][0].n : i;
      const a = Math.atan2(g.y[j] - g.y[i], g.x[j] - g.x[i]);
      const v = new SIL.Vehicle({ type: 'police', color: '#f0f0f0', owner: 'police', name: 'Streifenwagen', plate: 'BP ' + (100 + Math.floor(Math.random() * 800)), x: g.x[i], y: g.y[i], a: a, parked: false });
      if (v.hits(sc, v.x, v.y, a)) continue; if (P.vehicles().some(o => dist(o, v) < 90)) continue;
      v.map = G().outMap; v.siren = true; v.fuel = 99; return v;
    }
    return null;
  }
  function spawnUnit() {
    const g = G(), sc = g.scene, pl = g.playerPos(); const v = findSpawn(sc, pl);
    if (!v) { // ohne Straßennetz: Fußstreife vom Gehsteigknoten
      const nav = sc.nav; if (!nav) return; const i = nav.near(pl.x + (Math.random() - 0.5) * 1600, pl.y + (Math.random() - 0.5) * 1000, 900); if (i < 0 || Math.hypot(nav.x[i] - pl.x, nav.y[i] - pl.y) < 600) return;
      const o = mkPerson('Polizist', nav.x[i], nav.y[i], 'Polizist'); o.cop = true; o.walkSpeed = 105; P.people.push(o); return;
    }
    P.units.push({ veh: v, mode: 'drive', path: null, pi: 0, pathT: 0, off: [], stuckT: 0, rev: 0, last: { x: v.x, y: v.y }, born: g.t, seed: Math.random() });
  }
  function exitOfficers(u) {
    const v = u.veh, n = OFFICERS[Math.max(1, P.level)], c = Math.cos(v.a), s = Math.sin(v.a); u.off = [];
    for (let k = 0; k < n; k++) { const side = k % 2 ? -1 : 1, d = v.W / 2 + 14; const o = mkPerson('Polizist', v.x - s * side * d + c * (k - 0.5) * 12, v.y + c * side * d + s * (k - 0.5) * 12, 'Polizist'); o.cop = true; o.unit = u; o.gun = P.level >= 3; o.walkSpeed = 100 + 4 * P.level; o.runSpeed = 138 + 11 * P.level; P.people.push(o); u.off.push(o); }
    u.mode = 'stopped'; fx('door');
  }
  function boardOfficers(u) { for (const o of u.off) { const i = P.people.indexOf(o); if (i >= 0) P.people.splice(i, 1); } u.off = []; u.mode = 'drive'; u.path = null; fx('door'); }
  function removeUnit(u) { for (const o of u.off) { const i = P.people.indexOf(o); if (i >= 0) P.people.splice(i, 1); } const i = P.units.indexOf(u); if (i >= 0) P.units.splice(i, 1); }

  function driveAI(u, dt, sc, goal, aggr, chase) {
    const g = G(), v = u.veh, g2 = graphOf(sc); const d = dist(v, goal);
    u.pathT -= dt;
    let tgt = { x: goal.x, y: goal.y }, direct = d < 280 && los(sc, v, goal);
    if (!direct) {
      if (u.pathT <= 0 || !u.path || dist(u.goal || { x: -1e5, y: -1e5 }, goal) > 160) {
        u.pathT = 1.3; u.goal = { x: goal.x, y: goal.y };
        const s = nearNode(g2, v.x, v.y, 300), t = nearNode(g2, goal.x, goal.y, 420); u.path = astar(g2, s, t); u.pi = 0;
      }
      if (u.path && u.path.length) {
        let bi = u.pi, bd = 1e9; for (let i = Math.max(0, u.pi - 2); i < Math.min(u.path.length, u.pi + 12); i++) { const dd = Math.hypot(u.path[i][0] - v.x, u.path[i][1] - v.y); if (dd < bd) { bd = dd; bi = i; } }
        u.pi = bi; const la = Math.min(u.path.length - 1, bi + 2 + (v.v > 200 ? 2 : 0)); tgt = { x: u.path[la][0], y: u.path[la][1] };
      }
    }
    const want = Math.atan2(tgt.y - v.y, tgt.x - v.x); let da = ang(want - v.a);
    // Rückwärts-Entklemmen
    if (u.rev > 0) { u.rev -= dt; return { up: false, down: true, left: false, right: false, hand: false, steerA: -Math.max(-1, Math.min(1, da * 1.6)) }; }
    const near = d < 110, cap = (aggr ? v.type === 'police' ? 1 : 0.9 : 0.62) * SIL.vspec('police').vmax * (P.level >= 5 ? 1.08 : 1);
    let vt = cap * (1 - Math.min(0.72, Math.abs(da) * 0.75)); if (!direct && d > 300) vt = Math.max(vt, 150);
    if (near && !chase) vt = 0; else if (near && direct) vt = Math.min(vt, aggr ? 300 : 120);
    const inp = { up: v.v < vt - 8, down: v.v > vt + 60, left: false, right: false, hand: false, steerA: Math.max(-1, Math.min(1, da * 1.7)) };
    if (vt === 0 && v.v > 30) inp.down = true;
    // Feststecken
    if (!near) { u.stuckT += dt; if (dist(v, u.last) > 14) { u.stuckT = 0; u.last = { x: v.x, y: v.y }; } else if (u.stuckT > 1.6) { u.stuckT = 0; u.rev = 0.9; u.pathT = 0; } } else u.stuckT = 0;
    return inp;
  }

  function carCollide(a, b) {
    const box = (o, fl, fw) => ({ x: o.x, y: o.y, c: Math.cos(o.a), s: Math.sin(o.a), hl: o.L / 2 * fl, hw: o.W / 2 * fw });
    const A = box(a, 0.9, 0.78), B = box(b, 0.9, 0.78), dx = B.x - A.x, dy = B.y - A.y; let best = 1e9, bx = 0, by = 0;
    for (const ax of [[A.c, A.s], [-A.s, A.c], [B.c, B.s], [-B.s, B.c]]) {
      const ra = A.hl * Math.abs(ax[0] * A.c + ax[1] * A.s) + A.hw * Math.abs(ax[0] * -A.s + ax[1] * A.c), rb = B.hl * Math.abs(ax[0] * B.c + ax[1] * B.s) + B.hw * Math.abs(ax[0] * -B.s + ax[1] * B.c);
      const dd = dx * ax[0] + dy * ax[1], ov = ra + rb - Math.abs(dd); if (ov <= 0) return null; if (ov < best) { best = ov; const sg = dd > 0 ? -1 : 1; bx = ax[0] * sg; by = ax[1] * sg; }
    }
    return { ov: best, nx: bx, ny: by };
  }

  /* ---------------- Fußbewegung ---------------- */
  P.driveAI = (u, dt, sc, goal, aggr, chase) => driveAI(u, dt, sc, goal, aggr, chase); P.carCollide = (a, b) => carCollide(a, b);
  function footMove(o, goal, dt, speed, sc) {
    o.pathT = (o.pathT || 0) - dt; const d = dist(o, goal);
    let tx = goal.x, ty = goal.y;
    if (!(d < 260 && los(sc, o, goal)) && sc.nav) {
      if (o.pathT <= 0 || !o.path) { o.pathT = 1.0; o.path = sc.nav.path(o.x, o.y, goal.x, goal.y); o.pi = 0; }
      if (o.path && o.path.length > 1) { while (o.pi < o.path.length - 1 && Math.hypot(o.path[o.pi][0] - o.x, o.path[o.pi][1] - o.y) < 14) o.pi++; tx = o.path[o.pi][0]; ty = o.path[o.pi][1]; }
    }
    const dx = tx - o.x, dy = ty - o.y, l = Math.hypot(dx, dy) || 1; o.face(dx, dy);
    let moved = o.tryMove(sc, dx / l * speed * dt, dy / l * speed * dt);
    if (!moved) { o.pathT = Math.min(o.pathT, 0.2); moved = o.tryMove(sc, (Math.random() - 0.5) * speed * dt, (Math.random() - 0.5) * speed * dt); }
    o.stepAnim(dt, moved, speed);
  }

  /* ---------------- Hauptschleife ---------------- */
  P.update = function (dt) {
    const g = G(), sc = g.scene; if (!sc) return;
    { const we = document.getElementById('wanted'); if (we) we.style.visibility = g.cine || g.dead ? 'hidden' : ''; }
    // Zeugen-Anrufe
    for (const p of P.pending.slice()) { p.t -= dt; if (p.t <= 0) { P.pending.splice(P.pending.indexOf(p), 1); P.raise(p.pts, p.pos, false); } }
    if (P.level === 0 && !P.units.length && !P.people.length) { P.sirenSound(0); return; }
    if (sc.kind !== 'out' || g.scene.id !== g.outMap) { // Spieler im Gebäude: Polizei verliert die Spur
      if (P.units.length || P.people.length) { P.units = []; P.people = []; }
      if (P.level > 0) { if (P.state === 'chase') { P.state = 'search'; P.searchT = 10 + 5 * P.level; P.setStars(); } P.searchT -= dt * 1.4; if (P.searchT <= 0) P.clear('Du hast die Polizei abgehängt.'); }
      P.sirenSound(0); return;
    }
    const pl = g.playerPos(), plv = g.drivingVeh, onFoot = !plv && !g.curP().hidden;
    const pr = { x: pl.x, y: pl.y };
    // Sichtprüfung
    let seen = false; const R = sightR();
    for (const u of P.units) if (dist(u.veh, pr) < R && los(sc, u.veh, pr)) { seen = true; break; }
    if (!seen) for (const o of P.people) if (o.cop && dist(o, pr) < R * 0.8 && los(sc, o, pr)) { seen = true; break; }
    P.seenNow = seen;
    if (P.level > 0) {
      if (seen) { if (P.state !== 'chase') { P.state = 'chase'; P.setStars(); } P.lastSeen = pr; P.loseT = 0; }
      else if (P.state === 'chase') { P.loseT += dt; if (P.loseT > 3.5) { P.state = 'search'; P.searchT = 12 + 7 * P.level; P.setStars(); SIL.ui.toast('Du hast die Polizei aus den Augen verloren – versteck dich!', 'info'); } }
      else if (P.state === 'search') { P.searchT -= dt; if (P.searchT <= 0) { P.clear('Fahndung beendet – du bist entkommen.'); return; } }
      else if (P.state === 'none') P.state = 'search';
      // Nachschub
      P.spawnT -= dt; const want = DESIRED[P.level];
      if (P.spawnT <= 0 && P.units.length < want) { P.spawnT = P.level >= 4 ? 2.2 : 4; spawnUnit(); }
    } else if (P.units.length || P.people.length) { P.leave(dt); }
    P.updateUnits(dt, sc, pr, plv, onFoot);
    P.updateOfficers(dt, sc, pr, plv, onFoot);
    P.crowd(dt, sc, pr, plv);
    // Sirene
    let sd = 1e9; for (const u of P.units) if (u.veh.siren) sd = Math.min(sd, dist(u.veh, pr)); P.sirenSound(sd < 1100 ? Math.max(0.05, 1 - sd / 1100) : 0);
  };
  P.sirenSound = function (vol) { try { SIL.audio.siren(vol > 0, vol); } catch (e) { /* */ } };

  P.updateUnits = function (dt, sc, pr, plv, onFoot) {
    const g = G(), tr = g.traffic[g.outMap], aggr = P.level >= 2;
    for (const u of P.units.slice()) {
      const v = u.veh; v.lights = true; v.siren = P.level > 0; v.dmg = Math.min(v.dmg, 12);
      if (P.level === 0) {   // Fahndung vorbei: Streife dreht ab, fährt vom Spieler weg und verschwindet außer Sichtweite (verfolgt NICHT mehr)
        u.leaveT = (u.leaveT || 0) + dt; u.ram = false; v.siren = false;
        const dd = dist(v, pr);
        if (u.mode === 'stopped') { boardOfficers(u); }
        if (dd > 1100 || (u.leaveT > 25 && dd > 520)) { removeUnit(u); continue; }
        const ax = v.x - pr.x, ay = v.y - pr.y, al = Math.hypot(ax, ay) || 1;
        const away = { x: v.x + ax / al * 900, y: v.y + ay / al * 900 };
        if (u.mode === 'drive') { const inp = driveAI(u, dt, sc, away, false, false); v.update(dt, inp, sc, null); if (tr) tr.collide(v, g); }
        continue;
      }
      u.leaveT = 0;
      let goal = P.state === 'chase' ? (plv ? { x: pr.x + Math.cos(plv.a) * plv.v * 0.35, y: pr.y + Math.sin(plv.a) * plv.v * 0.35 } : pr) : (P.lastSeen || pr);
      // Suchmodus: um den letzten Punkt kreisen
      if (P.state === 'search' && P.lastSeen && dist(v, P.lastSeen) < 130) { u.roamT = (u.roamT || 0) - dt; if (!u.roam || u.roamT <= 0) { u.roamT = 5 + Math.random() * 4; const a = Math.random() * 6.28, r = 150 + Math.random() * 280; u.roam = { x: P.lastSeen.x + Math.cos(a) * r, y: P.lastSeen.y + Math.sin(a) * r }; } goal = u.roam; }
      if (u.mode === 'drive') {
        const inp = driveAI(u, dt, sc, goal, aggr || P.state === 'chase' && P.level >= 2, P.state === 'chase');
        v.update(dt, inp, sc, null); if (tr) tr.collide(v, g);
        // anhalten & aussteigen: Spieler zu Fuß (oder Wagen steht) in der Nähe
        const dp = dist(v, pr);
        if (P.state === 'chase' && dp < 170 && (onFoot || (plv && plv.kmh < 22)) && v.v < 150) exitOfficers(u);
        if (P.state === 'chase' && plv && dp < 120 && v.kmh > 12) u.ram = true;
      } else if (u.mode === 'stopped') {
        v.v *= 0.9; v.update(dt, { up: false, down: true, left: false, right: false, hand: true }, sc, null);
        // Beamte zurück ins Auto, wenn Spieler weit weg oder Fahndung vorbei
        if (P.state !== 'chase' || dist(v, pr) > 420) { u.waitBack = (u.waitBack || 0) + dt; if (u.waitBack > 2.5 && u.off.every(o => dist(o, v) < 60 || true)) { /* laufen zurück */ for (const o of u.off) o.returning = true; } }
        else { u.waitBack = 0; for (const o of u.off) o.returning = false; }
        if (u.off.length && u.off.every(o => o.returning && dist(o, v) < 45)) boardOfficers(u);
      }
    }
    // Fahrzeug-Fahrzeug-Kollisionen: Polizei ↔ Polizei, Polizei ↔ Spieler
    for (let i = 0; i < P.units.length; i++) {
      const a = P.units[i].veh;
      for (let j = i + 1; j < P.units.length; j++) { const b = P.units[j].veh, h = carCollide(a, b); if (h) { const k = Math.min(h.ov, 8) * 0.5; a.x += h.nx * k; a.y += h.ny * k; b.x -= h.nx * k; b.y -= h.ny * k; a.v *= 0.9; b.v *= 0.9; } }
      if (plv) { const h = carCollide(plv, a); if (h) { const imp = Math.abs(plv.v - a.v) * 0.7 + Math.abs(plv.v) * 0.3; const k = Math.min(h.ov, 12); plv.x += h.nx * k * 0.6; plv.y += h.ny * k * 0.6; a.x -= h.nx * k * 0.4; a.y -= h.ny * k * 0.4; if (imp > 55) { plv.dmg = Math.min(100, plv.dmg + imp * 0.04); a.dmg = Math.min(100, a.dmg + imp * 0.03); g.onCrash(plv, imp, a); } plv.v *= imp > 120 ? 0.6 : 0.92; a.v *= 0.8; a.ramT = 0.8; if (!P.rammed || g.t - P.rammed > 4) { P.rammed = g.t; P.heat = Math.min(220, P.heat + 5); P.level = lvlOf(P.heat); P.setStars(); } } }
    }
    // Aufräumen: weit entfernte Einheiten nach Ende der Fahndung
    for (const u of P.units.slice()) if (dist(u.veh, pr) > 2600) removeUnit(u);
  };

  P.updateOfficers = function (dt, sc, pr, plv, onFoot) {
    const g = G(); let catching = 0;
    for (const o of P.people.slice()) {
      o.update(dt);
      if (!o.cop) { // Fliehende Fahrer / Zeugen
        if (o.flee) { o.flee -= dt; const dx = o.x - pr.x, dy = o.y - pr.y, l = Math.hypot(dx, dy) || 1; o.face(dx, dy); const mv = o.tryMove(sc, dx / l * o.runSpeed * dt, dy / l * o.runSpeed * dt) || o.tryMove(sc, (Math.random() - 0.5) * 60 * dt, o.runSpeed * dt * (Math.random() < 0.5 ? 1 : -1)); o.stepAnim(dt, mv, o.runSpeed); if (o.flee <= 0 || dist(o, pr) > 1400) { const i = P.people.indexOf(o); if (i >= 0) P.people.splice(i, 1); } }
        continue;
      }
      const u = o.unit;
      if (o.returning && u) { footMove(o, u.veh, dt, o.runSpeed, sc); continue; }
      if (P.state === 'chase') {
        const sp = (o.runSpeed || 140) * (P.level >= 4 ? 1 : 0.95);
        const goal = plv ? { x: plv.x, y: plv.y } : pr; footMove(o, goal, dt, sp, sc);
        if (o.moving && Math.random() < dt * 0.25) o.say(['Stehenbleiben!', 'Polizei! Stehen bleiben!', 'Halt! Polizei!'][Math.floor(Math.random() * 3)], 2);
        // Greifen
        const reach = plv ? plv.W / 2 + 16 : 24;
        if (dist(o, goal) < reach + 4) catching += 1;
      } else if (P.state === 'search') {
        o.roamT = (o.roamT || 0) - dt; if (!o.roam || o.roamT <= 0 || dist(o, o.roam) < 20) { o.roamT = 4 + Math.random() * 4; const c = P.lastSeen || pr, a = Math.random() * 6.28, r = 40 + Math.random() * 260; o.roam = { x: c.x + Math.cos(a) * r, y: c.y + Math.sin(a) * r }; }
        footMove(o, o.roam, dt, o.walkSpeed, sc);
      }
    }
    // Festnahme: lange genug in Reichweite
    const slow = plv ? plv.kmh < 14 || plv.dmg >= 100 : true;
    if (catching && slow && P.state === 'chase' && !P.arrestBusy) { P.catchT = (P.catchT || 0) + dt * (1 + 0.4 * (catching - 1)); const need = plv ? 1.3 : 0.55; if (P.catchT > need) { P.startArrest(); } } else P.catchT = Math.max(0, (P.catchT || 0) - dt * 1.5);
    // eingekesselt im Auto (mehrere Streifenwagen direkt daneben, kaum Bewegung)
    if (plv && !P.arrestBusy && P.level > 0) { const close = P.units.filter(u => dist(u.veh, plv) < 105).length; if (close >= 2 && plv.kmh < 8) { P.boxT = (P.boxT || 0) + dt; if (P.boxT > 2.2) P.startArrest(); } else P.boxT = Math.max(0, (P.boxT || 0) - dt); } else P.boxT = 0;
  };

  P.leave = function (dt) { for (const u of P.units.slice()) { u.veh.siren = false; if (u.mode === 'stopped') boardOfficers(u); } if (P.units.length === 0 && P.people.length) P.people = P.people.filter(o => !o.cop); };

  /* Passanten: weglaufen, Polizei rufen */
  P.crowd = function (dt, sc, pr, plv) {
    P.crowdT = (P.crowdT || 0) - dt; if (P.crowdT > 0) return; P.crowdT = 0.5;
    const threats = []; if (plv && plv.kmh > 40) threats.push(plv); for (const u of P.units) if (u.veh.v > 120 || u.mode === 'stopped') threats.push(u.veh);
    if (P.state === 'chase') for (const o of P.people) if (o.cop && o.moving) threats.push(o);
    if (!threats.length) return;
    for (const r of SIL.NPCs.recs) {
      if ((r.state !== 'walking' && r.state !== 'idle') || r.p.hidden || G().scenes[r.map] !== sc || r.fleeT > 0) continue;
      for (const t of threats) { const d = dist(r.p, t); if (d < (t.W ? 150 : 110)) { r.fleeT = 2.2 + Math.random() * 1.6; r.fleeFrom = { x: t.x, y: t.y }; if (Math.random() < 0.5) r.p.say(['Polizei!', 'Hilfe!', 'Weg da!', 'Was ist da los?!', '📞 Ich ruf die Polizei!'][Math.floor(Math.random() * 5)], 2.2); break; } }
    }
  };
  P.fleeStep = function (G2, r, dt) {
    const p = r.p, sc = G2.scene; if (!r.fleeFrom) { r.fleeT = 0; return; }
    const dx = p.x - r.fleeFrom.x, dy = p.y - r.fleeFrom.y, l = Math.hypot(dx, dy) || 1, sp = p.runSpeed * 0.85; p.face(dx, dy);
    let m = p.tryMove(sc, dx / l * sp * dt, dy / l * sp * dt); if (!m) m = p.tryMove(sc, -dy / l * sp * dt, dx / l * sp * dt);
    p.stepAnim(dt, m, sp);
  };

  P.clear = function (msg) {
    const was = P.level; P.level = 0; P.heat = 0; P.state = 'none'; P.searchT = 0; P.loseT = 0; P.lastSeen = null; P.pending = []; P.setStars();
    for (const u of P.units) u.veh.siren = false; P.sirenSound(0);
    if (was && msg) SIL.ui.toast(msg, 'good');
  };

  /* ---------------- Festnahme ---------------- */
  P.startArrest = function () {
    const g = G(); if (P.arrestBusy || g.cine || g.mode !== 'play' || (SIL.gang && SIL.gang.active)) return; P.arrestBusy = true; P.stats.arrests++;
    const p = g.curP(), lvl = Math.max(1, P.level), veh = g.drivingVeh;
    // Spieler aus dem Auto ziehen
    if (veh) { const c = Math.cos(veh.a), s = Math.sin(veh.a); let pos = { x: veh.x - s * (veh.W / 2 + 16), y: veh.y + c * (veh.W / 2 + 16) }; const sc = g.scene; if (sc.blocked(pos.x, pos.y, p.r, null)) pos = { x: veh.x + s * (veh.W / 2 + 16), y: veh.y - c * (veh.W / 2 + 16) }; if (!sc.blocked(pos.x, pos.y, p.r, null)) { p.x = pos.x; p.y = pos.y; } p.hidden = false; g.drivingVeh = null; veh.v = 0; veh.parked = true; veh.door = 1; SIL.ui.driveHud(g, null); }
    p.armsUp = true; p.moving = false; p.anim = 0;
    // Beamte umstellen den Spieler
    const cops = P.people.filter(o => o.cop).sort((a, b) => dist(a, p) - dist(b, p)).slice(0, 4);
    cops.forEach((o, i) => { const a = i / Math.max(1, cops.length) * 6.28 + 0.6; o.x = p.x + Math.cos(a) * 30; o.y = p.y + Math.sin(a) * 30; o.face(p.x - o.x, p.y - o.y); o.moving = false; o.gun = true; o.say(i === 0 ? 'Polizei! Sie sind festgenommen!' : 'Hände hoch!', 3); });
    p.face(cops[0] ? cops[0].x - p.x : 0, cops[0] ? cops[0].y - p.y : 1);
    P.sirenSound(0.5);
    const fine = 120 + 130 * lvl + (veh && veh.stolen ? 220 : 0), impound = veh && veh.stolen ? veh : null;
    const station = g.scenes.sillian.map.buildings.find(b => b.place === 'polizei');
    g.playCine([
      { at: 'player', zoom: 1.7, dur: 3.2, who: 'Polizist', text: '„Polizei! Stehen bleiben – Sie sind festgenommen!“', hit: 'sting', shake: 3 },
      { black: true, card: 'FESTGENOMMEN', cardSub: 'Polizeiinspektion Sillian', dur: 2.6, at: 'player', zoom: 1.2, sfx: 'door', fn: () => P.processArrest(station, impound) },
      { at: 'player', zoom: 1.5, dur: 4.2, who: 'Beamter', text: '„Autodiebstahl, Flucht, Gefährdung … Das kostet Sie ' + SIL.Sim.fmt(fine) + ' Strafe. Ihre Papiere und Ihr Handy bekommen Sie zurück.“' },
      { at: 'player', zoom: 1.5, dur: 3, who: 'Beamter', text: '„Sie können gehen. Und lassen Sie künftig die Finger von fremden Autos.“', fn: () => P.payFine(fine) }
    ], () => { const gg = G(); try { gg.exitInterior(); } catch (e) { /* */ } const pp = gg.curP(); pp.armsUp = false; P.arrestBusy = false; P.catchT = 0; P.boxT = 0; gg.cam.snap(pp.x, pp.y); SIL.ui.toast('Du bist wieder frei. Die Polizei hat ' + SIL.Sim.fmt(fine) + ' kassiert.', 'info'); });
  };
  P.processArrest = function (station, impound) {
    const g = G(), p = g.curP();
    P.clear(); P.units = []; P.people = []; P.sirenSound(0);
    for (const id in g.vehicles) { const v = g.vehicles[id]; if (v.stolen && (v === impound || (v.map === g.outMap && dist(v, p) < 900))) delete g.vehicles[id]; }
    p.armsUp = false;
    try { if (station) g.enterInterior('polizei', 'polizei', 'sillian', station); } catch (e) { /* */ }
    g.skip(150, false);
    SIL.Sim.apply(g.cur, { stress: 12, mood: -8 });
  };
  P.payFine = function (amt) { const g = G(), c = g.cur; const pay = Math.min(amt, c.money + (g.bank[c.id] || 0)); if (c.money >= pay) SIL.Sim.pay(c, pay); else { const rest = pay - c.money; c.money = 0; g.bank[c.id] = (g.bank[c.id] || 0) - rest; } SIL.audio.sfx('fine'); g.addSms('Bezirkshauptmannschaft Lienz', 'Strafverfügung über ' + SIL.Sim.fmt(amt) + ' wegen Festnahme (Fahndung ' + '★'.repeat(Math.max(1, P.level || 1)) + ').'); };

  /* Fahrer aus dem Auto ziehen: Fahrer flieht und ruft die Polizei */
  P.spawnDriver = function (x, y, a) {
    const names = ['Herr Aigner', 'Frau Steiner', 'Herr Mair', 'Frau Gruber', 'Herr Kofler'], nm = names[Math.floor(Math.random() * names.length)];
    const o = mkPerson(nm, x, y, nm); o.runSpeed = 150; o.flee = 8; o.witness = true; o.say('Hilfe! Mein Auto! Polizei!', 4); P.people.push(o);
  };
  P.snapshot = function () { return P.level ? { heat: P.heat, level: P.level } : null; };
  P.restore = function (s) { P.reset(); if (s && s.heat) { P.heat = s.heat; P.level = lvlOf(s.heat); P.state = 'search'; P.searchT = 10 + 5 * P.level; P.lastSeen = null; P.setStars(); } };
  P.minimap = function () { const out = []; for (const u of P.units) out.push({ x: u.veh.x, y: u.veh.y, car: true }); for (const o of P.people) if (o.cop) out.push({ x: o.x, y: o.y }); return out; };
})();
