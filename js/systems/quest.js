/* Quest-Engine: Schritte mit Prädikaten, Flags, Ziele (GPS) */
(function () {
  'use strict';
  const SIL = window.SIL;
  const Q = SIL.Quest = { acc: 0 };
  const defs = () => SIL.story.quests;
  const txt = (s, G) => typeof s.text === 'function' ? s.text(G) : s.text;

  Q.init = G => { if (!G.q) G.q = { active: {}, done: {} }; };
  Q.reset = G => { G.q = { active: {}, done: {} }; };
  Q.def = id => defs().find(d => d.id === id);

  Q.update = function (G, dt) {
    Q.acc += dt; if (Q.acc < 0.25) return; Q.acc = 0;
    const q = G.q; if (!q || (G.flags && G.flags.life)) return;
    for (const d of defs()) {
      if (q.done[d.id] || q.active[d.id] != null) continue;
      if (d.cond && !d.cond(G)) continue;
      if (d.auto) { if (d.who === G.cur.id || d.forceSwitch || d.anyChar) start(G, d); }
      else if ((!d.after || q.done[d.after]) && G.chars[d.who].unlocked) start(G, d);
    }
    for (const id of Object.keys(q.active)) {
      const d = Q.def(id); if (!d) continue;
      if (d.who !== G.cur.id && !d.anyChar) continue;
      const st = d.steps[q.active[id]];
      if (st && !st.done(G) && st.run) tryRun(G, d, st);
      if (st && st.done(G)) {
        q.active[id]++; SIL.audio.sfx('notify');
        if (q.active[id] >= d.steps.length) { delete q.active[id]; q.done[id] = true; G.ui.toast('Aufgabe abgeschlossen: ' + d.title, 'good'); if (d.onDone) d.onDone(G); }
        else G.ui.toast('Neues Ziel: ' + txt(d.steps[q.active[id]], G), 'info');
        if (G.autoSaveSoon) G.autoSaveSoon();
      }
    }
  };
  function start(G, d) {
    G.q.active[d.id] = 0; G.ui.toast('Neue Aufgabe: ' + d.title, 'info');
    if (d.forceSwitch && G.cur.id !== d.who && !G.drivingVeh) { if (d.moveTo && G.moveCharTo) G.moveCharTo(d.who, d.moveTo); G.switchChar(d.who); }
    if (d.onStart) d.onStart(G);
  }
  Q.start = (G, id) => { const d = Q.def(id); if (d && !G.q.done[id] && G.q.active[id] == null) start(G, d); };
  /* ---- Missions-Szenen: Schritt mit run(G, finish) wird ausgelöst, sobald der Ort erreicht ist ---- */
  const M = Q.mission = { busy: false, cool: 0 };
  const near = (G, at) => {
    if (!at) return true; if (typeof at === 'function') return !!at(G);
    const sc = G.scene; if (!sc) return false;
    if (at.interior) return sc.kind === 'in' && sc.placeId === at.interior;
    if (at.home) return sc.kind === 'in' && sc.placeId === 'home';
    if (sc.kind !== 'out') return false;
    let x = at.x, y = at.y, map = at.map || 'sillian';
    if (at.place) { const i = SIL.NPCs.idx[at.place]; if (!i) return false; map = i.map; x = i.b.front.x; y = i.b.front.y; }
    if (G.outMap !== map) return false; const p = G.playerPos(); return Math.hypot(p.x - x, p.y - y) < (at.r || 160);
  };
  Q.near = near;
  function tryRun(G, d, st) {
    const UI = G.ui;
    if (M.busy || G.mode !== 'play' || G.cine || SIL.mini.active || UI.dlgActive || UI.modalOpen || performance.now() < M.cool) return;
    if (st.when && !st.when(G)) return; if (!near(G, st.at)) return;
    M.busy = true;
    st.run(G, ok => { M.busy = false; if (ok === false) { M.cool = performance.now() + 15000; UI.toast('Das hat nicht geklappt – versuch es noch einmal (wieder an den Ort gehen).', 'info'); } if (G.autoSaveSoon) G.autoSaveSoon(); });
  }

  // aktuelle Hauptaufgabe der aktiven Figur
  Q.current = function (G) {
    const q = G.q; if (!q) return null;
    for (const d of defs()) if (q.active[d.id] != null && (d.who === G.cur.id || d.anyChar)) { const s = d.steps[q.active[d.id]]; return { id: d.id, title: d.title, text: txt(s, G), step: s }; }
    return null;
  };
  Q.target = function (G) { const c = Q.current(G); return c && c.step.target ? c.step.target(G) : null; };
  Q.log = function (G) {
    const out = [], q = G.q;
    for (const d of defs()) {
      if (q.done[d.id]) out.push({ title: d.title, text: 'Abgeschlossen.', done: true });
      else if (q.active[d.id] != null) out.push({ id: d.id, canSkip: !!(d.steps[q.active[d.id]] && d.steps[q.active[d.id]].skip), title: d.title + (d.who !== G.cur.id ? ' (' + SIL.data.chars[d.who].name + ')' : ''), text: txt(d.steps[q.active[d.id]], G), done: false });
    }
    return out;
  };
  /* ---- Hilfe bei Hängern: zum Ziel springen / Schritt überspringen / Hinweis auf andere Figur ---- */
  Q.pendingOther = function (G) {
    const q = G.q; if (!q) return null;
    for (const d of defs()) if (q.active[d.id] != null && d.who !== G.cur.id && !d.anyChar) return { id: d.id, title: d.title, who: d.who, text: txt(d.steps[q.active[d.id]], G) };
    return null;
  };
  Q.waitHint = function (G) {
    const q = G.q; if (!q) return null;
    for (const d of defs()) if (d.waitHint && !q.done[d.id] && q.active[d.id] == null) { const t = d.waitHint(G); if (t) return { title: d.title, text: t }; }
    return null;
  };
  Q.teleport = function (G, id) {
    const d = Q.def(id); if (!d || !G.q || G.q.active[id] == null) return false;
    const st = d.steps[G.q.active[id]]; const t = st.target ? st.target(G) : null; let map = 'sillian', x, y;
    if (t && t.place) { const i = SIL.NPCs.idx[t.place]; if (!i) return false; map = i.map; x = i.b.front.x; y = i.b.front.y + 8; }
    else if (t && t.home) { const b = SIL.story.helpers.homeB(); x = b.front.x; y = b.front.y + 8; }
    else if (t && t.x != null) { map = t.map || 'sillian'; x = t.x; y = t.y; }
    else return false;
    if (G.drivingVeh && G.exitCar) G.exitCar();
    if (G.scene && G.scene.kind === 'in') SIL.NPCs.exitScene(G, G.scene);
    if (d.who !== G.cur.id) { G.moveCharTo(d.who, { x, y, map }); G.switchChar(d.who); }
    else { G.outRef = G.outRef || {}; G.switchMap(map, x, y); const p = G.curP(); p.hidden = false; }
    M.cool = 0; return true;
  };
  Q.skipStep = function (G, id) {
    const d = Q.def(id); if (!d || !G.q || G.q.active[id] == null) return false;
    const st = d.steps[G.q.active[id]]; if (!st.skip) return false; st.skip(G); return true;
  };
  Q.onNewDay = function (G) { };
})();
