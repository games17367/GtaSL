/* Filmszenen: Kamerafahrten mit Letterbox, Untertiteln, Titelkarten und Überblendungen */
(function () {
  'use strict';
  const SIL = window.SIL, U = SIL.util, h = U.h, G = SIL.G, UI = SIL.ui, I = SIL.input, S = SIL.Sim;
  /* Schritt: { at:[x,y]|'player', to:[x,y], zoom:z|[z0,z1], dur:s, text, who, card, cardSub, fade:'in'|'out', min, weather, sfx, fn(G), black:true } */
  G.playCine = function (steps, done) {
    if (G.cine) return;
    const root = h('div', { id: 'cine' }, h('div', { class: 'bar top' }), h('div', { class: 'bar bot' }, h('div', { class: 'cap' }, h('div', { class: 'who' }), h('div', { class: 'tx' }))), h('div', { class: 'card' }, h('div', { class: 'big' }), h('div', { class: 'sm' })), h('button', { class: 'btn skip' }, 'Überspringen ▸▸'));
    root.querySelector('.skip').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); G.endCine(true); });
    UI.els.root = UI.root; UI.root.appendChild(root);
    UI.setHudVisible(false); UI.els.drive.classList.add('hidden'); UI.els.gps.classList.add('hidden'); UI.els.unstick.classList.add('hidden'); UI.prompt(null);
    G.cine = { steps, i: -1, t: 0, done, dom: root, typed: 0 }; if (SIL.touch && SIL.touch.update) SIL.touch.update(G);
    requestAnimationFrame(() => root.classList.add('on'));
    G.nextCineStep();
  };
  const camPos = (p, G) => p === 'player' ? G.playerPos() : { x: p[0], y: p[1] };
  G.nextCineStep = function () {
    const c = G.cine; if (!c) return; c.i++;
    if (c.i >= c.steps.length) { G.endCine(false); return; }
    const st = c.steps[c.i]; c.t = 0; c.typed = 0; c.step = st; const d = c.dom;
    SIL.stage ? SIL.stage.decorate(d.querySelector('.who'), st.who || '') : (d.querySelector('.who').textContent = st.who || ''); d.querySelector('.tx').textContent = '';
    const card = d.querySelector('.card'); card.classList.toggle('show', !!st.card); d.querySelector('.big').textContent = st.card || ''; d.querySelector('.sm').textContent = st.cardSub || '';
    if (st.min != null) G.min = st.min; if (st.weather) { G.weather.type = st.weather; G.env.fog = st.weather === 'fog' ? 1 : 0; }
    if (st.fade === 'in') { UI.fade(true, 1); setTimeout(() => UI.fade(false, st.fadeMs || 1400), 40); } if (st.fade === 'out') UI.fade(true, st.fadeMs || 900);
    if (st.black) { UI.fade(true, 1); }
    if (st.music !== undefined) SIL.music.play(st.music, { ramp: st.ramp });
    if (st.hit) SIL.music.hit(st.hit);
    if (st.shake) G.cam.shake(st.shake, 0.9);
    if (st.sfx) SIL.audio.sfx(st.sfx);
    if (st.sfx2) setTimeout(() => SIL.audio.sfx(st.sfx2), (st.sfx2At || 1) * 1000);
    if (st.fn) st.fn(G);
    if (st.at) { const p = camPos(st.at, G); G.cam.snap(p.x, p.y); }
    if (SIL.stage) SIL.stage.cineStep(st);
  };
  G.cineUpdate = function (dt) {
    const c = G.cine; if (!c) return; const st = c.step; if (!st) return;
    if (SIL.stage) SIL.stage.update(dt);
    c.t += dt; const dur = st.dur || 4, k = U.clamp(c.t / dur, 0, 1), e = k * k * (3 - 2 * k);
    if (st.at) { const a = camPos(st.at, G), b = st.to ? camPos(st.to, G) : a; G.cam.x = a.x + (b.x - a.x) * e; G.cam.y = a.y + (b.y - a.y) * e; G.cam.rx = G.cam.x; G.cam.ry = G.cam.y; G.cam.clampBounds && G.cam.clampBounds(); }
    const z = Array.isArray(st.zoom) ? st.zoom[0] + (st.zoom[1] - st.zoom[0]) * e : (st.zoom || 1);
    G.cam.zoom = G.cam.baseZoom * z * (G.scene.kind === 'in' ? 1.15 : 1);
    if (st.cardDur && c.t > st.cardDur) c.dom.querySelector('.card').classList.remove('show');
    const full = (st.text || ''), dl = st.textDelay != null ? st.textDelay : 1.2, cps = 17;
    if (c.t > dl && c.typed < full.length) { c.typed = Math.min(full.length, c.typed + dt * cps); c.dom.querySelector('.tx').textContent = full.slice(0, Math.floor(c.typed)); }
    // Welt weiterlaufen lassen (Verkehr, NPCs), aber Spielzeit steht
    G.env.t += dt; G.env.night = G.scene.kind === 'in' ? 0 : S.night(G.min); S.weatherEnv(G, G.env, dt); G.env.fog = G.weather.type === 'fog' ? 1 : 0;
    SIL.NPCs.update(G, dt); if (G.scene.kind === 'out') G.worldUpdate(dt); for (const p of Object.values(G.people)) p.update(dt);
    SIL.audio.ambience(G.weather.type, G.env.night > 0.5, 0.2, G.scene.kind === 'in', dt);
    const adv = I.anyPressed(['KeyE', 'Space', 'Enter']) || I.mouse.clicked;
    if (I.anyPressed(['Escape'])) { G.endCine(true); return; }
    if (adv && c.t > 0.8) { if (c.typed < full.length && c.t > 1.2) c.typed = full.length; else if (c.typed >= full.length) G.nextCineStep(); return; }
    if (c.t >= dur && c.typed >= full.length && c.t >= dl + (full.length / cps) + 1.8 * (full ? 1 : 0)) G.nextCineStep();
    else if (!full && c.t >= dur) G.nextCineStep();
  };
  G.endCine = function (skipped) {
    const c = G.cine; if (!c) return;
    if (skipped) for (let i = c.i + 1; i < c.steps.length; i++) { const s = c.steps[i]; if (s.fn) s.fn(G); if (s.min != null) G.min = s.min; }
    G.cine = null; G.musT = 0; if (SIL.stage) SIL.stage.clear(false); c.dom.classList.remove('on'); setTimeout(() => c.dom.remove(), 500);
    UI.fade(false, 700); UI.setHudVisible(true); G.hudT = 0; if (SIL.touch && SIL.touch.update) SIL.touch.update(G); G.cam.snap(G.playerPos().x, G.playerPos().y);
    if (c.done) c.done(G);
  };

  /* ---------- Die Szenen ---------- */
  const M = () => G.scenes.sillian.map;
  G.cineActEnd = function (done) {
    G.playCine([
      { at: 'player', zoom: 1.0, dur: 3, fade: 'out', fadeMs: 1600, music: 'sad', hit: 'boom', text: 'In dieser Nacht hat die Familie Egger eine Linie überschritten – und es gibt kein Zurück.', who: 'Erzähler', sfx: 'chapter' },
      { black: true, card: 'ENDE VON AKT 1', cardSub: 'Die weiße Linie', dur: 6, at: 'player', zoom: 1.0, sfx: 'heartbeat' }
    ], done);
  };
})();
