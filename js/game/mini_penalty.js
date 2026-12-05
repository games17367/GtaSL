/* Elfmeterschießen am Sportplatz: abwechselnd schießen (zielen + Kraft) und halten (Ecke wählen), je 5 Versuche.
   M.games.penalty({vs:{name,skill}}) → Ergebnis {res:'win'|'lose'|'draw', mine, theirs, saves, goals, vs, minutes} */
(function () {
  'use strict';
  const SIL = window.SIL, U = SIL.util, M = SIL.mini, TAU = Math.PI * 2;
  const GX0 = 290, GX1 = 670, GY0 = 130, GY1 = 320, ROUNDS = 5, BX = 480, BY = 470;
  const zoneOf = (x, y) => (x < GX0 + (GX1 - GX0) / 3 ? 0 : x < GX0 + 2 * (GX1 - GX0) / 3 ? 1 : 2) + (y < (GY0 + GY1) / 2 ? 0 : 3); // 0..5 (oben 0-2, unten 3-5)
  const zc = z => ({ x: GX0 + ((z % 3) + 0.5) * (GX1 - GX0) / 3, y: z < 3 ? GY0 + (GY1 - GY0) * 0.25 : GY0 + (GY1 - GY0) * 0.75 });

  M.games.penalty = function (opts) {
    const vs = opts.vs || { name: 'Toni', skill: 0.45 };
    const st = { stage: 'intro', t: 0, round: 0, turn: 'shoot', mine: 0, theirs: 0, shots: [], aim: { x: 480, y: 220 }, charge: 0, charging: false, power: 0, ball: null, keeper: { x: 480, dz: -1, t: 0 }, msg: '', msgT: 0, saves: 0, goals: 0, net: 0, sel: -1, timer: 0, hist: [], resT: 0, shake: 0 };
    const g = { title: 'Elfmeterschießen', music: null, state: st };
    function nextTurn() {
      st.stage = 'ready'; st.timer = 0; st.ball = null; st.keeper = { x: 480, dz: -1, t: 0 }; st.sel = -1; st.charge = 0; st.charging = false; st.msg = ''; st.net = 0;
      if (st.turn === 'shoot') st.aim = { x: 480, y: 225 };
    }
    function finish() {
      const res = st.mine > st.theirs ? 'win' : st.mine < st.theirs ? 'lose' : 'draw'; st.stage = 'end'; st.res = { res, mine: st.mine, theirs: st.theirs, saves: st.saves, goals: st.goals, vs: vs.name, minutes: 35 }; M.sfx(res === 'win' ? 'win' : res === 'lose' ? 'lose' : 'draw');
    }
    function conclude(goal, text) {
      if (st.turn === 'shoot') { if (goal) { st.mine++; st.goals++; } } else if (goal) st.theirs++; else st.saves++;
      st.hist.push({ turn: st.turn, goal }); st.msg = text; st.msgT = 1.8; st.stage = 'result'; st.resT = 1.9;
      if (goal) { st.net = 1; M.sfx('net'); setTimeout(() => M.sfx('cheer'), 120); } else { M.sfx(st.turn === 'shoot' ? 'groan' : 'save'); }
    }
    g.api = { st };
    g.quit = MM => MM.end({ aborted: true });
    g.update = function (dt, MM) {
      st.t += dt; st.msgT = Math.max(0, st.msgT - dt); st.net = Math.max(0, st.net - dt * 1.3); st.shake = Math.max(0, st.shake - dt * 4);
      if (st.stage === 'intro') { st.timer += dt; if (st.timer > 1.6 || MM.ptr.clicked) { M.sfx('whistle'); nextTurn(); } return; }
      if (st.stage === 'ready') {
        st.timer += dt;
        if (st.turn === 'shoot') {
          // Zielen: Zeiger oder Pfeiltasten
          if (MM.ptr.x > 0) { st.aim.x = U.clamp(MM.ptr.x, GX0 - 70, GX1 + 70); st.aim.y = U.clamp(MM.ptr.y, GY0 - 50, GY1 + 20); }
          if (MM.key('ArrowLeft') || MM.key('KeyA')) st.aim.x -= 260 * dt; if (MM.key('ArrowRight') || MM.key('KeyD')) st.aim.x += 260 * dt; if (MM.key('ArrowUp') || MM.key('KeyW')) st.aim.y -= 200 * dt; if (MM.key('ArrowDown') || MM.key('KeyS')) st.aim.y += 200 * dt;
          st.aim.x = U.clamp(st.aim.x, GX0 - 70, GX1 + 70); st.aim.y = U.clamp(st.aim.y, GY0 - 50, GY1 + 20);
          const down = MM.ptr.down || MM.key('Space');
          if (down && st.timer > 0.4) { st.charging = true; st.charge = Math.min(1.25, st.charge + dt * 0.95); }
          if (st.charging && !down) g.shoot();
        } else if (st.timer > 1.0 + st.round * 0.0) g.aiKick();
        return;
      }
      if (st.stage === 'flight') {
        const b = st.ball; b.k += dt / b.dur; st.keeper.t += dt;
        if (st.turn === 'defend' && st.sel < 0) { // Torwart wählen: Klick auf Zone oder Tasten 1–6/QWEASD
          if (MM.ptr.clicked && MM.ptr.x > GX0 - 40 && MM.ptr.x < GX1 + 40 && MM.ptr.y > GY0 - 30 && MM.ptr.y < GY1 + 30) { st.sel = zoneOf(MM.ptr.x, MM.ptr.y); st.keeper.dz = st.sel; st.keeper.t = 0; M.sfx('step'); }
          for (let i = 0; i < 6; i++) if (MM.hit('Digit' + (i + 1))) { st.sel = i; st.keeper.dz = i; st.keeper.t = 0; }
        }
        if (b.k >= 1) {
          const goalZone = b.target.zone, inGoal = b.target.x >= GX0 && b.target.x <= GX1 && b.target.y >= GY0 && b.target.y <= GY1;
          if (st.turn === 'shoot') {
            const kz = st.keeper.dz; const guess = kz === goalZone, reach = kz >= 0 && (kz % 3 === 1 || goalZone % 3 === 1) && Math.floor(kz / 3) === Math.floor(goalZone / 3) && Math.random() < 0.28; const power = b.power;
            if (!inGoal) { st.shake = 0.3; conclude(false, b.target.y < GY0 ? 'Drüber! Latte-Gefühl, aber leider nein.' : 'Daneben! Knapp vorbei.'); }
            else if ((guess && Math.random() < 0.82 - power * 0.35) || reach) { conclude(false, 'Gehalten! Der Torwart ahnt die Ecke.'); }
            else conclude(true, power > 1.05 ? 'TOOOR! Mit voller Wucht!' : 'TOR! Sicher verwandelt.');
          } else {
            const kz = st.sel; const saved = kz === goalZone || (kz >= 0 && Math.floor(kz / 3) === Math.floor(goalZone / 3) && Math.abs(kz % 3 - goalZone % 3) === 1 && Math.random() < 0.3);
            if (!inGoal) conclude(false, vs.name + ' schießt vorbei!'); else if (saved) conclude(false, 'Gehalten! Prima Reflex!'); else conclude(true, vs.name + ' trifft. ' + (kz < 0 ? 'Du warst zu spät.' : 'Falsche Ecke.'));
          }
        }
        return;
      }
      if (st.stage === 'result') {
        st.resT -= dt; if (st.resT <= 0 || MM.ptr.clicked) {
          if (st.turn === 'shoot') { st.turn = 'defend'; nextTurn(); } else { st.round++; st.turn = 'shoot'; const left = ROUNDS - st.round; const lead = st.mine - st.theirs; if (st.round >= ROUNDS || lead > left || -lead > left) finish(); else nextTurn(); }
        }
        return;
      }
    };
    g.shoot = function () {
      const power = st.charge; st.charging = false; M.sfx('kick');
      // Streuung: zu viel oder zu wenig Kraft erhöht die Ungenauigkeit
      const err = 12 + Math.abs(power - 0.8) * 70, tx = st.aim.x + (Math.random() - 0.5) * err * 2, ty = st.aim.y + (Math.random() - 0.5) * err * 1.6 - Math.max(0, power - 1.05) * 90;
      const z = zoneOf(tx, ty); st.ball = { k: 0, dur: 0.75 - Math.min(1, power) * 0.28, sx: BX, sy: BY, target: { x: tx, y: ty, zone: z }, power, arc: 50 + power * 40 };
      // Torwart-KI: wählt Ecke, mit etwas Wahrscheinlichkeit richtig (Schuss-Absicht ist verborgen)
      const pick = Math.random() < 0.18 + vs.skill * 0.38 ? z : Math.floor(Math.random() * 6); st.keeper.dz = pick; st.keeper.t = 0; st.stage = 'flight';
    };
    g.aiKick = function () {
      M.sfx('kick'); const corners = [0, 2, 3, 5, 1, 4], z = Math.random() < 0.7 ? corners[Math.floor(Math.random() * 4)] : corners[4 + Math.floor(Math.random() * 2)], p = zc(z); const off = Math.random() < 0.12 + (1 - vs.skill) * 0.08;
      const tx = p.x + (Math.random() - 0.5) * 40 + (off ? (Math.random() < 0.5 ? -110 : 110) : 0), ty = p.y + (Math.random() - 0.5) * 30 - (off && Math.random() < 0.4 ? 90 : 0);
      st.ball = { k: 0, dur: 0.82, sx: BX, sy: BY, target: { x: tx, y: ty, zone: zoneOf(tx, ty) }, power: 0.8, arc: 60 }; st.sel = -1; st.keeper.dz = -1; st.stage = 'flight';
    };

    /* ---------- Zeichnen ---------- */
    function keeper(c, k, dz, t, mine) {
      const dive = dz >= 0 ? U.clamp(t / 0.28, 0, 1) : 0, tgt = dz >= 0 ? zc(dz) : { x: 480, y: 280 }, x = 480 + (tgt.x - 480) * dive, y = 318 - (dz >= 0 && dz < 3 ? 40 * dive : 0), rot = dz >= 0 ? (tgt.x - 480) / 190 * 1.25 * dive : 0;
      c.save(); c.translate(x, y); c.rotate(rot); SIL.filmArt.person(c, 0, 0, 1.55, { top: mine ? '#2a6fb0' : '#e8a020', pants: '#222', hair: '#3a2a1a', skin: '#e2ad84' }, dz >= 0 ? 'cheer' : (Math.sin(t * 5) > 0 ? 'idle' : 'wave'), t, false); c.restore();
    }
    g.draw = function (c, MM) {
      c.save(); if (st.shake > 0) c.translate((Math.random() - 0.5) * 8 * st.shake, (Math.random() - 0.5) * 6 * st.shake);
      c.save(); c.scale(1.2, 1.2); SIL.filmArt.sky(c, 0.1, st.t, false); c.translate(0, -20); SIL.filmArt.mount(c, 250, 120, 2, '#8aa0bb', 0, 0); c.restore(); c.fillStyle = '#6ab7ee'; c.fillRect(0, 0, 960, 8);
      // Rasen
      const gr = c.createLinearGradient(0, 250, 0, 540); gr.addColorStop(0, '#4f8f3e'); gr.addColorStop(1, '#5fae4e'); c.fillStyle = gr; c.fillRect(0, 280, 960, 260); for (let i = 0; i < 14; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,255,.04)' : 'rgba(0,0,0,.04)'; c.fillRect(i * 70, 280, 70, 260); }
      c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 340); c.lineTo(960, 340); c.stroke(); c.beginPath(); c.arc(480, 470, 8, 0, TAU); c.stroke();
      // Zuschauer
      for (let i = 0; i < 18; i++) { c.fillStyle = ['#c0392b', '#2980b9', '#e8c050', '#27ae60', '#8e44ad'][i % 5]; c.beginPath(); c.arc(30 + i * 54 + (i % 3) * 5, 262 + Math.sin(st.t * 3 + i) * 2 - (st.net > 0 ? Math.abs(Math.sin(st.t * 12 + i)) * 8 : 0), 11, 0, TAU); c.fill(); c.fillRect(19 + i * 54 + (i % 3) * 5, 268, 22, 14); }
      // Tor
      c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(GX0, GY0, GX1 - GX0, GY1 - GY0); c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 1; for (let x = GX0; x <= GX1; x += 16) { c.beginPath(); c.moveTo(x + Math.sin(st.t * 12 + x) * st.net * 3, GY0); c.lineTo(x, GY1); c.stroke(); } for (let y = GY0; y <= GY1; y += 14) { c.beginPath(); c.moveTo(GX0, y); c.lineTo(GX1, y + Math.sin(st.t * 10 + y) * st.net * 3); c.stroke(); }
      keeper(c, st.keeper, st.turn === 'shoot' ? st.keeper.dz : st.sel, st.turn === 'shoot' ? st.keeper.t : st.keeper.t, st.turn === 'defend');
      c.strokeStyle = '#fff'; c.lineWidth = 9; c.lineJoin = 'round'; c.beginPath(); c.moveTo(GX0, GY1); c.lineTo(GX0, GY0); c.lineTo(GX1, GY0); c.lineTo(GX1, GY1); c.stroke();
      // Ball
      let bx = BX, by = BY, br = 15; if (st.ball) { const b = st.ball, k = Math.min(1, b.k), e = 1 - Math.pow(1 - k, 1.6); bx = b.sx + (b.target.x - b.sx) * e; by = b.sy + (b.target.y - b.sy) * e - Math.sin(k * Math.PI) * b.arc * 0.25; br = 15 - 8 * e; c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(b.sx + (b.target.x - b.sx) * e, b.sy + (330 - b.sy) * e + 4, br, br * 0.35, 0, 0, TAU); c.fill(); }
      if (st.turn === 'defend' && st.stage !== 'flight' && st.stage !== 'result') { /* Ball ruht, Schütze steht */ }
      c.fillStyle = '#fff'; c.beginPath(); c.arc(bx, by, br, 0, TAU); c.fill(); c.strokeStyle = '#222'; c.lineWidth = 2; c.stroke(); c.fillStyle = '#222'; c.beginPath(); c.arc(bx + br * 0.2, by - br * 0.1, br * 0.35, 0, TAU); c.fill();
      // Schütze (bei Abwehr)
      if (st.turn === 'defend') SIL.filmArt.person(c, 420, 520, 1.5, { top: '#e8a020', pants: '#fff', hair: '#7a5a3a' }, st.stage === 'flight' || st.stage === 'result' ? 'run' : 'idle', st.t * 0.3, false);
      // Zielhilfe / Kraft
      if (st.stage === 'ready' && st.turn === 'shoot') {
        const a = st.aim; c.strokeStyle = 'rgba(255,240,120,.95)'; c.lineWidth = 3; c.beginPath(); c.arc(a.x, a.y, 20, 0, TAU); c.moveTo(a.x - 28, a.y); c.lineTo(a.x + 28, a.y); c.moveTo(a.x, a.y - 28); c.lineTo(a.x, a.y + 28); c.stroke();
        M.bar(380, 500, 200, 14, st.charge / 1.25, st.charge > 1.05 ? '#e0553f' : st.charge > 0.6 ? '#7fd16b' : '#f2b84b'); M.text(st.charging ? 'Loslassen zum Schuss!' : 'Zielen · Halten = Kraft · Loslassen = Schuss', 480, 484, 15, '#fff', 'center');
      }
      if (st.turn === 'defend' && (st.stage === 'ready' || st.stage === 'flight') && st.sel < 0) M.text('Du bist im Tor: Tippe auf die Ecke, in die du springst!', 480, 100, 18, '#fff', 'center');
      // Anzeige
      M.panel(14, 12, 270, 72); M.text('Du ' + st.mine + ' : ' + st.theirs + ' ' + vs.name, 28, 34, 22, '#ffd23f'); M.text('Runde ' + Math.min(st.round + 1, ROUNDS) + '/' + ROUNDS + ' · ' + (st.turn === 'shoot' ? 'Du schießt' : 'Du hältst'), 28, 62, 15, '#cfd8e0');
      for (let i = 0; i < ROUNDS; i++) { const y = 100; for (const side of [0, 1]) { const h = st.hist.filter(x => x.turn === (side ? 'defend' : 'shoot'))[i]; c.fillStyle = h ? (side ? (h.goal ? '#e0553f' : '#7fd16b') : (h.goal ? '#7fd16b' : '#e0553f')) : 'rgba(255,255,255,.2)'; c.beginPath(); c.arc(30 + i * 28, y + side * 24, 9, 0, TAU); c.fill(); } }
      if (st.msgT > 0) { c.globalAlpha = Math.min(1, st.msgT); M.text(st.msg, 480, 62, 30, '#fff27a', 'center'); c.globalAlpha = 1; }
      if (st.stage === 'intro') { M.panel(280, 200, 400, 120, 'rgba(8,10,18,.85)'); M.text('Elfmeterschießen gegen ' + vs.name, 480, 240, 24, '#fff', 'center'); M.text('Fünf Schüsse – abwechselnd Schütze und Torwart', 480, 280, 15, '#cfd8e0', 'center'); }
      if (st.stage === 'end') { const r = st.res; M.panel(300, 130, 360, 340, 'rgba(8,10,18,.92)'); M.text(r.res === 'win' ? 'Sieg!' : r.res === 'lose' ? 'Niederlage' : 'Unentschieden', 480, 176, 32, r.res === 'win' ? '#7fd16b' : '#fff', 'center'); M.text(r.mine + ' : ' + r.theirs, 480, 232, 44, '#ffd23f', 'center'); M.text('Tore ' + r.goals + ' · Paraden ' + r.saves, 480, 290, 18, '#cfd8e0', 'center'); if (M.button('Fertig', 380, 410, 200, 46)) MM.end(r); }
      c.restore();
    };
    return g;
  };
})();
