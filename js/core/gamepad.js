/* Controller-Unterstützung (Standard-Mapping: Xbox/PlayStation/Switch Pro) + Menü-Navigation */
(function () {
  'use strict';
  const SIL = window.SIL, I = SIL.input;
  const P = SIL.pad = { prev: {}, held: {}, focus: 0, rep: 0, wasMenu: false, connected: false };
  const set = (code, on) => { if (on && !I.down[code]) I.hit[code] = true; if (on) { I.down[code] = true; P.held[code] = true; } else if (P.held[code]) { I.down[code] = false; delete P.held[code]; } };
  const dead = v => Math.abs(v) < 0.22 ? 0 : v;
  const getPad = () => { const l = navigator.getGamepads ? navigator.getGamepads() : []; for (const g of l) if (g && g.connected) return g; return null; };
  window.addEventListener('gamepadconnected', () => { P.connected = true; if (SIL.ui && SIL.ui.toast) SIL.ui.toast('Controller verbunden.', 'good'); });
  window.addEventListener('gamepaddisconnected', () => { P.connected = false; });

  P.releaseAll = function () { for (const c of Object.keys(P.held)) set(c, false); };
  P.menuList = function () {
    const q = [...document.querySelectorAll('#dlg .btn, #modal .btn')].filter(b => !b.classList.contains('x') && b.offsetParent !== null);
    return q;
  };
  P.poll = function (dt) {
    const gp = getPad(); if (!gp) { if (Object.keys(P.held).length) P.releaseAll(); if (I.device === 'pad') I.device = 'key'; return; }
    const G = SIL.G, UI = SIL.ui;
    const b = i => !!(gp.buttons[i] && gp.buttons[i].pressed), v = i => (gp.buttons[i] ? gp.buttons[i].value : 0);
    const edge = i => b(i) && !P.prev[i];
    let lx = dead(gp.axes[0] || 0), ly = dead(gp.axes[1] || 0);
    if (b(14)) lx = -1; if (b(15)) lx = 1; if (b(12)) ly = -1; if (b(13)) ly = 1;
    const active = Math.abs(lx) + Math.abs(ly) > 0.3 || gp.buttons.some(x => x && x.pressed);
    if (active) I.device = 'pad';
    const menu = (UI.modalOpen || UI.dlgActive) && !(G.cine);
    if (G.cine) { P.releaseAll(); I.analog = null; if (edge(0) || edge(1)) I.hit.KeyE = true; if (edge(9)) I.hit.Escape = true; }
    else if (menu) {
      P.releaseAll(); I.analog = null;
      const list = P.menuList();
      if (!P.wasMenu) P.focus = 0;
      P.focus = Math.max(0, Math.min(list.length - 1, P.focus));
      P.rep -= dt; const up = ly < -0.5, dn = ly > 0.5;
      if ((up || dn) && P.rep <= 0) { P.focus += dn ? 1 : -1; P.rep = 0.2; P.focus = Math.max(0, Math.min(list.length - 1, P.focus)); } if (!up && !dn) P.rep = 0;
      list.forEach((el, i) => el.classList.toggle('padfocus', i === P.focus));
      if (list[P.focus] && list[P.focus].scrollIntoView) { if (up || dn) list[P.focus].scrollIntoView({ block: 'nearest' }); }
      if (edge(0) && list[P.focus]) { list[P.focus].click(); }
      else if (edge(0) && UI.dlgActive) { I.hit.KeyE = true; }
      if ((edge(1) || edge(9)) && UI.modalOpen && !UI.dlgActive) I.hit.Escape = true;
    } else {
      document.querySelectorAll('.padfocus').forEach(e => e.classList.remove('padfocus'));
      const driving = !!G.drivingVeh;
      I.analog = (lx || ly) && !driving ? { x: lx, y: ly } : null;
      set('KeyA', driving && lx < -0.3); set('KeyD', driving && lx > 0.3);
      set('KeyW', driving && (ly < -0.35 || v(7) > 0.1)); set('KeyS', driving && (ly > 0.35 || v(6) > 0.1));
      set('Space', driving && b(1)); set('ShiftLeft', !driving && b(1));
      if (edge(0)) I.hit.KeyE = true;
      if (edge(2)) I.hit.KeyR = true; if (edge(3)) I.hit.KeyP = true; if (edge(4) || edge(5)) I.hit.Tab = true;
      if (edge(8)) I.hit.KeyM = true; if (edge(9)) I.hit.Escape = true; if (edge(10)) I.hit.KeyI = true;
    }
    P.wasMenu = !!menu;
    gp.buttons.forEach((x, i) => { P.prev[i] = !!(x && x.pressed); });
  };
})();
