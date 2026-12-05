/* Wohnen: Licht an/aus, Hinsetzen, Zimmertüren, Regal ansehen (nur Innenräume) */
(function () {
  'use strict';
  const SIL = window.SIL, G = SIL.G, UI = SIL.ui, S = SIL.Sim;
  const TS = 40, HL = SIL.homelife = {};
  G.roomLight = true; G.sitting = null;

  HL.stand = function (silent) {
    const f = G.sitting; if (!f) return; const p = G.curP(); G.sitting = null; p.sitting = false; p.faceA = undefined;
    const sc = G.scene; if (sc && sc.spawnNear) { const q = sc.spawnNear({ tx: f.tx, ty: f.ty }); p.x = q.x; p.y = q.y; }
    if (!silent && UI) UI.toast('Du stehst auf.', 'info');
  };
  HL.sit = function (f) {
    const p = G.curP(), sc = G.scene; if (!f || sc.kind !== 'in') return;
    let face = Math.PI / 2; for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const c = sc.tileAt(f.tx + dx, f.ty + dy); if (c === 'T' || c === 'X' || c === 'C') { face = Math.atan2(dy, dx); break; } }
    G.sitting = f; p.sitting = true; p.faceA = face; p.moving = false; p.x = f.x + TS / 2; p.y = f.y + TS / 2 + 2; G.sitT = 0;
    if (SIL.audio && SIL.audio.sfx) SIL.audio.sfx('click');
    if (UI) UI.toast('Du setzt dich. Bewegen zum Aufstehen.', 'info');
  };
  HL.toggleLight = function () {
    G.roomLight = !G.roomLight; if (SIL.audio && SIL.audio.sfx) SIL.audio.sfx('click');
    if (UI) UI.toast(G.roomLight ? 'Licht an.' : 'Licht aus.', 'info');
  };

  const baseWalk = G.walkUpdate;
  G.walkUpdate = function (dt, p) {
    const sc = G.scene;
    if (sc && sc.kind === 'in' && sc.doors && sc.doors.length) {          // Türen schwingen auf, wenn jemand nahe ist
      const who = [p]; if (sc.npcs) for (const n of sc.npcs) who.push(n);
      for (const d of sc.doors) { let near = false; for (const q of who) if (Math.hypot(q.x - d.x, q.y - d.y) < 46) { near = true; break; } d.ang += ((near ? 1 : 0) - d.ang) * Math.min(1, dt * 7); if (Math.abs(d.ang - (near ? 1 : 0)) < 0.01) d.ang = near ? 1 : 0; }
    }
    if (G.sitting) {
      if (!sc || sc.kind !== 'in') { G.sitting = null; p.sitting = false; return baseWalk.call(G, dt, p); }
      const ax = SIL.input.axis(); if (ax.x || ax.y) { HL.stand(true); return baseWalk.call(G, dt, p); }
      p.moving = false; G.sitT = (G.sitT || 0) + dt; if (G.sitT > 6 && G.cur && S) { G.sitT = 0; try { S.apply(G.cur, { energy: 1, stress: -1.5 }); } catch (e) { /* */ } }
      return false;
    }
    return baseWalk.call(G, dt, p);
  };

  const baseUse = G.useObject;
  G.useObject = function (o) {
    if (o.act === 'lamp') { HL.toggleLight(); return; }
    if (o.act === 'chair') { if (G.sitting) HL.stand(); else HL.sit(o.f); return; }
    if (G.sitting) HL.stand(true);
    if (o.act === 'shelf' && G.scene.id === 'home') {
      const c = G.cur;
      UI.menu('Regal', [
        { name: 'Ein Buch lesen', sub: '20 Minuten', btn: 'Lesen', go: () => { G.skip(20); S.apply(c, { stress: -6, mood: 3, energy: -1 }); UI.toast('Du liest eine Weile. Das tut gut.', 'good'); return false; } },
        { name: 'Aufräumen', sub: '15 Minuten', btn: 'Aufräumen', go: () => { G.skip(15); S.apply(c, { mood: 2, stress: -2, energy: -2 }); UI.toast('Alles wieder ordentlich.', 'good'); return false; } }
      ], G); return;
    }
    return baseUse.call(G, o);
  };
  const baseText = G.objText;
  G.objText = function (o) {
    if (o.act === 'lamp') return G.roomLight ? 'E: Licht ausschalten' : 'E: Licht einschalten';
    if (o.act === 'chair') return G.sitting ? 'E: Aufstehen' : 'E: Hinsetzen';
    if (o.act === 'shelf' && G.scene.id === 'home') return 'E: Regal – Buch lesen';
    return baseText.call(G, o);
  };
  const baseEnter = G.enterInterior;
  G.enterInterior = function () { G.roomLight = true; G.sitting = null; const p = G.curP && G.curP(); if (p) { p.sitting = false; p.faceA = undefined; } return baseEnter.apply(G, arguments); };
})();
