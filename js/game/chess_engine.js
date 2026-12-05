/* Schach-Engine: vollständige Regeln (Rochade, en passant, Umwandlung, Schach/Matt/Patt, 50-Züge, Stellungswiederholung,
   Materialmangel) + KI (Negamax, Alpha-Beta, Quiescence, Zugsortierung). Läuft im Browser (SIL.chess) und in Node (module.exports). */
(function (root) {
  'use strict';
  const P = 1, N = 2, B = 3, R = 4, Q = 5, K = 6;
  const WK = 1, WQ = 2, BK = 4, BQ = 8;
  const sqName = s => 'abcdefgh'[s & 7] + ((s >> 3) + 1);
  const nameSq = n => (n.charCodeAt(0) - 97) + (parseInt(n[1], 10) - 1) * 8;

  /* ---------- Tabellen ---------- */
  const KN = [], KG = [], RAYS = [], PAW = { 1: [], '-1': [] }; // PAW[side][sq] = Felder, von denen ein Bauer der Farbe side sq angreift
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]; // 0-3 gerade, 4-7 diagonal
  for (let s = 0; s < 64; s++) {
    const f = s & 7, r = s >> 3; KN[s] = []; KG[s] = []; RAYS[s] = [];
    for (const [df, dr] of [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]]) { const nf = f + df, nr = r + dr; if (nf >= 0 && nf < 8 && nr >= 0 && nr < 8) KN[s].push(nr * 8 + nf); }
    DIRS.forEach(([df, dr], di) => { const ray = []; let nf = f + df, nr = r + dr; while (nf >= 0 && nf < 8 && nr >= 0 && nr < 8) { ray.push(nr * 8 + nf); nf += df; nr += dr; } RAYS[s][di] = ray; if (ray.length) KG[s].push(ray[0]); });
    PAW[1][s] = []; PAW[-1][s] = [];
    if (r > 0) { if (f > 0) PAW[1][s].push(s - 9); if (f < 7) PAW[1][s].push(s - 7); }
    if (r < 7) { if (f > 0) PAW[-1][s].push(s + 7); if (f < 7) PAW[-1][s].push(s + 9); }
  }

  /* ---------- Stellung ---------- */
  function Pos() { this.b = new Int8Array(64); this.side = 1; this.cas = 0; this.ep = -1; this.half = 0; this.full = 1; this.undo = []; this.keys = []; this.kp = [0, 0, 0]; }
  const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  Pos.prototype.load = function (fen) {
    fen = (fen || START).trim().split(/\s+/); this.b.fill(0); const rows = fen[0].split('/'); const map = { p: P, n: N, b: B, r: R, q: Q, k: K };
    for (let i = 0; i < 8; i++) { let f = 0; for (const ch of rows[i]) { if (/\d/.test(ch)) f += +ch; else { const t = map[ch.toLowerCase()]; this.b[(7 - i) * 8 + f] = ch === ch.toLowerCase() ? -t : t; f++; } } }
    this.side = fen[1] === 'b' ? -1 : 1; this.cas = 0; const c = fen[2] || '-'; if (c.includes('K')) this.cas |= WK; if (c.includes('Q')) this.cas |= WQ; if (c.includes('k')) this.cas |= BK; if (c.includes('q')) this.cas |= BQ;
    this.ep = fen[3] && fen[3] !== '-' ? nameSq(fen[3]) : -1; this.half = +fen[4] || 0; this.full = +fen[5] || 1; this.undo = []; this.keys = []; this.findKings(); this.keys.push(this.key()); return this;
  };
  Pos.prototype.findKings = function () { for (let s = 0; s < 64; s++) { if (this.b[s] === K) this.kp[1] = s; else if (this.b[s] === -K) this.kp[2] = s; } };
  Pos.prototype.fen = function () {
    const ch = ['', 'p', 'n', 'b', 'r', 'q', 'k']; let out = '';
    for (let r = 7; r >= 0; r--) { let e = 0; for (let f = 0; f < 8; f++) { const v = this.b[r * 8 + f]; if (!v) e++; else { if (e) { out += e; e = 0; } out += v > 0 ? ch[v].toUpperCase() : ch[-v]; } } if (e) out += e; if (r) out += '/'; }
    return out + ' ' + (this.side === 1 ? 'w' : 'b') + ' ' + ((this.cas & WK ? 'K' : '') + (this.cas & WQ ? 'Q' : '') + (this.cas & BK ? 'k' : '') + (this.cas & BQ ? 'q' : '') || '-') + ' ' + (this.ep >= 0 ? sqName(this.ep) : '-') + ' ' + this.half + ' ' + this.full;
  };
  Pos.prototype.key = function () { // für Wiederholungen: Brett + Seite + Rochaderechte + (nur gültiges) en passant
    let ep = -1; if (this.ep >= 0) { const pawn = this.side; const from = PAW[-this.side][this.ep]; for (const s of from) if (this.b[s] === pawn) ep = this.ep; }
    return this.b.join(',') + '|' + this.side + '|' + this.cas + '|' + ep;
  };
  Pos.prototype.attacked = function (sq, by) { // wird sq von Farbe by angegriffen?
    const b = this.b;
    for (const s of PAW[by][sq]) if (b[s] === by * P) return true;
    for (const s of KN[sq]) if (b[s] === by * N) return true;
    for (const s of KG[sq]) if (b[s] === by * K) return true;
    for (let d = 0; d < 8; d++) { const ray = RAYS[sq][d], diag = d >= 4; for (let i = 0; i < ray.length; i++) { const v = b[ray[i]]; if (v) { if (v * by > 0) { const t = Math.abs(v); if (t === Q || (diag ? t === B : t === R)) return true; } break; } } }
    return false;
  };
  Pos.prototype.inCheck = function (side) { side = side || this.side; return this.attacked(this.kp[side === 1 ? 1 : 2], -side); };

  /* Züge: int = from | to<<6 | promo<<12 | flag<<15 ; flag 1 Doppelschritt, 2 en passant, 4 kurze Rochade, 8 lange Rochade */
  const mk = (f, t, pr, fl) => f | (t << 6) | ((pr || 0) << 12) | ((fl || 0) << 15);
  const mFrom = m => m & 63, mTo = m => (m >> 6) & 63, mPromo = m => (m >> 12) & 7, mFlag = m => m >> 15;

  Pos.prototype.pseudo = function (capsOnly) {
    const b = this.b, side = this.side, out = [], opp = -side;
    for (let s = 0; s < 64; s++) {
      const v = b[s]; if (v * side <= 0) continue; const t = Math.abs(v), f = s & 7, r = s >> 3;
      if (t === P) {
        const dir = side === 1 ? 8 : -8, startR = side === 1 ? 1 : 6, lastR = side === 1 ? 6 : 1, one = s + dir;
        const addP = (to, fl) => { if (r === lastR) { out.push(mk(s, to, Q), mk(s, to, N), mk(s, to, R), mk(s, to, B)); } else out.push(mk(s, to, 0, fl)); };
        if (!b[one] && (!capsOnly || r === lastR)) { addP(one, 0); if (r === startR && !b[one + dir] && !capsOnly) out.push(mk(s, one + dir, 0, 1)); }
        for (const df of [-1, 1]) { const nf = f + df; if (nf < 0 || nf > 7) continue; const to = one + df; if (b[to] * side < 0) addP(to, 0); else if (to === this.ep && this.ep >= 0) out.push(mk(s, to, 0, 2)); }
      } else if (t === N) { for (const to of KN[s]) { if (b[to] * side <= 0 && (!capsOnly || b[to])) out.push(mk(s, to)); } }
      else if (t === K) {
        for (const to of KG[s]) { if (b[to] * side <= 0 && (!capsOnly || b[to])) out.push(mk(s, to)); }
        if (!capsOnly) {
          if (side === 1 && s === 4 && !this.attacked(4, opp)) {
            if ((this.cas & WK) && !b[5] && !b[6] && b[7] === R && !this.attacked(5, opp) && !this.attacked(6, opp)) out.push(mk(4, 6, 0, 4));
            if ((this.cas & WQ) && !b[3] && !b[2] && !b[1] && b[0] === R && !this.attacked(3, opp) && !this.attacked(2, opp)) out.push(mk(4, 2, 0, 8));
          } else if (side === -1 && s === 60 && !this.attacked(60, opp)) {
            if ((this.cas & BK) && !b[61] && !b[62] && b[63] === -R && !this.attacked(61, opp) && !this.attacked(62, opp)) out.push(mk(60, 62, 0, 4));
            if ((this.cas & BQ) && !b[59] && !b[58] && !b[57] && b[56] === -R && !this.attacked(59, opp) && !this.attacked(58, opp)) out.push(mk(60, 58, 0, 8));
          }
        }
      } else {
        const d0 = t === B ? 4 : 0, d1 = t === R ? 4 : 8;
        for (let d = d0; d < d1; d++) { const ray = RAYS[s][d]; for (let i = 0; i < ray.length; i++) { const to = ray[i], x = b[to]; if (!x) { if (!capsOnly) out.push(mk(s, to)); } else { if (x * side < 0) out.push(mk(s, to)); break; } } }
      }
    }
    return out;
  };

  Pos.prototype.make = function (m) {
    const b = this.b, f = mFrom(m), t = mTo(m), pr = mPromo(m), fl = mFlag(m), side = this.side, v = b[f];
    let cap = b[t]; const u = { m, cap, cas: this.cas, ep: this.ep, half: this.half, kp1: this.kp[1], kp2: this.kp[2] };
    this.half++; if (Math.abs(v) === P || cap) this.half = 0;
    b[t] = pr ? side * pr : v; b[f] = 0;
    if (fl === 2) { const cs = t - side * 8; u.cap = b[cs]; b[cs] = 0; }
    else if (fl === 4) { b[t - 1] = b[t + 1]; b[t + 1] = 0; } else if (fl === 8) { b[t + 1] = b[t - 2]; b[t - 2] = 0; }
    this.ep = fl === 1 ? (f + t) >> 1 : -1;
    if (Math.abs(v) === K) { this.kp[side === 1 ? 1 : 2] = t; this.cas &= side === 1 ? ~(WK | WQ) : ~(BK | BQ); }
    if (f === 0 || t === 0) this.cas &= ~WQ; if (f === 7 || t === 7) this.cas &= ~WK; if (f === 56 || t === 56) this.cas &= ~BQ; if (f === 63 || t === 63) this.cas &= ~BK;
    if (side === -1) this.full++; this.side = -side; this.undo.push(u); this.keys.push(null);
  };
  Pos.prototype.unmake = function () {
    const u = this.undo.pop(); this.keys.pop(); const m = u.m, b = this.b, f = mFrom(m), t = mTo(m), pr = mPromo(m), fl = mFlag(m); this.side = -this.side; const side = this.side;
    b[f] = pr ? side * P : b[t]; b[t] = u.cap;
    if (fl === 2) { b[t] = 0; b[t - side * 8] = u.cap; }
    else if (fl === 4) { b[t + 1] = b[t - 1]; b[t - 1] = 0; } else if (fl === 8) { b[t - 2] = b[t + 1]; b[t + 1] = 0; }
    this.cas = u.cas; this.ep = u.ep; this.half = u.half; this.kp[1] = u.kp1; this.kp[2] = u.kp2; if (side === -1) this.full--;
  };
  Pos.prototype.legal = function () {
    const out = [], side = this.side;
    for (const m of this.pseudo()) { this.make(m); const ok = !this.attacked(this.kp[side === 1 ? 1 : 2], this.side); this.unmake(); if (ok) out.push(m); }
    return out;
  };
  // Zug ausführen und für Wiederholungserkennung merken
  Pos.prototype.play = function (m) { this.make(m); this.keys[this.keys.length - 1] = this.key(); };
  Pos.prototype.takeback = function () { this.unmake(); };

  Pos.prototype.insufficient = function () {
    const minors = []; let bishopsW = [], bishopsB = [];
    for (let s = 0; s < 64; s++) { const v = this.b[s]; if (!v) continue; const t = Math.abs(v); if (t === P || t === R || t === Q) return false; if (t === N || t === B) { minors.push(v); if (t === B) ((s & 7) + (s >> 3)) % 2 ? bishopsB.push(v) : bishopsW.push(v); } }
    if (minors.length <= 1) return true;
    if (minors.every(v => Math.abs(v) === B) && (bishopsW.length === 0 || bishopsB.length === 0)) return true; // Läufer nur auf gleichfarbigen Feldern
    return false;
  };
  Pos.prototype.repetitions = function () { const k = this.keys[this.keys.length - 1]; if (!k) return 1; let n = 0; for (const x of this.keys) if (x === k) n++; return n; };
  // Zustand: { over, result:'mate'|'stalemate'|'fifty'|'repetition'|'material'|null, check, winner }
  Pos.prototype.status = function () {
    const moves = this.legal(), chk = this.inCheck();
    if (!moves.length) return chk ? { over: true, result: 'mate', check: true, winner: -this.side, moves } : { over: true, result: 'stalemate', check: false, winner: 0, moves };
    if (this.insufficient()) return { over: true, result: 'material', check: chk, winner: 0, moves };
    if (this.half >= 100) return { over: true, result: 'fifty', check: chk, winner: 0, moves };
    if (this.repetitions() >= 3) return { over: true, result: 'repetition', check: chk, winner: 0, moves };
    return { over: false, result: null, check: chk, winner: 0, moves };
  };

  /* ---------- Notation (deutsch: K D T L S) ---------- */
  const LET = ['', '', 'S', 'L', 'T', 'D', 'K'];
  Pos.prototype.san = function (m) {
    const f = mFrom(m), t = mTo(m), fl = mFlag(m), v = Math.abs(this.b[f]), pr = mPromo(m); let s;
    if (fl === 4) s = 'O-O'; else if (fl === 8) s = 'O-O-O';
    else {
      const cap = this.b[t] || fl === 2; s = '';
      if (v === P) { if (cap) s += 'abcdefgh'[f & 7]; } else {
        s += LET[v]; const others = this.legal().filter(o => o !== m && mTo(o) === t && Math.abs(this.b[mFrom(o)]) === v && mFrom(o) !== f);
        if (others.length) { const sameFile = others.some(o => (mFrom(o) & 7) === (f & 7)), sameRank = others.some(o => (mFrom(o) >> 3) === (f >> 3)); if (!sameFile) s += 'abcdefgh'[f & 7]; else if (!sameRank) s += (f >> 3) + 1; else s += sqName(f); }
      }
      if (cap) s += 'x'; s += sqName(t); if (pr) s += '=' + LET[pr];
    }
    this.make(m); const st = this.status(); this.unmake(); if (st.result === 'mate') s += '#'; else if (st.check) s += '+';
    return s;
  };
  Pos.prototype.parse = function (from, to, promo) { // aus UI: Zug suchen
    return this.legal().find(m => mFrom(m) === from && mTo(m) === to && (mPromo(m) === (promo || 0) || (!promo && mPromo(m) === Q && false)));
  };

  /* ---------- Bewertung & Suche ---------- */
  const VAL = [0, 100, 320, 330, 500, 900, 0];
  const PST = {
    1: [0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 10, -20, -20, 10, 10, 5, 5, -5, -10, 0, 0, -10, -5, 5, 0, 0, 0, 20, 20, 0, 0, 0, 5, 5, 10, 25, 25, 10, 5, 5, 10, 10, 20, 30, 30, 20, 10, 10, 50, 50, 50, 50, 50, 50, 50, 50, 0, 0, 0, 0, 0, 0, 0, 0],
    2: [-50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 5, 5, 0, -20, -40, -30, 5, 10, 15, 15, 10, 5, -30, -30, 0, 15, 20, 20, 15, 0, -30, -30, 5, 15, 20, 20, 15, 5, -30, -30, 0, 10, 15, 15, 10, 0, -30, -40, -20, 0, 0, 0, 0, -20, -40, -50, -40, -30, -30, -30, -30, -40, -50],
    3: [-20, -10, -10, -10, -10, -10, -10, -20, -10, 5, 0, 0, 0, 0, 5, -10, -10, 10, 10, 10, 10, 10, 10, -10, -10, 0, 10, 10, 10, 10, 0, -10, -10, 5, 5, 10, 10, 5, 5, -10, -10, 0, 5, 10, 10, 5, 0, -10, -10, 0, 0, 0, 0, 0, 0, -10, -20, -10, -10, -10, -10, -10, -10, -20],
    4: [0, 0, 0, 5, 5, 0, 0, 0, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, 5, 10, 10, 10, 10, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0],
    5: [-20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 5, 0, 0, 0, 0, -10, -10, 5, 5, 5, 5, 5, 0, -10, 0, 0, 5, 5, 5, 5, 0, -5, -5, 0, 5, 5, 5, 5, 0, -5, -10, 0, 5, 5, 5, 5, 0, -10, -10, 0, 0, 0, 0, 0, 0, -10, -20, -10, -10, -5, -5, -10, -10, -20],
    6: [20, 30, 10, 0, 0, 10, 30, 20, 20, 20, 0, 0, 0, 0, 20, 20, -10, -20, -20, -20, -20, -20, -20, -10, -20, -30, -30, -40, -40, -30, -30, -20, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30]
  };
  const KEND = [-50, -30, -30, -30, -30, -30, -30, -50, -30, -30, 0, 0, 0, 0, -30, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -20, -10, 0, 0, -10, -20, -30, -50, -40, -30, -20, -20, -30, -40, -50];
  const mirror = s => (s & 7) + (7 - (s >> 3)) * 8;
  function evaluate(pos) { // aus Sicht des Zugrechts
    const b = pos.b; let sc = 0, material = 0;
    for (let s = 0; s < 64; s++) { const v = b[s]; if (v) { const t = Math.abs(v); if (t !== K && t !== P) material += VAL[t]; } }
    const end = material < 2600;
    for (let s = 0; s < 64; s++) {
      const v = b[s]; if (!v) continue; const t = Math.abs(v), w = v > 0, ix = w ? s : mirror(s);
      let x = VAL[t] + (t === K && end ? KEND[ix] : PST[t][ix]); if (t === P && end) x += (w ? (s >> 3) : 7 - (s >> 3)) * 6;
      sc += w ? x : -x;
    }
    return pos.side === 1 ? sc : -sc;
  }
  const MATE = 100000;
  function search(pos, opt) {
    opt = opt || {}; const maxDepth = opt.depth || 3, limit = opt.ms || 600, nodeCap = opt.nodes || 2e5, start = Date.now(); let nodes = 0, stop = false;
    const killers = []; for (let i = 0; i < 64; i++) killers.push([0, 0]);
    const order = (moves, ply, ttm) => {
      const sc = moves.map(m => { let s = 0; const cap = pos.b[mTo(m)] || (mFlag(m) === 2 ? P : 0); if (m === ttm) s = 1e6; else if (cap) s = 10000 + VAL[Math.abs(cap)] * 10 - VAL[Math.abs(pos.b[mFrom(m)])]; else if (mPromo(m)) s = 9000 + VAL[mPromo(m)]; else if (killers[ply][0] === m) s = 8000; else if (killers[ply][1] === m) s = 7000; return s; });
      const idx = moves.map((_, i) => i).sort((a, b) => sc[b] - sc[a]); return idx.map(i => moves[i]);
    };
    function qs(alpha, beta, ply) {
      nodes++; if ((nodes & 1023) === 0 && (Date.now() - start > limit || nodes > nodeCap)) stop = true; if (stop) return 0;
      const stand = evaluate(pos); if (stand >= beta) return beta; if (stand > alpha) alpha = stand; if (ply > 12) return alpha;
      const side = pos.side;
      for (const m of order(pos.pseudo(true), ply, 0)) {
        pos.make(m); if (pos.attacked(pos.kp[side === 1 ? 1 : 2], pos.side)) { pos.unmake(); continue; }
        const sc = -qs(-beta, -alpha, ply + 1); pos.unmake(); if (stop) return 0; if (sc >= beta) return beta; if (sc > alpha) alpha = sc;
      }
      return alpha;
    }
    function nm(depth, alpha, beta, ply) {
      nodes++; if ((nodes & 1023) === 0 && (Date.now() - start > limit || nodes > nodeCap)) stop = true; if (stop) return 0;
      if (ply > 0 && (pos.half >= 100 || pos.insufficient())) return 0;
      const chk = pos.inCheck(); if (chk) depth++; if (depth <= 0) return qs(alpha, beta, ply);
      const side = pos.side; let any = false, best = -MATE;
      for (const m of order(pos.pseudo(), ply, 0)) {
        pos.make(m); if (pos.attacked(pos.kp[side === 1 ? 1 : 2], pos.side)) { pos.unmake(); continue; } any = true;
        const sc = -nm(depth - 1, -beta, -alpha, ply + 1); pos.unmake(); if (stop) return 0;
        if (sc > best) best = sc; if (sc > alpha) alpha = sc;
        if (alpha >= beta) { if (!pos.b[mTo(m)]) { if (killers[ply][0] !== m) { killers[ply][1] = killers[ply][0]; killers[ply][0] = m; } } break; }
      }
      if (!any) return chk ? -MATE + ply : 0; return best;
    }
    const root = pos.legal(); if (!root.length) return null; let bestMove = root[0], bestScore = -MATE, list = order(root, 0, 0);
    const scores = new Map();
    for (let d = 1; d <= maxDepth; d++) {
      let ib = null, is = -MATE, alpha = -MATE, beta = MATE; const cur = [];
      for (const m of list) {
        pos.make(m); const sc = -nm(d - 1, -beta, -alpha, 1); pos.unmake(); if (stop) break; cur.push([m, sc]);
        if (sc > is) { is = sc; ib = m; } if (sc > alpha) alpha = sc;
      }
      if (stop && d > 1) break; if (ib !== null && (!stop || d === 1)) { bestMove = ib; bestScore = is; cur.forEach(([m, s]) => scores.set(m, s)); list = cur.sort((a, b) => b[1] - a[1]).map(x => x[0]); }
      if (stop || Math.abs(bestScore) > MATE - 100) break;
    }
    return { move: bestMove, score: bestScore, nodes, scores, ms: Date.now() - start };
  }
  // Stärkestufen: 1 locker (viele Fehler), 2 solide, 3 stark
  function choose(pos, level) {
    level = level || 2; const moves = pos.legal(); if (!moves.length) return null;
    if (level <= 1) { // 1-Zug-Blick mit Zufall: bevorzugt Schlagzüge, patzt gelegentlich
      const r = search(pos, { depth: 1, ms: 200 }); const sorted = [...r.scores.entries()].sort((a, b) => b[1] - a[1]);
      const pick = Math.random() < 0.55 ? sorted[0] : sorted[Math.min(sorted.length - 1, Math.floor(Math.random() * Math.min(5, sorted.length)))]; return pick ? pick[0] : r.move;
    }
    if (level === 2) { const r = search(pos, { depth: 3, ms: 500, nodes: 6e4 }); const sorted = [...r.scores.entries()].sort((a, b) => b[1] - a[1]); if (sorted.length > 1 && Math.random() < 0.18 && sorted[0][1] - sorted[1][1] < 60) return sorted[1][0]; return r.move; }
    return search(pos, { depth: 6, ms: 1500, nodes: 6e5 }).move;
  }
  function perft(pos, d) { if (d === 0) return 1; let n = 0; for (const m of pos.legal()) { pos.make(m); n += perft(pos, d - 1); pos.unmake(); } return n; }

  const api = { Pos, START, sqName, nameSq, mFrom, mTo, mPromo, mFlag, mk, search, choose, perft, evaluate, P, N, B, R, Q, K, WK, WQ, BK, BQ };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.chess = api;
})(typeof window !== 'undefined' ? window.SIL : this);
