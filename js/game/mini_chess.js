/* Schach: voll spielbar gegen KI (Engine: chess_engine.js). Klick/Tippen oder Ziehen, Umwandlungsauswahl,
   Schach-/Matt-/Patt-/Remis-Erkennung, Zugliste (deutsche Notation), Tipp, Zug zurück, Aufgeben, Remisangebot. */
(function () {
  'use strict';
  const SIL = window.SIL, M = SIL.mini, U = SIL.util, C = SIL.chess;
  const SQ = 60, BX = 40, BY = 30, LIGHT = '#e8d3a8', DARK = '#a8794a';
  const NAMES = { 1: 'Bauer', 2: 'Springer', 3: 'Läufer', 4: 'Turm', 5: 'Dame', 6: 'König' };
  const LEVELS = [{ n: 'Gemütlich', l: 1, sub: 'Wie am Stammtisch' }, { n: 'Solide', l: 2, sub: 'Wacher Gegner' }, { n: 'Knifflig', l: 3, sub: 'Spielt vorausschauend' }];

  function piece(c, t, x, y, white, s) {
    const u = s / 45; c.save(); c.translate(x, y); c.scale(u, u);
    c.fillStyle = white ? '#f7f1e0' : '#2b2724'; c.strokeStyle = white ? '#3a2e22' : '#e8e0d0'; c.lineWidth = 1.8; c.lineJoin = 'round';
    const base = () => { c.beginPath(); M.rr(c, -15, 14, 30, 7, 3); c.fill(); c.stroke(); };
    const poly = pts => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fill(); c.stroke(); };
    c.save(); c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.ellipse(0, 20, 16, 4, 0, 0, 7); c.fill(); c.restore();
    c.fillStyle = white ? '#f7f1e0' : '#2b2724';
    if (t === 1) { base(); c.beginPath(); c.moveTo(-9, 15); c.quadraticCurveTo(-8, 2, -4, -3); c.lineTo(4, -3); c.quadraticCurveTo(8, 2, 9, 15); c.closePath(); c.fill(); c.stroke(); c.beginPath(); c.arc(0, -10, 7, 0, 7); c.fill(); c.stroke(); }
    else if (t === 4) { base(); poly([[-11, 15], [-9, -9], [9, -9], [11, 15]]); poly([[-12, -21], [-12, -9], [12, -9], [12, -21], [7, -21], [7, -16], [3, -16], [3, -21], [-3, -21], [-3, -16], [-7, -16], [-7, -21]]); }
    else if (t === 2) { base(); c.beginPath(); c.moveTo(-12, 15); c.lineTo(-9, 1); c.quadraticCurveTo(-13, -8, -4, -15); c.lineTo(-6, -22); c.lineTo(0, -19); c.quadraticCurveTo(14, -17, 13, 3); c.lineTo(12, 15); c.closePath(); c.fill(); c.stroke(); c.fillStyle = white ? '#3a2e22' : '#e8e0d0'; c.beginPath(); c.arc(1, -12, 1.8, 0, 7); c.fill(); }
    else if (t === 3) { base(); c.beginPath(); c.ellipse(0, -3, 9, 15, 0, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.arc(0, -20, 3.6, 0, 7); c.fill(); c.stroke(); c.strokeStyle = white ? '#3a2e22' : '#e8e0d0'; c.beginPath(); c.moveTo(-4, -9); c.lineTo(4, -15); c.stroke(); }
    else if (t === 5) { base(); poly([[-12, 15], [-8, -8], [8, -8], [12, 15]]); poly([[-13, -9], [-14, -21], [-7, -13], [-4, -23], [0, -13], [4, -23], [7, -13], [14, -21], [13, -9]]); }
    else { base(); poly([[-12, 15], [-8, -5], [8, -5], [12, 15]]); c.beginPath(); M.rr(c, -9, -14, 18, 10, 3); c.fill(); c.stroke(); c.fillRect(-2.5, -27, 5, 14); c.strokeRect(-2.5, -27, 5, 14); c.fillRect(-7, -23, 14, 5); c.strokeRect(-7, -23, 14, 5); c.fillRect(-2.2, -26.5, 4.4, 14); }
    c.restore();
  }
  M.drawPiece = piece;

  M.games.chess = function (opts) {
    const G = { title: 'Schach', music: 'explore' }, vs = opts.vs || { name: 'Gegner', level: 2 };
    let pos, me, view, sel, targets, last, anim, phase, st, think, moves, status, promo, drag, msg, msgT, hintMv, level, color, caps, over, flip, resultText, thinkT, offerT;
    G.init = () => { phase = 'menu'; level = vs.level || 2; color = 'w'; st = 0; msg = ''; msgT = 0; };
    G.state = () => ({ phase, side: pos && pos.side, fen: pos && pos.fen(), over: !!over, result: over && over.text, moves: moves && moves.length, me });
    G.api = { get pos() { return pos; }, begin: (lv, col) => begin(lv, col), humanMove: (f, t, p) => humanMove(f, t, p), aiNow: () => aiMove() };
    function begin(lv, col) {
      level = lv; color = col; me = col === 'w' ? 1 : col === 'b' ? -1 : (Math.random() < 0.5 ? 1 : -1); flip = me === -1;
      pos = new C.Pos().load(); sel = -1; targets = []; last = null; anim = null; moves = []; caps = { w: [], b: [] }; over = null; promo = null; hintMv = null; drag = null; phase = me === 1 ? 'me' : 'ai'; thinkT = 0.6; status = pos.status();
      msg = me === 1 ? 'Du spielst Weiß und beginnst.' : 'Du spielst Schwarz – ' + vs.name + ' beginnt.'; msgT = 4; M.sfx('wood');
    }
    const sqAt = (x, y) => { const f = Math.floor((x - BX) / SQ), r = Math.floor((y - BY) / SQ); if (f < 0 || f > 7 || r < 0 || r > 7) return -1; return flip ? (r * 8 + (7 - f)) : ((7 - r) * 8 + f); };
    const scr = s => { const f = s & 7, r = s >> 3; return flip ? { x: BX + (7 - f) * SQ, y: BY + r * SQ } : { x: BX + f * SQ, y: BY + (7 - r) * SQ }; };

    function select(s) { sel = s; targets = s < 0 ? [] : pos.legal().filter(m => C.mFrom(m) === s).map(m => C.mTo(m)); if (s >= 0) M.sfx('click'); }
    function doMove(m) {
      const f = C.mFrom(m), t = C.mTo(m), mover = pos.b[f], cap = pos.b[t] || (C.mFlag(m) === 2 ? -mover : 0), san = pos.san(m), side = pos.side;
      pos.play(m); anim = { f, t, t0: 0, p: mover, cap: cap ? { s: C.mFlag(m) === 2 ? t - side * 8 : t, v: cap } : null };
      if (cap) { (side === 1 ? caps.w : caps.b).push(Math.abs(cap)); M.sfx('capture'); } else M.sfx('wood');
      moves.push(san); last = { f, t }; hintMv = null; status = pos.status(); sel = -1; targets = [];
      if (status.over) { finish(status); } else if (status.check) { M.sfx('check'); msg = 'Schach!'; msgT = 2; }
      phase = status.over ? 'end' : (pos.side === me ? 'me' : 'ai'); thinkT = 0.55 + Math.random() * 0.4; st = 0;
    }
    function finish(s) {
      let text, res;
      if (s.result === 'mate') { res = s.winner === me ? 'win' : 'lose'; text = res === 'win' ? 'Schachmatt – du gewinnst!' : 'Schachmatt – ' + vs.name + ' gewinnt.'; }
      else { res = 'draw'; text = { stalemate: 'Patt – Remis.', material: 'Remis – zu wenig Material.', fifty: 'Remis – 50-Züge-Regel.', repetition: 'Remis – dreifache Stellungswiederholung.' }[s.result] || 'Remis.'; }
      over = { res, text }; M.sfx(res === 'win' ? 'win' : res === 'lose' ? 'lose' : 'draw'); phase = 'end';
    }
    function humanMove(from, to, pr) {
      const cands = pos.legal().filter(m => C.mFrom(m) === from && C.mTo(m) === to); if (!cands.length) return false;
      if (cands[0] && C.mPromo(cands[0]) && !pr) { promo = { from, to }; phase = 'promo'; return true; }
      const m = cands.find(x => C.mPromo(x) === (pr || 0)); if (!m) return false; doMove(m); return true;
    }
    function aiMove() { const m = C.choose(pos, level); if (m) doMove(m); }
    function resign() { over = { res: 'lose', text: 'Du gibst auf.' }; M.sfx('lose'); phase = 'end'; }

    G.quit = m => { if (phase === 'menu' || phase === 'end') m.end({ res: over ? over.res : 'none', aborted: !over, moves: moves ? moves.length : 0, minutes: 10 }); else { phase = 'confirm'; } };

    G.update = (dt, m) => {
      st += dt; msgT = Math.max(0, msgT - dt); if (anim) { anim.t0 += dt; if (anim.t0 > 0.22) anim = null; }
      if (phase === 'menu') return;
      if (phase === 'ai') { if (anim) return; thinkT -= dt; if (thinkT <= 0) { phase = 'ai2'; } return; }
      if (phase === 'ai2') { aiMove(); return; }
      if (phase === 'me' && !anim) {
        const s = sqAt(m.ptr.x, m.ptr.y);
        if (m.ptr.clicked && s >= 0) {
          if (sel >= 0 && targets.includes(s)) humanMove(sel, s);
          else if (pos.b[s] * me > 0) { select(s); drag = { s, x: m.ptr.x, y: m.ptr.y }; }
          else select(-1);
        }
        if (drag && m.ptr.down) { drag.x = m.ptr.x; drag.y = m.ptr.y; }
        if (drag && m.ptr.released) { const t = sqAt(m.ptr.x, m.ptr.y); if (t >= 0 && t !== drag.s && sel === drag.s && targets.includes(t)) humanMove(sel, t); drag = null; }
      }
      if (phase === 'promo' && m.ptr.clicked) {
        const opts2 = [C.Q, C.R, C.B, C.N]; for (let i = 0; i < 4; i++) { if (m.inRect(150 + i * 70, 215, 64, 90)) { const pr = promo; promo = null; phase = 'me'; humanMove(pr.from, pr.to, opts2[i]); break; } }
      }
    };

    G.draw = (c, m) => {
      const bg = c.createLinearGradient(0, 0, 960, 540); bg.addColorStop(0, '#2b1f16'); bg.addColorStop(1, '#14100c'); c.fillStyle = bg; c.fillRect(0, 0, 960, 540);
      if (phase === 'menu') return drawMenu(c, m);
      // Brett
      c.fillStyle = '#3b2a1c'; M.rr(c, BX - 14, BY - 14, SQ * 8 + 28, SQ * 8 + 28, 10); c.fill();
      for (let s = 0; s < 64; s++) {
        const p = scr(s), f = s & 7, r = s >> 3, light = (f + r) % 2 === 1; c.fillStyle = light ? LIGHT : DARK; c.fillRect(p.x, p.y, SQ, SQ);
        if (last && (s === last.f || s === last.t)) { c.fillStyle = 'rgba(255,220,80,.38)'; c.fillRect(p.x, p.y, SQ, SQ); }
        if (status && status.check && pos.b[s] === pos.side * C.K) { const g = c.createRadialGradient(p.x + 30, p.y + 30, 4, p.x + 30, p.y + 30, 34); g.addColorStop(0, 'rgba(230,40,40,.85)'); g.addColorStop(1, 'rgba(230,40,40,0)'); c.fillStyle = g; c.fillRect(p.x, p.y, SQ, SQ); }
        if (sel === s) { c.fillStyle = 'rgba(80,200,120,.45)'; c.fillRect(p.x, p.y, SQ, SQ); }
        if (hintMv && (s === C.mFrom(hintMv) || s === C.mTo(hintMv))) { c.strokeStyle = '#4fa3e0'; c.lineWidth = 4; c.strokeRect(p.x + 3, p.y + 3, SQ - 6, SQ - 6); }
        if (f === (flip ? 7 : 0)) M.text(String(r + 1), p.x + 5, p.y + 10, 11, light ? DARK : LIGHT, 'left', { shadow: false });
        if (r === (flip ? 7 : 0)) M.text('abcdefgh'[f], p.x + SQ - 5, p.y + SQ - 9, 11, light ? DARK : LIGHT, 'right', { shadow: false });
      }
      // Figuren
      for (let s = 0; s < 64; s++) {
        const v = pos.b[s]; if (!v) continue; if (drag && sel === drag.s && s === drag.s && m.ptr.down) continue; if (anim && s === anim.t) continue; const p = scr(s); piece(c, Math.abs(v), p.x + SQ / 2, p.y + SQ / 2 - 2, v > 0, 50);
      }
      if (anim) { const a = scr(anim.f), b = scr(anim.t), k = U.clamp(anim.t0 / 0.2, 0, 1), e = k * k * (3 - 2 * k); if (anim.cap && k < 1) { const cp = scr(anim.cap.s); c.save(); c.globalAlpha = 1 - k; piece(c, Math.abs(anim.cap.v), cp.x + 30, cp.y + 28, anim.cap.v > 0, 50); c.restore(); } piece(c, Math.abs(anim.p), U.lerp(a.x, b.x, e) + 30, U.lerp(a.y, b.y, e) + 28 - Math.sin(k * Math.PI) * 6, anim.p > 0, 50); }
      for (const t of targets) { const p = scr(t), cap = pos.b[t] || (pos.ep === t && Math.abs(pos.b[sel]) === 1); c.fillStyle = cap ? 'rgba(220,60,50,.55)' : 'rgba(40,40,40,.35)'; c.beginPath(); if (cap) { c.arc(p.x + 30, p.y + 30, 28, 0, 7); c.arc(p.x + 30, p.y + 30, 20, 0, 7, true); } else c.arc(p.x + 30, p.y + 30, 9, 0, 7); c.fill('evenodd'); }
      if (drag && sel === drag.s && m.ptr.down) piece(c, Math.abs(pos.b[drag.s]), drag.x, drag.y - 10, pos.b[drag.s] > 0, 62);
      drawSide(c, m);
      if (phase === 'promo') { c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(BX, BY, SQ * 8, SQ * 8); M.panel(130, 170, 320, 170); M.text('Umwandlung – wähle eine Figur', 290, 194, 16, '#fff', 'center'); [C.Q, C.R, C.B, C.N].forEach((t, i) => { const x = 150 + i * 70, hv = m.inRect(x, 215, 64, 90); c.fillStyle = hv ? 'rgba(242,184,75,.8)' : 'rgba(255,255,255,.12)'; M.rr(c, x, 215, 64, 90, 8); c.fill(); piece(c, t, x + 32, 250, me === 1, 50); M.text(NAMES[t], x + 32, 292, 12, hv ? '#111' : '#fff', 'center', { shadow: false }); }); }
      if (phase === 'confirm') { c.fillStyle = 'rgba(0,0,0,.65)'; c.fillRect(0, 0, 960, 540); M.panel(300, 190, 360, 150); M.text('Partie abbrechen?', 480, 225, 22, '#fff', 'center'); if (m.button('Aufgeben', 320, 270, 150, 48, { hot: '#e0574c' })) { resign(); } if (m.button('Weiterspielen', 490, 270, 150, 48)) { phase = pos.side === me ? 'me' : 'ai'; } }
      if (phase === 'end' && over) { c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(BX, BY, SQ * 8, SQ * 8); M.panel(110, 170, 360, 200, 'rgba(10,12,18,.94)'); M.text(over.text, 290, 215, 20, over.res === 'win' ? '#7fd16b' : over.res === 'lose' ? '#e0574c' : '#f2b84b', 'center', { weight: '800' }); M.text(moves.length + ' Halbzüge gespielt', 290, 252, 15, '#cfd6dd', 'center'); if (m.button('Fertig', 210, 290, 160, 50, { hot: '#7fd16b' })) m.end({ res: over.res, moves: moves.length, minutes: Math.min(45, Math.max(10, Math.round(moves.length * 0.9))), vs: vs.name, level }); }
    };
    function drawMenu(c, m) {
      M.panel(180, 40, 600, 460); M.text('Schach', 480, 85, 40, '#f2b84b', 'center', { weight: '800' }); M.text('gegen ' + vs.name, 480, 122, 18, '#cfd6dd', 'center');
      M.text('Spielstärke', 480, 165, 18, '#fff', 'center');
      LEVELS.forEach((lv, i) => { const x = 210 + i * 190, sel2 = level === lv.l; c.fillStyle = sel2 ? 'rgba(242,184,75,.9)' : 'rgba(255,255,255,.08)'; M.rr(c, x, 185, 180, 64, 10); c.fill(); M.text(lv.n, x + 90, 208, 18, sel2 ? '#1a1a1a' : '#fff', 'center', { shadow: false }); M.text(lv.sub, x + 90, 231, 12, sel2 ? '#333' : '#aab', 'center', { shadow: false }); if (m.ptr.clicked && m.inRect(x, 185, 180, 64)) { level = lv.l; M.sfx('click'); } });
      M.text('Deine Farbe', 480, 285, 18, '#fff', 'center');
      [['w', 'Weiß'], ['b', 'Schwarz'], ['r', 'Zufall']].forEach(([k, n], i) => { const x = 210 + i * 190, sel2 = color === k; c.fillStyle = sel2 ? 'rgba(242,184,75,.9)' : 'rgba(255,255,255,.08)'; M.rr(c, x, 305, 180, 54, 10); c.fill(); M.text(n, x + 90, 332, 18, sel2 ? '#1a1a1a' : '#fff', 'center', { shadow: false }); if (m.ptr.clicked && m.inRect(x, 305, 180, 54)) { color = k; M.sfx('click'); } });
      piece(c, C.N, 300, 440, true, 60); piece(c, C.K, 480, 440, false, 60); piece(c, C.Q, 660, 440, true, 60);
      if (m.button('Partie beginnen', 360, 385, 240, 50, { hot: '#7fd16b' })) begin(level, color);
    }
    function drawSide(c, m) {
      const x = 560, w = 380; M.panel(x, 24, w, 492);
      const meName = 'Du (' + (me === 1 ? 'Weiß' : 'Schwarz') + ')', opName = vs.name + ' (' + (me === 1 ? 'Schwarz' : 'Weiß') + ')';
      const turnMine = phase === 'me' || phase === 'promo';
      M.text(opName, x + 16, 48, 16, phase === 'ai' || phase === 'ai2' ? '#f2b84b' : '#cfd6dd', 'left'); if (phase === 'ai' || phase === 'ai2') M.text('überlegt' + '.'.repeat(1 + Math.floor(st * 3) % 3), x + w - 16, 48, 14, '#f2b84b', 'right');
      const theirCaps = me === 1 ? caps.b : caps.w; const myCaps = me === 1 ? caps.w : caps.b;
      theirCaps.slice().sort().forEach((t, i) => piece(c, t, x + 24 + i * 18, 74, me !== 1, 20));
      // Zugliste
      c.fillStyle = 'rgba(255,255,255,.05)'; M.rr(c, x + 10, 94, w - 20, 232, 8); c.fill(); M.text('Züge', x + 20, 108, 13, '#aab', 'left');
      const rows = Math.ceil(moves.length / 2), show = 9, start = Math.max(0, rows - show);
      for (let i = start; i < rows; i++) { const y = 128 + (i - start) * 22; M.text((i + 1) + '.', x + 22, y, 14, '#8a93a0', 'left', { shadow: false }); M.text(moves[i * 2] || '', x + 62, y, 15, '#fff', 'left', { shadow: false }); M.text(moves[i * 2 + 1] || '', x + 190, y, 15, '#fff', 'left', { shadow: false }); }
      myCaps.slice().sort().forEach((t, i) => piece(c, t, x + 24 + i * 18, 346, me === 1, 20));
      M.text(meName, x + 16, 372, 16, turnMine ? '#7fd16b' : '#cfd6dd', 'left');
      const info = msgT > 0 ? msg : (phase === 'me' ? (status && status.check ? 'Schach – du musst reagieren.' : 'Du bist am Zug.') : phase === 'promo' ? 'Wähle die neue Figur.' : '');
      M.text(info, x + 16, 396, 14, '#e8ddc4', 'left');
      const dis = phase !== 'me' || !!anim;
      if (m.button('Tipp', x + 12, 412, 86, 40, { size: 15, disabled: dis })) { const r = C.search(pos, { depth: 3, ms: 400 }); if (r) { hintMv = r.move; msg = 'Tipp: ' + pos.san(r.move); msgT = 3; } }
      if (m.button('Zurück', x + 106, 412, 86, 40, { size: 15, disabled: dis || moves.length < 2 })) { const n = pos.side === me ? 2 : 1; for (let i = 0; i < n && moves.length; i++) { pos.takeback(); moves.pop(); } caps = recalcCaps(); status = pos.status(); last = null; hintMv = null; sel = -1; targets = []; msg = 'Zug zurückgenommen.'; msgT = 2; }
      if (m.button('Remis?', x + 200, 412, 86, 40, { size: 15, disabled: dis || moves.length < 20 })) { const r = C.search(pos, { depth: 2, ms: 200 }); const aiScore = pos.side === me ? -r.score : r.score; if (aiScore < 60 && moves.length >= 20) { over = { res: 'draw', text: 'Remis vereinbart.' }; M.sfx('draw'); phase = 'end'; } else { msg = vs.name + ' lehnt ab: „Ich steh besser.“'; msgT = 3; } }
      if (m.button('Aufgeben', x + 294, 412, 80, 40, { size: 13, disabled: phase === 'end', color: 'rgba(90,30,30,.85)' })) phase = 'confirm';
      M.text('Tippen: Figur wählen, dann Zielfeld · oder ziehen', x + 16, 478, 12, '#8a93a0', 'left', { shadow: false });
    }
    function recalcCaps() { // Geschlagene Figuren aus der Stellung herleiten
      const cnt = { 1: 8, 2: 2, 3: 2, 4: 2, 5: 1 }, w = { ...cnt }, b = { ...cnt };
      for (let s = 0; s < 64; s++) { const v = pos.b[s]; if (v > 0 && v !== 6) w[v]--; else if (v < 0 && v !== -6) b[-v]--; }
      const out = { w: [], b: [] }; for (const t of [1, 2, 3, 4, 5]) { for (let i = 0; i < Math.max(0, b[t]); i++) out.w.push(t); for (let i = 0; i < Math.max(0, w[t]); i++) out.b.push(t); } return out;
    }
    return G;
  };
})();
