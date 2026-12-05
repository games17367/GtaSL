/* Touch-Steuerung (Querformat): virtueller Joystick links, Aktionstasten rechts */
(function () {
  'use strict';
  const SIL = window.SIL, I = SIL.input, U = SIL.util, h = U.h;
  const T = SIL.touch = { enabled: false, joy: { id: null, cx: 0, cy: 0 }, els: {}, fsTried: false };
  const KEYS = ['KeyA', 'KeyD', 'KeyW', 'KeyS'];

  T.detect = () => ('ontouchstart' in window) || (navigator.maxTouchPoints > 0) || (window.matchMedia && matchMedia('(pointer:coarse)').matches);
  T.init = function () {
    const rot = h('div', { id: 'rotate' }, h('div', {}, h('div', { class: 'ic' }, '↻'), h('div', {}, 'Bitte das Handy quer halten (Querformat).')));
    document.body.appendChild(rot);
    if (T.detect()) T.enable(); else window.addEventListener('touchstart', () => T.enable(), { once: true });
  };
  T.enable = function () {
    if (T.enabled) return; T.enabled = true; document.body.classList.add('touch'); I.device = 'touch'; window.dispatchEvent(new Event('resize'));
    const root = U.$('ui'), E = T.els;
    E.wrap = h('div', { id: 'touch', class: 'hidden' }); E.zone = h('div', { id: 'joyzone' }); E.base = h('div', { id: 'joybase', class: 'hidden' }, h('div', { id: 'joyknob' })); E.knob = E.base.firstChild;
    const mk = (id, label, code, cls) => { const b = h('div', { id, class: 'tb ' + (cls || '') }, label); const on = e => { e.preventDefault(); e.stopPropagation(); if (!I.down[code]) I.hit[code] = true; I.down[code] = true; b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch (x) { } }; const off = e => { e.preventDefault(); I.down[code] = false; b.classList.remove('on'); }; b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('pointerleave', off); return b; };
    E.act = mk('tb-act', 'E', 'KeyE', 'big'); E.run = mk('tb-run', '⇧', 'ShiftLeft'); E.breath = mk('tb-breath', 'R', 'KeyR'); E.hand = mk('tb-hand', 'P', 'Space', 'hidden'); E.tab = mk('tb-tab', '⇄', 'Tab', 'small');
    E.left = mk('tb-left', '◀', 'KeyA', 'drv wide hidden'); E.right = mk('tb-right', '▶', 'KeyD', 'drv wide hidden'); E.gas = mk('tb-gas', '▲', 'KeyW', 'drv gas hidden'); E.brake = mk('tb-brake', '▼', 'KeyS', 'drv hidden');
    E.wrap.append(E.zone, E.base, E.act, E.run, E.breath, E.hand, E.tab, E.left, E.right, E.gas, E.brake); root.appendChild(E.wrap);
    const z = E.zone;
    const move = e => {
      if (e.pointerId !== T.joy.id) return; const R = 56; let dx = e.clientX - T.joy.cx, dy = e.clientY - T.joy.cy; const d = Math.hypot(dx, dy); if (d > R) { dx *= R / d; dy *= R / d; }
      E.knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; const x = dx / R, y = dy / R; I.analog = { x, y };
      const set = (c, on) => { if (on && !I.down[c]) I.hit[c] = true; I.down[c] = on; };
      set('KeyA', x < -0.35); set('KeyD', x > 0.35); set('KeyW', y < -0.4); set('KeyS', y > 0.4);
    };
    z.addEventListener('pointerdown', e => { e.preventDefault(); T.joy.id = e.pointerId; T.joy.cx = e.clientX; T.joy.cy = e.clientY; E.base.style.left = e.clientX + 'px'; E.base.style.top = e.clientY + 'px'; E.base.classList.remove('hidden'); E.knob.style.transform = ''; try { z.setPointerCapture(e.pointerId); } catch (x) { } T.fullscreen(); });
    z.addEventListener('pointermove', move);
    const end = e => { if (e.pointerId !== T.joy.id) return; T.joy.id = null; I.analog = null; for (const k of KEYS) I.down[k] = false; E.base.classList.add('hidden'); };
    z.addEventListener('pointerup', end); z.addEventListener('pointercancel', end);
    // Tippen auf den Hinweis löst die Aktion aus
    const pr = SIL.ui.els.prompt; if (pr) { pr.addEventListener('pointerdown', e => { e.preventDefault(); I.hit.KeyE = true; }); }
    document.addEventListener('contextmenu', e => e.preventDefault());
  };
  T.fullscreen = function () {
    if (T.fsTried) return; T.fsTried = true;
    try { const el = document.documentElement; const p = el.requestFullscreen ? el.requestFullscreen() : null; if (p && p.then) p.then(() => { try { screen.orientation.lock('landscape').catch(() => { }); } catch (e) { } }).catch(() => { }); else { try { screen.orientation.lock('landscape').catch(() => { }); } catch (e) { } } } catch (e) { }
  };
  // Sichtbarkeit je Spielzustand (wird vom HUD-Takt aufgerufen)
  T.update = function (G) {
    if (!T.enabled) return; const E = T.els, UI = SIL.ui;
    const show = G.mode === 'play' && !UI.modalOpen && !UI.dlgActive && !G.cine;
    E.wrap.classList.toggle('hidden', !show); const dr = !!G.drivingVeh; for (const k of ['left', 'right', 'gas', 'brake']) E[k].classList.toggle('hidden', !dr); E.zone.style.display = dr ? 'none' : ''; if (dr && T.joy.id !== null) { T.joy.id = null; I.analog = null; E.base.classList.add('hidden'); }
    E.hand.classList.toggle('hidden', !dr); E.run.classList.toggle('hidden', !!G.drivingVeh); E.breath.classList.toggle('hidden', !!G.drivingVeh);
    const unlocked = SIL.data.charOrder.filter(id => G.chars[id] && G.chars[id].unlocked).length > 1; E.tab.classList.toggle('hidden', !unlocked);
    E.act.textContent = G._it ? (G._it.kind === 'talk' ? '💬' : G._it.kind === 'door' ? '🚪' : G._it.kind.indexOf('car') === 0 ? '🚗' : 'E') : 'E'; E.act.classList.toggle('ready', !!G._it);
  };
})();
