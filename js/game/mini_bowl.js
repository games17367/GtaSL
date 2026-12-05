/* Kegeln (Neunerkegeln): Position und Winkel per Timing wählen, Kugel rollt, Kegel fallen mit echter Kreis-Physik.
   6 Runden à 2 Würfe, „Alle Neune“-Bonus, optional gegen einen Stammgast. */
(function () {
  'use strict';
  const SIL = window.SIL, M = SIL.mini, U = SIL.util;
  const RP = 0.04, RB = 0.055, LANE_END = 4.05, ROUNDS = 6;
  const CX = 330, HOR = 90, BASE = 505, LW = 560;
  const proj = (x, y) => { const sc = 1 / (1 + y * 0.3); return { x: CX + (x - 0.5) * LW * sc, y: HOR + (BASE - HOR) * sc, s: sc }; };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const randn = () => (Math.random() + Math.random() + Math.random() - 1.5) * 1.15;

  function rack() {
    const rows = [[0.5], [0.42, 0.58], [0.34, 0.5, 0.66], [0.42, 0.58], [0.5]], pins = [];
    rows.forEach((r, i) => r.forEach(x => pins.push({ x, y: 3.2 + i * 0.14, vx: 0, vy: 0, st: 'up', ang: 0, av: 0, ft: 0, fade: 1, h: pins.length })));
    return pins;
  }
  const downN = pins => pins.filter(p => p.st !== 'up').length;

  M.games.bowl = function (opts) {
    const vs = opts.vs || null; // { name, skill }
    const G = { title: 'Kegeln', music: 'explore' };
    let pins, ball, stage, st, frame, throwNo, scores, opp, total, banner, bannerT, shake, parts, msg, over, endT, sweepT, aimX, aimA, rolled, settleT, wasFirst;
    G.init = () => { scores = []; opp = []; frame = 0; throwNo = 0; total = 0; over = false; parts = []; shake = 0; newRack(); };
    function newRack() { pins = rack(); throwNo = 0; stage = 'pos'; st = 0; ball = null; msg = ''; }
    function ballReset() { ball = { x: 0.5, y: 0.1, vx: 0, vy: 0, rolling: false, spin: 0, gut: false, rot: 0 }; }
    function say(t, c) { banner = { t, c: c || '#f2b84b' }; bannerT = 1.8; }
    function startThrow() { ballReset(); stage = 'pos'; st = 0; rolled = false; }
    G.start = startThrow;
    G.state = () => ({ stage, frame, throwNo, total, up: pins.filter(p => p.st === 'up').length, aimX, aimA, over: stage === 'end' });

    function frameScore(n1, n2) { let s = n1 + n2; if (n1 === 9) s += 5; else if (n1 + n2 === 9) s += 3; return s; }
    function simOpp() {
      const k = vs ? vs.skill : 0.5; const n1 = U.clamp(Math.round(4 + k * 3 + randn() * 1.7), 0, 9);
      const n2 = n1 === 9 ? 0 : U.clamp(Math.round((9 - n1) * (0.35 + k * 0.35) + randn() * 1.2), 0, 9 - n1);
      return { n1, n2, s: frameScore(n1, n2) };
    }

    function physics(dt) {
      const sub = 4, h = dt / sub;
      for (let k = 0; k < sub; k++) {
        if (ball.rolling) {
          ball.vx += ball.spin * 0.5 * h * (ball.y < 3 ? 1 : 0.3); ball.x += ball.vx * h; ball.y += ball.vy * h; ball.rot += ball.vy * h * 12;
          if (!ball.gut && (ball.x < 0.03 || ball.x > 0.97) && ball.y < 3.0) { ball.gut = true; ball.vx = 0; ball.x = ball.x < 0.5 ? 0.0 : 1.0; M.sfx('gutter'); say('Rinne!', '#e0574c'); }
          if (ball.y > LANE_END + 0.2) { ball.rolling = false; ball.gone = true; }
        }
        for (const p of pins) {
          if (p.st === 'up') continue;
          if (p.st === 'fall') { p.ft += h; if (p.ft > 0.45) p.st = 'down'; }
          p.x += p.vx * h; p.y += p.vy * h; p.ang += p.av * h;
          const f = Math.exp(-(p.st === 'down' ? 6 : 2.2) * h); p.vx *= f; p.vy *= f; p.av *= f;
          if (p.y > LANE_END) { p.y = LANE_END; p.vy *= -0.3; }
          if (p.x < 0.02 || p.x > 0.98) { p.gone = true; if (p.st === "up") p.st = "down"; }
        }
        // Kugel ↔ Kegel
        if (ball.rolling && !ball.gut) for (const p of pins) {
          if (p.gone) continue; const dx = p.x - ball.x, dy = p.y - ball.y, d = Math.hypot(dx, dy), md = RB + RP;
          if (d < md && d > 1e-4) {
            const nx = dx / d, ny = dy / d, rv = (ball.vx - p.vx) * nx + (ball.vy - p.vy) * ny;
            if (rv > 0 || p.st === 'up') {
              const j = Math.max(rv, 0.5) * 1.55; // Kegel nimmt Tempo auf, Kugel wird kaum langsamer
              p.vx += nx * j * 1.5; p.vy += ny * j * 1.5; ball.vx -= nx * j * 0.17; ball.vy -= ny * j * 0.17; if (ball.vy < 0.8) ball.vy = 0.8;
              p.av += (Math.random() - 0.5) * 14 + nx * 6;
              if (p.st === 'up') { p.st = 'fall'; p.ft = 0; M.sfx('pin'); }
              const ov = md - d; p.x += nx * ov * 0.6; p.y += ny * ov * 0.6;
            }
          }
        }
        // Kegel ↔ Kegel
        for (let i = 0; i < pins.length; i++) for (let j = i + 1; j < pins.length; j++) {
          const a = pins[i], b = pins[j]; if (a.gone || b.gone) continue; if (a.st === 'up' && b.st === 'up') continue; if (a.st === 'down' && b.st === 'down') continue;
          const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
          if (d < RP * 2 && d > 1e-4) {
            const nx = dx / d, ny = dy / d, sa = Math.hypot(a.vx, a.vy), sb = Math.hypot(b.vx, b.vy);
            const rv = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; if (rv <= 0 && sa < 0.2 && sb < 0.2) continue;
            const j2 = Math.max(rv, 0) * 1.1 + 0.3;
            a.vx -= nx * j2 * 0.6; a.vy -= ny * j2 * 0.6; b.vx += nx * j2 * 1.05; b.vy += ny * j2 * 1.05;
            const ov = RP * 2 - d; a.x -= nx * ov * 0.5; a.y -= ny * ov * 0.5; b.x += nx * ov * 0.5; b.y += ny * ov * 0.5;
            for (const q of [a, b]) if (q.st === 'up' && Math.max(sa, sb) > 0.15) { q.st = 'fall'; q.ft = 0; q.av += (Math.random() - 0.5) * 10; M.sfx('pin'); }
          }
        }
      }
    }
    const moving = () => pins.some(p => !p.gone && p.st !== 'up' && Math.hypot(p.vx, p.vy) > 0.12) || (ball && ball.rolling);

    function finishThrow() {
      const n = downN(pins); const first = throwNo === 0;
      const cnt = first ? n : n - wasFirst;
      if (first) wasFirst = n;
      if (first && n === 9) { say('ALLE NEUNE!', '#ffd24a'); M.sfx('strike'); M.sfx('cheer'); shake = 0.6; }
      else if (!first && n === 9) { say('Abgeräumt!', '#7fd16b'); M.sfx('cheer'); }
      else if (n === 0) { say(ball && ball.gut ? 'Rinne – nichts getroffen' : 'Daneben!', '#e0574c'); M.sfx('groan'); }
      else say(cnt + (cnt === 1 ? ' Kegel' : ' Kegel'), '#fff');
      stage = 'sweep'; sweepT = 0;
    }
    function nextAfterSweep() {
      const n = downN(pins), first = throwNo === 0;
      if (first && n < 9) { // zweiter Wurf: gefallene entfernen
        pins = pins.filter(p => p.st === 'up' && !p.gone).map(p => p); throwNo = 1; pins.forEach(p => { p.fade = 1; }); startThrow(); msg = ''; return;
      }
      const n1 = first ? n : wasFirst, n2 = first ? 0 : n - wasFirst, s = frameScore(n1, n2);
      scores.push({ n1, n2, s }); total += s;
      if (vs) opp.push(simOpp());
      frame++; if (frame >= ROUNDS) { stage = 'end'; st = 0; endGame(); return; }
      newRack(); startThrow();
    }
    function endGame() {
      const my = total, th = opp.reduce((a, o) => a + o.s, 0); let res = 'solo';
      if (vs) res = my > th ? 'win' : my < th ? 'lose' : 'draw'; G.final = { my, th, res };
      M.sfx(res === 'lose' ? 'lose' : 'win'); if (my >= 60) M.sfx('cheer');
    }

    G.update = (dt, m) => {
      st += dt; bannerT = Math.max(0, (bannerT || 0) - dt); shake = Math.max(0, shake - dt);
      for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt; p.t -= dt; } parts = parts.filter(p => p.t > 0);
      const act = m.ptr.clicked || m.hit('Space') || m.hit('Enter');
      if (stage === 'pos') {
        aimX = 0.5 + 0.40 * Math.sin(st * 2.4); ball.x = aimX;
        if (act && st > 0.15) { M.sfx('click'); stage = 'ang'; st = 0; }
      } else if (stage === 'ang') {
        aimA = 0.16 * Math.sin(st * 3.3 + 1);
        if (act && st > 0.15) { // Wurf
          const spd = rnd(2.35, 2.55); ball.vy = spd * Math.cos(aimA); ball.vx = spd * Math.sin(aimA); ball.spin = -Math.sign(aimA) * Math.abs(aimA) * 2.2; ball.rolling = true; stage = 'roll'; st = 0; M.sfx('throw'); M.sfx('roll');
        }
      } else if (stage === 'roll') {
        const before = downN(pins); physics(dt); const after = downN(pins);
        if (after > before) { M.SFX.pins(Math.min(5, after - before)); shake = Math.max(shake, 0.12 + (after - before) * 0.04); for (let i = 0; i < 3 * (after - before); i++) parts.push({ x: rnd(260, 420), y: rnd(170, 230), vx: rnd(-90, 90), vy: rnd(-160, -20), t: rnd(0.3, 0.8), c: '#d8b27a' }); }
        if (st > 1.0 && !moving()) { settleT = (settleT || 0) + dt; if (settleT > 0.5) { settleT = 0; finishThrow(); } } else settleT = 0;
        if (st > 9) { finishThrow(); }
      } else if (stage === 'sweep') {
        sweepT += dt; physics(dt * 0.6);
        for (const p of pins) if (p.st !== 'up') p.fade = Math.max(0, 1 - Math.max(0, sweepT - 0.9) * 1.4);
        if (sweepT > 2.1) nextAfterSweep();
      } else if (stage === 'end') {
        if (st > 0.5 && m.button('Fertig', 380, 465, 200, 50, { hot: '#7fd16b' })) m.end({ score: total, opp: opp.reduce((a, o) => a + o.s, 0), res: G.final.res, minutes: 40, rounds: ROUNDS, vs: vs && vs.name });
      }
    };

    /* ---------- Zeichnen ---------- */
    function drawPin(c, p) {
      const P = proj(p.x, p.y), sc = P.s, up = p.st === 'up', f = U.clamp(p.ft / 0.45, 0, 1) * (p.st === 'down' ? 1 : (p.st === 'fall' ? 1 : 0));
      const H = 80 * sc, R = 16 * sc;
      c.save(); c.globalAlpha = p.fade; c.translate(P.x, P.y);
      // Schatten
      c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(0, 2, R * (1 + f * 1.4), R * 0.45, 0, 0, 7); c.fill();
      if (up) { body(c, H, R, 0); } else { c.rotate(p.ang * 0.35); c.translate(0, -R * 0.4 * f); c.rotate(f * Math.PI / 2 * (p.h % 2 ? 1 : -1)); body(c, H * (1 - 0.1 * f), R, f); }
      c.restore();
    }
    function body(c, H, R, f) {
      c.fillStyle = '#f4f0e4'; c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(-R * 0.55, 0); c.bezierCurveTo(-R * 1.15, -H * 0.22, -R * 0.95, -H * 0.5, -R * 0.35, -H * 0.62); c.bezierCurveTo(-R * 0.35, -H * 0.82, -R * 0.45, -H * 0.9, 0, -H * 0.97); c.bezierCurveTo(R * 0.45, -H * 0.9, R * 0.35, -H * 0.82, R * 0.35, -H * 0.62); c.bezierCurveTo(R * 0.95, -H * 0.5, R * 1.15, -H * 0.22, R * 0.55, 0); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#c8372d'; c.fillRect(-R * 0.5, -H * 0.66, R, H * 0.05); c.fillRect(-R * 0.5, -H * 0.58, R, H * 0.025);
    }
    G.draw = (c, m) => {
      c.save(); if (shake > 0) c.translate(rnd(-1, 1) * shake * 14, rnd(-1, 1) * shake * 10);
      // Halle
      const bg = c.createLinearGradient(0, 0, 0, 540); bg.addColorStop(0, '#1b1410'); bg.addColorStop(0.5, '#2c1f16'); bg.addColorStop(1, '#120d0a'); c.fillStyle = bg; c.fillRect(-20, -20, 1000, 580);
      c.fillStyle = 'rgba(255,200,120,.08)'; for (let i = 0; i < 6; i++) c.fillRect(30 + i * 110, 20, 70, 38);
      // Bahn (Trapez)
      const a0 = proj(0, 0), a1 = proj(1, 0), b0 = proj(0, LANE_END), b1 = proj(1, LANE_END);
      const gl = proj(-0.14, 0), gr = proj(1.14, 0), gl2 = proj(-0.14, LANE_END), gr2 = proj(1.14, LANE_END);
      c.fillStyle = '#18110c'; c.beginPath(); c.moveTo(gl.x, gl.y); c.lineTo(gr.x, gr.y); c.lineTo(gr2.x, gr2.y); c.lineTo(gl2.x, gl2.y); c.closePath(); c.fill();
      const lg = c.createLinearGradient(0, b0.y, 0, a0.y); lg.addColorStop(0, '#9c7240'); lg.addColorStop(1, '#d9ae74');
      c.fillStyle = lg; c.beginPath(); c.moveTo(a0.x, a0.y); c.lineTo(a1.x, a1.y); c.lineTo(b1.x, b1.y); c.lineTo(b0.x, b0.y); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(80,50,20,.35)'; c.lineWidth = 1; for (let i = 1; i < 12; i++) { const x = i / 12, p0 = proj(x, 0), p1 = proj(x, LANE_END); c.beginPath(); c.moveTo(p0.x, p0.y); c.lineTo(p1.x, p1.y); c.stroke(); }
      c.fillStyle = 'rgba(60,35,15,.55)'; for (let i = 0; i < 7; i++) { const q = proj(0.14 + i * 0.12, 1.0 + Math.abs(i - 3) * 0.15); c.beginPath(); c.moveTo(q.x, q.y - 9 * q.s); c.lineTo(q.x - 6 * q.s, q.y + 5 * q.s); c.lineTo(q.x + 6 * q.s, q.y + 5 * q.s); c.fill(); }
      // Grube
      const pit = proj(0.5, LANE_END); c.fillStyle = '#070504'; c.fillRect(b0.x - 20, b0.y - 28, (b1.x - b0.x) + 40, 28);
      // Kegel & Kugel, nach Tiefe sortiert
      const list = pins.filter(p => !p.gone).map(p => ({ y: p.y, d: () => drawPin(c, p) }));
      if (ball && !ball.gone) list.push({ y: ball.y, d: () => drawBall(c) });
      list.sort((a, b) => b.y - a.y); list.forEach(o => o.d());
      for (const p of parts) { c.fillStyle = p.c; c.fillRect(p.x, p.y, 3, 3); }
      // Zielhilfen
      if (stage === 'pos') { const P = proj(aimX, 0.1); c.strokeStyle = 'rgba(255,255,255,.5)'; c.setLineDash([6, 6]); c.beginPath(); c.moveTo(P.x, P.y); const T = proj(aimX, 3.0); c.lineTo(T.x, T.y); c.stroke(); c.setLineDash([]); }
      if (stage === 'ang') { const P = proj(ball.x, 0.1), tx = ball.x + Math.tan(aimA) * 3.1, T = proj(U.clamp(tx, -0.3, 1.3), 3.2); c.strokeStyle = '#f2b84b'; c.lineWidth = 3; c.setLineDash([10, 8]); c.beginPath(); c.moveTo(P.x, P.y); c.lineTo(T.x, T.y); c.stroke(); c.setLineDash([]); c.fillStyle = '#f2b84b'; c.beginPath(); c.arc(T.x, T.y, 6, 0, 7); c.fill(); }
      c.restore();
      // Banner
      if (bannerT > 0) { const k = Math.min(1, (1.8 - bannerT) * 6), sc = 0.6 + 0.4 * k; c.save(); c.globalAlpha = Math.min(1, bannerT * 2); c.translate(CX, 250); c.scale(sc, sc); M.text(banner.t, 0, 0, 54, banner.c, 'center', { weight: '800' }); c.restore(); }
      // Hinweise
      const hint = stage === 'pos' ? 'Tippen / Leertaste: Startposition festlegen' : stage === 'ang' ? 'Tippen / Leertaste: Wurfrichtung festlegen' : stage === 'roll' ? '' : '';
      if (hint) { M.panel(CX - 230, 12, 460, 40); M.text(hint, CX, 33, 18, '#fff', 'center'); }
      M.text('Runde ' + Math.min(frame + 1, ROUNDS) + ' / ' + ROUNDS + ' · Wurf ' + (throwNo + 1), 20, 515, 16, '#e8ddc4', 'left');
      drawBoard(c, m);
      if (stage === 'end') drawEnd(c, m);
    };
    function drawBall(c) {
      const P = proj(ball.x, ball.y), R = 26 * P.s; c.save(); c.translate(P.x, P.y - R * 0.9);
      c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(0, R * 0.95, R, R * 0.35, 0, 0, 7); c.fill();
      const g = c.createRadialGradient(-R * 0.3, -R * 0.3, R * 0.1, 0, 0, R); g.addColorStop(0, '#8a8ef0'); g.addColorStop(1, '#1b1d5a'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, R, 0, 7); c.fill();
      c.fillStyle = 'rgba(0,0,0,.6)'; for (let i = 0; i < 3; i++) { const a = ball.rot + i * 0.6; c.beginPath(); c.arc(Math.cos(a) * R * 0.45, -R * 0.45 + Math.sin(a) * R * 0.15, R * 0.11, 0, 7); c.fill(); } c.restore();
    }
    function drawBoard(c, m) {
      const x = 640, y = 16, w = 305; M.panel(x, y, w, 430); M.text('PUNKTE', x + 16, y + 22, 18, '#f2b84b'); M.text(vs ? vs.name + ' (gegen dich)' : 'Du', x + 16, y + 46, 14, '#cfd6dd');
      for (let i = 0; i < ROUNDS; i++) {
        const ry = y + 70 + i * 34, s = scores[i], o = opp[i];
        c.fillStyle = i === frame ? 'rgba(242,184,75,.18)' : 'rgba(255,255,255,.05)'; M.rr(c, x + 10, ry - 14, w - 20, 30, 6); c.fill();
        M.text(String(i + 1), x + 22, ry, 16, '#aab', 'left');
        if (s) { M.text((s.n1 === 9 ? 'X' : s.n1) + ' · ' + (s.n1 === 9 ? '–' : s.n2), x + 55, ry, 16, '#fff', 'left'); M.text('+' + s.s, x + 150, ry, 18, '#7fd16b', 'left'); }
        if (o) { M.text(o.s + '', x + w - 24, ry, 16, '#e8b64a', 'right'); }
      }
      M.text('Summe', x + 16, y + 292, 18, '#fff', 'left'); M.text(String(total), x + 150, y + 292, 26, '#7fd16b', 'left');
      if (vs) M.text(opp.reduce((a, o) => a + o.s, 0) + '', x + w - 24, y + 292, 22, '#e8b64a', 'right');
      M.text('Alle Neune = +5 · Abräumen = +3', x + 16, y + 340, 13, '#aab', 'left');
      const sh = n => (n > 0 ? '●'.repeat(n) : '–'); M.text('Stehend: ' + sh(9 - downN(pins)), x + 16, y + 380, 15, '#fff', 'left');
    }
    function drawEnd(c, m) {
      M.panel(250, 130, 460, 300, 'rgba(10,12,18,.92)'); const f = G.final;
      M.text(f.res === 'win' ? 'Du gewinnst!' : f.res === 'lose' ? (vs.name + ' gewinnt') : f.res === 'draw' ? 'Unentschieden' : 'Geschafft!', 480, 175, 34, '#f2b84b', 'center', { weight: '800' });
      M.text('Deine Punkte: ' + f.my, 480, 240, 26, '#fff', 'center');
      if (vs) M.text(vs.name + ': ' + f.th, 480, 280, 22, '#e8b64a', 'center');
      const rate = f.my >= 70 ? 'Starke Runde – der Wirt klatscht.' : f.my >= 45 ? 'Ordentlich gekegelt.' : 'Übung macht den Meister.';
      M.text(rate, 480, 340, 18, '#cfd6dd', 'center');
    }
    return G;
  };
  // Start nach Aufbau
  const orig = M.games.bowl; M.games.bowl = function (o) { const g = orig(o); const i = g.init; g.init = (m) => { i(m); g.start(); }; return g; };
})();
