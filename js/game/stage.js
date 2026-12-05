/* Bühne: sprechende Figuren sichtbar machen (Porträt, Sprechblase, Darsteller in Filmszenen und Dialogen) */
(function () {
  'use strict';
  const SIL = window.SIL, G = SIL.G, U = SIL.util;
  const S = SIL.stage = { actors: [], speaker: null, t: 0 };
  G.stage = S;
  const NON = /^(erzähler|er|sie|es|stimme|funk|funkspruch|radio|handy|nachricht|sms|text|anruf|info|system|lautsprecher|\?+|)$/i;
  const L = (skin, hair, style, top, pants, o) => Object.assign({ skin, hair, style, top, pants, shoes: '#222' }, o || {});
  const SPECIAL = {
    'anführer': L('#d9a384', '#111', 'short', '#25272b', '#151515', { beard: 'rgba(30,30,30,.5)' }),
    'schläger': L('#e0a98a', '#2a2018', 'bald', '#3a2a2a', '#1a1a1a'),
    'angreifer': L('#d9a384', '#222', 'short', '#2a2f2a', '#181818', { cap: '#1a1a1a' }),
    'kroll': L('#e0a98a', '#9a9a9a', 'short', '#1d1d24', '#16161a', { glasses: true }),
    'gruber': L('#e8b896', '#6a5a4a', 'short', '#6a5a3a', '#3a3a3a'),
    'fahrer': L('#d9a384', '#3a2a1a', 'short', '#4a4a52', '#222', { cap: '#333' }),
    'sepp': L('#e8b896', '#7a7a7a', 'short', '#5a6a4a', '#3a3a3a', { hat: '#4a5a3a' }),
    'marco': L('#e8b896', '#2a2018', 'short', '#8a2a2a', '#223'),
    'brenner': L('#e0a98a', '#555', 'short', '#2a3a5a', '#222', { cap: '#2a3a5a' }),
    'polizist': L('#e8b896', '#3a3a3a', 'short', '#2a4a7a', '#1d2a44', { cap: '#1d2a44' }),
    'beamter': L('#e8b896', '#4a4a4a', 'short', '#3a4a5a', '#2a2a30', { glasses: true })
  };
  const clean = w => String(w || '').replace(/\s*\(.*?\)/g, '').replace(/[„“"]/g, '').trim();
  S.lookFor = function (who) {
    const name = clean(who); if (!name || NON.test(name) || name.length > 22) return null; const lc = name.toLowerCase();
    for (const id in SIL.data.chars) { const c = SIL.data.chars[id]; if (c.name.toLowerCase() === lc || id === lc) return { id, name: c.name, look: c.look, scale: c.scale || 1 }; }
    for (const id in SIL.story.npcs) { const d = SIL.story.npcs[id]; const n = clean(d.name).toLowerCase(); if (n === lc || id === lc || n.split(' ').pop() === lc) return { id, name: clean(d.name), look: d.look, scale: d.scale || 1 }; }
    for (const k in SPECIAL) if (lc.indexOf(k) === 0) return { id: 'x_' + k, name, look: SPECIAL[k], scale: 1 };
    if (name.split(' ').length > 3 || /[.!?:,]/.test(name)) return null;
    let hsh = 0; for (const ch of lc) hsh = (hsh * 31 + ch.charCodeAt(0)) >>> 0;
    const tops = ['#3a4a5a', '#5a3a3a', '#3a5a4a', '#5a5a3a', '#4a3a5a'], hairs = ['#2a2018', '#5a3b24', '#8a8a8a', '#c89a5a', '#111'];
    return { id: 'x_' + lc, name, look: L('#e3b090', hairs[hsh % 5], hsh % 7 === 0 ? 'bald' : 'short', tops[(hsh >> 3) % 5], '#2f3640', {}), scale: 1 };
  };
  S.portrait = who => { const i = S.lookFor(who); return i ? SIL.draw.avatar(i.look, 56) : null; };
  S.decorate = function (el, who) {
    if (!el) return; el.textContent = ''; if (!who) return; const src = S.portrait(who);
    if (src) { const im = document.createElement('img'); im.src = src; im.className = 'pt'; el.appendChild(im); }
    el.appendChild(document.createTextNode(who));
  };
  if (SIL.draw && SIL.draw.person && !SIL.draw._gunWrapped) {
    const dp = SIL.draw.person; SIL.draw._gunWrapped = true;
    SIL.draw.person = function (ctx, p) {
      dp.call(SIL.draw, ctx, p);
      if (p.gun) { const f = p.dir === 'l' ? -1 : 1, s = p.scale || 1; ctx.save(); ctx.translate(Math.round(p.x), Math.round(p.y)); ctx.scale(s, s); ctx.fillStyle = '#111'; ctx.fillRect(f * 5 - (f < 0 ? 9 : 0), -9, 9, 3); ctx.fillRect(f * 5 - (f < 0 ? 0 : 0) + (f < 0 ? -2 : 0), -7, 3, 4); ctx.restore(); }
    };
  }
  const blockedAt = (x, y) => { try { return G.scene && G.scene.blocked && G.scene.blocked(x, y, 9, null); } catch (e) { return false; } };
  function freeSpot(fx, fy, prefer) {
    const offs = []; for (const r of [28, 44, 62, 84]) for (const a of [0, 3.14, 1.57, 4.71, 0.8, 2.4, 3.9, 5.5]) offs.push([Math.cos(a) * r * (prefer || 1), Math.sin(a) * r * 0.6]);
    for (const o of offs) if (!blockedAt(fx + o[0], fy + o[1])) return { x: fx + o[0], y: fy + o[1] };
    return { x: fx + 30, y: fy };
  }
  function faceAll(extra) {
    const P = G.curP && G.curP(); const all = S.actors.slice(); if (extra) all.push(extra); if (P && !P.hidden) all.push(P);
    for (const a of all) { let best = null, bd = 1e9; for (const b of all) if (b !== a) { const d = Math.hypot(b.x - a.x, b.y - a.y); if (d < bd) { bd = d; best = b; } } if (best && bd < 400) a.face(best.x - a.x, best.y - a.y); }
  }
  function realNpc(info, near, maxD) {
    const N = SIL.NPCs; if (!N) return null; const sc = G.scene;
    for (const r of N.recs) if (r.def.id === info.id && !r.p.hidden) {
      const inScene = sc.kind === 'in' ? (sc.npcs || []).indexOf(r.p) >= 0 : N.outdoor(G).indexOf(r.p) >= 0;
      if (inScene && Math.hypot(r.p.x - near.x, r.p.y - near.y) < maxD) return r.p;
    }
    return null;
  }
  function spawn(info, F, dlg) {
    const pos = freeSpot(F.x, F.y), p = new SIL.Person({ id: info.id, name: info.name, look: info.look, scale: info.scale });
    p.x = pos.x; p.y = pos.y; p.loc = { s: 'stage' }; p.stage = true; p.dlg = !!dlg; S.actors.push(p); return p;
  }
  /* ---- Fahrzeuge in Filmszenen: fahren von A nach B und bleiben dort stehen ---- */
  S.vehicles = [];
  const pt = p => p === 'player' ? G.playerPos() : { x: p[0], y: p[1] };
  // Punkt auf einer Straße bei Bogenlänge s (Mittellinie + Spurversatz)
  function roadAt(r, s, off) {
    const cum = r.cum, n = r.pts.length; s = Math.max(0, Math.min(cum[n - 1], s)); let lo = 0, hi = n - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] <= s) lo = m; else hi = m; }
    const A = r.pts[lo], B = r.pts[hi], seg = (cum[hi] - cum[lo]) || 1, k = (s - cum[lo]) / seg, dx = B.x - A.x || (B[0] - A[0]), dy = B.y - A.y || (B[1] - A[1]);
    const ax = A.x !== undefined ? A.x : A[0], ay = A.y !== undefined ? A.y : A[1], bx = B.x !== undefined ? B.x : B[0], by = B.y !== undefined ? B.y : B[1];
    const tx = bx - ax, ty = by - ay, L = Math.hypot(tx, ty) || 1; const nx = -ty / L, ny = tx / L;
    return { x: ax + tx * k + nx * off, y: ay + ty * k + ny * off, a: Math.atan2(ty, tx) };
  }
  function nearestRoad(F) {
    const roads = (G.scene && G.scene.map && G.scene.map.roads) || []; let best = null;
    for (const r of roads) { if (!r.cum || !r.pts || r.pts.length < 2) continue; for (let i = 0; i < r.pts.length; i += 1) { const P = r.pts[i], px = P.x !== undefined ? P.x : P[0], py = P.y !== undefined ? P.y : P[1], d = Math.hypot(px - F.x, py - F.y); if (!best || d < best.d) best = { r, i, d }; } }
    return best && best.d < 420 ? best : null;
  }
  S.roadPath = function (F, o) {
    const nr = nearestRoad(o.near ? pt(o.near) : F); if (!nr) return null;
    const r = nr.r, dir = o.dir || 1, sStop = r.cum[nr.i] + (o.stop || 0) * dir, sStart = sStop - dir * (o.approach || 520), lane = (o.lane === undefined ? 1 : o.lane) * Math.min(r.hw * 0.5, 16) * -dir;
    const out = [], step = 10, total = Math.abs(sStop - sStart), n = Math.max(2, Math.ceil(total / step));
    for (let k = 0; k <= n; k++) { const s = sStart + (sStop - sStart) * k / n; out.push(roadAt(r, s, lane)); }
    if (o.leave) { for (let k = 1; k <= 80; k++) out.push(roadAt(r, sStop + dir * k * 12, lane)); }
    return out;
  };
  S.addVehicles = function (arr, st) {
    const F = S.focus || G.playerPos();
    for (const o of arr) {
      let path = null;
      if (o.road) path = S.roadPath(F, o.road === true ? {} : o.road);
      else { const a = pt(o.from), b = pt(o.to); const ang = Math.atan2(b.y - a.y, b.x - a.x); path = [{ x: a.x, y: a.y, a: ang }, { x: b.x, y: b.y, a: ang }]; }
      if (!path) continue;
      const v = new SIL.Vehicle({ type: o.type || 'hatch', color: o.color || '#222', x: path[0].x, y: path[0].y, a: path[0].a, parked: false, owner: 'npc', name: o.name || 'Fahrzeug', plate: o.plate || 'LZ 118 KR' });
      let L = 0; const cum = [0]; for (let i = 1; i < path.length; i++) { L += Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y); cum.push(L); }
      v.lights = o.lights !== false; v.hazard = !!o.hazard; v.cid = o.id || null; v.cine = { t: -(o.delay || 0), dur: o.dur || (st && st.dur) || 3, path, cum, L, leave: !!o.leave };
      S.vehicles.push(v);
    }
  };
  /* ---- Choreografie: Darsteller treten auf, gehen sichtbar zu einem Ziel und bleiben dort ----
     Eintrag: { id, who|name, from:[x,y]|'suv1'(Fahrzeug-id)|'player', to:[x,y]|'player', dur, delay, face:[x,y]|'player', gun, speed, hide }  */
  const posOf = (v) => (Array.isArray(v) && v[0] === 'player') ? (() => { const q = G.playerPos(); return { x: q.x + (v[1] || 0), y: q.y + (v[2] || 0) }; })() : v === 'player' ? G.playerPos() : (typeof v === 'string' ? (S.vehicles.find(c => c.cid === v) || G.playerPos()) : { x: v[0], y: v[1] });
  S.castActors = function (arr, st) {
    for (const o of arr) {
      const info = S.lookFor(o.who || o.name || o.id) || { id: 'x_' + (o.id || 'k'), name: o.name || 'Figur', look: SPECIAL['angreifer'], scale: 1 };
      const real = o.speaker ? realNpc(info, G.playerPos(), 3000) : null; if (real && !real.hidden) { real.hidden = true; (S.hiddenReal = S.hiddenReal || []).push(real); }
      let p = S.actors.find(a => a.cast && a.cid === o.id);
      if (!p) { p = new SIL.Person({ id: o.speaker ? info.id : info.id + '_' + (o.id || S.actors.length), name: info.name, look: info.look, scale: info.scale }); p.loc = { s: 'stage' }; p.stage = true; p.dlg = false; S.actors.push(p); }
      p.cast = { o, t: -(o.delay || 0), from: null, to: null, dur: o.dur || st.dur || 2.5, state: 'wait' }; p.cid = o.id; p.gun = !!o.gun; p.hidden = true;
    }
  };
  function castUpdate(dt) {
    for (const a of S.actors) {
      const c = a.cast; if (!c) continue; c.t += dt; if (c.t < 0) { a.hidden = true; continue; }
      const o = c.o;
      if (c.state === 'wait') {
        const f = posOf(o.from || o.to), spread = typeof o.from === 'string' && o.from !== 'player' ? (o.side || 1) * 22 : 0; const v = typeof o.from === 'string' && o.from !== 'player' ? S.vehicles.find(q => q.cid === o.from) : null;
        // aus dem Fahrzeug: seitlich neben dem Wagen aussteigen
        let fx = f.x, fy = f.y; if (v) { const na = (v.a || 0) + Math.PI / 2; fx += Math.cos(na) * spread; fy += Math.sin(na) * spread; }
        c.from = { x: fx, y: fy }; c.to = posOf(o.to); c.state = 'go'; a.x = fx; a.y = fy; a.hidden = false;
        c.len = Math.hypot(c.to.x - fx, c.to.y - fy); c.dur = o.speed ? c.len / o.speed : (o.dur || c.dur);
      }
      if (c.state === 'go') {
        const k = Math.min(1, c.t / Math.max(0.1, c.dur)); const nx = c.from.x + (c.to.x - c.from.x) * k, ny = c.from.y + (c.to.y - c.from.y) * k;
        if (k < 1) { a.face(nx - a.x, ny - a.y); a.moving = true; a.anim += dt * (o.run ? 15 : 9); } else { a.moving = false; a.anim = 0; c.state = 'done'; }
        a.x = nx; a.y = ny;
      } else if (c.state === 'done') {
        const fc = o.face ? posOf(o.face) : null; if (fc) a.face(fc.x - a.x, fc.y - a.y);
        if (o.then) { c.o = o = o.then; c.t = -(o.delay || 0); c.from = null; c.state = 'wait'; a.gun = o.gun !== undefined ? !!o.gun : a.gun; }
      }
    }
  }
  S.update = function (dt) {
    castUpdate(dt);
    for (const v of S.vehicles) {
      const c = v.cine; if (!c) continue; c.t += dt; if (c.t < 0) { v.v = 0; continue; }
      const k = Math.min(1, c.t / c.dur), e = c.leave ? Math.pow(k, 1.6) : 1 - (1 - k) * (1 - k), d = c.L * e;
      let i = 1; while (i < c.cum.length - 1 && c.cum[i] < d) i++;
      const A = c.path[i - 1], B = c.path[i], seg = (c.cum[i] - c.cum[i - 1]) || 1, f = Math.max(0, Math.min(1, (d - c.cum[i - 1]) / seg));
      v.x = A.x + (B.x - A.x) * f; v.y = A.y + (B.y - A.y) * f; let da = B.a - A.a; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI; v.a = A.a + da * f;
      v.v = c.leave ? c.L / c.dur * 1.5 : c.L / c.dur * 2 * (1 - k); v.braking = !c.leave && k > 0.6 && k < 1;
    }
  };
  S.setSpeaker = function (p) { S.resetBubble(); S.speaker = p || null; };
  S.resetBubble = function () { const s = S.speaker; if (s && s._dots) { s.bubble = null; s.bubbleT = 0; s._dots = false; } };
  S.cineStep = function (st) {
    if (st.clearVehicles) S.vehicles = []; if (st.vehicles) S.addVehicles(st.vehicles, st);
    if (st.uncast) { S.actors = S.actors.filter(a => !a.cast); }
    if (st.cast) S.castActors(st.cast, st);
    const who = st.who, info = who && S.lookFor(who); const P = G.curP && G.curP();
    let F = st.at ? (st.at === 'player' ? G.playerPos() : { x: st.at[0], y: st.at[1] }) : (S.focus || G.playerPos());
    if (st.at === 'player' && P) F = { x: P.x, y: P.y };
    if (S.focus && Math.hypot(S.focus.x - F.x, S.focus.y - F.y) > 300) S.actors = S.actors.filter(a => a.cast);
    S.focus = F;
    if (st.black || st.card) { S.setSpeaker(null); return; }
    if (!info) { S.setSpeaker(null); return; }
    let sp;
    if (info.id === G.cur.id && P && Math.hypot(P.x - F.x, P.y - F.y) < 260) sp = P;
    else { sp = S.actors.find(a => a.id === info.id) || realNpc(info, F, 260) || spawn(info, F, false); }
    faceAll(); S.setSpeaker(sp);
  };
  S.dlgSpeak = function (who) {
    const info = who && S.lookFor(who), P = G.curP && G.curP(); if (!P) return;
    if (!info) { S.setSpeaker(null); return; }
    if (info.id === G.cur.id) { S.setSpeaker(P); return; }
    let sp = S.actors.find(a => a.id === info.id) || realNpc(info, P, 700);
    if (!sp) { sp = spawn(info, P, true); }
    sp.face(P.x - sp.x, P.y - sp.y); P.face(sp.x - P.x, sp.y - P.y); S.setSpeaker(sp);
  };
  S.clear = function (onlyDlg) {
    S.resetBubble(); S.speaker = null;
    if (onlyDlg) S.actors = S.actors.filter(a => !a.dlg); else { S.actors = []; S.focus = null; S.vehicles = []; if (S.hiddenReal) { for (const r of S.hiddenReal) r.hidden = false; S.hiddenReal = []; } }
  };
  // vor dem Zeichnen: Darsteller einreihen, Sprechblase animieren
  S.prepare = function (list, dt) {
    S.t += dt || 0.016;
    for (const a of S.actors) { if (a.hidden) continue; a.sy = a.y; list.push(a); }
    for (const v of S.vehicles) { v.sy = v.y; list.push(v); }
    const s = S.speaker; if (s && !s.bubble || s && s._dots) { s.bubble = ['·', '··', '···'][Math.floor(S.t * 3) % 3]; s.bubbleT = 1; s._dots = true; }
  };
  if (SIL.ui) {
    const od = SIL.ui.dialog, oc = SIL.ui.closeDialog;
    SIL.ui.dialog = function (node, done) {
      od.call(SIL.ui, node, done); if (SIL.touch && SIL.touch.update) SIL.touch.update(G);
      try { S.dlgSpeak(node.who); const nm = SIL.ui.els.dlg.querySelector('.who'); if (nm) S.decorate(nm, node.who || ''); } catch (e) { /* Bühne ist optional */ }
    };
    SIL.ui.closeDialog = function () { oc.call(SIL.ui); S.clear(true); if (SIL.touch && SIL.touch.update) SIL.touch.update(G); };
  }
})();
