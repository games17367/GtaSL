/* HAUSTIERE (nur Online-Leben): Hunde und Katzen aus dem Tierheim, Pflege (Futter, Streicheln, Spielen, Tierarzt),
   Verhalten (folgt dir, sitzt, liegt, schläft, holt den Ball), Speicherung im Welt-Spielstand (flags.life.pets) und
   Synchronisation: andere Spieler sehen deine Tiere und können sie streicheln (Ereignis 'pp' über den Host).
   Rendering: 3D (render3d.js petModel) und 2D (Pet.draw). Handy-App „Haustiere“ (Meine Tiere, Tierheim, Tierbedarf, Tierarzt). */
(function () {
  'use strict';
  const SIL = window.SIL, U = SIL.util, h = U.h, S = SIL.Sim;
  const P = SIL.pets = { ents: [], remotes: {}, max: 2, vetCost: 35, vaccCost: 25, _last: null, _day: -1 };
  const g = () => SIL.G, dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const eur = n => S.fmt(Math.round(n * 100) / 100);
  const wrap = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
  const on = () => !!(SIL.life && SIL.G && SIL.life.on(SIL.G));

  /* ---------- Rassen ---------- */
  const C = (m, a, x) => Object.assign({ m, a }, x || {});
  P.BREEDS = {
    dog: [
      { id: 'labrador', name: 'Labrador', L: 20, H: 10.5, W: 8.5, leg: 8.5, ear: 'floppy', tail: 'otter', sc: 1, price: 190, cols: [C('#d9b36a', '#ecd29a', { n: 'gelb' }), C('#26221f', '#3a3430', { n: 'schwarz' }), C('#6a4326', '#82583a', { n: 'braun' })] },
      { id: 'schaefer', name: 'Deutscher Schäferhund', L: 21, H: 10.5, W: 8, leg: 10, ear: 'point', tail: 'bush', sc: 1.08, price: 240, cols: [C('#b98a50', '#d9b078', { n: 'schwarz-braun', saddle: '#2b241e', mask: '#2b241e' }), C('#2a2420', '#4a3a2c', { n: 'schwarz' })] },
      { id: 'dackel', name: 'Dackel', L: 24, H: 8, W: 7, leg: 4.2, ear: 'floppy', tail: 'thin', sc: 0.95, price: 170, cols: [C('#7a4a2a', '#9a6a40', { n: 'braun' }), C('#241e1a', '#a8703c', { n: 'schwarz-lohfarben' })] },
      { id: 'husky', name: 'Husky', L: 20, H: 10, W: 8.5, leg: 9, ear: 'point', tail: 'curl', sc: 1.02, price: 260, cols: [C('#7c8088', '#eef0f2', { n: 'grau-weiß', mask: '#4a4d54' }), C('#a85a30', '#f2ece4', { n: 'rot-weiß', mask: '#7a3c20' })] },
      { id: 'collie', name: 'Border Collie', L: 19.5, H: 9.5, W: 7.5, leg: 9, ear: 'half', tail: 'bush', sc: 1, price: 220, cols: [C('#1e1e22', '#f4f4f4', { n: 'schwarz-weiß' }), C('#7a4a2a', '#f4f0e8', { n: 'braun-weiß' })] },
      { id: 'misch', name: 'Mischling', L: 19, H: 10, W: 8, leg: 8.5, ear: 'floppy', tail: 'normal', sc: 1, price: 120, cols: [C('#b08a5a', '#e8dcc8', { n: 'sandfarben' }), C('#8a8a86', '#d8d4cc', { n: 'grau' }), C('#c9a070', '#ffffff', { n: 'braun-weiß' })] }
    ],
    cat: [
      { id: 'kurzhaar', name: 'Europäisch Kurzhaar', L: 12, H: 5.6, W: 4.8, leg: 5.2, ear: 'point', tail: 'cat', sc: 1, price: 90, cols: [C('#8a8d92', '#c8cacd', { n: 'grau getigert', stripe: '#55585c' }), C('#1f1f22', '#2c2c30', { n: 'schwarz' }), C('#8a6a44', '#c8aa80', { n: 'braun getigert', stripe: '#4a3822' })] },
      { id: 'rotkater', name: 'Rote Katze', L: 12, H: 5.6, W: 4.8, leg: 5.2, ear: 'point', tail: 'cat', sc: 1, price: 85, cols: [C('#d9822b', '#f0b777', { n: 'rot getigert', stripe: '#b05f18' })] },
      { id: 'siam', name: 'Siamkatze', L: 12.5, H: 5.2, W: 4.4, leg: 5.8, ear: 'point', tail: 'cat', sc: 1, price: 140, cols: [C('#e8dcc4', '#f2e8d4', { n: 'Seal Point', pts: '#4a3a32' }), C('#e6e2dc', '#f2f0ec', { n: 'Blue Point', pts: '#6a7480' })] },
      { id: 'perser', name: 'Perserkatze', L: 12, H: 6.2, W: 6.2, leg: 4.6, ear: 'round', tail: 'fluffy', sc: 1, price: 180, cols: [C('#f0ebe2', '#ffffff', { n: 'weiß' }), C('#b8b4ae', '#d8d4ce', { n: 'silber' })] },
      { id: 'maine', name: 'Maine Coon', L: 14, H: 6.6, W: 6, leg: 6.4, ear: 'point', tail: 'fluffy', sc: 1.25, price: 200, cols: [C('#7a5c3a', '#c8b090', { n: 'braun getigert', stripe: '#3e2c1c' }), C('#2a2a2e', '#5a5a60', { n: 'schwarz-silber' })] },
      { id: 'glueck', name: 'Glückskatze', L: 12, H: 5.6, W: 4.8, leg: 5.2, ear: 'point', tail: 'cat', sc: 1, price: 75, cols: [C('#f2f2f0', '#e08a30', { n: 'dreifarbig', patch: '#262626' })] }
    ]
  };
  const DOGN = ['Bello', 'Rex', 'Luna', 'Max', 'Balu', 'Emma', 'Flocke', 'Struppi', 'Sunny', 'Zita', 'Gipsy', 'Sepp', 'Loki', 'Maja', 'Rocky', 'Bruno', 'Cora', 'Fritz'];
  const CATN = ['Mia', 'Minka', 'Felix', 'Mimi', 'Sissi', 'Tiger', 'Lilly', 'Murli', 'Mohrle', 'Karl', 'Nala', 'Findus', 'Pepi', 'Susi', 'Mauzi', 'Gustl'];
  const POSES = ['stand', 'sit', 'lie', 'sleep', 'eat', 'paw'];
  const cleanName = s => String(s == null ? '' : s).replace(/[<>&"'`\u0000-\u001f]/g, '').trim().slice(0, 14);
  P.def = (kind, bi) => { const l = P.BREEDS[kind === 'cat' ? 'cat' : 'dog']; return l[clamp(bi | 0, 0, l.length - 1)]; };
  P.look = (kind, bi, ci) => { const d = P.def(kind, bi); return { def: d, c: d.cols[clamp(ci | 0, 0, d.cols.length - 1)] }; };

  /* ---------- Gegenstände (Supermarkt + Tierbedarf-App); nur im Online-Leben sichtbar ---------- */
  const I = SIL.data.items;
  I.hundefutter = { name: 'Hundefutter (Dose)', icon: '🥫', type: 'key', price: 1.9, fx: {}, pet: 'dog', desc: 'Für Hunde. Macht richtig satt.' };
  I.katzenfutter = { name: 'Katzenfutter (Schale)', icon: '🐟', type: 'key', price: 1.5, fx: {}, pet: 'cat', desc: 'Für Katzen. Macht satt.' };
  I.leckerli = { name: 'Leckerli', icon: '🦴', type: 'key', price: 1.2, fx: {}, pet: 'any', desc: 'Für Hund und Katze – hebt die Laune.' };
  I.tierball = { name: 'Gummiball', icon: '🎾', type: 'key', price: 3.9, fx: {}, pet: 'dog', tool: true, desc: 'Zum Apportieren für Hunde.' };
  I.federangel = { name: 'Federangel', icon: '🪶', type: 'key', price: 3.5, fx: {}, pet: 'cat', tool: true, desc: 'Spielzeug für Katzen.' };
  const PETITEMS = ['hundefutter', 'katzenfutter', 'leckerli', 'tierball', 'federangel'];
  for (const sh of ['spar', 'billa', 'hofer', 'mpreis']) if (SIL.data.shops[sh]) for (const id of PETITEMS) if (!SIL.data.shops[sh].includes(id)) SIL.data.shops[sh].push(id);

  /* ---------- Datensätze (gespeichert in flags.life.pets) ---------- */
  const st = () => { const s = SIL.life.st(); s.pets = s.pets || []; s.petsTaken = s.petsTaken || []; return s; };
  P.records = () => on() ? st().pets : [];
  const ageY = r => (r.age0 || 1) + (g().day - (r.adopted || 0)) / 90;
  P.ageText = r => { const y = ageY(r); return y < 1 ? Math.max(1, Math.round(y * 12)) + ' Monate' : (Math.round(y * 10) / 10).toString().replace('.', ',') + ' Jahre'; };
  const sizeOf = r => { const y = ageY(r); return clamp(0.62 + 0.38 * y, 0.62, 1); };
  const hash = s => { let x = 7; for (const ch of String(s)) x = (x * 31 + ch.charCodeAt(0)) >>> 0; return x; };
  P.listing = function () {
    const G = g(), s = st(), wk = Math.floor(G.day / 7), seed = (hash(s.world || 'x') + wk * 7919) >>> 0, r = U.rng(seed), out = [];
    for (let i = 0; i < 6; i++) {
      const kind = i < 3 ? 'dog' : 'cat', list = P.BREEDS[kind], bi = Math.floor(r() * list.length), d = list[bi], ci = Math.floor(r() * d.cols.length);
      const nm = (kind === 'dog' ? DOGN : CATN)[Math.floor(r() * (kind === 'dog' ? DOGN : CATN).length)], age0 = [0.3, 0.5, 1, 2, 3, 5, 8][Math.floor(r() * 7)];
      const price = Math.round(d.price * (age0 < 1 ? 1.25 : age0 > 6 ? 0.6 : 1) / 5) * 5, id = 'w' + wk + '_' + i;
      if (!s.petsTaken.includes(id)) out.push({ id, kind, bi, ci, name: nm, age0, price });
    }
    return out;
  };
  P.adopt = function (l) {
    const G = g(), s = st(), L = SIL.life;
    if (!s.home) { SIL.ui.toast('Das Tierheim vermittelt nur an Leute mit festem Zuhause. Hol dir erst eine Wohnung (Handy → Immobilien).', 'bad'); return false; }
    if (s.pets.length >= P.max) { SIL.ui.toast('Du hast schon ' + P.max + ' Tiere – mehr passt nicht in dein Zuhause.', 'bad'); return false; }
    if (L.funds() < l.price) { SIL.ui.toast('Zu wenig Geld: ' + eur(l.price) + ' Schutzgebühr nötig.', 'bad'); return false; }
    L.pay(l.price); const rec = { id: 'p' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36), kind: l.kind, bi: l.bi, ci: l.ci, name: cleanName(l.name), age0: l.age0, adopted: G.day, hunger: 75, mood: 70, health: 100, bond: 8, mode: 'follow', vacc: -1, sick: false, walk: 0, warn: {} };
    s.pets.push(rec); s.petsTaken.push(l.id); SIL.audio.sfx('coin'); SIL.ui.toast(rec.name + ' ist bei dir eingezogen! Pflege: Futter, Streicheln, Spielen (E beim Tier).', 'good');
    if (G.autoSaveSoon) G.autoSaveSoon(); return true;
  };
  P.adminGive = function (kind, bi) { const G = g(), s = st(), list = P.BREEDS[kind], b = bi === undefined ? Math.floor(Math.random() * list.length) : clamp(bi | 0, 0, list.length - 1), d = list[b]; const rec = { id: 'p' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36), kind, bi: b, ci: Math.floor(Math.random() * d.cols.length), name: (kind === 'dog' ? DOGN : CATN)[Math.floor(Math.random() * (kind === 'dog' ? DOGN : CATN).length)], age0: 2, adopted: G.day, hunger: 90, mood: 90, health: 100, bond: 30, mode: 'follow', vacc: G.day + 365, sick: false, walk: 0, warn: {} }; s.pets.push(rec); return rec; };
  P.release = function (rec) { const s = st(), i = s.pets.indexOf(rec); if (i < 0) return; s.pets.splice(i, 1); P.sync(); SIL.ui.toast(rec.name + ' wurde wieder im Tierheim abgegeben.', 'info'); };
  P.rename = function (rec, n) { n = cleanName(n); if (n) { rec.name = n; const e = P.ents.find(x => x.rec === rec); if (e) e.tag = n; } };

  /* ---------- Laufzeit-Entität ---------- */
  const sceneKey = G => G.scene.kind === 'out' ? 'o:' + G.outMap : 'i:' + G.scene.id;
  P.sceneKey = sceneKey;
  class Pet {
    constructor(o) {
      Object.assign(this, { kind: 'dog', bi: 0, ci: 0, sc: 1, x: 0, y: 0, a: 0, dir: 'd', moving: false, anim: 0, pose: 'stand', wag: 0.5, tag: '', bubble: null, bubbleT: 0, hidden: false, sy: 0, isPet: true, key: 'o:sillian', ball: null, t: Math.random() * 10, spd: 0 }, o);
      this.r = this.kind === 'dog' ? 6 : 5;
    }
    say(t, d) { this.bubble = t; this.bubbleT = d || 2; }
    get lk() { return P.look(this.kind, this.bi, this.ci); }
    draw(ctx) { draw2d(ctx, this); }
  }
  P.Pet = Pet;
  function draw2d(ctx, p) {
    const { def, c } = p.lk, dog = p.kind === 'dog', s = p.sc * def.sc * (dog ? 1.1 : 0.85), x = p.x, y = p.y;
    const side = p.dir === 'l' || p.dir === 'r', fl = p.dir === 'l' ? -1 : 1, ph = Math.sin(p.anim), pose = p.pose;
    const low = pose === 'lie' || pose === 'sleep', sit = pose === 'sit' || pose === 'paw';
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(0, 2, 11 * s, 4 * s, 0, 0, 6.3); ctx.fill();
    const sw = p.moving ? ph * 3 * s : 0;
    if (side) {
      ctx.scale(fl, 1);
      const by = low ? -4 * s : sit ? -8 * s : -8.5 * s, bw = (low ? 11 : sit ? 8 : 10.5) * s, bh = (low ? 4.5 : sit ? 7.5 : 5.2) * s;
      ctx.strokeStyle = c.a; ctx.lineWidth = 2.6 * s; ctx.lineCap = 'round';
      if (!low) { for (const [lx, q] of [[-6, 1], [-4, -1], [5, -1], [7, 1]]) { ctx.beginPath(); ctx.moveTo(lx * s, by + 2 * s); ctx.lineTo(lx * s + sw * q, -0.5 * s); ctx.stroke(); } }
      ctx.strokeStyle = c.m; ctx.lineWidth = (dog ? 2.6 : 1.8) * s; const wag = Math.sin(p.t * 12) * p.wag * 3 * s;
      ctx.beginPath(); ctx.moveTo(-bw * 0.9, by); ctx.quadraticCurveTo(-bw * 1.4, by - (sit ? 2 : 5) * s + wag, -bw * 1.3, by - 7 * s + wag); ctx.stroke();
      ctx.fillStyle = c.m; ctx.beginPath(); ctx.ellipse(0, by, bw, bh, sit ? -0.5 : 0, 0, 6.3); ctx.fill();
      if (c.saddle) { ctx.fillStyle = c.saddle; ctx.beginPath(); ctx.ellipse(-1 * s, by - bh * 0.35, bw * 0.75, bh * 0.55, 0, 0, 6.3); ctx.fill(); }
      if (c.stripe) { ctx.fillStyle = c.stripe; for (let i = -1; i <= 1; i++) ctx.fillRect((i * 3.4 - 0.6) * s, by - bh, 1.3 * s, bh * 0.9); }
      const hx = (sit ? 6 : bw * 0.95) , hy = by - (sit ? 6 : low ? 1 : 3.4) * s + (pose === 'eat' ? 5 * s : 0), hr = (dog ? 4.6 : 3.9) * s;
      ctx.fillStyle = c.m; ctx.beginPath(); ctx.arc(hx, hy, hr, 0, 6.3); ctx.fill();
      ctx.fillStyle = c.pts || c.a; ctx.beginPath(); ctx.ellipse(hx + hr * 0.9, hy + hr * 0.25, hr * (dog ? 0.75 : 0.5), hr * 0.5, 0, 0, 6.3); ctx.fill();
      ctx.fillStyle = '#111'; ctx.fillRect(hx + hr * 1.5, hy - hr * 0.1, 1.6 * s, 1.6 * s); ctx.fillRect(hx + hr * 0.3, hy - hr * 0.5, 1.4 * s, 1.4 * s);
      ctx.fillStyle = c.pts || (def.ear === 'floppy' || def.ear === 'half' ? shade2(c.m) : c.m);
      if (def.ear === 'floppy' || def.ear === 'half') { ctx.beginPath(); ctx.ellipse(hx - hr * 0.2, hy - hr * 0.1, hr * 0.38, hr * 0.8, 0.2, 0, 6.3); ctx.fill(); }
      else { ctx.beginPath(); ctx.moveTo(hx - hr * 0.8, hy - hr * 0.5); ctx.lineTo(hx - hr * 0.3, hy - hr * 1.9); ctx.lineTo(hx + hr * 0.3, hy - hr * 0.6); ctx.fill(); }
    } else {
      const down = p.dir === 'd', by = low ? -4 * s : -8 * s, bw = (low ? 8 : 6) * s, bh = (low ? 4 : sit ? 8 : 7) * s;
      ctx.strokeStyle = c.a; ctx.lineWidth = 2.6 * s; ctx.lineCap = 'round';
      if (!low) for (const q of [-1, 1]) { ctx.beginPath(); ctx.moveTo(q * 3.2 * s, by + 2 * s); ctx.lineTo(q * 3.2 * s, -0.5 * s - (p.moving ? Math.max(0, ph * q) * 2.4 * s : 0)); ctx.stroke(); }
      if (!down) { ctx.strokeStyle = c.m; ctx.lineWidth = 2.2 * s; const wag = Math.sin(p.t * 12) * p.wag * 3 * s; ctx.beginPath(); ctx.moveTo(0, by - bh * 0.4); ctx.lineTo(wag, by - bh - 4 * s); ctx.stroke(); }
      ctx.fillStyle = c.m; ctx.beginPath(); ctx.ellipse(0, by, bw, bh, 0, 0, 6.3); ctx.fill();
      const hy = by - (low ? 1 : sit ? 6.5 : 6) * s + (pose === 'eat' ? 4 * s : 0), hr = (dog ? 4.8 : 4.1) * s;
      ctx.fillStyle = c.m; ctx.beginPath(); ctx.arc(0, hy, hr, 0, 6.3); ctx.fill();
      ctx.fillStyle = c.pts || (def.ear === 'floppy' || def.ear === 'half' ? shade2(c.m) : c.m);
      if (def.ear === 'floppy' || def.ear === 'half') { for (const q of [-1, 1]) { ctx.beginPath(); ctx.ellipse(q * hr * 0.95, hy + hr * 0.2, hr * 0.38, hr * 0.8, q * 0.1, 0, 6.3); ctx.fill(); } }
      else for (const q of [-1, 1]) { ctx.beginPath(); ctx.moveTo(q * hr * 0.2, hy - hr * 0.7); ctx.lineTo(q * hr * 0.75, hy - hr * 1.9); ctx.lineTo(q * hr * 1.0, hy - hr * 0.3); ctx.fill(); }
      if (down) { ctx.fillStyle = c.pts || c.a; ctx.beginPath(); ctx.ellipse(0, hy + hr * 0.45, hr * 0.55, hr * 0.42, 0, 0, 6.3); ctx.fill(); ctx.fillStyle = '#111'; ctx.fillRect(-hr * 0.55, hy - hr * 0.2, 1.6 * s, 1.6 * s); ctx.fillRect(hr * 0.3, hy - hr * 0.2, 1.6 * s, 1.6 * s); ctx.fillRect(-0.8 * s, hy + hr * 0.3, 1.8 * s, 1.4 * s); }
    }
    if (pose === 'sleep') { ctx.fillStyle = '#fff'; ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('z', 6 * s, -13 * s - (p.t * 6 % 6)); }
    if (p.ball && !p.ball.carried) { ctx.fillStyle = '#d6e83a'; ctx.beginPath(); ctx.arc(p.ball.x - p.x, p.ball.y - p.y - 3, 3, 0, 6.3); ctx.fill(); }
    ctx.restore();
    const txt = p.bubble || p.tag; if (txt) {
      ctx.font = (p.bubble ? '13px' : 'bold 10px') + ' system-ui, sans-serif'; ctx.textAlign = 'center'; const w = ctx.measureText(txt).width + 10, yy = p.y - 24 * s;
      ctx.fillStyle = p.bubble ? 'rgba(255,255,255,.95)' : 'rgba(0,0,0,.45)'; if (SIL.draw.rr) { SIL.draw.rr(ctx, p.x - w / 2, yy - 11, w, 15, 6); ctx.fill(); } ctx.fillStyle = p.bubble ? '#222' : '#fff'; ctx.fillText(txt, p.x, yy);
    }
  }
  function shade2(hex) { const n = parseInt(hex.slice(1), 16); const k = 0.78; return 'rgb(' + Math.round((n >> 16) * k) + ',' + Math.round(((n >> 8) & 255) * k) + ',' + Math.round((n & 255) * k) + ')'; }

  /* ---------- Töne ---------- */
  function snd(kind, e) {
    const A = SIL.audio; if (!A || !A.ctx || !A.tone) return; const G = g(), pp = G.playerPos(); const d = e && pp ? dist(e, pp) : 0; if (d > 500) return; const v = 1 - d / 520;
    if (kind === 'bark') { A.noise(0.05, 0.14 * v, 900); A.tone(310, 0.1, 'sawtooth', 0.11 * v, 0.55); A.tone(300, 0.1, 'sawtooth', 0.1 * v, 0.55, 0.17); }
    else if (kind === 'meow') { A.tone(560, 0.14, 'triangle', 0.08 * v, 1.5); A.tone(840, 0.26, 'triangle', 0.07 * v, 0.7, 0.12); }
    else if (kind === 'whine') { A.tone(700, 0.3, 'sine', 0.06 * v, 0.6); }
    else if (kind === 'purr') { A.noise(0.5, 0.06 * v, 140); }
  }

  /* ---------- Hilfen: Szene, freie Stellen ---------- */
  const curScene = () => g().scene;
  function freeNear(sc, x, y, r, ring0) {
    if (!sc.blocked) return { x, y };
    for (let d = ring0 || 0; d <= 160; d += 10) for (let k = 0; k < 14; k++) { const a = Math.random() * 6.2832, nx = x + Math.cos(a) * d, ny = y + Math.sin(a) * d; if (!sc.blocked(nx, ny, r, null)) return { x: nx, y: ny }; }
    return { x, y };
  }
  function placeNearOwner(e, ring) { const G = g(), o = G.playerPos(), q = freeNear(G.scene, o.x, o.y, e.r, ring === undefined ? 22 : ring); e.x = q.x; e.y = q.y; e.key = sceneKey(G); e.stuck = 0; e.goal = null; e.act = null; e.fetch = null; e.ball = null; e.ride = false; e.wait = false; e.away = 0; }
  const homeFront = () => { const G = g(), s = SIL.life.st(); if (!s.home) return null; const b = G.scenes.sillian.map.buildings.find(x => x.id === s.home.bid); return b && b.front ? { x: b.front.x, y: b.front.y + 26 } : null; };

  /* ---------- Synchronisation Datensätze ↔ Entitäten ---------- */
  P.sync = function () {
    if (!on()) { P.ents.length = 0; return; }
    const recs = st().pets;
    P.ents = P.ents.filter(e => recs.includes(e.rec));
    for (const r of recs) if (!P.ents.some(e => e.rec === r)) {
      const e = new Pet({ rec: r, kind: r.kind, bi: r.bi, ci: r.ci, tag: r.name, sc: sizeOf(r) }); placeNearOwner(e, 30); P.ents.push(e);
    }
  };

  /* ---------- Bedürfnisse ---------- */
  function warn(r, key, text, kind) { const G = g(), k = G.day + ':' + key; if (r.warn[key] === k) return; r.warn[key] = k; SIL.ui.toast(text, kind || 'info'); }
  function needs(dm) {
    const G = g(), s = st(); if (dm <= 0) return;
    for (const r of s.pets.slice()) {
      const dog = r.kind === 'dog';
      r.hunger = clamp(r.hunger - (dog ? 0.07 : 0.055) * dm, 0, 100);
      r.mood = clamp(r.mood - (dog ? 0.035 : 0.02) * dm, 0, 100);
      if (r.hunger <= 0) r.health -= 0.045 * dm; else if (r.hunger < 15) r.health -= 0.012 * dm;
      if (r.mood < 8) r.health -= 0.01 * dm;
      if (!r.sick && r.hunger > 35 && r.mood > 30) r.health = Math.min(100, r.health + 0.02 * dm);
      if (r.sick) r.health = Math.min(r.health, 55);
      if (r.hunger < 25) warn(r, 'hunger', r.name + ' hat Hunger! Futter gibt es im Supermarkt oder in der Haustiere-App.', 'bad');
      if (r.health < 40) warn(r, 'sick', r.name + ' geht es schlecht – Tierarzt (Handy → Haustiere)!', 'bad');
      if (r.health <= 0) { SIL.ui.toast(r.name + ' wurde so vernachlässigt, dass das Tierheim es abgeholt hat. Kümmere dich besser um Tiere!', 'bad'); P.release(r); }
    }
  }
  function daily() {
    const G = g(), s = st(); if (P._day === G.day) return; P._day = G.day;
    for (const r of s.pets) if ((r.vacc || -1) < G.day && !r.sick && Math.random() < 0.06) { r.sick = true; r.health = Math.min(r.health, 50); SIL.ui.toast(r.name + ' sieht krank aus (nicht geimpft!). Ab zum Tierarzt (Handy → Haustiere).', 'bad'); }
  }

  /* ---------- Verhalten ---------- */
  const SPD = { dog: { walk: 62, trot: 110, run: 185 }, cat: { walk: 46, trot: 95, run: 150 } };
  function move(e, tx, ty, speed, dt) {
    const sc = curScene(), dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy); if (d < 1.5) return 0;
    const sp = Math.min(speed, d / dt), nx = dx / d, ny = dy / d; e.a += wrap(Math.atan2(dy, dx) - e.a) * Math.min(1, dt * 10);
    const mx = nx * sp * dt, my = ny * sp * dt; let m = 0;
    if (!sc.blocked(e.x + mx, e.y, e.r, null)) { e.x += mx; m += Math.abs(mx); }
    if (!sc.blocked(e.x, e.y + my, e.r, null)) { e.y += my; m += Math.abs(my); }
    const real = m / dt; e.spd = real; if (real < sp * 0.25) e.stuck = (e.stuck || 0) + dt; else e.stuck = Math.max(0, (e.stuck || 0) - dt * 2); return real;
  }
  function think(e, dt) {
    const G = g(), r = e.rec, o = G.playerPos(), d = dist(e, o), dog = e.kind === 'dog', sp = SPD[e.kind], sick = r.sick || r.health < 35 ? 0.6 : 1, night = G.env && G.env.night > 0.55, inHome = G.scene.kind === 'in';
    e._dt = dt; e.t += dt; e.sc = sizeOf(r); e.wag = clamp(r.mood / 100, 0.1, 1) * (d < 120 ? 1 : 0.4);
    const ov = e.op ? Math.hypot(o.x - e.op.x, o.y - e.op.y) / Math.max(dt, 0.001) : 0; e.op = { x: o.x, y: o.y }; e.ov = ov;
    if (e.bubbleT > 0) { e.bubbleT -= dt; if (e.bubbleT <= 0) e.bubble = null; }
    // Wanderschaft des Besitzers (Gassi) zählt als Beschäftigung
    if (ov > 20 && d < 160 && !G.drivingVeh) { r.walk = (r.walk || 0) + ov * dt; if (r.walk > 600) { r.walk = 0; r.mood = clamp(r.mood + (dog ? 3 : 1), 0, 100); r.bond = clamp(r.bond + 0.15, 0, 100); } }
    let moved = 0, want = null, speed = 0;
    // Ball holen
    if (e.fetch) {
      const f = e.fetch; f.t += dt;
      if (f.ph === 'wait') { f.w -= dt; if (f.w <= 0) f.ph = 'go'; e.pose = 'stand'; return finish(e, 0); }
      if (f.ph === 'go') { moved = move(e, f.x, f.y, sp.run * sick, dt); if (dist(e, f) < 7 || f.t > 9) { f.ph = 'back'; e.ball.carried = true; snd('bark', e); } }
      else { const tx = o.x - Math.cos(e.a) * 0, ty = o.y; moved = move(e, tx, ty, sp.run * sick, dt); e.ball.x = e.x; e.ball.y = e.y; if (d < 26 || f.t > 20) { e.fetch = null; e.ball = null; r.mood = clamp(r.mood + 10, 0, 100); r.bond = clamp(r.bond + 1.4, 0, 100); e.say('🎾', 1.5); e.act = { k: 'pet', t: 1.2 }; SIL.audio.sfx('pickup'); } }
      e.pose = 'stand'; return finish(e, moved);
    }
    if (e.act) {
      const a = e.act; a.t -= dt;
      if (a.k === 'play') { const ang = e.t * 3.2; moved = move(e, o.x + Math.cos(ang) * 42, o.y + Math.sin(ang) * 42, sp.run * sick, dt); e.pose = 'stand'; if (a.t <= 0) { e.act = null; r.mood = clamp(r.mood + 10, 0, 100); r.bond = clamp(r.bond + 1.2, 0, 100); e.say('❤', 1.5); } return finish(e, moved); }
      if (a.k === 'come') { moved = move(e, o.x, o.y, sp.trot * sick, dt); e.pose = 'stand'; if (d < 24 || a.t <= 0) { e.act = { k: 'pet', t: 1.6 }; snd(dog ? 'whine' : 'purr', e); e.say('❤', 1.6); r.mood = clamp(r.mood + 4, 0, 100); } return finish(e, moved); }
      if (d > 140 && a.k !== 'eat') e.act = null; else { e.pose = a.k === 'eat' ? 'eat' : a.k === 'sit' ? 'sit' : a.k === 'lie' ? 'lie' : a.k === 'paw' ? 'paw' : 'stand'; if (a.t <= 0) e.act = null; return finish(e, 0); }
    }
    if (r.mode === 'stay') {
      if (!e.stay) e.stay = { x: e.x, y: e.y }; e.pose = e.still > 20 && (night || inHome) ? 'sleep' : e.still > 4 ? 'sit' : 'stand';
      if (d > 1400 && !G.drivingVeh) { e.away = (e.away || 0) + dt; } else e.away = 0;
      return finish(e, 0);
    } else e.stay = null;
    const far = dog ? 72 : 230, near = dog ? 46 : 110;
    if (d > far * 4 && (e.goal = null, true) && !inHome) { speed = sp.run; want = o; }
    else if (d > far) { speed = d > 220 ? sp.run : d > 120 ? sp.trot : sp.walk + 12; want = o; if (!dog) speed = Math.min(speed, sp.trot); }
    else if (ov > 18 && d > near + 8) { speed = d > near + 30 ? sp.trot : sp.walk; want = o; }
    else {
      // ruhig neben dem Besitzer
      if (e.goal) { if (dist(e, e.goal) < 5 || e.gt <= 0) e.goal = null; else { e.gt -= dt; moved = move(e, e.goal.x, e.goal.y, sp.walk * 0.9 * sick, dt); e.pose = 'stand'; return finish(e, moved); } }
      e.idle = (e.idle || 0) - dt;
      if (e.idle <= 0 && ov < 10) {
        e.idle = 2.5 + Math.random() * 5; const roam = dog ? 40 : 160;
        if (Math.random() < (dog ? 0.35 : 0.55)) { const ang = Math.random() * 6.2832, rr = (dog ? 22 : 60) + Math.random() * roam; const q = freeNear(G.scene, o.x + Math.cos(ang) * rr, o.y + Math.sin(ang) * rr, e.r, 0); e.goal = q; e.gt = 5; }
        else if (!dog && r.bond > 40 && Math.random() < 0.3) { e.goal = { x: o.x + (Math.random() - 0.5) * 24, y: o.y + (Math.random() - 0.5) * 24 }; e.gt = 5; if (Math.random() < 0.5) snd('purr', e); }
        else if (Math.random() < 0.18) { snd(dog ? 'bark' : 'meow', e); if (!dog && Math.random() < 0.5) e.say('Miau', 1.4); }
      }
      e.pose = e.still > 36 || (e.still > 8 && night && inHome) ? 'sleep' : e.still > 12 ? 'lie' : e.still > 2.5 ? 'sit' : 'stand';
      if (!dog && e.pose === 'sit' && Math.floor(e.t * 0.3) % 2) e.pose = 'sit';
      return finish(e, 0);
    }
    e.pose = 'stand';
    if (want) { const tx = want.x - (want.x - e.x) / Math.max(1, d) * near * 0.8, ty = want.y - (want.y - e.y) / Math.max(1, d) * near * 0.8; moved = move(e, tx, ty, speed * sick, dt); }
    // festgehangen? seitlich ausweichen, sonst zum Besitzer springen
    if (e.stuck > 1.2 && e.stuck < 3) { const q = freeNear(G.scene, e.x, e.y, e.r, 12); e.x += (q.x - e.x) * 0.35; e.y += (q.y - e.y) * 0.35; }
    if (e.stuck > 3 && d > 130) { placeNearOwner(e, 30); }
    return finish(e, moved);
  }
  function finish(e, moved) {
    const dt = e._dt || 0.016; e.moving = moved > 6; if (e.moving) { e.still = 0; e.anim += moved * 0.16 * dt; } else { e.still = (e.still || 0) + dt; }
    e.dir = Math.abs(Math.cos(e.a)) > Math.abs(Math.sin(e.a)) ? (Math.cos(e.a) > 0 ? 'r' : 'l') : (Math.sin(e.a) > 0 ? 'd' : 'u');
  }

  /* ---------- Hauptschleife ---------- */
  P.update = function (dt) {
    const G = g(); if (!G || !G.cur) return;
    if (SIL.net && SIL.net.role !== 'off') remoteUpdate(dt); else if (Object.keys(P.remotes).length) P.remotes = {};
    if (!on() || G.mode !== 'play') { if (!on() && P.ents.length) P.ents.length = 0; return; }
    P.sync(); if (!P.ents.length) return;
    const now = G.day * 1440 + G.min; if (P._last === null) P._last = now; let dm = now - P._last; P._last = now; if (dm < 0) dm = 0; needs(Math.min(dm, 900)); daily();
    const hide = !!(G.cine || (SIL.mini && SIL.mini.active) || (G.swim && G.swim.on)), o = G.playerPos(), here = sceneKey(G);
    for (const e of P.ents) {
      // Autofahrt: Tiere in der Nähe fahren mit
      if (G.drivingVeh && !e.ride && e.rec.mode === 'follow' && e.key === here && dist(e, o) < 300) { e.ride = true; e.act = null; e.fetch = null; e.ball = null; e.say('', 0); }
      if (!G.drivingVeh && e.ride) { e.ride = false; placeNearOwner(e, 34); snd(e.kind === 'dog' ? 'bark' : 'meow', e); }
      e.hidden = hide || e.ride || e.key !== here;
      if (e.ride) { e.x = o.x; e.y = o.y; e.key = here; continue; }
      if (e.key !== here) {
        // wartet draußen oder zu Hause: kommt nach Ablauf ohne Besitzer heim
        if (e.wait) { e.pose = 'sit'; continue; }
        if (G.scene.kind === 'out' || e.rec.mode !== 'follow') { if (e.rec.mode === 'follow') placeNearOwner(e, 30); } else placeNearOwner(e, 30);
        continue;
      }
      if (hide) continue;
      think(e, dt);
      // Besitzer weit weg (z. B. gefahren): Tier läuft nach Hause
      if (dist(e, o) > 1500 && !G.drivingVeh) { e.away = (e.away || 0) + dt; if (e.away > 25) { const hf = homeFront(); if (hf && G.scene.kind === 'out' && e.key === 'o:sillian') { e.x = hf.x; e.y = hf.y; SIL.ui.toast(e.rec.name + ' ist allein nach Hause gelaufen.', 'info'); } e.away = 0; } } else if (e.rec.mode !== 'stay') e.away = 0;
    }
  };

  /* ---------- Szenenwechsel ---------- */
  P.onEnter = function (interiorId) {
    if (!on() || !P.ents.length) return; const G = g();
    for (const e of P.ents) {
      if (e.ride) continue;
      if (interiorId === 'home' && e.rec.mode === 'follow') { placeNearOwner(e, 24); e.wait = false; }
      else { e.wait = true; const ref = G.outRef; if (ref && ref.b && ref.b.front && e.key.startsWith('o:')) { const q = freeNear(G.scenes[ref.map] || G.scenes.sillian, ref.b.front.x + (Math.random() - 0.5) * 30, ref.b.front.y + 24, e.r, 0); e.x = q.x; e.y = q.y; } }
    }
  };
  P.onExit = function () {
    if (!on() || !P.ents.length) return; const G = g(), ref = G.outRef;
    for (const e of P.ents) { if (e.ride) continue; if (e.key.startsWith('i:') && e.rec.mode === 'follow') { placeNearOwner(e, 28); } else if (e.key.startsWith('i:')) { const hf = homeFront(); e.key = 'o:sillian'; if (hf) { e.x = hf.x; e.y = hf.y; } } e.wait = false; e.stay = null; }
  };
  P.onTeleport = function () {
    if (!on() || !P.ents.length) return; const G = g();
    for (const e of P.ents) { if (e.rec.mode === 'follow' || e.ride) { placeNearOwner(e, 34); } else if (e.key !== sceneKey(G)) { e.wait = true; } }
  };

  /* ---------- Interaktion ---------- */
  P.interaction = function (G, p) {
    if (!on() || G.drivingVeh || G.enterAnim) return null;
    let best = null, bd = 46;
    for (const e of P.ents) { if (e.hidden) continue; const d = dist(e, p); if (d < bd) { bd = d; best = { kind: 'pet', pet: e, text: 'E: ' + e.rec.name + ' (' + (e.kind === 'dog' ? 'Hund' : 'Katze') + ') – kümmern' }; } }
    if (best) return best;
    for (const e of Object.values(P.remotes)) { if (e.hidden || e.pkey !== sceneKey(G)) continue; const d = dist(e, p); if (d < bd) { bd = d; best = { kind: 'pet', remote: e, text: 'E: ' + e.name + ' (' + (e.kind === 'dog' ? 'Hund' : 'Katze') + ' von ' + (e.owner || '?') + ') streicheln' }; } }
    return best;
  };
  const has = id => (g().cur.inv[id] || 0) > 0;
  const bars = r => {
    const bar = (l, v, c) => h('div', { style: 'display:flex;align-items:center;gap:6px;margin:2px 0' }, h('span', { style: 'width:78px;font-size:12px' }, l), h('span', { style: 'flex:1;height:8px;background:rgba(255,255,255,.15);border-radius:4px;overflow:hidden' }, h('span', { style: 'display:block;height:100%;width:' + Math.round(v) + '%;background:' + c })), h('span', { style: 'width:30px;font-size:11px;text-align:right' }, Math.round(v)));
    return h('div', {}, h('p', { class: 'muted' }, (r.kind === 'dog' ? 'Hund' : 'Katze') + ' · ' + P.def(r.kind, r.bi).name + ' · ' + P.look(r.kind, r.bi, r.ci).c.n + ' · ' + P.ageText(r) + (r.sick ? ' · 🤒 krank' : '')), bar('Sattheit', r.hunger, r.hunger < 25 ? '#d6513a' : '#6fbf5a'), bar('Laune', r.mood, '#e8b64a'), bar('Gesundheit', r.health, r.health < 40 ? '#d6513a' : '#4aa3d6'), bar('Bindung', r.bond, '#d66aa8'));
  };
  P.petOwn = function (e) {
    const r = e.rec, G = g(), c = G.cur, ui = SIL.ui, dog = r.kind === 'dog', reopen = () => setTimeout(() => P.menu(e), 0);
    if (r.cd && Date.now() < r.cd) return; r.cd = Date.now() + 3500;
    r.mood = clamp(r.mood + 6, 0, 100); r.bond = clamp(r.bond + 1.2, 0, 100); e.say('❤', 1.8); e.act = { k: 'pet', t: 1.8 }; snd(dog ? 'whine' : 'purr', e); S.apply(c, { mood: 2, stress: -3 });
  };
  P.feed = function (e, id) {
    const r = e.rec, ui = SIL.ui, it = I[id]; if (!has(id)) { ui.toast('Du hast kein ' + it.name + '.', 'bad'); return false; }
    if (it.pet !== 'any' && it.pet !== r.kind) { ui.toast(it.name + ' ist nichts für ' + (r.kind === 'dog' ? 'Hunde' : 'Katzen') + '.', 'bad'); return false; }
    if (id !== 'leckerli' && r.hunger > 92) { ui.toast(r.name + ' ist satt.', 'info'); return false; }
    S.take(g().cur, id);
    if (id === 'leckerli') { r.mood = clamp(r.mood + 7, 0, 100); r.hunger = clamp(r.hunger + 8, 0, 100); r.bond = clamp(r.bond + 1.5, 0, 100); } else { r.hunger = clamp(r.hunger + 48, 0, 100); r.mood = clamp(r.mood + 3, 0, 100); r.bond = clamp(r.bond + 0.8, 0, 100); }
    e.act = { k: 'eat', t: 3.2 }; e.say('😋', 2.5); SIL.audio.sfx('eat'); return true;
  };
  P.play = function (e) {
    const r = e.rec, G = g(), ui = SIL.ui, o = G.playerPos(), dog = r.kind === 'dog';
    if (dog) {
      if (!has('tierball')) { ui.toast('Du brauchst einen Gummiball (Supermarkt / Haustiere-App).', 'bad'); return false; }
      if (e.fetch) return false; const p = G.curP(), A = { r: 0, d: Math.PI / 2, l: Math.PI, u: -Math.PI / 2 }[p.dir] || 0; let bx = o.x, by = o.y;
      for (let k = 1; k <= 10; k++) { const nx = o.x + Math.cos(A) * k * 22, ny = o.y + Math.sin(A) * k * 22; if (G.scene.blocked(nx, ny, 5, null)) break; bx = nx; by = ny; }
      if (dist({ x: bx, y: by }, o) < 40) { ui.toast('Hier ist kein Platz zum Werfen.', 'bad'); return false; }
      e.fetch = { x: bx, y: by, ph: 'wait', w: 0.35, t: 0 }; e.ball = { x: bx, y: by, carried: false }; e.act = null; snd('bark', e); return true;
    }
    if (!has('federangel')) { ui.toast('Du brauchst eine Federangel (Supermarkt / Haustiere-App).', 'bad'); return false; }
    e.act = { k: 'play', t: 6 }; e.say('!', 1); snd('meow', e); return true;
  };
  P.command = function (e, k) {
    const r = e.rec, ui = SIL.ui, need = { sit: 8, lie: 22, paw: 38, come: 14 }[k];
    if (r.bond < need) { ui.toast(r.name + ' hört noch nicht gut genug (Bindung ' + Math.round(r.bond) + '/' + need + '). Mehr streicheln, füttern, spielen!', 'info'); e.say('?', 1.5); return false; }
    r.bond = clamp(r.bond + 0.5, 0, 100); r.mood = clamp(r.mood + 2, 0, 100);
    if (k === 'come') e.act = { k: 'come', t: 6 }; else e.act = { k, t: k === 'paw' ? 4 : 8 }; if (k === 'paw') e.say('🐾', 3); return true;
  };
  P.menu = function (e) {
    const G = g(), ui = SIL.ui, r = e.rec, dog = r.kind === 'dog', close = () => ui.closeModal(), act = f => () => { f(); close(); return false; };
    const foods = dog ? ['hundefutter', 'leckerli'] : ['katzenfutter', 'leckerli'], ent = [];
    ent.push({ name: 'Streicheln', sub: dog ? 'Tut gut – Laune & Bindung steigen' : 'Schnurren inklusive', btn: 'Streicheln', go: act(() => P.petOwn(e)) });
    for (const id of foods) ent.push({ name: I[id].name, sub: 'Du hast ' + (G.cur.inv[id] || 0) + ' Stück', btn: 'Füttern', go: act(() => P.feed(e, id)) });
    ent.push({ name: dog ? 'Ball werfen (Apportieren)' : 'Mit der Federangel spielen', sub: dog ? 'Braucht Gummiball' : 'Braucht Federangel', btn: 'Spielen', go: act(() => P.play(e)) });
    ent.push({ name: 'Sitz!', sub: 'Bindung ab 8', btn: 'Befehl', go: act(() => P.command(e, 'sit')) });
    ent.push({ name: 'Platz!', sub: 'Bindung ab 22', btn: 'Befehl', go: act(() => P.command(e, 'lie')) });
    ent.push({ name: dog ? 'Pfötchen!' : 'Pfötchen geben', sub: 'Bindung ab 38', btn: 'Befehl', go: act(() => P.command(e, 'paw')) });
    ent.push({ name: 'Komm her!', sub: 'Bindung ab 14', btn: 'Rufen', go: act(() => P.command(e, 'come')) });
    ent.push({ name: r.mode === 'stay' ? 'Folge mir' : 'Bleib hier', sub: r.mode === 'stay' ? 'Läuft wieder mit dir' : 'Wartet an dieser Stelle', btn: r.mode === 'stay' ? 'Folgen' : 'Bleiben', go: act(() => { r.mode = r.mode === 'stay' ? 'follow' : 'stay'; e.stay = null; ui.toast(r.name + (r.mode === 'stay' ? ' bleibt hier.' : ' folgt dir.'), 'info'); }) });
    ui.menu(r.name, ent, G, bars(r));
  };
  P.useInteraction = function (it) {
    if (it.pet) { P.menu(it.pet); return; }
    const e = it.remote; if (!e) return; if (e.cd && Date.now() < e.cd) return; e.cd = Date.now() + 3500; e.say('❤', 1.8); snd(e.kind === 'dog' ? 'whine' : 'purr', e);
    if (SIL.net && SIL.net.petPet) SIL.net.petPet(e.pid, e.idx); S.apply(g().cur, { mood: 2, stress: -2 }); SIL.ui.toast('Du streichelst ' + e.name + '.', 'good');
  };
  P.onPetted = function (idx, from) {
    const e = P.ents[idx]; if (!e || !on()) return; const now = Date.now(); if (e.rec.pcd && now < e.rec.pcd) return; e.rec.pcd = now + 2500;
    e.rec.mood = clamp(e.rec.mood + 3, 0, 100); e.rec.bond = clamp(e.rec.bond + 0.3, 0, 100); e.say('❤', 1.8); snd(e.kind === 'dog' ? 'whine' : 'purr', e); SIL.ui.toast(from + ' streichelt ' + e.rec.name + '.', 'info');
  };

  /* ---------- Netz: senden, bereinigen, fremde Tiere darstellen ---------- */
  P.pack = function (G) {
    if (!on() || !P.ents.length) return undefined; const here = sceneKey(G), out = [];
    P.ents.forEach((e, i) => { if (e.ride || e.hidden && e.key === here) return; const q = { k: e.kind === 'dog' ? 'd' : 'c', b: e.bi, c: e.ci, n: e.rec.name, x: Math.round(e.x * 10) / 10, y: Math.round(e.y * 10) / 10, a: Math.round(e.a * 100) / 100, m: e.moving ? 1 : 0, p: Math.max(0, POSES.indexOf(e.pose)), s: Math.round(e.sc * 100) / 100, w: Math.round(e.wag * 10), i }; if (e.key !== here) q.l = e.key; if (e.bubble) q.e = String(e.bubble).slice(0, 4); if (e.ball) q.bl = [Math.round(e.ball.x), Math.round(e.ball.y), e.ball.carried ? 1 : 0]; out.push(q); });
    return out.length ? out : undefined;
  };
  P.clean = function (arr) {
    if (!Array.isArray(arr)) return undefined; const out = [];
    for (const q of arr.slice(0, 3)) {
      if (!q || typeof q !== 'object') continue; const x = +q.x, y = +q.y, a = +q.a; if (![x, y, a].every(Number.isFinite)) continue; const kind = q.k === 'c' ? 'cat' : 'dog';
      out.push({ k: q.k === 'c' ? 'c' : 'd', b: clamp(q.b | 0, 0, P.BREEDS[kind].length - 1), c: clamp(q.c | 0, 0, 5), n: cleanName(q.n) || (kind === 'dog' ? 'Hund' : 'Katze'), x: clamp(x, -2000, 60000), y: clamp(y, -2000, 60000), a: clamp(a, -7, 7), m: q.m ? 1 : 0, p: clamp(q.p | 0, 0, POSES.length - 1), s: clamp(+q.s || 1, 0.5, 1.1), w: clamp(q.w | 0, 0, 10), i: clamp(q.i | 0, 0, 2), l: typeof q.l === 'string' ? String(q.l).replace(/[^a-z0-9:_-]/gi, '').slice(0, 24) : undefined, e: q.e ? String(q.e).replace(/[<>&"'`\u0000-\u001f]/g, '').slice(0, 4) : undefined, bl: Array.isArray(q.bl) && q.bl.length === 3 && q.bl.every(Number.isFinite) ? [clamp(q.bl[0], -2000, 60000), clamp(q.bl[1], -2000, 60000), q.bl[2] ? 1 : 0] : undefined });
    }
    return out;
  };
  function remoteUpdate(dt) {
    const N = SIL.net, G = g(), seen = {};
    for (const k in N.players) {
      const pl = N.players[k]; if (+k === N.me.pid || !pl.st || !Array.isArray(pl.st.pets)) continue;
      for (const q of pl.st.pets) {
        const key = k + ':' + q.i; seen[key] = 1; let e = P.remotes[key];
        if (!e) { e = P.remotes[key] = new Pet({ kind: q.k === 'c' ? 'cat' : 'dog', bi: q.b, ci: q.c, x: q.x, y: q.y, a: q.a }); e.remote = true; e.pid = +k; e.idx = q.i; }
        e.kind = q.k === 'c' ? 'cat' : 'dog'; e.bi = q.b; e.ci = q.c; e.sc = q.s; e.name = q.n; e.owner = pl.name; e.tag = q.n + ' · ' + pl.name; e.pkey = q.l || pl.st.loc; e.pid = +k; e.idx = q.i; e.pose = POSES[q.p] || 'stand'; e.wag = q.w / 10; e.t += dt;
        const k2 = Math.min(1, dt * 11), ox = e.x, oy = e.y; if (Math.hypot(q.x - e.x, q.y - e.y) > 400) { e.x = q.x; e.y = q.y; } else { e.x += (q.x - e.x) * k2; e.y += (q.y - e.y) * k2; }
        e.a += wrap(q.a - e.a) * k2; const mv = Math.hypot(e.x - ox, e.y - oy) / Math.max(dt, 0.001); e.moving = !!q.m || mv > 8; if (e.moving) e.anim += Math.max(mv, 30) * 0.16 * dt; e.dir = Math.abs(Math.cos(e.a)) > Math.abs(Math.sin(e.a)) ? (Math.cos(e.a) > 0 ? 'r' : 'l') : (Math.sin(e.a) > 0 ? 'd' : 'u');
        e.ball = q.bl ? { x: q.bl[0], y: q.bl[1], carried: !!q.bl[2] } : null; if (q.e) { e.bubble = q.e; e.bubbleT = 0.5; } else if (e.bubbleT > 0) { e.bubbleT -= dt; if (e.bubbleT <= 0) e.bubble = null; }
        e.hidden = false;
      }
    }
    for (const key in P.remotes) if (!seen[key]) delete P.remotes[key];
  }
  P.entities = function (G) {
    const here = sceneKey(G), out = [];
    for (const e of P.ents) if (!e.hidden && e.key === here) out.push(e);
    for (const k in P.remotes) { const e = P.remotes[k]; if (e.pkey === here && !e.hidden) out.push(e); }
    return out;
  };

  /* ---------- Handy-App „Haustiere“ ---------- */
  let tab = 'mine';
  function appRender(G, go) {
    const s = st(), L = SIL.life, o = h('div', {}, h('h3', {}, '🐾 Haustiere')), re = () => go('x:pets');
    o.appendChild(h('div', { class: 'ptabs' }, ...[['mine', 'Meine Tiere'], ['shelter', 'Tierheim'], ['shop', 'Tierbedarf'], ['vet', 'Tierarzt']].map(([k, n]) => h('button', { class: 'btn sm' + (tab === k ? ' on' : ''), onclick: () => { tab = k; re(); } }, n))));
    o.appendChild(h('p', { class: 'muted' }, 'Bargeld + Konto: ' + eur(L.funds()) + '. Tiere folgen dir, schlafen im Haus und müssen täglich versorgt werden.'));
    if (tab === 'mine') {
      if (!s.pets.length) o.appendChild(h('p', {}, 'Du hast noch kein Tier. Im Tierheim wartet jemand auf dich (Voraussetzung: festes Zuhause).'));
      for (const r of s.pets) {
        const e = P.ents.find(x => x.rec === r), nm = h('input', { type: 'text', maxlength: 14, value: r.name, style: 'width:120px' });
        o.appendChild(h('div', { class: 'wb-art' }, h('b', {}, (r.kind === 'dog' ? '🐕 ' : '🐈 ') + r.name), bars(r),
          h('div', {}, h('button', { class: 'btn sm', onclick: () => { r.mode = r.mode === 'stay' ? 'follow' : 'stay'; if (e) e.stay = null; re(); } }, r.mode === 'stay' ? 'Folgen lassen' : 'Warten lassen'), ' ', h('button', { class: 'btn sm', onclick: () => { P.rename(r, nm.value); re(); } }, 'Umbenennen'), ' ', nm, ' ', h('button', { class: 'btn sm', onclick: () => { if (confirm(r.name + ' wirklich im Tierheim abgeben?')) { P.release(r); re(); } } }, 'Abgeben'))));
      }
    } else if (tab === 'shelter') {
      o.appendChild(h('p', { class: 'muted' }, 'Tierheim Osttirol – jede Woche neue Tiere. Schutzgebühr einmalig. Du kannst ' + P.max + ' Tiere halten (aktuell ' + s.pets.length + ').'));
      const list = P.listing(); if (!list.length) o.appendChild(h('p', {}, 'Diese Woche sind alle Tiere vermittelt. Schau nächste Woche wieder vorbei.'));
      for (const l of list) { const d = P.def(l.kind, l.bi), c = P.look(l.kind, l.bi, l.ci).c; o.appendChild(h('div', { class: 'wb-art' }, h('b', {}, (l.kind === 'dog' ? '🐕 ' : '🐈 ') + l.name), h('div', {}, d.name + ' · ' + c.n), h('small', {}, (l.age0 < 1 ? Math.round(l.age0 * 12) + ' Monate' : l.age0 + ' Jahre') + ' · Schutzgebühr ' + eur(l.price)), h('div', {}, h('button', { class: 'btn sm', onclick: () => { if (P.adopt(l)) re(); } }, 'Adoptieren')))); }
    } else if (tab === 'shop') {
      o.appendChild(h('p', { class: 'muted' }, 'Lieferung direkt in deine Taschen. Gibt es auch im Supermarkt.'));
      for (const id of PETITEMS) { const it = I[id]; o.appendChild(h('div', { class: 'wb-art' }, h('b', {}, it.icon + ' ' + it.name), h('small', {}, it.desc + ' · ' + eur(it.price) + ' · du hast ' + (G.cur.inv[id] || 0)), h('div', {}, h('button', { class: 'btn sm', onclick: () => { if (S.pay(G.cur, it.price)) { S.give(G.cur, id); SIL.audio.sfx('buy'); re(); } else SIL.ui.toast('Nicht genug Bargeld.', 'bad'); } }, 'Kaufen'), ' ', h('button', { class: 'btn sm', onclick: () => { if (S.pay(G.cur, it.price * 5)) { S.give(G.cur, id, 5); SIL.audio.sfx('buy'); re(); } else SIL.ui.toast('Nicht genug Bargeld.', 'bad'); } }, '5× kaufen')))); }
    } else {
      o.appendChild(h('p', { class: 'muted' }, 'Tierarztpraxis Dr. Huber (Hausbesuch per App): Behandlung ' + eur(P.vetCost) + ', Impfung ' + eur(P.vaccCost) + ' (schützt ein Jahr vor Krankheiten).'));
      if (!s.pets.length) o.appendChild(h('p', {}, 'Du hast kein Tier.'));
      for (const r of s.pets) o.appendChild(h('div', { class: 'wb-art' }, h('b', {}, r.name + (r.sick ? ' 🤒' : '')), h('small', {}, 'Gesundheit ' + Math.round(r.health) + ' · ' + ((r.vacc || -1) >= G.day ? 'geimpft bis Tag ' + (r.vacc + 1) : 'nicht geimpft')),
        h('div', {}, h('button', { class: 'btn sm', onclick: () => { if (L.funds() < P.vetCost) return SIL.ui.toast('Zu wenig Geld.', 'bad'); L.pay(P.vetCost); r.health = 100; r.sick = false; r.mood = clamp(r.mood + 5, 0, 100); SIL.audio.sfx('coin'); SIL.ui.toast(r.name + ' wurde behandelt und ist wieder fit.', 'good'); re(); } }, 'Behandeln'), ' ', h('button', { class: 'btn sm', onclick: () => { if (L.funds() < P.vaccCost) return SIL.ui.toast('Zu wenig Geld.', 'bad'); L.pay(P.vaccCost); r.vacc = G.day + 365; SIL.audio.sfx('coin'); SIL.ui.toast(r.name + ' ist geimpft.', 'good'); re(); } }, 'Impfen'))));
    }
    return o;
  }
  if (SIL.phone && SIL.phone.apps) SIL.phone.apps.push({ id: 'pets', name: 'Haustiere', icon: '🐾', flag: 'life', render: appRender });

  /* ---------- Einhängen ins Spiel ---------- */
  const G = SIL.G;
  const baseFind = G.findInteraction; G.findInteraction = function () { const p = G.playerPos && G.cur ? G.playerPos() : null; if (p && G.mode === 'play') { const it = P.interaction(G, p); if (it) return it; } return baseFind.apply(G, arguments); };
  const baseInteract = G.interact; G.interact = function () { const it = G._it; if (it && it.kind === 'pet' && !G.enterAnim) { P.useInteraction(it); return; } return baseInteract.apply(G, arguments); };
  const baseEnter = G.enterInterior; G.enterInterior = function (id) { const r = baseEnter.apply(G, arguments); try { P.onEnter(id); } catch (e) { console.error(e); } return r; };
  const baseExit = G.exitInterior; G.exitInterior = function () { const r = baseExit.apply(G, arguments); try { P.onExit(); } catch (e) { console.error(e); } return r; };
  const baseSwitch = G.switchMap; G.switchMap = function () { const r = baseSwitch.apply(G, arguments); try { P.onTeleport(); } catch (e) { console.error(e); } return r; };
  const baseShop = G.openShopFor; G.openShopFor = function (shopId) {
    const ids = SIL.data.shops[shopId] || SIL.data.shops[G.shopOf(shopId)]; if (!ids || on()) return baseShop.apply(G, arguments);
    const LO = PETITEMS.concat(SIL.lifeItems || []); const keep = ids.filter(id => LO.includes(id)); if (!keep.length) return baseShop.apply(G, arguments);
    const nm = (SIL.data.places[shopId] || {}).name || 'Geschäft'; setTimeout(() => SIL.ui.shop(nm, ids.filter(id => !LO.includes(id)), G), 0);
  };
})();
