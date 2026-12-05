/* Minispiel „Gefecht“: Top-Down-Action für Story-Szenen (Schusswechsel, Prügelei, Schleichen, Hausverteidigung).
   opts: { scene:'sawmill'|'warehouse'|'house'|'rail'|'hill'|'office'|'platform'|'home_night', mode:'shoot'|'melee'|'stealth',
           title, goal:'reach'|'clear'|'hold'|'item', enemies:[{x,y,t,hp,patrol}], waves:[{at,n,t}], holdTime, exit:{x,y,r}, item:{x,y},
           covers:[[x,y,w,h]], start:{x,y}, guard:{x,y,r}, assist:0..1, hp, allowFight, hides:[[x,y,w,h]], rain, night, brief, hero:{skin,top}, done }
   Ergebnis: { win, kills, silent, hp, leaks, aborted } */
(function () {
  'use strict';
  const SIL = window.SIL, U = SIL.util, M = SIL.mini;
  const W = 960, H = 540;
  const THEMES = {
    sawmill: { bg: '#2b2f2c', grid: '#343a35', cov: ['#6b4a2b', '#82592f'], label: 'Altes Sägewerk' },
    warehouse: { bg: '#3a3a3e', grid: '#45454a', cov: ['#7a5a35', '#8c6a42'], label: 'Lagerhaus' },
    house: { bg: '#4a3f36', grid: '#54483e', cov: ['#5a4030', '#6a4c3a'], label: 'Familienhaus' },
    rail: { bg: '#34332f', grid: '#3d3c37', cov: ['#5b5b60', '#6d6d73'], label: 'Güterbahnhof' },
    hill: { bg: '#2f4030', grid: '#37493a', cov: ['#25402a', '#2f5234'], label: 'Waldhang' },
    office: { bg: '#3f4650', grid: '#49515c', cov: ['#2c2f36', '#3a3e48'], label: 'Bürogebäude' },
    platform: { bg: '#3c3d42', grid: '#46474d', cov: ['#8a3f2b', '#a04a33'], label: 'Bahnsteig' },
    home_night: { bg: '#2a2530', grid: '#332d3a', cov: ['#4a3a4a', '#5a4a5a'], label: 'Haus im Dunkeln' }
  };
  const rectHit = (r, x, y, rad) => x > r[0] - rad && x < r[0] + r[2] + rad && y > r[1] - rad && y < r[1] + r[3] + rad;
  const lineBlocked = (cov, x1, y1, x2, y2) => { const n = Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 14); for (let i = 1; i < n; i++) { const t = i / n, x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t; for (const c of cov) if (rectHit(c, x, y, 0)) return true; } return false; };
  const angDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };

  M.games.fight = function (opts) {
    const th = THEMES[opts.scene] || THEMES.sawmill, mode = opts.mode || 'shoot'; let assist = opts.assist || 0;
    /* Weltmodus: Gefecht findet in der echten 3D-Welt statt (Arena-Koordinaten + Ursprung = Weltkoordinaten) */
    const WM = opts.world ? (() => { const G = SIL.G, pp = G.curP(), st = opts.start || { x: 80, y: 270 }; return { ox: pp.x - st.x, oy: pp.y - st.y, sc: G.scene }; })() : null;
    const cov = (opts.covers || []).map(c => c.slice());
    const hides = (opts.hides || []).map(c => c.slice());
    const P = { x: (opts.start || { x: 80, y: 270 }).x, y: (opts.start || { x: 80, y: 270 }).y, a: 0, hp: opts.hp || 100, roll: 0, rollCd: 0, fire: 0, ammo: 12, reload: 0, hit: 0, punch: 0, hidden: false, face: 0, moveAng: 0 };
    let en = [], bul = [], fx = [], pick = [], t = 0, phase = 'brief', kills = 0, silent = true, leaks = 0, alert = 0, msg = '', msgT = 0, holdLeft = opts.holdTime || 0, item = opts.item ? { x: opts.item.x, y: opts.item.y, got: false } : null, wavesLeft = (opts.waves || []).map(w => Object.assign({ done: false }, w)), shake = 0, result = null, fallT = 0, retry = 0;
    const mk = (o) => { const tt = o.t || 'thug', hpBase = tt === 'brute' ? 130 : tt === 'boss' ? 420 : tt === 'guard' ? 55 : 70; return { x: o.x, y: o.y, t: tt, hp: o.hp || hpBase * (1 - 0.35 * assist), max: o.hp || hpBase, a: o.a != null ? o.a : Math.PI, cd: 0.6 + Math.random() * 0.8, state: mode === 'stealth' ? 'patrol' : 'fight', patrol: o.patrol || null, pi: 0, seen: 0, down: 0, speed: tt === 'brute' ? 78 : tt === 'boss' ? 70 : 92, flash: 0, strafe: Math.random() < 0.5 ? 1 : -1, st: 0, skin: o.skin }; };
    const spawnAll = () => { en = (opts.enemies || []).map(mk); bul = []; fx = []; pick = (opts.pickups || []).map(p => ({ x: p[0], y: p[1], k: p[2] || 'hp' })); };
    const say = (s, d) => { msg = s; msgT = d || 2.6; };
    const solid = (x, y, r) => { for (const c of cov) if (rectHit(c, x, y, r)) return true; if (WM) return x < -300 || y < -300 || x > W + 300 || y > H + 300 || WM.sc.blocked(WM.ox + x, WM.oy + y, r); return x < r || y < r || x > W - r || y > H - r; };
    const move = (o, dx, dy, r) => { if (!solid(o.x + dx, o.y, r)) o.x += dx; if (!solid(o.x, o.y + dy, r)) o.y += dy; };
    const noise = (x, y, rad) => { for (const e of en) if (e.down <= 0 && e.hp > 0 && e.state !== 'fight' && Math.hypot(e.x - x, e.y - y) < rad) { e.state = 'alert'; e.seen = 1; } };
    const hurtPlayer = (d) => { if (P.roll > 0 || phase !== 'play') return; P.hp -= d * (1 - 0.5 * assist); P.hit = 0.25; shake = 6; M.sfx('hit'); if (P.hp <= 0) { P.hp = 0; phase = 'lose'; fallT = 0; M.sfx('lose'); } };
    const shootAt = (e, tx, ty, spread, spd, dmg) => { const a = Math.atan2(ty - e.y, tx - e.x) + (Math.random() - .5) * spread; bul.push({ x: e.x + Math.cos(a) * 14, y: e.y + Math.sin(a) * 14, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, from: 'e', dmg, life: 1.4 }); noiseShot(); };
    const noiseShot = () => { try { SIL.audio.sfx('shot'); } catch (x) { /* */ } };
    const pshoot = () => {
      if (P.fire > 0 || P.reload > 0 || P.roll > 0) return; const a = P.a; P.fire = 0.2;
      bul.push({ x: P.x + Math.cos(a) * 14, y: P.y + Math.sin(a) * 14, vx: Math.cos(a) * 640, vy: Math.sin(a) * 640, from: 'p', dmg: 36, life: 1.1 });
      fx.push({ k: 'flash', x: P.x + Math.cos(a) * 18, y: P.y + Math.sin(a) * 18, t: 0.06 }); noiseShot(); P.ammo--; shake = Math.max(shake, 2);
      if (mode === 'stealth' || true) noise(P.x, P.y, 420); silent = false; if (P.ammo <= 0) { P.reload = 1.1; say('Nachladen …', 1); }
    };
    const punch = () => {
      if (P.punch > 0 || P.roll > 0) return; P.punch = 0.38; let hit = false;
      for (const e of en) { if (e.hp <= 0 || e.down > 0) continue; const d = Math.hypot(e.x - P.x, e.y - P.y); if (d < 44 && Math.abs(angDiff(Math.atan2(e.y - P.y, e.x - P.x), P.a)) < 1.1) { e.hp -= 38; e.flash = 0.15; hit = true; fx.push({ k: 'spark', x: e.x, y: e.y, t: 0.2 }); if (e.hp <= 0) { e.down = 1; kills++; } else { e.state = 'fight'; e.seen = 1; } } }
      M.sfx(hit ? 'wood' : 'step'); if (hit) { shake = Math.max(shake, 3); silent = silent && mode !== 'melee'; }
    };
    const takedown = () => { for (const e of en) { if (e.hp <= 0 || e.down > 0) continue; const d = Math.hypot(e.x - P.x, e.y - P.y); if (d < 40 && e.state === 'patrol') { e.hp = 0; e.down = 1; kills++; M.sfx('wood'); fx.push({ k: 'spark', x: e.x, y: e.y, t: 0.2 }); say('Lautlos ausgeschaltet.', 1.4); return true; } } return false; };

    return {
      title: opts.title || th.label, music: opts.music || (mode === 'stealth' ? 'tense' : 'epic'),
      init() { spawnAll(); say(opts.brief || '', 0); if (WM) { M.worldLook = true; SIL.ui.toast(SIL.input.device === 'key' ? 'Klick = Maus einfangen: Maus dreht die Kamera, Fadenkreuz = Zielpunkt (Esc gibt die Maus frei)' : 'Wischen = Kamera drehen · Tippen/Halten = schießen (Fadenkreuz in Bildmitte)', 'info'); } },
      state() { return { phase, hp: P.hp, kills, silent, leaks, enemies: en.filter(e => e.hp > 0).length, x: P.x, y: P.y, alert, holdLeft, itemGot: item && item.got, t, P, en, hidden: P.hidden }; },
      api: { godMode: () => { P.hp = 1e9; }, tp: (x, y) => { P.x = x; P.y = y; }, kill: () => { for (const e of en) { if (e.hp > 0) { e.hp = 0; e.down = 1; kills++; } } }, enemies: () => en, player: () => P, win: () => { phase = 'win'; } },
      update(dt) {
        t += dt; if (msgT > 0) msgT -= dt; shake = Math.max(0, shake - dt * 18);
        if (phase === 'brief') {
          if (M.button('Los!', W / 2 - 80, 440, 160, 48) || M.anyHit(['Space', 'Enter', 'KeyE'])) { phase = 'play'; t = 0; say(opts.goal === 'hold' ? 'Haltet durch!' : opts.goal === 'reach' ? 'Zum Ausgang durchkommen!' : mode === 'stealth' ? 'Bleib unentdeckt.' : 'Gegner ausschalten!', 2.4); }
          return;
        }
        if (phase === 'win' || phase === 'lose') {
          fallT += dt;
          if (phase === 'win' && fallT > 1.2 && (M.ptr.clicked || M.anyHit(['Space', 'Enter', 'KeyE']) || fallT > 3.2)) { kills = Math.max(kills, en.filter(e => e.hp <= 0).length - leaks); M.end({ win: true, kills, silent: silent && mode !== 'melee', hp: P.hp, leaks }); }
          if (phase === 'lose' && fallT > 0.8) {
            if (M.button('Nochmal versuchen', W / 2 - 200, 380, 190, 46) || M.hit('KeyR')) { retry++; P.hp = opts.hp || 100; P.x = (opts.start || { x: 80, y: 270 }).x; P.y = (opts.start || { x: 80, y: 270 }).y; P.ammo = 12; P.reload = 0; spawnAll(); wavesLeft = (opts.waves || []).map(w => Object.assign({ done: false }, w)); holdLeft = opts.holdTime || 0; leaks = 0; alert = 0; silent = true; kills = 0; if (item) item.got = false; assist = Math.min(0.9, assist + 0.25); phase = 'play'; t = 0; say('Neuer Versuch – etwas leichter.', 2); }
            if (M.button('Aufgeben', W / 2 + 10, 380, 190, 46)) M.end({ win: false, aborted: true, kills });
          }
          return;
        }
        /* ---- Spieler ---- */
        P.fire -= dt; P.rollCd -= dt; P.hit -= dt; P.punch -= dt;
        if (P.reload > 0) { P.reload -= dt; if (P.reload <= 0) P.ammo = 12; }
        let mx = (M.key('KeyD') || M.key('ArrowRight') ? 1 : 0) - (M.key('KeyA') || M.key('ArrowLeft') ? 1 : 0), my = (M.key('KeyS') || M.key('ArrowDown') ? 1 : 0) - (M.key('KeyW') || M.key('ArrowUp') ? 1 : 0);
        const ml = Math.hypot(mx, my) || 1; mx /= ml; my /= ml; if (WM && (mx || my)) { const ra = SIL.r3d.rotateAxis({ x: mx, y: my }); mx = ra.x; my = ra.y; }   /* Weltmodus: Bewegung relativ zur Kamera wie sonst in der Welt */
        if (mx || my) P.moveAng = Math.atan2(my, mx);
        if (P.roll > 0) { P.roll -= dt; move(P, Math.cos(P.rollA) * 330 * dt, Math.sin(P.rollA) * 330 * dt, 10); }
        else { let sp = 150; if (mode === 'stealth' && M.key('ShiftLeft')) sp = 80; move(P, mx * sp * dt, my * sp * dt, 10); }
        if ((M.hit('Space') || M.hit('ShiftRight')) && P.rollCd <= 0 && P.roll <= 0) { P.roll = 0.32; P.rollCd = 0.9; P.rollA = (mx || my) ? Math.atan2(my, mx) : P.a; M.sfx('step'); }
        { const AP = M.v3d && M.ptrW ? M.ptrW : M.ptr; P.a = Math.atan2(AP.y - P.y, AP.x - P.x);
          if (WM) { /* Zielhilfe: nahe am Fadenkreuz liegende, sichtbare Gegner werden angepeilt */
            M.centerAim = SIL.input.device !== 'key'; const cone = M.centerAim ? 0.34 : 0.17; let best = null, bd = 9;
            for (const e of en) { if (e.hp <= 0 || e.down > 0) continue; const d = Math.hypot(e.x - P.x, e.y - P.y); if (d > 600 || d < 12) continue; let da = Math.atan2(e.y - P.y, e.x - P.x) - P.a; da = Math.abs(Math.atan2(Math.sin(da), Math.cos(da))); if (da > cone + 26 / d || da >= bd) continue;
              let vis = !lineBlocked(cov, P.x, P.y, e.x, e.y); if (vis) { const n = Math.ceil(d / 24); for (let i = 1; i < n && vis; i++) if (WM.sc.blocked(WM.ox + P.x + (e.x - P.x) * i / n, WM.oy + P.y + (e.y - P.y) * i / n, 2)) vis = false; } if (vis) { bd = da; best = e; } }
            if (best) P.a = Math.atan2(best.y - P.y, best.x - P.x); } }
        P.hidden = false; for (const hd of hides) if (rectHit(hd, P.x, P.y, -4)) P.hidden = true;
        const wantFire = M.ptr.down || M.key('KeyF');
        if (mode === 'melee') { if (M.ptr.clicked || M.hit('KeyF') || (wantFire && P.punch <= 0)) punch(); }
        else if (wantFire && !P.hidden && !(mode === 'stealth' && !opts.allowFight && false)) pshoot();
        if (M.hit('KeyE')) { if (!takedown() && mode !== 'melee') { /* nichts */ } }
        if (mode === 'stealth' && (M.ptr.clicked) && takedown()) { /* Klick nahe am Gegner = Ausschalten */ }
        /* ---- Wellen ---- */
        for (const w of wavesLeft) if (!w.done && t >= w.at) { w.done = true; for (let i = 0; i < (w.n || 1); i++) { const side = w.side || 'right', ex = side === 'right' ? W - 30 : side === 'left' ? 30 : 100 + Math.random() * 760, ey = side === 'top' ? 30 : side === 'bottom' ? H - 30 : 70 + Math.random() * 400; const e = mk({ x: ex, y: ey, t: w.t || 'thug' }); e.state = 'fight'; e.seen = 1; en.push(e); } if (w.msg) say(w.msg, 2.4); }
        /* ---- Gegner ---- */
        alert = Math.max(0, alert - dt * 0.4);
        for (const e of en) {
          if (e.down > 0) { e.down += dt; continue; } if (e.hp <= 0) { e.down = 1; kills++; fx.push({ k: 'spark', x: e.x, y: e.y, t: 0.3 }); M.sfx('capture'); if (Math.random() < 0.3 && mode !== 'stealth') pick.push({ x: e.x, y: e.y, k: 'hp' }); continue; }
          e.cd -= dt; e.flash -= dt; const dx = P.x - e.x, dy = P.y - e.y, dist = Math.hypot(dx, dy), ang = Math.atan2(dy, dx);
          const los = !lineBlocked(cov, e.x, e.y, P.x, P.y) && !P.hidden;
          if (e.state === 'patrol') {
            if (e.patrol && e.patrol.length) { const wp = e.patrol[e.pi % e.patrol.length], d = Math.hypot(wp[0] - e.x, wp[1] - e.y); if (d < 6) { e.pi++; e.pause = 0.7; } else if (!(e.pause > 0)) { e.a = Math.atan2(wp[1] - e.y, wp[0] - e.x); move(e, Math.cos(e.a) * 55 * dt, Math.sin(e.a) * 55 * dt, 10); } else e.pause -= dt; }
            const inCone = dist < 190 && Math.abs(angDiff(ang, e.a)) < 0.62 && los;
            if (inCone || (dist < 52 && los)) { e.seen += dt * (dist < 90 ? 1.6 : 0.9); alert = Math.max(alert, Math.min(1, e.seen)); if (e.seen >= 1) { e.state = 'alert'; } } else e.seen = Math.max(0, e.seen - dt * 0.5);
            if (e.state === 'alert') { noise(e.x, e.y, 300); silent = false; say('Entdeckt!', 1.6); M.sfx('miss'); if (!opts.allowFight && opts.failOnAlert) { phase = 'lose'; fallT = 0; M.sfx('lose'); } else e.state = 'fight'; }
            continue;
          }
          if (e.state === 'alert') e.state = 'fight';
          // Kampf: Abstand halten, ausweichen, schießen
          const pref = e.t === 'brute' || mode === 'melee' ? 28 : e.t === 'boss' ? 190 : 210;
          e.a = ang;
          if (e.t === 'brute' || mode === 'melee') { // Nahkämpfer
            if (dist > 26) move(e, Math.cos(ang) * e.speed * dt, Math.sin(ang) * e.speed * dt, 10);
            else if (e.cd <= 0) { e.cd = 0.9; hurtPlayer(opts.melee ? 10 : 12); M.sfx('wood'); }
          } else {
            if (dist > pref + 30 || !los) move(e, Math.cos(ang) * e.speed * dt, Math.sin(ang) * e.speed * dt, 10);
            else if (dist < pref - 50) move(e, -Math.cos(ang) * e.speed * 0.7 * dt, -Math.sin(ang) * e.speed * 0.7 * dt, 10);
            else move(e, -Math.sin(ang) * e.strafe * 55 * dt, Math.cos(ang) * e.strafe * 55 * dt, 10);
            e.st -= dt; if (e.st <= 0) { e.st = 1 + Math.random() * 1.5; if (Math.random() < 0.4) e.strafe *= -1; }
            if (los && e.cd <= 0 && dist < 520) { e.cd = (e.t === 'boss' ? 0.35 : 1.0 + Math.random() * 0.7) * (1 + assist * 0.6); shootAt(e, P.x, P.y, e.t === 'boss' ? 0.25 : 0.4, 380, e.t === 'boss' ? 7 : 10); }
          }
          // Hausverteidigung: Gegner laufen zur Wache
          if (opts.guard && opts.goal === 'hold') { const gd = Math.hypot(opts.guard.x - e.x, opts.guard.y - e.y); if (gd < opts.guard.r * 0.55 && e.hp > 0) { leaks++; e.hp = 0; e.down = 1; say('Ein Angreifer ist durchgekommen!', 1.5); M.sfx('miss'); } else if (dist > 110 && !(e.t === 'brute')) { const ga = Math.atan2(opts.guard.y - e.y, opts.guard.x - e.x); move(e, Math.cos(ga) * e.speed * 0.5 * dt, Math.sin(ga) * e.speed * 0.5 * dt, 10); } }
        }
        /* ---- Geschosse ---- */
        for (const b of bul) {
          b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
          if (WM ? (b.x < -300 || b.y < -300 || b.x > W + 300 || b.y > H + 300) : (b.x < 0 || b.y < 0 || b.x > W || b.y > H)) b.life = 0;
          for (const c of cov) if (rectHit(c, b.x, b.y, 0)) { b.life = 0; fx.push({ k: 'spark', x: b.x, y: b.y, t: 0.12 }); }
          if (WM && b.life > 0 && WM.sc.blocked(WM.ox + b.x, WM.oy + b.y, 1)) { b.life = 0; fx.push({ k: 'spark', x: b.x, y: b.y, t: 0.12 }); }
          if (b.life <= 0) continue;
          if (b.from === 'p') { for (const e of en) { if (e.hp <= 0 || e.down > 0) continue; if (Math.hypot(e.x - b.x, e.y - b.y) < 13) { e.hp -= b.dmg; e.flash = 0.12; b.life = 0; fx.push({ k: 'spark', x: b.x, y: b.y, t: 0.18 }); if (e.state !== 'fight') { e.state = 'fight'; } break; } } }
          else if (Math.hypot(P.x - b.x, P.y - b.y) < 12) { if (P.roll > 0) continue; b.life = 0; hurtPlayer(b.dmg); }
        }
        bul = bul.filter(b => b.life > 0); fx = fx.filter(f => (f.t -= dt) > 0);
        for (let i = pick.length - 1; i >= 0; i--) if (Math.hypot(pick[i].x - P.x, pick[i].y - P.y) < 20) { if (pick[i].k === 'hp') { P.hp = Math.min(100, P.hp + 30); say('Verbandszeug +30', 1.4); } M.sfx('good'); pick.splice(i, 1); }
        /* ---- Ziele ---- */
        const alive = en.filter(e => e.hp > 0).length + wavesLeft.filter(w => !w.done).length;
        if (opts.goal === 'clear' && alive === 0) { phase = 'win'; fallT = 0; M.sfx('win'); }
        if (opts.goal === 'hold') { holdLeft -= dt; if (holdLeft <= 0) { phase = 'win'; fallT = 0; M.sfx('win'); } if (leaks >= (opts.maxLeaks || 3)) { phase = 'lose'; fallT = 0; M.sfx('lose'); } }
        if (opts.goal === 'item' && item && !item.got && Math.hypot(item.x - P.x, item.y - P.y) < 24) { item.got = true; M.sfx('good'); say(opts.itemText || 'Gefunden! Jetzt zum Ausgang.', 2.6); }
        if ((opts.goal === 'reach' || (opts.goal === 'item' && item && item.got)) && opts.exit && Math.hypot(opts.exit.x - P.x, opts.exit.y - P.y) < (opts.exit.r || 34)) { phase = 'win'; fallT = 0; M.sfx('win'); }
        if (opts.goal === 'reach' && opts.exit && opts.needClear && alive > 0 && Math.hypot(opts.exit.x - P.x, opts.exit.y - P.y) < (opts.exit.r || 34)) { phase = 'play'; say('Erst die Gegner ausschalten!', 1.5); P.x -= 12; }
      },
      draw(c) {
        c.save(); if (shake > 0) c.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake);
        if (!M.v3d) {
        c.fillStyle = th.bg; c.fillRect(-10, -10, W + 20, H + 20); c.strokeStyle = th.grid; c.lineWidth = 1; for (let x = 0; x < W; x += 48) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); } for (let y = 0; y < H; y += 48) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
        if (opts.scene === 'platform' || opts.scene === 'rail') { c.fillStyle = '#26262a'; c.fillRect(0, 410, W, 60); c.strokeStyle = '#777'; c.lineWidth = 3; for (const yy of [425, 455]) { c.beginPath(); c.moveTo(0, yy); c.lineTo(W, yy); c.stroke(); } }
        for (const hd of hides) { c.fillStyle = 'rgba(20,30,20,.55)'; M.rr(c, hd[0], hd[1], hd[2], hd[3], 8); c.fill(); c.strokeStyle = 'rgba(120,200,120,.5)'; c.setLineDash([6, 5]); c.stroke(); c.setLineDash([]); }
        if (opts.exit && (opts.goal === 'reach' || (item && item.got))) { c.fillStyle = 'rgba(240,200,60,' + (0.25 + 0.15 * Math.sin(t * 5)) + ')'; c.beginPath(); c.arc(opts.exit.x, opts.exit.y, opts.exit.r || 34, 0, 7); c.fill(); c.strokeStyle = '#f2c94c'; c.lineWidth = 2; c.stroke(); M.text(opts.exit.label || 'AUSGANG', opts.exit.x, opts.exit.y - (opts.exit.r || 34) - 10, 12, '#f2c94c', 'center'); }
        if (opts.guard) { c.strokeStyle = 'rgba(90,200,120,.6)'; c.setLineDash([8, 6]); c.lineWidth = 2; c.beginPath(); c.arc(opts.guard.x, opts.guard.y, opts.guard.r, 0, 7); c.stroke(); c.setLineDash([]); M.text(opts.guard.label || 'EINGANG', opts.guard.x, opts.guard.y, 12, '#9be3a8', 'center'); }
        if (item && !item.got) { c.fillStyle = '#f2c94c'; c.fillRect(item.x - 8, item.y - 6, 16, 12); c.strokeStyle = '#fff'; c.strokeRect(item.x - 8, item.y - 6, 16, 12); M.text(opts.itemLabel || 'Beweis', item.x, item.y - 16, 11, '#f2c94c', 'center'); }
        for (const p of pick) { c.fillStyle = '#e8e8e8'; c.fillRect(p.x - 7, p.y - 5, 14, 10); c.fillStyle = '#c8372d'; c.fillRect(p.x - 2, p.y - 4, 4, 8); c.fillRect(p.x - 5, p.y - 1, 10, 3); }
        for (const r of cov) { c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(r[0] + 4, r[1] + 5, r[2], r[3]); c.fillStyle = th.cov[0]; c.fillRect(r[0], r[1], r[2], r[3]); c.fillStyle = th.cov[1]; c.fillRect(r[0] + 3, r[1] + 3, r[2] - 6, r[3] - 6); if (opts.scene === 'sawmill' || opts.scene === 'hill') { c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 1; const horiz = r[2] >= r[3]; for (let i = 1; i < (horiz ? r[3] / 10 : r[2] / 10); i++) { c.beginPath(); if (horiz) { c.moveTo(r[0] + 3, r[1] + i * 10); c.lineTo(r[0] + r[2] - 3, r[1] + i * 10); } else { c.moveTo(r[0] + i * 10, r[1] + 3); c.lineTo(r[0] + i * 10, r[1] + r[3] - 3); } c.stroke(); } } }
        const person = (o, col, skin, isP) => {
          c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(o.x + 2, o.y + 5, 12, 8, 0, 0, 7); c.fill();
          c.save(); c.translate(o.x, o.y); c.rotate(o.a); c.fillStyle = col; c.beginPath(); c.arc(0, 0, 11, 0, 7); c.fill(); c.fillStyle = '#222'; c.fillRect(6, -2, 14, 4); c.fillStyle = skin; c.beginPath(); c.arc(1, 0, 6.5, 0, 7); c.fill(); c.restore();
          if (o.flash > 0 || (isP && P.hit > 0)) { c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.arc(o.x, o.y, 12, 0, 7); c.fill(); }
        };
        for (const e of en) {
          if (e.down > 0) { c.globalAlpha = Math.max(0.15, 1 - e.down * 0.5); c.fillStyle = '#5a1f1f'; c.beginPath(); c.ellipse(e.x, e.y, 14, 9, e.a, 0, 7); c.fill(); c.globalAlpha = 1; continue; }
          if (e.state === 'patrol') { c.fillStyle = 'rgba(255,230,120,' + (0.12 + e.seen * 0.2) + ')'; c.beginPath(); c.moveTo(e.x, e.y); c.arc(e.x, e.y, 190, e.a - 0.62, e.a + 0.62); c.closePath(); c.fill(); }
          person(e, e.t === 'boss' ? '#6a1a1a' : e.t === 'brute' ? '#3a3a3a' : e.t === 'guard' ? '#2b4a7a' : '#2a2a30', e.skin || '#d6a583');
          if (e.t === 'boss' || e.t === 'brute') M.bar(e.x - 18, e.y - 22, 36, 5, e.hp / e.max, '#e74c3c');
          if (e.state === 'patrol' && e.seen > 0.15) M.text('!', e.x, e.y - 22, 18, '#f2c94c', 'center');
        }
        if (P.roll > 0) c.globalAlpha = 0.6; person(P, (opts.hero && opts.hero.top) || '#3f5f7a', (opts.hero && opts.hero.skin) || '#e3b090', true); c.globalAlpha = 1;
        if (P.hidden) { c.strokeStyle = '#9be3a8'; c.lineWidth = 2; c.beginPath(); c.arc(P.x, P.y, 16, 0, 7); c.stroke(); }
        for (const b of bul) { c.fillStyle = b.from === 'p' ? '#ffe9a0' : '#ff8a5a'; c.beginPath(); c.arc(b.x, b.y, 3, 0, 7); c.fill(); c.strokeStyle = b.from === 'p' ? 'rgba(255,233,160,.4)' : 'rgba(255,138,90,.4)'; c.lineWidth = 2; c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(b.x - b.vx * 0.02, b.y - b.vy * 0.02); c.stroke(); }
        for (const f of fx) { c.fillStyle = f.k === 'flash' ? 'rgba(255,230,150,.9)' : 'rgba(255,200,120,.8)'; c.beginPath(); c.arc(f.x, f.y, f.k === 'flash' ? 9 : 5, 0, 7); c.fill(); }
        if (opts.rain) { c.strokeStyle = 'rgba(190,210,230,.35)'; c.lineWidth = 1; for (let i = 0; i < 90; i++) { const x = (i * 97 + t * 420) % (W + 60) - 30, y = (i * 53 + t * 700) % (H + 40) - 20; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 5, y + 14); c.stroke(); } }
        if (opts.night) { c.fillStyle = 'rgba(5,8,20,.35)'; c.fillRect(0, 0, W, H); }
        }
        c.restore();
        // HUD
        M.panel(10, 10, 230, 62); M.text('Gesundheit', 22, 26, 13, '#fff'); M.bar(22, 36, 206, 12, P.hp / (opts.hp || 100), P.hp < 30 ? '#e74c3c' : '#7fd16b');
        M.text(mode === 'melee' ? 'Nahkampf: Klick / F' : P.reload > 0 ? 'Nachladen …' : 'Munition ' + P.ammo + '/12', 22, 58, 12, '#ddd');
        const alive = en.filter(e => e.hp > 0).length; M.panel(W - 250, 10, 240, 40); M.text(opts.goal === 'hold' ? 'Durchhalten: ' + Math.max(0, Math.ceil(holdLeft)) + ' s · Durchbrüche ' + leaks + '/' + (opts.maxLeaks || 3) : opts.goal === 'item' ? (item && item.got ? 'Zum Ausgang!' : 'Finde: ' + (opts.itemLabel || 'Beweis')) : opts.goal === 'reach' ? 'Ausgang erreichen' : 'Gegner: ' + alive, W - 238, 30, 14, '#ffe9a0');
        if (mode === 'stealth') { M.bar(W / 2 - 80, 14, 160, 8, alert, '#f2c94c'); M.text('Aufmerksamkeit', W / 2, 34, 11, '#ddd', 'center'); }
        if (msgT > 0 && msg) { M.panel(W / 2 - 200, H - 70, 400, 40); M.text(msg, W / 2, H - 50, 16, '#fff', 'center'); }
        if (phase === 'brief') {
          c.fillStyle = 'rgba(8,10,16,.82)'; c.fillRect(0, 0, W, H); M.text(opts.title || th.label, W / 2, 120, 34, '#f2c94c', 'center');
          M.wrap(opts.brief || '', 190, 170, 580, 26, 19, '#fff');
          M.text(mode === 'melee' ? 'WASD bewegen · Klick/F schlagen · Leertaste ausweichen' : mode === 'stealth' ? 'WASD bewegen (Shift = leise) · Klick/E nahe am Gegner = lautlos ausschalten · In Verstecken unsichtbar' : 'WASD bewegen · Maus zielen · Klick/F schießen · Leertaste ausweichen', W / 2, 410, 14, '#bbb', 'center');
        }
        if (phase === 'win') { c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(0, 0, W, H); M.text('Geschafft!', W / 2, 220, 40, '#7fd16b', 'center'); M.text(kills + ' Gegner ausgeschaltet' + (silent && mode === 'stealth' ? ' · unentdeckt' : ''), W / 2, 270, 18, '#fff', 'center'); M.text('Klicken / Leertaste', W / 2, 310, 14, '#ccc', 'center'); }
        if (phase === 'lose') { c.fillStyle = 'rgba(40,0,0,.55)'; c.fillRect(0, 0, W, H); M.text(mode === 'stealth' ? 'Entdeckt!' : 'Niedergestreckt …', W / 2, 250, 36, '#e74c3c', 'center'); }
      },
      scene3d() { return { kind: 'fight', world: WM, W, H, th, opts, covers: cov, hides, P, en, bul, fx, item, pick, t, phase, mode }; },
      quit() { M.end({ win: false, aborted: true, kills }); }
    };
  };
})();
