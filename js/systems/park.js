/* FREIZEITPARK (nur Online-Leben): Gelände südlich der Bahnlinie bei Sillian, Eingang mit Tageskarte, 4 Fahrgeschäfte:
   Riesenrad, Karussell, Kettenkarussell, Achterbahn. Alle Bewegungen sind eine reine Funktion der gemeinsamen Uhrzeit (Date.now),
   deshalb laufen die Fahrgeschäfte auf allen Geräten im Gleichtakt, ohne dass pro Bild Nachrichten nötig sind.
   Mitfahrer werden über das normale Spielerpaket (Feld "park": Fahrgeschäft + Sitz) synchronisiert und auf allen Geräten am Sitz gezeichnet.
   Zeitplan je Fahrgeschäft: 70-s-Zyklus = 16 s Ein-/Aussteigen + 54 s Fahrt. */
(function () {
  'use strict';
  const SIL = window.SIL, U = SIL.util, h = U.h, S = SIL.Sim, ui = SIL.ui;
  const P = SIL.park = { riding: null, mounted: false, rects: [], barrier: null };
  const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
  const g = () => SIL.G, eur = n => S.fmt(Math.round(n * 100) / 100), dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
  const on = () => !!(SIL.life && SIL.life.on(g()));
  P.on = on;
  P.R = { x: 5480, y: 5130, w: 840, h: 560 }; P.GATE = { x: 5900, y: 5130, w: 80 };
  P.C = 70; P.LOAD = 16; P.PRICE = 14; P.OPEN = [10 * 60, 22 * 60];
  P.nowS = () => Date.now() / 1000;
  P.KIOSKS = [{ x: 5810, y: 5108 }, { x: 5990, y: 5160 }]; P.IMBISS = { x: 5560, y: 5185 };
  P.RIDES = [
    { id: 'wheel', name: 'Riesenrad', icon: '🎡', x: 5640, y: 5440, seats: 16, off: 0, ax: 5640, ay: 5482, fx: { mood: 10, stress: -6 } },
    { id: 'carousel', name: 'Karussell', icon: '🎠', x: 6130, y: 5310, seats: 10, off: 23, ax: 6130, ay: 5392, fx: { mood: 9, stress: -5 } },
    { id: 'chair', name: 'Kettenkarussell', icon: '🎪', x: 5880, y: 5470, seats: 12, off: 41, ax: 5880, ay: 5542, fx: { mood: 11, stress: -5, energy: -2 } },
    { id: 'coaster', name: 'Achterbahn', icon: '🎢', x: 6135, y: 5565, seats: 8, off: 58, ax: 6296, ay: 5565, fx: { mood: 14, stress: -4, energy: -3 } }
  ];
  const CO = { rx: 125, ry: 62 };
  const WH = { R: 100, H: 130 };
  const fl = () => { const f = g().flags; return f.park || (f.park = { pass: -1, rides: 0, spent: 0, by: {} }); };
  P.state = fl;
  P.hasPass = () => fl().pass === g().day;
  P.isOpen = () => { const m = g().min; return m >= P.OPEN[0] && m < P.OPEN[1]; };

  /* ---------- Zeitplan & Posen (reine Funktionen der Uhr) ---------- */
  P.cyc = function (r, ts) { const t = (ts === undefined ? P.nowS() : ts) + r.off, idx = Math.floor(t / P.C), p = t - idx * P.C, run = p >= P.LOAD; return { idx, p, run, u: run ? (p - P.LOAD) / (P.C - P.LOAD) : 0 }; };
  const wheelTheta = c => { if (!c.run) { const k = Math.floor(c.p / 2), f = (c.p - 2 * k) / 2; return (k + sm((f - 0.55) / 0.45)) * TAU / 8; } return TAU * (1 + 2 * sm(c.u)); };
  const amp = c => c.run ? Math.min(sm(c.u / 0.14), sm((1 - c.u) / 0.14)) : 0;
  P.pose = function (r, ts) {
    const c = P.cyc(r, ts), o = { c };
    if (r.id === 'wheel') o.th = wheelTheta(c); else if (r.id === 'carousel') o.th = c.run ? TAU * 5 * sm(c.u) : 0; else if (r.id === 'chair') { o.th = c.run ? TAU * 6 * sm(c.u) : 0; o.amp = amp(c); } else o.s = c.run ? 3 * sm(c.u) : 0;
    return o;
  };
  P.coasterPt = function (s) {
    const f = q => { const th = TAU * q, rr = P.RIDES[3]; return { x: rr.x + CO.rx * Math.cos(th), y: rr.y + CO.ry * Math.sin(th) * (1 + 0.22 * Math.cos(2 * th)), z: 6 + 36 * (0.5 - 0.5 * Math.cos(3 * th)) }; };
    const a = f(s), b = f(s + 0.003); a.ang = Math.atan2(b.y - a.y, b.x - a.x); return a;
  };
  P.seatPos = function (r, i, ts, pose) {
    pose = pose || P.pose(r, ts);
    if (r.id === 'wheel') { const gd = i >> 1, ph = -Math.PI / 2 + gd * TAU / 8 - pose.th; return { x: r.x + WH.R * Math.cos(ph), y: r.y + (i & 1 ? 7 : -7), lift: WH.H + WH.R * Math.sin(ph) - 22, a: Math.PI / 2 }; }
    if (r.id === 'carousel') { const an = i * TAU / 10 + pose.th; return { x: r.x + 52 * Math.cos(an), y: r.y + 52 * Math.sin(an), lift: 12 + 5 * Math.sin(pose.th * 7 + i * 1.3), a: an + Math.PI / 2 }; }
    if (r.id === 'chair') { const an = i * TAU / 12 + pose.th, al = 0.85 * pose.amp, ringH = 82 + 70 * pose.amp, rr = 42 + 70 * Math.sin(al); return { x: r.x + rr * Math.cos(an), y: r.y + rr * Math.sin(an), lift: ringH - 70 * Math.cos(al) - 10, a: an + Math.PI / 2 }; }
    const car = i >> 1, side = i & 1 ? 1 : -1, pt = P.coasterPt(pose.s - car * 0.036); return { x: pt.x - Math.sin(pt.ang) * 6 * side, y: pt.y + Math.cos(pt.ang) * 6 * side, lift: pt.z + 7, a: pt.ang };
  };

  /* ---------- Sitzbelegung ---------- */
  P.occupied = function (ri, noSelf) {
    const set = new Set(), N = SIL.net; if (!noSelf && P.riding && P.riding.ri === ri) set.add(P.riding.seat);
    if (N && N.role !== 'off') for (const k in N.players) { const pl = N.players[k]; if (+k === N.me.pid || !pl.st || !pl.st.park) continue; if (pl.st.park.r === ri) set.add(pl.st.park.s); }
    return set;
  };
  P.boardable = function (ri) {
    const r = P.RIDES[ri], c = P.cyc(r); if (c.run) return null;
    let seats = []; if (r.id === 'wheel') { const k = Math.floor(c.p / 2), f = c.p - 2 * k; if (f < 0.8 || f > 1.95 || k > 7) return null; seats = [2 * k, 2 * k + 1]; }
    else { if (c.p < 1 || c.p > P.LOAD - 0.6) return null; for (let i = 0; i < r.seats; i++) seats.push(i); }
    const occ = P.occupied(ri); return seats.filter(s => !occ.has(s));
  };
  P.nextBoard = function (ri) { const r = P.RIDES[ri], c = P.cyc(r); return c.run ? P.C - c.p : (r.id === 'wheel' ? 0 : Math.max(0, 1 - c.p)); };

  /* ---------- Eintritt, Einsteigen, Aussteigen ---------- */
  P.buyPass = function () {
    const G = g(), f = fl(); if (P.hasPass()) { ui.toast('Deine Tageskarte für heute ist schon gültig.', 'info'); return true; }
    if (!P.isOpen()) { ui.toast('Der Park hat geschlossen (täglich 10:00–22:00 Uhr).', 'bad'); SIL.audio.sfx('error'); return false; }
    if (!SIL.life.pay(P.PRICE)) { ui.toast('Zu wenig Geld für die Tageskarte (' + eur(P.PRICE) + ').', 'bad'); SIL.audio.sfx('error'); return false; }
    f.pass = G.day; f.spent += P.PRICE; SIL.audio.sfx('buy'); ui.toast('Tageskarte gekauft (' + eur(P.PRICE) + ') – gilt heute für alle Fahrgeschäfte. Viel Spaß!', 'good'); P.syncBarrier(); return true;
  };
  P.board = function (ri) {
    const G = g(), r = P.RIDES[ri]; if (P.riding || G.drivingVeh) return false;
    if (!P.hasPass()) { ui.toast('Du brauchst eine Tageskarte (Kasse am Eingang).', 'bad'); SIL.audio.sfx('error'); return false; }
    if (!P.isOpen()) { ui.toast('Der Park hat geschlossen.', 'bad'); return false; }
    const free = P.boardable(ri); if (free === null) { const t = Math.ceil(P.nextBoard(ri)); ui.toast(r.name + ' fährt gerade – nächster Einstieg in ca. ' + t + ' s.', 'info'); return false; }
    if (!free.length) { ui.toast(r.name + ': alle Plätze belegt – warte auf die nächste Runde.', 'info'); return false; }
    const c = P.cyc(r), seat = free[0]; P.riding = { ri, seat, idx: c.idx, t: 0 }; const p = G.curP(); p.sitting = true; p.moving = false; P.place();
    const f = fl(); f.rides++; f.by[r.id] = (f.by[r.id] || 0) + 1; SIL.audio.sfx('click'); ui.toast('Gute Fahrt! ' + r.icon + ' Aussteigen am Fahrtende.', 'good'); return true;
  };
  P.place = function () {
    const rd = P.riding; if (!rd) return; const G = g(), r = P.RIDES[rd.ri], p = G.curP(), pos = P.seatPos(r, rd.seat);
    p.x = pos.x; p.y = pos.y; p.lift = pos.lift; p.faceA = pos.a; p.sitting = true; p.moving = false; p.dir = 'd';
  };
  const freeSpot = (x, y) => { const sc = g().scene; for (const rr of [0, 22, 40, 60]) for (let k = 0; k < 10; k++) { const an = k * TAU / 10, px = x + Math.cos(an) * rr, py = y + Math.sin(an) * rr; if (!sc.blocked(px, py, 12, null)) return { x: px, y: py }; } return { x, y }; };
  P.stop = function (natural) {
    const rd = P.riding; if (!rd) return; const G = g(), r = P.RIDES[rd.ri], p = G.curP(); P.riding = null;
    p.lift = 0; p.sitting = false; p.faceA = undefined; const q = freeSpot(r.ax, r.ay); p.x = q.x; p.y = q.y; try { G.cam.snap(p.x, p.y); } catch (e) { /* */ }
    if (natural) { try { S.apply(G.cur, r.fx); } catch (e) { /* */ } ui.toast('Fahrt zu Ende. ' + r.icon + ' Das hat Spaß gemacht!', 'good'); }
  };
  P.leave = function () {
    const rd = P.riding; if (!rd) return false; const r = P.RIDES[rd.ri], c = P.cyc(r);
    if (!c.run && (r.id !== 'wheel' || c.p - 2 * Math.floor(c.p / 2) < 1.95 && Math.floor(c.p / 2) === rd.seat >> 1)) { P.stop(false); return true; }
    ui.toast('Bitte sitzen bleiben – die Fahrt läuft noch.', 'info'); return false;
  };
  P.update = function (dt) {
    const G = g(); if (!G || G.mode !== 'play') return;
    if ((!on() || G.scene.kind !== 'out' || G.dead || G.cine || G.drivingVeh) && P.riding) P.stop(false);
    if (on() && !P.mounted) P.mount(); else if (!on() && P.mounted) P.unmount();
    if (!P.mounted) return; P.syncBarrier();
    const rd = P.riding; if (!rd) return; const r = P.RIDES[rd.ri], c = P.cyc(r); rd.t += dt;
    if (c.idx > rd.idx) { const gd = rd.seat >> 1, due = c.idx > rd.idx + 1 || c.run || (r.id === 'wheel' ? c.p >= 2 * gd + 0.3 : c.p >= 0.4); if (due) { P.stop(true); return; } }
    P.place();
    rd.ck = (rd.ck || 0) - dt; if (rd.ck <= 0) { rd.ck = 0.4; const N = SIL.net; if (N && N.role !== 'off') for (const k in N.players) { const pl = N.players[k]; if (+k < N.me.pid && pl.st && pl.st.park && pl.st.park.r === rd.ri && pl.st.park.s === rd.seat) { const occ = P.occupied(rd.ri, true); for (let s = 0; s < r.seats; s++) if (!occ.has(s) && (r.id !== 'wheel' || s >> 1 === rd.seat >> 1)) { rd.seat = s; break; } } } }
  };

  /* ---------- Gelände: Kollisionen (nur im Online-Leben) ---------- */
  const sillian = () => g().scenes && g().scenes.sillian;
  P.mount = function () {
    const sc = sillian(); if (!sc || P.mounted) return; const R = P.R, G0 = P.GATE, add = o => { P.rects.push(o); sc.addRect(o); };
    add({ x: R.x, y: R.y - 4, w: G0.x - G0.w / 2 - R.x, h: 8 }); add({ x: G0.x + G0.w / 2, y: R.y - 4, w: R.x + R.w - G0.x - G0.w / 2, h: 8 });
    add({ x: R.x - 4, y: R.y, w: 8, h: R.h }); add({ x: R.x + R.w - 4, y: R.y, w: 8, h: R.h }); add({ x: R.x, y: R.y + R.h - 4, w: R.w, h: 8 });
    for (const r of P.RIDES) { if (r.id === 'wheel') add({ x: r.x - 62, y: r.y - 8, w: 124, h: 16 }); else if (r.id === 'carousel') add({ x: r.x - 64, y: r.y - 64, w: 128, h: 128 }); else if (r.id === 'chair') add({ x: r.x - 56, y: r.y - 56, w: 112, h: 112 }); }
    add({ x: P.KIOSKS[0].x - 20, y: P.KIOSKS[0].y - 14, w: 40, h: 28 }); add({ x: P.KIOSKS[1].x - 15, y: P.KIOSKS[1].y - 12, w: 30, h: 24 }); add({ x: P.IMBISS.x - 36, y: P.IMBISS.y - 16, w: 72, h: 32 });
    P.mounted = true; P.barrier = null; P.syncBarrier();
  };
  P.unmount = function () {
    const sc = sillian(); if (sc) { for (const o of P.rects) sc.removeRect(o); if (P.barrier) sc.removeRect(P.barrier); } P.rects = []; P.barrier = null; P.mounted = false;
  };
  P.inside = (x, y) => x > P.R.x && x < P.R.x + P.R.w && y > P.R.y + 8 && y < P.R.y + P.R.h;
  P.syncBarrier = function () {
    const sc = sillian(); if (!sc || !P.mounted) return; const G = g(), p = G.playerPos(); const bx = P.GATE.x - P.GATE.w / 2, by = P.GATE.y - 4, onIt = p && p.x > bx - 6 && p.x < bx + P.GATE.w + 6 && p.y > by - 6 && p.y < by + 14; const want = !P.hasPass() && !(p && P.inside(p.x, p.y) && G.scene.kind === 'out') && !onIt;
    if (want && !P.barrier) { P.barrier = { x: bx, y: by, w: P.GATE.w, h: 8 }; sc.addRect(P.barrier); } else if (!want && P.barrier) { sc.removeRect(P.barrier); P.barrier = null; }
  };

  /* ---------- Interaktionen ---------- */
  P.interaction = function () {
    const G = g(); if (!on() || G.scene.kind !== 'out' || !P.mounted) return null;
    if (P.riding) return { kind: 'park', what: 'riding', text: 'E: Aussteigen (nur am Fahrtende)' };
    if (G.drivingVeh) return null; const p = G.playerPos(); if (!p) return null;
    for (const k of P.KIOSKS.concat([P.GATE])) if (dist(p.x, p.y, k.x, k.y) < 64) return { kind: 'park', what: 'ticket', text: P.hasPass() ? 'Tageskarte gültig (heute)' : 'E: Tageskarte kaufen (' + eur(P.PRICE) + ')' };
    if (dist(p.x, p.y, P.IMBISS.x, P.IMBISS.y + 16) < 56) return { kind: 'park', what: 'imbiss', text: 'E: Imbiss' };
    for (let i = 0; i < P.RIDES.length; i++) { const r = P.RIDES[i]; if (dist(p.x, p.y, r.ax, r.ay) < 62) { const b = P.boardable(i); return { kind: 'park', what: 'ride', ri: i, text: b && b.length ? 'E: Einsteigen – ' + r.name : r.name + (b === null ? ' – Fahrt läuft, Einstieg in ' + Math.ceil(P.nextBoard(i)) + ' s' : ' – alle Plätze belegt') }; } }
    return null;
  };
  P.use = function (it) {
    if (it.what === 'ticket') P.buyPass(); else if (it.what === 'imbiss') ui.shop('Brotzeit-Stand', ['bratwurst', 'zuckerwatte', 'cola', 'wasser'], g()); else if (it.what === 'ride') P.board(it.ri); else if (it.what === 'riding') P.leave();
  };

  /* ---------- Gegenstände ---------- */
  const I = SIL.data.items;
  I.bratwurst = { name: 'Bratwurstsemmel', icon: '🌭', type: 'food', price: 5.2, fx: { hunger: 40, mood: 3 } };
  I.zuckerwatte = { name: 'Zuckerwatte', icon: '🍭', type: 'food', price: 3.5, fx: { hunger: 8, mood: 12, energy: 4 } };

  /* ---------- Netz ---------- */
  P.pack = () => P.riding ? { r: P.riding.ri, s: P.riding.seat } : undefined;
  P.clean = o => { if (!o || typeof o !== 'object') return undefined; const r = o.r | 0, s = o.s | 0; if (r < 0 || r >= P.RIDES.length || s < 0 || s >= P.RIDES[r].seats) return undefined; return { r, s }; };
  P.remote = function (e, st) {
    if (st.park && st.loc === 'o:sillian') { const pk = P.clean(st.park); if (pk) { const pos = P.seatPos(P.RIDES[pk.r], pk.s); e.x = pos.x; e.y = pos.y; e.lift = pos.lift; e.sitting = true; e.faceA = pos.a; e.moving = false; e._ride = true; return; } }
    if (e._ride) { e._ride = false; e.lift = 0; e.sitting = false; e.faceA = undefined; }
  };

  /* ---------- 2D-Darstellung ---------- */
  const rr = (ctx, x, y, w, h, r) => { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); };
  const lamp = (ctx, x, y) => { ctx.fillStyle = '#2b2f36'; ctx.fillRect(x - 1.5, y - 30, 3, 30); ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(x, y - 32, 4, 0, TAU); ctx.fill(); };
  function drawGround(ctx) {
    const R = P.R; ctx.fillStyle = 'rgba(70,110,60,.9)'; ctx.fillRect(R.x - 14, R.y - 10, R.w + 28, R.h + 24);
    ctx.fillStyle = '#cfc8b6'; ctx.fillRect(R.x, R.y, R.w, R.h); ctx.fillStyle = '#c3bba7'; for (let x = R.x; x < R.x + R.w; x += 60) ctx.fillRect(x, R.y, 1, R.h); for (let y = R.y; y < R.y + R.h; y += 60) ctx.fillRect(R.x, y, R.w, 1);
    ctx.fillStyle = '#9bbd6e'; for (const r of P.RIDES) { if (r.id === 'wheel') ctx.fillRect(r.x - 70, r.y - 14, 140, 28); }
    ctx.fillStyle = '#b9b19b'; ctx.fillRect(P.GATE.x - 24, R.y, 48, 190);
    // Zaun
    ctx.strokeStyle = '#6e4f33'; ctx.lineWidth = 3; ctx.beginPath(); const gx0 = P.GATE.x - P.GATE.w / 2, gx1 = P.GATE.x + P.GATE.w / 2;
    ctx.moveTo(R.x, R.y); ctx.lineTo(gx0, R.y); ctx.moveTo(gx1, R.y); ctx.lineTo(R.x + R.w, R.y); ctx.moveTo(R.x, R.y); ctx.lineTo(R.x, R.y + R.h); ctx.lineTo(R.x + R.w, R.y + R.h); ctx.lineTo(R.x + R.w, R.y); ctx.stroke();
    ctx.fillStyle = '#7a5a3a'; for (let x = R.x; x <= R.x + R.w; x += 40) { if (x > gx0 - 6 && x < gx1 + 6) continue; ctx.fillRect(x - 2, R.y - 6, 4, 10); ctx.fillRect(x - 2, R.y + R.h - 6, 4, 10); } for (let y = R.y; y <= R.y + R.h; y += 40) { ctx.fillRect(R.x - 2, y - 2, 4, 4); ctx.fillRect(R.x + R.w - 2, y - 2, 4, 4); }
    for (const [x, y] of [[5700, 5200], [6100, 5200], [5700, 5330], [6040, 5400], [5760, 5620], [6000, 5640]]) lamp(ctx, x, y);
    for (const [x, y] of [[5770, 5250], [6030, 5250], [5890, 5390]]) { ctx.fillStyle = '#6a4a2d'; ctx.fillRect(x - 15, y - 3, 30, 6); ctx.fillStyle = '#3c3c42'; ctx.fillRect(x - 13, y + 3, 3, 5); ctx.fillRect(x + 10, y + 3, 3, 5); }
    // Achterbahn-Schatten + Schienen
    const co = P.RIDES[3]; ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = 4; ctx.beginPath(); for (let i = 0; i <= 80; i++) { const pt = P.coasterPt(i / 80); if (i) ctx.lineTo(pt.x, pt.y + 2); else ctx.moveTo(pt.x, pt.y + 2); } ctx.stroke();
    ctx.fillStyle = '#7d868f'; for (let i = 0; i < 40; i++) { const pt = P.coasterPt(i / 40); ctx.fillRect(pt.x - 1, pt.y - pt.z * 0.9, 2, pt.z * 0.9 + 1); }
    for (const w of [[-1, '#56606a'], [1, '#c5352b']]) { ctx.strokeStyle = w[1]; ctx.lineWidth = 3; ctx.beginPath(); for (let i = 0; i <= 120; i++) { const pt = P.coasterPt(i / 120); const xx = pt.x - Math.sin(pt.ang) * 6 * w[0], yy = pt.y + Math.cos(pt.ang) * 6 * w[0] - pt.z; if (i) ctx.lineTo(xx, yy); else ctx.moveTo(xx, yy); } ctx.stroke(); }
    ctx.fillStyle = '#d9d2c0'; rr(ctx, co.x + CO.rx + 4, co.y - 22, 44, 44, 4); ctx.fill(); ctx.fillStyle = '#c5352b'; ctx.fillRect(co.x + CO.rx + 4, co.y - 22, 44, 5);
  }
  function drawGate(ctx) {
    const G0 = P.GATE, x0 = G0.x - G0.w / 2 - 8, x1 = G0.x + G0.w / 2 + 8, y = G0.y;
    ctx.fillStyle = '#7a5a3a'; ctx.fillRect(x0 - 5, y - 60, 10, 62); ctx.fillRect(x1 - 5, y - 60, 10, 62);
    ctx.fillStyle = '#c5352b'; rr(ctx, x0 - 8, y - 82, x1 - x0 + 16, 26, 6); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 13px system-ui'; ctx.textAlign = 'center'; ctx.fillText('FREIZEITPARK', G0.x, y - 64); ctx.textAlign = 'left';
    for (let i = 0; i < 7; i++) { ctx.fillStyle = ['#ffd24a', '#4aa3ff', '#ff5a7a'][i % 3]; ctx.beginPath(); ctx.arc(x0 + 4 + i * ((x1 - x0 - 8) / 6), y - 52, 3, 0, TAU); ctx.fill(); }
    if (P.barrier) { ctx.fillStyle = '#d6322a'; ctx.fillRect(G0.x - G0.w / 2, y - 14, G0.w, 5); ctx.fillStyle = '#fff'; for (let i = 0; i < 6; i++) ctx.fillRect(G0.x - G0.w / 2 + 6 + i * 13, y - 14, 6, 5); ctx.fillStyle = '#444'; ctx.fillRect(G0.x - G0.w / 2 - 3, y - 20, 4, 18); ctx.fillRect(G0.x + G0.w / 2 - 1, y - 20, 4, 18); }
  }
  function drawBooth(ctx, k, w, hh, col, label) { ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.fillRect(k.x - w / 2 + 3, k.y + hh / 2 - 2, w, 6); ctx.fillStyle = col; rr(ctx, k.x - w / 2, k.y - hh / 2 - 12, w, hh + 12, 3); ctx.fill(); ctx.fillStyle = '#f5f0e0'; ctx.fillRect(k.x - w / 2 + 4, k.y - hh / 2 - 4, w - 8, 12); ctx.fillStyle = '#c5352b'; ctx.fillRect(k.x - w / 2 - 2, k.y - hh / 2 - 16, w + 4, 6); ctx.fillStyle = '#222'; ctx.font = 'bold 8px system-ui'; ctx.textAlign = 'center'; ctx.fillText(label, k.x, k.y - hh / 2 + 5); ctx.textAlign = 'left'; }
  function drawWheel(ctx, r, ts) {
    const ps = P.pose(r, ts), cx = r.x, cy = r.y, hy = cy - WH.H, th = ps.th;
    ctx.strokeStyle = '#8b939b'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(cx - 52, cy + 2); ctx.lineTo(cx, hy); ctx.lineTo(cx + 52, cy + 2); ctx.stroke(); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx - 40, cy - 28); ctx.lineTo(cx + 40, cy - 28); ctx.stroke();
    ctx.strokeStyle = '#f2f2f2'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, hy, WH.R, 0, TAU); ctx.stroke(); ctx.strokeStyle = '#c5352b'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(cx, hy, WH.R - 12, 0, TAU); ctx.stroke();
    ctx.strokeStyle = '#d9dde1'; ctx.lineWidth = 1.5; for (let i = 0; i < 8; i++) { const a = -Math.PI / 2 - th + i * TAU / 8; ctx.beginPath(); ctx.moveTo(cx, hy); ctx.lineTo(cx + Math.cos(a) * WH.R, hy + Math.sin(a) * WH.R); ctx.stroke(); }
    for (let gd = 0; gd < 8; gd++) { const a = -Math.PI / 2 + gd * TAU / 8 - th, px = cx + Math.cos(a) * WH.R, py = hy + Math.sin(a) * WH.R; ctx.strokeStyle = '#555'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py + 8); ctx.stroke(); ctx.fillStyle = ['#e0453a', '#3a8fe0', '#e8b92e', '#3fb06a'][gd % 4]; rr(ctx, px - 9, py + 8, 18, 14, 3); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.stroke(); }
    ctx.fillStyle = '#c5352b'; ctx.beginPath(); ctx.arc(cx, hy, 7, 0, TAU); ctx.fill();
  }
  function drawCarouselBack(ctx, r) { ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(r.x + 3, r.y + 5, 66, 44, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#b8892f'; ctx.beginPath(); ctx.ellipse(r.x, r.y, 62, 40, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#e8d9a8'; ctx.beginPath(); ctx.ellipse(r.x, r.y - 4, 60, 38, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#c5352b'; ctx.beginPath(); ctx.ellipse(r.x, r.y - 4, 20, 13, 0, 0, TAU); ctx.fill(); }
  function drawCarouselFront(ctx, r, ts) {
    const ps = P.pose(r, ts); ctx.strokeStyle = '#d4af37'; ctx.lineWidth = 2; for (let i = 0; i < 10; i++) { const a = i * TAU / 10 + ps.th; ctx.beginPath(); ctx.moveTo(r.x + Math.cos(a) * 52, r.y + Math.sin(a) * 33 - 4); ctx.lineTo(r.x + Math.cos(a) * 52, r.y + Math.sin(a) * 33 - 46); ctx.stroke(); }
    for (let i = 0; i < 10; i++) { const a = i * TAU / 10 + ps.th, sp = P.seatPos(r, i, ts, ps); ctx.fillStyle = ['#f5f5f5', '#9a6b3d', '#2d2d33', '#e0a0b0', '#d4a24c'][i % 5]; ctx.fillRect(sp.x - 8, sp.y - sp.lift - 3, 16, 8); ctx.fillRect(sp.x + 4, sp.y - sp.lift - 10, 5, 8); }
    ctx.fillStyle = '#c5352b'; ctx.beginPath(); ctx.moveTo(r.x - 66, r.y - 52); ctx.lineTo(r.x, r.y - 94); ctx.lineTo(r.x + 66, r.y - 52); ctx.ellipse(r.x, r.y - 52, 66, 30, 0, 0, Math.PI); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(r.x - 66 + i * 26.4, r.y - 52); ctx.lineTo(r.x, r.y - 94); ctx.lineTo(r.x - 66 + (i + 1) * 26.4, r.y - 52); ctx.closePath(); if (i % 2 === 0) ctx.fill(); }
    ctx.fillStyle = '#ffd24a'; ctx.beginPath(); ctx.arc(r.x, r.y - 97, 4, 0, TAU); ctx.fill();
  }
  function drawChairBack(ctx, r) { ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(r.x + 4, r.y + 8, 52, 24, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#6b7480'; ctx.beginPath(); ctx.ellipse(r.x, r.y, 34, 14, 0, 0, TAU); ctx.fill(); }
  function drawChairFront(ctx, r, ts) {
    const ps = P.pose(r, ts), hgt = 82 + 70 * ps.amp; ctx.fillStyle = '#9aa4ae'; ctx.fillRect(r.x - 5, r.y - hgt - 4, 10, hgt + 2);
    for (let i = 0; i < 12; i++) { const sp = P.seatPos(r, i, ts, ps), an = i * TAU / 12 + ps.th, tx = r.x + 42 * Math.cos(an), ty = r.y + 42 * Math.sin(an); ctx.strokeStyle = '#555'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(tx, ty - hgt); ctx.lineTo(sp.x, sp.y - sp.lift - 3); ctx.stroke(); ctx.fillStyle = ['#e0453a', '#3a8fe0', '#e8b92e'][i % 3]; ctx.fillRect(sp.x - 5, sp.y - sp.lift - 3, 10, 5); }
    ctx.fillStyle = '#3a8fe0'; ctx.beginPath(); ctx.ellipse(r.x, r.y - hgt, 46, 15, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#ffd24a'; ctx.beginPath(); ctx.ellipse(r.x, r.y - hgt - 3, 24, 8, 0, 0, TAU); ctx.fill();
  }
  function drawTrain(ctx, r, ts, car) {
    const ps = P.pose(r, ts), pt = P.coasterPt(ps.s - car * 0.036); ctx.save(); ctx.translate(pt.x, pt.y - pt.z - 2); ctx.rotate(pt.ang); ctx.fillStyle = car === 0 ? '#e0453a' : '#c5352b'; rr(ctx, -9, -8, 18, 16, 3); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.stroke(); ctx.fillStyle = '#222'; ctx.fillRect(-6, -9, 12, 3); ctx.restore();
  }
  let list = null;
  function build() {
    list = []; const R = P.R, mk = (sy, bb, fn) => list.push({ sy, bb, draw: fn });
    mk(-1e5, [R.x - 20, R.y - 20, R.x + R.w + 20, R.y + R.h + 20], drawGround);
    mk(P.GATE.y + 2, [P.GATE.x - 80, P.GATE.y - 100, P.GATE.x + 80, P.GATE.y + 10], drawGate);
    mk(P.KIOSKS[0].y, [P.KIOSKS[0].x - 40, P.KIOSKS[0].y - 40, P.KIOSKS[0].x + 40, P.KIOSKS[0].y + 30], ctx => drawBooth(ctx, P.KIOSKS[0], 40, 28, '#e8e2d0', 'KASSE'));
    mk(P.KIOSKS[1].y, [P.KIOSKS[1].x - 40, P.KIOSKS[1].y - 40, P.KIOSKS[1].x + 40, P.KIOSKS[1].y + 30], ctx => drawBooth(ctx, P.KIOSKS[1], 30, 24, '#e8e2d0', 'TICKETS'));
    mk(P.IMBISS.y, [P.IMBISS.x - 60, P.IMBISS.y - 50, P.IMBISS.x + 60, P.IMBISS.y + 30], ctx => drawBooth(ctx, P.IMBISS, 72, 32, '#d8a84a', 'IMBISS'));
    const w = P.RIDES[0], c = P.RIDES[1], ch = P.RIDES[2], co = P.RIDES[3];
    mk(w.y - 2, [w.x - 120, w.y - 230, w.x + 120, w.y + 20], ctx => drawWheel(ctx, w, P.nowS()));
    mk(c.y - 50, [c.x - 80, c.y - 60, c.x + 80, c.y + 60], ctx => drawCarouselBack(ctx, c));
    mk(c.y + 52, [c.x - 80, c.y - 110, c.x + 80, c.y + 60], ctx => drawCarouselFront(ctx, c, P.nowS()));
    mk(ch.y - 40, [ch.x - 110, ch.y - 40, ch.x + 110, ch.y + 60], ctx => drawChairBack(ctx, ch));
    mk(ch.y + 28, [ch.x - 110, ch.y - 200, ch.x + 110, ch.y + 80], ctx => drawChairFront(ctx, ch, P.nowS()));
    for (let k = 0; k < 4; k++) mk(0, [co.x - 200, co.y - 140, co.x + 200, co.y + 100], ctx => drawTrain(ctx, co, P.nowS(), k));
    for (let k = 0; k < 4; k++) { const o = list[list.length - 1 - k]; o.car = 3 - k; }
  }
  P.drawables = function (G, v) {
    if (!on() || G.scene.kind !== 'out') return []; if (!list) build(); const out = [];
    for (const o of list) { if (o.bb[2] < v.x0 || o.bb[0] > v.x1 || o.bb[3] < v.y0 || o.bb[1] > v.y1) continue; if (o.car !== undefined) { const co = P.RIDES[3], pt = P.coasterPt(P.pose(co).s - o.car * 0.036); o.sy = pt.y; } out.push(o); }
    return out;
  };

  /* ---------- Handy-App ---------- */
  function appRender(G, go) {
    const f = fl(), o = h('div', {}, h('h3', {}, '🎡 Freizeitpark Sillian'));
    o.appendChild(h('p', { class: 'muted' }, 'Südlich der Bahnlinie. Täglich 10–22 Uhr. Tageskarte ' + eur(P.PRICE) + ' (gilt für alle Fahrgeschäfte, bis Mitternacht). Alle Fahrgeschäfte laufen im Gleichtakt für alle Mitspieler.'));
    o.appendChild(h('p', {}, P.hasPass() ? '✅ Tageskarte für heute gültig.' : '❌ Keine gültige Tageskarte.'));
    o.appendChild(h('button', { class: 'btn sm', onclick: () => G.setGpsXY(P.GATE.x, P.GATE.y - 40, 'Freizeitpark') }, '📍 Navi zum Park'));
    for (let i = 0; i < P.RIDES.length; i++) { const r = P.RIDES[i], c = P.cyc(r), nxt = c.run ? Math.ceil(P.C - c.p) : 0; o.appendChild(h('div', { class: 'wb-art' }, h('b', {}, r.icon + ' ' + r.name), h('small', {}, (c.run ? 'Fahrt läuft – Einstieg in ca. ' + nxt + ' s' : 'Einstieg jetzt möglich') + ' · ' + r.seats + ' Plätze · bisher ' + (f.by[r.id] || 0) + '×'))); }
    o.appendChild(h('p', { class: 'muted' }, 'Gesamt: ' + f.rides + ' Fahrten, ' + eur(f.spent) + ' für Tickets ausgegeben.'));
    o.appendChild(h('button', { class: 'btn sm', onclick: () => go('x:park') }, 'Aktualisieren'));
    return o;
  }
  if (SIL.phone && SIL.phone.apps) SIL.phone.apps.push({ id: 'park', name: 'Freizeitpark', icon: '🎡', flag: 'life', render: appRender });

  /* ---------- Einhängen ---------- */
  const G = SIL.G;
  const baseFind = G.findInteraction; G.findInteraction = function () { const it = P.interaction(); if (it) return it; return baseFind.apply(G, arguments); };
  const baseInteract = G.interact; G.interact = function () { const it = G._it; if (it && it.kind === 'park' && !G.enterAnim) { P.use(it); return; } return baseInteract.apply(G, arguments); };
  const baseWalk = G.walkUpdate; G.walkUpdate = function (dt, p) { if (P.riding) { p.moving = false; return false; } return baseWalk.apply(G, arguments); };
  const baseEnter = G.enterInterior; G.enterInterior = function () { if (P.riding) P.stop(false); return baseEnter.apply(G, arguments); };
  const baseSwitch = G.switchMap; G.switchMap = function () { if (P.riding) P.stop(false); return baseSwitch.apply(G, arguments); };
  const baseUpd = G.update; G.update = function (dt) { baseUpd.apply(G, arguments); try { P.update(dt); } catch (e) { console.error(e); } };
})();
