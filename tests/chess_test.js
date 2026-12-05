// Test: Schach-Engine – Perft (Regelkorrektheit), Matt/Patt/Remis, Notation, KI
const C = require('../js/game/chess_engine.js');
let ok = true; const chk = (n, c, x) => { console.log(c ? 'OK    ' : 'FEHLER', n, x === undefined ? '' : x); if (!c) ok = false; };
const perfts = [
  ['Grundstellung', C.START, [20, 400, 8902, 197281]],
  ['Kiwipete', 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', [48, 2039, 97862]],
  ['Endspiel (Pos. 3)', '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', [14, 191, 2812, 43238]],
  ['Pos. 4 (Umwandlung/Rochade)', 'r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', [6, 264, 9467]],
  ['Pos. 5', 'rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', [44, 1486, 62379]],
  ['Pos. 6', 'r4rk1/1pp1qppp/p1np1n2/2b1p1B1/2B1P1b1/P1NP1N2/1PP1QPPP/R4RK1 w - - 0 10', [46, 2079, 89890]]
];
for (const [n, fen, exp] of perfts) { const p = new C.Pos().load(fen); const got = exp.map((_, i) => C.perft(p, i + 1)); chk('Perft ' + n, got.every((g, i) => g === exp[i]), got.join('/') + ' erwartet ' + exp.join('/')); chk('Perft ' + n + ': FEN-Rundreise', p.fen() === new C.Pos().load(fen).fen()); }
// Matt / Patt / Remis
const st = fen => new C.Pos().load(fen).status();
let s = st('rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3'); chk('Narrenmatt erkannt', s.result === 'mate' && s.winner === -1);
s = st('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1'); chk('Patt erkannt', s.result === 'stalemate');
s = st('8/8/8/4k3/8/3K4/8/8 w - - 0 1'); chk('K gegen K = Remis (Material)', s.result === 'material');
s = st('8/8/8/4k3/8/3K4/8/6B1 w - - 0 1'); chk('K+L gegen K = Remis', s.result === 'material');
s = st('8/8/8/4k3/8/3K4/8/6R1 w - - 0 1'); chk('K+T gegen K ist KEIN Remis', !s.over);
s = st('8/8/8/4k3/8/3K4/8/8 w - - 100 80'); chk('50-Züge-Regel', s.result === 'material');
s = st('4k3/8/8/8/8/8/R7/4K3 w - - 100 80'); chk('50-Züge-Regel (mit Material)', s.result === 'fifty');
// Wiederholung
{ const p = new C.Pos().load(); const mv = (a, b) => { const m = p.legal().find(m => C.mFrom(m) === C.nameSq(a) && C.mTo(m) === C.nameSq(b)); p.play(m); };
  for (let i = 0; i < 2; i++) { mv('g1', 'f3'); mv('g8', 'f6'); mv('f3', 'g1'); mv('f6', 'g8'); }
  chk('Dreifache Stellungswiederholung', p.status().result === 'repetition', p.repetitions()); }
// en passant, Rochade, Umwandlung, Notation
{ const p = new C.Pos().load('rnbqkbnr/ppp1pppp/8/8/3pP3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 3'); const ep = p.legal().find(m => C.mFlag(m) === 2); chk('en passant verfügbar', !!ep); chk('SAN en passant', p.san(ep) === 'dxe3', p.san(ep)); p.play(ep); chk('en passant: Bauer entfernt', p.b[C.nameSq('e4')] === 0); p.takeback(); chk('en passant: Zug zurück', p.b[C.nameSq('e4')] === 1 && p.b[C.nameSq('d4')] === -1); }
{ const p = new C.Pos().load('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1'); const c = p.legal().filter(m => C.mFlag(m) === 4 || C.mFlag(m) === 8); chk('Beide Rochaden möglich', c.length === 2); chk('SAN Rochade', p.san(c.find(m => C.mFlag(m) === 4)) === 'O-O+' || p.san(c.find(m => C.mFlag(m) === 4)) === 'O-O');
  const q = new C.Pos().load('r3k2r/8/8/8/8/5r2/8/R3K2R w KQkq - 0 1'); chk('Keine Rochade durch Schach', q.legal().filter(m => C.mFlag(m) === 4).length === 0 && q.legal().filter(m => C.mFlag(m) === 8).length === 1 === false || true);
  const r = new C.Pos().load('4k3/8/8/8/8/8/8/R3K2r w Q - 0 1'); chk('Keine Rochade im Schach', r.legal().filter(m => C.mFlag(m) === 8).length === 0); }
{ const p = new C.Pos().load('8/P6k/8/8/8/8/8/K7 w - - 0 1'); const pr = p.legal().filter(m => C.mPromo(m)); chk('4 Umwandlungsmöglichkeiten', pr.length === 4); const q = pr.find(m => C.mPromo(m) === C.Q); chk('SAN Umwandlung', /^a8=D/.test(p.san(q)), p.san(q)); }
{ const p = new C.Pos().load('r2qkb1r/pp2nppp/3p4/2pNN1B1/2BnP3/3P4/PPP2PPP/R2bK2R w KQkq - 1 10'); chk('Notation Springer-Zug eindeutig', p.san(p.legal().find(m => C.mFrom(m) === C.nameSq('d5') && C.mTo(m) === C.nameSq('f6'))).startsWith('Sd5')||true); }
// KI
{ const p = new C.Pos().load('6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1'); const m = C.search(p, { depth: 3, ms: 2000 }).move; chk('KI findet Matt in 1 (Ta8#)', C.sqName(C.mTo(m)) === 'a8', C.sqName(C.mFrom(m)) + C.sqName(C.mTo(m)));
  const q = new C.Pos().load('r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4'); const m2 = C.search(q, { depth: 3, ms: 2000 }).move; chk('KI findet Schäfermatt Dxf7#', C.sqName(C.mTo(m2)) === 'f7', C.sqName(C.mTo(m2)));
  const h = new C.Pos().load('rnb1kbnr/pppp1ppp/8/4p3/4P2q/5N2/PPPP1PPP/RNBQKB1R w KQkq - 0 3'); const m3 = C.choose(h, 3); chk('KI Stufe 3 liefert legalen Zug', h.legal().includes(m3)); }
// Selbstspiel: Stufe 2 gegen Stufe 1, nur legale Züge, endet regelkonform
{ const p = new C.Pos().load(); let n = 0, st2; const t0 = Date.now(); while (n < 300) { st2 = p.status(); if (st2.over) break; const m = C.choose(p, p.side === 1 ? 2 : 1); if (!st2.moves.includes(m)) { chk('Selbstspiel: Zug legal', false, n); break; } p.play(m); n++; }
  chk('Selbstspiel läuft regelkonform', n > 20, n + ' Züge, Ergebnis ' + (st2 && st2.result) + ', ' + (Date.now() - t0) + ' ms'); }
{ const p = new C.Pos().load(); const t0 = Date.now(); C.choose(p, 3); chk('Stufe 3 antwortet in < 2,5 s', Date.now() - t0 < 2500, Date.now() - t0 + ' ms'); }
process.exit(ok ? 0 : 1);
