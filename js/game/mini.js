/* Minispiel-Rahmen: Vollbild-Overlay mit eigener Zeichenfläche (960×540), Eingabe per Maus/Touch/Tastatur,
   Sound-Helfer und Ergebnis-Übergabe an das Spiel. Spiele registrieren sich in SIL.mini.games[id] = factory(opts) → Spielobjekt:
     { title, music?, init(M), update(dt, M), draw(ctx, M), minutes? }  und beenden sich mit M.end(result). */
(function () {
  'use strict';
  const SIL = window.SIL, U = SIL.util, A = SIL.audio, I = SIL.input;
  const M = SIL.mini = { active: null, W: 960, H: 540, games: {}, ptr: { x: 0, y: 0, down: false, clicked: false, released: false }, t: 0, log: [] };

  /* ---------- DOM ---------- */
  let root, cv, ctx, xbtn, ready = false;
  function build() {
    if (ready) return; ready = true;
    root = document.createElement('div'); root.id = 'playfield'; root.className = 'hidden';
    cv = document.createElement('canvas'); cv.width = M.W; cv.height = M.H; ctx = cv.getContext('2d'); M.ctx = ctx; M.cv = cv;
    xbtn = document.createElement('button'); xbtn.id = 'mini-x'; xbtn.textContent = '✕ Beenden';
    xbtn.addEventListener('click', () => M.quit());
    root.appendChild(cv); root.appendChild(xbtn); document.body.appendChild(root);
    const pos = e => { const r = cv.getBoundingClientRect(), s = Math.min(r.width / M.W, r.height / M.H), ox = (r.width - M.W * s) / 2, oy = (r.height - M.H * s) / 2; M.ptr.x = (e.clientX - r.left - ox) / s; M.ptr.y = (e.clientY - r.top - oy) / s; };
    M.posFrom = pos;
    /* Weltmodus (3D wie in der freien Welt): Wischen = Kamera drehen, Tippen = Schuss, Halten = Dauerfeuer */
    cv.addEventListener('pointerdown', e => { if (M.worldLook && e.pointerType !== 'mouse') { pos(e); const L = M.lk = { id: e.pointerId, sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY, t0: performance.now(), moved: false }; L.timer = setTimeout(() => { if (M.lk === L && !L.moved) M.ptr.down = true; }, 230); try { cv.setPointerCapture(e.pointerId); } catch (x) { /* */ } e.preventDefault(); return; }
      pos(e); M.ptr.down = true; M.ptr.clicked = true; try { cv.setPointerCapture(e.pointerId); } catch (x) { /* */ } e.preventDefault(); });
    cv.addEventListener('pointermove', e => { const L = M.lk; if (L && e.pointerId === L.id) { if (!L.moved && Math.hypot(e.clientX - L.sx, e.clientY - L.sy) > 9) { L.moved = true; clearTimeout(L.timer); M.ptr.down = false; } if (L.moved && SIL.r3d && SIL.r3d.lookTouch) SIL.r3d.lookTouch(e.clientX - L.x, e.clientY - L.y); L.x = e.clientX; L.y = e.clientY; return; } pos(e); });
    const up = e => { const L = M.lk; if (L && e.pointerId === L.id) { clearTimeout(L.timer); M.lk = null; if (!L.moved && performance.now() - L.t0 < 260) { M.ptr.down = true; M.ptr.clicked = true; setTimeout(() => { M.ptr.down = false; }, 150); } else M.ptr.down = false; return; } pos(e); if (M.ptr.down) M.ptr.released = true; M.ptr.down = false; };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('contextmenu', e => e.preventDefault());
  }


  /* ---------- Touch-Steuerung (Handy): virtueller Stick + Tasten je Minispiel ---------- */
  const PADS = {
    fight: { stick: true, btns: [['⇧', 'ShiftLeft', { right: 124, bottom: 22 }], ['E', 'KeyE', { right: 22, bottom: 24, big: 1 }], ['R', 'KeyR', { right: 22, bottom: 128, small: 1 }]], hint: 'Stick links = laufen · Tippen/Halten rechts = zielen & schlagen/schießen' },
    chase: { btns: [['◀', 'KeyA', { left: 22, bottom: 26, wide: 1 }], ['▶', 'KeyD', { left: 118, bottom: 26, wide: 1 }], ['▲', 'KeyW', { right: 22, bottom: 100, gas: 1 }], ['▼', 'KeyS', { right: 22, bottom: 20 }], ['P', 'Space', { right: 100, bottom: 20, small: 1 }]] },
    penalty: { stick: true, btns: [['●', 'Space', { right: 22, bottom: 24, big: 1 }]] },
    safari: { btns: [['◀', 'KeyA', { left: 22, bottom: 26, wide: 1 }], ['▶', 'KeyD', { left: 118, bottom: 26, wide: 1 }], ['📷', 'Space', { right: 22, bottom: 24, big: 1 }]] },
    bike: { btns: [['▲', 'KeyW', { right: 22, bottom: 100, gas: 1 }], ['▼', 'KeyS', { right: 22, bottom: 20 }], ['⤴', 'Space', { left: 22, bottom: 26, big: 1 }]] },
    hack: { btns: [['E', 'KeyE', { right: 22, bottom: 24, big: 1 }]] }
  };
  M.padKeys = ['KeyW', 'KeyA', 'KeyS', 'KeyD'];
  function padBuild() {
    if (M.pad) return M.pad; const P = M.pad = { wrap: document.createElement('div'), zone: document.createElement('div'), base: document.createElement('div'), knob: document.createElement('div'), btns: document.createElement('div'), id: null, cx: 0, cy: 0, hint: document.createElement('div') };
    P.wrap.id = 'mpad'; P.zone.id = 'mzone'; P.base.id = 'mbase'; P.knob.id = 'mknob'; P.btns.id = 'mbtns'; P.hint.id = 'mhint'; P.base.appendChild(P.knob);
    P.wrap.append(P.zone, P.base, P.btns, P.hint); root.appendChild(P.wrap);
    const set = (c, on) => { if (on && !I.down[c]) I.hit[c] = true; I.down[c] = on; };
    const mv = e => { if (e.pointerId !== P.id) return; const R = 56; let dx = e.clientX - P.cx, dy = e.clientY - P.cy; const d = Math.hypot(dx, dy); if (d > R) { dx *= R / d; dy *= R / d; } P.knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; const T = 16; set('KeyA', dx < -T); set('KeyD', dx > T); set('KeyW', dy < -T); set('KeyS', dy > T); };
    const end = e => { if (e.pointerId !== P.id) return; if (e.type === 'pointerup' && performance.now() - P.t0 < 350 && Math.hypot(e.clientX - P.sx, e.clientY - P.sy) < 12) { M.posFrom(e); M.ptr.clicked = true; M.ptr.released = true; } P.id = null; for (const k of M.padKeys) I.down[k] = false; P.base.style.display = 'none'; };
    P.zone.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); P.t0 = performance.now(); P.sx = e.clientX; P.sy = e.clientY; P.id = e.pointerId; P.cx = e.clientX; P.cy = e.clientY; P.base.style.left = e.clientX + 'px'; P.base.style.top = e.clientY + 'px'; P.base.style.display = 'block'; P.knob.style.transform = ''; try { P.zone.setPointerCapture(e.pointerId); } catch (x) { /* */ } });
    P.zone.addEventListener('pointermove', mv); P.zone.addEventListener('pointerup', end); P.zone.addEventListener('pointercancel', end);
    return P;
  }
  M.padShow = function (id) {
    const cfg = PADS[id]; const touch = document.body.classList.contains('touch') || M.forceTouch; if (!cfg || !touch) { if (M.pad) M.pad.wrap.style.display = 'none'; return; }
    const P = padBuild(); P.wrap.style.display = 'block'; P.zone.style.display = cfg.stick ? 'block' : 'none'; P.base.style.display = 'none'; P.btns.innerHTML = ''; P.hint.textContent = cfg.hint || ''; P.hint.style.display = cfg.hint ? 'block' : 'none';
    for (const [l, code, o] of cfg.btns) {
      const b = document.createElement('div'); b.className = 'tb' + (o.wide ? ' wide' : '') + (o.big ? ' big' : '') + (o.small ? ' small' : ''); b.textContent = l;
      for (const k of ['left', 'right', 'bottom']) if (o[k] !== undefined) b.style[k] = o[k] + 'px';
      if (o.big) { b.style.width = b.style.height = '82px'; b.style.fontSize = '30px'; } if (o.gas) { b.style.width = b.style.height = '74px'; }
      const on = e => { e.preventDefault(); e.stopPropagation(); if (!I.down[code]) I.hit[code] = true; I.down[code] = true; b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch (x) { /* */ } };
      const off = e => { e.preventDefault(); I.down[code] = false; b.classList.remove('on'); };
      b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off);
      P.btns.appendChild(b);
    }
  };
  M.padHide = function () { if (M.pad) { M.pad.wrap.style.display = 'none'; } for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'KeyE', 'KeyR', 'Space']) I.down[k] = false; };

  /* ---------- Start / Ende ---------- */
  M.open = function (id, opts) {
    build(); const f = M.games[id]; if (!f) { console.warn('Minispiel fehlt', id); return null; }
    opts = opts || {}; const g = f(opts); if (!g) return null;
    M.active = { id, g, opts, t: 0, over: false }; M.t = 0; M.ptr.down = M.ptr.clicked = M.ptr.released = false; M.btns = {};
    root.classList.remove('hidden'); M.prevMusic = SIL.music && SIL.music.want;
    if (g.music && SIL.music) SIL.music.play(g.music);
    try { g.init && g.init(M); } catch (e) { console.error(e); M.active = null; root.classList.add('hidden'); return null; }
    M.padShow(id); if (opts.world && M.pad) { M.pad.hint.textContent = 'Stick links = laufen · Wischen = Kamera drehen · Tippen/Halten = schießen'; }
    M.log.push('open:' + id); return g;
  };
  // Spiel beenden (result: frei, wird an opts.done übergeben)
  M.end = function (result) {
    const a = M.active; if (!a) return; M.active = null; root.classList.add('hidden'); root.classList.remove('v3d'); document.body.classList.remove('mini3d'); M.v3d = false; M.padHide(); M.worldLook = false; M.centerAim = false; M.lk = null;
    if (SIL.music && M.prevMusic !== undefined) SIL.music.play(M.prevMusic);
    M.log.push('end:' + a.id); if (SIL.G) { SIL.G.musT = 0; }
    try { if (a.opts.done) a.opts.done(result || {}); } catch (e) { console.error(e); }
  };
  M.quit = function () { const a = M.active; if (!a) return; if (a.g.quit) a.g.quit(M); else M.end({ aborted: true }); };

  // Wird vom Spiel-Update aufgerufen, solange ein Minispiel läuft
  M.tick = function (dt) {
    const a = M.active; if (!a) return; dt = Math.min(dt, 0.05);
    a.t += dt; M.t = a.t; M.btns = M.nextBtns || {}; M.nextBtns = {};
    if (I.anyPressed(['Escape'])) { I.hit.Escape = false; M.quit(); if (!M.active) { M.ptr.clicked = M.ptr.released = false; return; } }
    try { a.g.update(dt, M); } catch (e) { console.error(e); M.end({ error: String(e) }); return; }
    if (!M.active) { M.ptr.clicked = M.ptr.released = false; return; }
    ctx.save(); ctx.clearRect(0, 0, M.W, M.H);
    try { a.g.draw(ctx, M); } catch (e) { console.error(e); }
    ctx.restore(); M.ptr.clicked = false; M.ptr.released = false;
  };

  /* ---------- Eingabe ---------- */
  M.key = code => I.isDown(code);
  M.hit = code => I.pressed(code);
  M.anyHit = codes => I.anyPressed(codes);
  M.inRect = (x, y, w, h) => M.ptr.x >= x && M.ptr.x <= x + w && M.ptr.y >= y && M.ptr.y <= y + h;
  // Immediate-Mode-Knopf: zeichnet und liefert true, wenn in diesem Frame angeklickt
  M.button = function (label, x, y, w, h, o) {
    o = o || {}; const hov = M.inRect(x, y, w, h) && !o.disabled; const c = ctx;
    c.save(); c.fillStyle = o.disabled ? 'rgba(60,60,70,.7)' : hov ? (o.hot || '#f2b84b') : (o.color || 'rgba(32,38,52,.92)');
    rr(c, x, y, w, h, 10); c.fill(); c.lineWidth = 2; c.strokeStyle = o.border || 'rgba(255,255,255,.35)'; c.stroke();
    c.fillStyle = hov ? '#1a1a1a' : o.disabled ? '#888' : '#fff'; c.font = '600 ' + (o.size || 18) + 'px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(label, x + w / 2, y + h / 2 + 1); c.restore();
    const hit = hov && M.ptr.clicked; if (hit) M.sfx('click'); return hit;
  };

  /* ---------- Zeichenhilfen ---------- */
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  M.rr = rr;
  M.text = function (s, x, y, size, color, align, o) {
    const c = ctx; o = o || {}; c.save(); c.font = (o.weight || '600') + ' ' + (size || 18) + 'px ' + (o.font || 'system-ui,sans-serif'); c.textAlign = align || 'left'; c.textBaseline = o.base || 'middle';
    if (o.shadow !== false) { c.fillStyle = 'rgba(0,0,0,.55)'; c.fillText(s, x + 1.5, y + 1.5); }
    c.fillStyle = color || '#fff'; c.fillText(s, x, y); c.restore();
  };
  M.panel = function (x, y, w, h, color) { const c = ctx; c.save(); c.fillStyle = color || 'rgba(14,18,28,.82)'; rr(c, x, y, w, h, 12); c.fill(); c.lineWidth = 1.5; c.strokeStyle = 'rgba(255,255,255,.18)'; c.stroke(); c.restore(); };
  M.bar = function (x, y, w, h, v, color, bg) { const c = ctx; c.save(); c.fillStyle = bg || 'rgba(0,0,0,.45)'; rr(c, x, y, w, h, h / 2); c.fill(); c.fillStyle = color || '#7fd16b'; rr(c, x, y, Math.max(h, w * U.clamp(v, 0, 1)), h, h / 2); c.fill(); c.restore(); };
  M.wrap = function (s, x, y, maxW, lh, size, color) { const c = ctx; c.save(); c.font = '500 ' + size + 'px system-ui,sans-serif'; const words = String(s).split(' '); let line = '', yy = y; c.textBaseline = 'top'; c.fillStyle = color || '#fff'; for (const w of words) { const t = line ? line + ' ' + w : w; if (c.measureText(t).width > maxW && line) { c.fillText(line, x, yy); line = w; yy += lh; } else line = t; } c.fillText(line, x, yy); c.restore(); return yy + lh; };

  /* ---------- Sounds (prozedural) ---------- */
  const tone = (f, d, t, v, s, dl) => A.tone && A.tone(f, d, t, v, s, dl), noise = (d, v, f, dl) => A.noise && A.noise(d, v, f, dl);
  const SFX = {
    click() { tone(660, 0.05, 'square', 0.05); },
    roll() { noise(1.1, 0.16, 140); noise(0.9, 0.1, 220, 0.2); tone(70, 1.0, 'sine', 0.08, 0.8); },
    throw() { noise(0.18, 0.18, 900); tone(220, 0.18, 'triangle', 0.08, 1.8); },
    pin() { tone(900 + Math.random() * 500, 0.07, 'square', 0.05); noise(0.09, 0.2, 2400); },
    pins(n) { for (let i = 0; i < (n || 6); i++) { noise(0.12, 0.25, 1200 + Math.random() * 2000, i * 0.045 + Math.random() * 0.03); tone(500 + Math.random() * 900, 0.06, 'square', 0.04, 1, i * 0.05); } noise(0.5, 0.2, 300, 0.05); },
    gutter() { noise(0.9, 0.12, 200); tone(120, 0.6, 'sine', 0.06, 0.7); },
    strike() { SFX.pins(10); tone(523, 0.18, 'triangle', 0.1, 1, 0.3); tone(659, 0.18, 'triangle', 0.1, 1, 0.45); tone(784, 0.35, 'triangle', 0.1, 1, 0.6); },
    dart() { noise(0.06, 0.25, 1500); tone(180, 0.1, 'triangle', 0.14, 0.5); },
    bull() { tone(988, 0.12, 'square', 0.07); tone(1319, 0.3, 'square', 0.07, 1, 0.1); },
    splash() { noise(0.45, 0.2, 2600); noise(0.3, 0.12, 1200, 0.08); tone(300, 0.2, 'sine', 0.04, 0.5); },
    bubble() { tone(500 + Math.random() * 400, 0.09, 'sine', 0.05, 1.8); },
    cheer() { for (let i = 0; i < 6; i++) noise(0.5, 0.1, 900 + Math.random() * 1200, i * 0.06); },
    groan() { tone(170, 0.5, 'sawtooth', 0.07, 0.6); tone(150, 0.5, 'sawtooth', 0.05, 0.6, 0.1); },
    ding() { tone(1320, 0.25, 'sine', 0.1); tone(1760, 0.4, 'sine', 0.07, 1, 0.08); },
    wood() { noise(0.05, 0.3, 900); tone(210, 0.08, 'triangle', 0.16, 0.6); },
    capture() { noise(0.07, 0.3, 700); tone(160, 0.12, 'triangle', 0.2, 0.5); tone(130, 0.14, 'triangle', 0.15, 0.5, 0.06); },
    check() { tone(740, 0.14, 'square', 0.07); tone(988, 0.2, 'square', 0.07, 1, 0.12); },
    win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.28, 'triangle', 0.1, 1, i * 0.12)); },
    lose() { [392, 330, 262].forEach((f, i) => tone(f, 0.35, 'triangle', 0.1, 0.9, i * 0.18)); },
    draw() { tone(440, 0.3, 'triangle', 0.08); tone(440, 0.3, 'triangle', 0.08, 1, 0.3); },
    kick() { noise(0.1, 0.4, 250); tone(110, 0.14, 'sine', 0.3, 0.5); },
    net() { noise(0.35, 0.2, 1800); },
    whistle() { tone(2100, 0.35, 'sine', 0.08, 1.04); },
    save() { noise(0.18, 0.3, 1200); tone(200, 0.1, 'square', 0.05); },
    hit() { tone(880, 0.07, 'sine', 0.1); tone(1320, 0.1, 'sine', 0.07, 1, 0.04); },
    good() { tone(1046, 0.09, 'triangle', 0.09); tone(1568, 0.14, 'triangle', 0.08, 1, 0.07); },
    miss() { tone(150, 0.16, 'sawtooth', 0.07, 0.7); },
    step() { noise(0.04, 0.08, 400); },
    bell() { tone(1568, 0.7, 'sine', 0.08); tone(2349, 0.5, 'sine', 0.04); },
    scroll() { noise(0.07, 0.05, 3000); },
    bike() { noise(0.15, 0.05, 6000); }
  };
  M.sfx = function (name, a) { try { (SFX[name] || SFX.click)(a); } catch (e) { /* Ton darf nie stören */ } };
  M.SFX = SFX;

  /* ---------- Ergebnis → Spielwerte ---------- */
  // fx: Bedürfnis-Änderungen, minutes: Spielzeit, cost: Geld (wird beim Start abgebucht)
  M.reward = function (fx, minutes) { const G = SIL.G; if (fx) SIL.Sim.apply(G.cur, fx); if (minutes) G.skip(minutes); };
})();
