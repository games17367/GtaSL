/* Darts: 301 gegen einen Stammgast. Zielen (Maus/Finger halten & loslassen, oder Pfeiltasten + Leertaste),
   Zittern wird beim Halten ruhiger (Atem anhalten). Echte Dartscheibe mit Single/Double/Triple/Bull. */
(function () {
  'use strict';
  const SIL = window.SIL, M = SIL.mini, U = SIL.util;
  const BX = 330, BY = 270, BR = 215, ORDER = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
  const rnd = (a, b) => a + Math.random() * (b - a);
  const gauss = () => (Math.random() + Math.random() + Math.random() + Math.random() - 2) * 1.2;
  // Treffer berechnen: Rückgabe {pts,label,mult,num}
  function hit(x, y) {
    const dx = x - BX, dy = y - BY, r = Math.hypot(dx, dy) / BR; if (r > 1.0) return { pts: 0, label: 'Daneben', mult: 0 };
    if (r < 0.032) return { pts: 50, label: 'Bullseye', mult: 2, num: 25 };
    if (r < 0.075) return { pts: 25, label: 'Bull', mult: 1, num: 25 };
    let a = Math.atan2(dx, -dy) * 180 / Math.PI; if (a < 0) a += 360; const n = ORDER[Math.floor(((a + 9) % 360) / 18)];
    if (r > 0.953) return { pts: n * 2, label: 'Double ' + n, mult: 2, num: n };
    if (r > 0.582 && r < 0.629) return { pts: n * 3, label: 'Triple ' + n, mult: 3, num: n };
    return { pts: n, label: String(n), mult: 1, num: n };
  }
  const posOf = (num, mult) => { // Mittelpunkt eines Zielfeldes
    if (num === 25) return { x: BX, y: BY };
    const i = ORDER.indexOf(num), a = i * 18 * Math.PI / 180, r = (mult === 3 ? 0.605 : mult === 2 ? 0.976 : 0.8) * BR; return { x: BX + Math.sin(a) * r, y: BY - Math.cos(a) * r };
  };

  M.games.darts = function (opts) {
    const vs = opts.vs || { name: 'Gegner', skill: 0.5 }, START = 301;
    const G = { title: 'Darts', music: 'explore' };
    let st, phase, rem, turn, darts, stuck, flying, msg, msgT, hold, aim, keyAim, opp, oppT, oppQueue, over, turnStart, banner, bannerT, hist, remTurn;
    G.init = () => { rem = [START, START]; turn = 0; phase = 'p'; darts = 0; stuck = []; flying = null; hold = 0; aim = { x: BX, y: BY + 60 }; keyAim = { x: BX, y: BY + 60 }; hist = []; remTurn = 1; turnStart = START; msg = 'Du beginnst – halte gedrückt zum Zielen, loslassen wirft.'; msgT = 4; bannerT = 0; st = 0; over = null; };
    G.state = () => ({ phase, rem: rem.slice(), turn, darts, over: !!over, aim: { x: aim.x, y: aim.y } });
    const say = (t, c) => { banner = { t, c: c || '#f2b84b' }; bannerT = 1.3; };

    function land(who, x, y) {
      const h = hit(x, y); flying = { x, y, t: 0, h, who, sx: x + rnd(-30, 30), sy: 590 };
      return h;
    }
    function resolve(who, h, x, y) {
      stuck.push({ x, y, who, rot: rnd(-0.25, 0.25) }); M.sfx(h.label === 'Bullseye' || h.label === 'Bull' ? 'bull' : 'dart');
      if (h.pts === 0) say('Daneben', '#e0574c'); else if (h.label === 'Bullseye') say('BULLSEYE! 50', '#ffd24a'); else if (h.mult === 3 && h.num === 20) say('TRIPLE 20! 60', '#ffd24a'); else say(h.label + (h.mult > 1 ? ' · ' + h.pts : ''), '#fff');
      const before = rem[who]; rem[who] -= h.pts; hist.push(h.pts);
      if (rem[who] === 0) { over = who === 0 ? 'win' : 'lose'; M.sfx(over === 'win' ? 'win' : 'lose'); if (over === 'win') M.sfx('cheer'); return 'win'; }
      if (rem[who] < 0) { rem[who] = turnStart; say('Überworfen!', '#e0574c'); M.sfx('groan'); return 'bust'; }
      return 'ok';
    }
    function endTurn() { // Wechsel
      phase = 'clear'; st = 0;
    }

    G.update = (dt, m) => {
      st += dt; bannerT = Math.max(0, bannerT - dt); msgT = Math.max(0, msgT - dt);
      if (flying) {
        flying.t += dt; if (flying.t >= 0.22) { const f = flying; flying = null; const res = resolve(f.who, f.h, f.x, f.y); darts++; if (res === 'win') { phase = 'end'; st = 0; return; } if (res === 'bust' || darts >= 3) { endTurn(); } else if (f.who === 1) { oppT = 0.7; } }
        return;
      }
      if (phase === 'p') {
        // Zielen
        const k = m.key('ArrowLeft') ? -1 : m.key('ArrowRight') ? 1 : 0, kv = m.key('ArrowUp') ? -1 : m.key('ArrowDown') ? 1 : 0;
        if (k || kv) { keyAim.x = U.clamp(keyAim.x + k * 160 * dt, BX - BR, BX + BR); keyAim.y = U.clamp(keyAim.y + kv * 160 * dt, BY - BR, BY + BR + 40); aim.x = keyAim.x; aim.y = keyAim.y; }
        const pointerOn = m.ptr.down && m.ptr.x < 640;
        if (pointerOn) { aim.x = m.ptr.x; aim.y = m.ptr.y - (m.ptr.y > 300 ? 0 : 0); keyAim.x = aim.x; keyAim.y = aim.y; hold += dt; }
        const keyHold = m.key('Space'); if (keyHold) hold += dt;
        // Zittern: wird ruhiger, kippt nach 2.6 s wieder
        const steady = pointerOn || keyHold ? U.clamp(1 - hold / 1.4, 0.18, 1) + Math.max(0, hold - 2.6) * 0.5 : 0.9;
        G.sway = steady * 16; const t = m.t;
        G.sx = Math.sin(t * 2.3) * G.sway + Math.sin(t * 5.1) * G.sway * 0.4; G.sy = Math.cos(t * 1.9) * G.sway + Math.cos(t * 4.3) * G.sway * 0.4;
        const released = m.ptr.released && hold > 0.05, keyThrow = !!G._spaceWas && !keyHold; G._spaceWas = keyHold;
        if (released || keyThrow) { const x = aim.x + G.sx, y = aim.y + G.sy; hold = 0; M.sfx('throw'); land(0, x, y); }
        if (!pointerOn && !keyHold && !released) hold = 0;
      } else if (phase === 'clear') {
        if (st > 1.4) { stuck = []; darts = 0; turn = 1 - turn; turnStart = rem[turn]; remTurn += turn === 0 ? 1 : 0; phase = turn === 0 ? 'p' : 'o'; st = 0; oppT = 0.8; if (phase === 'p') msg = 'Dein Wurf. Noch ' + rem[0] + '.', msgT = 3; if (remTurn > 12) { over = rem[0] <= rem[1] ? 'win' : 'lose'; phase = 'end'; st = 0; M.sfx(over === 'win' ? 'win' : 'lose'); } }
      } else if (phase === 'o') {
        oppT -= dt; if (oppT <= 0 && !flying) {
          // Ziel: T20, später gezielt auf Rest
          let tgt; const r = rem[1];
          if (r > 60) tgt = posOf(20, 3); else if (r === 50) tgt = posOf(25, 2); else if (r <= 40 && r % 2 === 0) tgt = posOf(r / 2, 2); else if (r <= 20) tgt = posOf(r, 1); else tgt = posOf(Math.min(20, r - 20 > 0 && r - 20 <= 20 ? r - 20 : 20), 1);
          const sd = 22 - vs.skill * 14; M.sfx('throw'); land(1, tgt.x + gauss() * sd, tgt.y + gauss() * sd); oppT = 99;
        }
      } else if (phase === 'end') {
        if (st > 0.6 && m.button('Fertig', 380, 470, 200, 48, { hot: '#7fd16b' })) m.end({ res: over, mine: START - rem[0], theirs: START - rem[1], minutes: 25, vs: vs.name });
      }
    };

    G.draw = (c, m) => {
      const bg = c.createLinearGradient(0, 0, 0, 540); bg.addColorStop(0, '#2a1d14'); bg.addColorStop(1, '#171009'); c.fillStyle = bg; c.fillRect(0, 0, 960, 540);
      // Holzvertäfelung
      c.fillStyle = 'rgba(255,255,255,.03)'; for (let i = 0; i < 16; i++) c.fillRect(i * 60, 0, 2, 540);
      drawBoard(c);
      for (const d of stuck) drawDart(c, d.x, d.y, d.rot, d.who === 0 ? '#e0574c' : '#4fa3e0', 1);
      if (flying) { const k = U.clamp(flying.t / 0.22, 0, 1), e = k * k, x = U.lerp(flying.sx, flying.x, e), y = U.lerp(flying.sy, flying.y, e); drawDart(c, x, y, (x - flying.x) * 0.002, flying.who === 0 ? '#e0574c' : '#4fa3e0', 1 + (1 - e) * 0.8); }
      if (phase === 'p' && !flying) {
        const x = aim.x + (G.sx || 0), y = aim.y + (G.sy || 0); c.save(); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 14, 0, 7); c.moveTo(x - 22, y); c.lineTo(x - 6, y); c.moveTo(x + 6, y); c.lineTo(x + 22, y); c.moveTo(x, y - 22); c.lineTo(x, y - 6); c.moveTo(x, y + 6); c.lineTo(x, y + 22); c.stroke(); c.restore();
        M.bar(30, 500, 160, 10, 1 - U.clamp((G.sway || 16) / 16, 0, 1), '#5aa6d6'); M.text('Ruhe', 30, 488, 13, '#cfd6dd', 'left');
      }
      if (bannerT > 0) { c.save(); c.globalAlpha = Math.min(1, bannerT * 2); M.text(banner.t, BX, 40, 40, banner.c, 'center', { weight: '800' }); c.restore(); }
      drawSide(c, m);
      if (msgT > 0 && phase === 'p') { M.panel(200, 498, 440, 32); M.text(msg, 420, 514, 14, '#fff', 'center'); }
      if (phase === 'end') { M.panel(250, 160, 460, 250, 'rgba(10,12,18,.93)'); M.text(over === 'win' ? 'Du gewinnst!' : vs.name + ' gewinnt', 480, 205, 34, '#f2b84b', 'center', { weight: '800' }); M.text('Du: ' + rem[0] + ' Rest · ' + vs.name + ': ' + rem[1] + ' Rest', 480, 270, 20, '#fff', 'center'); M.text(over === 'win' ? 'Sauber gespielt!' : 'Revanche gefällig?', 480, 320, 18, '#cfd6dd', 'center'); }
    };
    function drawBoard(c) {
      c.save(); c.translate(BX, BY);
      c.fillStyle = '#0d0d10'; c.beginPath(); c.arc(0, 0, BR + 26, 0, 7); c.fill(); c.fillStyle = '#4a3220'; c.beginPath(); c.arc(0, 0, BR + 30, 0, 7); c.globalCompositeOperation = 'destination-over'; c.fill(); c.globalCompositeOperation = 'source-over';
      c.fillStyle = '#0d0d10'; c.beginPath(); c.arc(0, 0, BR + 26, 0, 7); c.fill();
      for (let i = 0; i < 20; i++) {
        const a0 = (i * 18 - 9 - 90) * Math.PI / 180, a1 = a0 + 18 * Math.PI / 180, dark = i % 2 === 0;
        const ring = (r0, r1, col) => { c.fillStyle = col; c.beginPath(); c.arc(0, 0, r1 * BR, a0, a1); c.arc(0, 0, r0 * BR, a1, a0, true); c.closePath(); c.fill(); };
        ring(0.075, 0.582, dark ? '#16130f' : '#eadfbf'); ring(0.582, 0.629, dark ? '#c8372d' : '#2f8f4f'); ring(0.629, 0.953, dark ? '#16130f' : '#eadfbf'); ring(0.953, 1.0, dark ? '#c8372d' : '#2f8f4f');
        const a = (i * 18 - 90) * Math.PI / 180; c.fillStyle = '#e8e8e8'; c.font = '700 17px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(ORDER[i]), Math.cos(a) * (BR + 15), Math.sin(a) * (BR + 15));
      }
      c.fillStyle = '#2f8f4f'; c.beginPath(); c.arc(0, 0, 0.075 * BR, 0, 7); c.fill(); c.fillStyle = '#c8372d'; c.beginPath(); c.arc(0, 0, 0.032 * BR, 0, 7); c.fill();
      c.strokeStyle = 'rgba(200,200,200,.5)'; c.lineWidth = 1; for (let i = 0; i < 20; i++) { const a = (i * 18 - 9 - 90) * Math.PI / 180; c.beginPath(); c.moveTo(Math.cos(a) * 0.075 * BR, Math.sin(a) * 0.075 * BR); c.lineTo(Math.cos(a) * BR, Math.sin(a) * BR); c.stroke(); }
      for (const r of [0.075, 0.582, 0.629, 0.953, 1]) { c.beginPath(); c.arc(0, 0, r * BR, 0, 7); c.stroke(); }
      c.restore();
    }
    function drawDart(c, x, y, rot, col, sc) {
      c.save(); c.translate(x, y); c.rotate(rot); c.scale(sc, sc);
      c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(5, 6, 7, 2.5, 0, 0, 7); c.fill();
      c.strokeStyle = '#cfd3d8'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(3, -14); c.stroke();
      c.fillStyle = '#7b7f86'; c.fillRect(1.6, -30, 4, 18); c.fillStyle = col; c.beginPath(); c.moveTo(3.6, -44); c.lineTo(11, -34); c.lineTo(3.6, -28); c.lineTo(-4, -34); c.closePath(); c.fill(); c.restore();
    }
    function drawSide(c, m) {
      const x = 650, w = 295; M.panel(x, 20, w, 300);
      M.text('301', x + 16, 46, 22, '#f2b84b', 'left', { weight: '800' }); M.text('Runde ' + Math.min(remTurn, 12) + '/12', x + w - 16, 46, 14, '#aab', 'right');
      const row = (i, name, y) => { c.fillStyle = turn === i && phase !== 'end' ? 'rgba(242,184,75,.2)' : 'rgba(255,255,255,.05)'; M.rr(c, x + 10, y, w - 20, 84, 8); c.fill(); M.text(name, x + 22, y + 18, 15, '#cfd6dd', 'left'); M.text(String(rem[i]), x + w - 24, y + 52, 44, i ? '#4fa3e0' : '#e0574c', 'right', { weight: '800' }); };
      row(0, 'Du', 64); row(1, vs.name, 158);
      const rest = rem[0]; M.text(rest <= 60 && rest > 0 ? 'Tipp: ' + (rest <= 40 && rest % 2 === 0 ? 'Double ' + rest / 2 : rest <= 20 ? 'Feld ' + rest : 'bring dich auf ≤ 40') : 'Genau auf 0 werfen!', x + 16, 262, 14, '#e8ddc4', 'left');
      M.text('Darts diese Runde: ' + darts + ' / 3', x + 16, 292, 14, '#fff', 'left');
      M.panel(x, 336, w, 118); M.text('Halten = Zielen · Loslassen = Wurf', x + 16, 360, 14, '#fff', 'left'); M.text('Tastatur: Pfeile + Leertaste', x + 16, 384, 14, '#cfd6dd', 'left'); M.text('Je länger du hältst, desto ruhiger –', x + 16, 414, 13, '#aab', 'left'); M.text('aber nicht zu lange!', x + 16, 434, 13, '#aab', 'left');
    }
    return G;
  };
})();
