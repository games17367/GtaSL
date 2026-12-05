/* Tastatur- und Mauseingaben */
(function () {
  'use strict';
  const SIL = window.SIL;
  const I = SIL.input = { down: {}, hit: {}, mouse: { x: 0, y: 0, left: false, clicked: false }, blocked: false, analog: null, device: 'key' };

  const GAME_KEYS = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab']);
  const typing = e => { const t = e.target; return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT'); };

  window.addEventListener('keydown', e => {
    if (typing(e)) return;
    I.device = 'key';
    if (!I.down[e.code]) I.hit[e.code] = true;
    I.down[e.code] = true;
    if (GAME_KEYS.has(e.code)) e.preventDefault();
  });
  window.addEventListener('keyup', e => { I.down[e.code] = false; });
  window.addEventListener('blur', () => { I.down = {}; });
  window.addEventListener('mousemove', e => { I.mouse.x = e.clientX; I.mouse.y = e.clientY; });
  window.addEventListener('mousedown', e => { if (e.button === 0) { I.mouse.left = true; I.mouse.clicked = true; } });
  window.addEventListener('mouseup', e => { if (e.button === 0) I.mouse.left = false; });

  const any = (map, codes) => { for (const c of codes) if (map[c]) return true; return false; };
  I.isDown = code => !!I.down[code];
  I.pressed = code => !!I.hit[code];
  I.anyPressed = codes => any(I.hit, codes);
  I.anyDown = codes => any(I.down, codes);
  I.axis = function () {
    if (I.analog && Math.hypot(I.analog.x, I.analog.y) > 0.12) return { x: I.analog.x, y: I.analog.y };
    let x = 0, y = 0;
    if (any(I.down, ['KeyA', 'ArrowLeft'])) x -= 1;
    if (any(I.down, ['KeyD', 'ArrowRight'])) x += 1;
    if (any(I.down, ['KeyW', 'ArrowUp'])) y -= 1;
    if (any(I.down, ['KeyS', 'ArrowDown'])) y += 1;
    return { x, y };
  };
  I.end = function () { I.hit = {}; I.mouse.clicked = false; };
  I.reset = function () { I.down = {}; I.hit = {}; };
})();
