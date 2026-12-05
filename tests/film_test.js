// Test: Kinofilme komplett durchlaufen (+ optionale Screenshots: node tests/film_test.js shots)
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required'] });
  const pg = await (await b.newContext({ viewport: { width: 1000, height: 600 } })).newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  let ok = true; const chk = (n, c, x) => { console.log(c ? 'OK    ' : 'FEHLER', n, x === undefined ? '' : x); if (!c) ok = false; };
  await pg.goto('file:///home/claude/sillian-game/index.html?nocine=1'); await pg.waitForFunction(() => SIL.G && SIL.G.ready, null, { timeout: 60000 });
  await pg.evaluate(() => { SIL.ui.closeModal(); const G = SIL.G; G.startNew(G.scenes.sillian.map.candidates[0]); G.exitInterior(); });
  const ids = await pg.evaluate(() => SIL.events.allFilms().map(f => f.id));
  chk('6 Filme im Programm', ids.length === 6, ids.join(','));
  const shots = process.argv[2] === 'shots';
  for (const id of ids) {
    const r = await pg.evaluate((id) => {
      const M = SIL.mini; let res = null; const cues = { sfx: 0, subs: 0 }; const orig = M.sfx; M.sfx = function (n, a) { cues.sfx++; return orig.call(M, n, a); };
      const g = M.open('film', { film: id, len: 100, done: r => { res = r; } }); const fd = SIL.filmData[id]; if (!g) return { err: 'kein Film' };
      let ticks = 0, subSeen = new Set(), shotSeen = new Set(), fa = false;
      while (M.active && ticks < 40000) { const s = g.state; fa = fa || SIL.film.active; s.subs.forEach(x => subSeen.add(x.text)); shotSeen.add(s.shot); M.tick(0.05); ticks++; }
      M.sfx = orig; const total = SIL.film.total(fd), nsub = fd.shots.reduce((n, s) => n + (s.sub || []).length, 0);
      return { res, ticks, total, nshots: fd.shots.length, shotsSeen: shotSeen.size, subs: subSeen.size, nsub, cues: cues.sfx, active: !!M.active, fa, flagAfter: SIL.film.active };
    }, id);
    chk(id + ': läuft durch', !r.err && !r.active && r.res && r.res.frac === 1 && !r.flagAfter, JSON.stringify(r.res));
    chk(id + ': Länge 3–6 Min.', r.total >= 170 && r.total <= 360, Math.round(r.total) + ' s, ' + r.nshots + ' Szenen');
    chk(id + ': alle Szenen + Untertitel gespielt', r.shotsSeen >= r.nshots - 1 && r.subs >= r.nsub - 2, r.shotsSeen + '/' + r.nshots + ' Szenen, ' + r.subs + '/' + r.nsub + ' Untertitel');
    chk(id + ': Geräusche ausgelöst', r.cues > 8, r.cues);
  }
  // Abbruch + Pause + Tempo
  const q = await pg.evaluate(() => {
    const M = SIL.mini; let res = null; const g = M.open('film', { film: 'sommer', len: 98, done: r => { res = r; } });
    for (let i = 0; i < 200; i++) M.tick(0.05); const t1 = g.state.t; g.state.paused = true; for (let i = 0; i < 40; i++) M.tick(0.05); const t2 = g.state.t; g.state.paused = false; g.state.fast = true; for (let i = 0; i < 20; i++) M.tick(0.05); const t3 = g.state.t;
    SIL.input.hit.Escape = true; M.tick(0.05);
    return { res, t1, t2, t3, active: !!M.active, fa: SIL.film.active };
  });
  chk('Pause hält die Zeit an', Math.abs(q.t1 - q.t2) < 0.01, q.t1 + ' / ' + q.t2);
  chk('2× läuft doppelt so schnell', Math.abs((q.t3 - q.t2) - 2) < 0.1, (q.t3 - q.t2).toFixed(2));
  chk('Esc beendet vorzeitig mit Anteil', !q.active && q.res && q.res.aborted && q.res.frac > 0.02 && q.res.frac < 0.5 && !q.fa, JSON.stringify(q.res));
  // Menü + Kaufen
  const m = await pg.evaluate(() => {
    const G = SIL.G; G.cur.money = 100; const before = G.cur.money; G.day = 4; G.min = 17 * 60 + 50; // Freitag
    const wd = SIL.Sim.weekday(G); G.leisureMenu('screen'); const t = document.body.innerText;
    return { wd, hasMenu: /Kino Sillian/.test(t) && /Saal 1/.test(t) && /Saal 2/.test(t), before };
  });
  chk('Kino-Menü zeigt zwei Säle', m.hasMenu, JSON.stringify(m));
  if (shots) {
    for (const id of ids) {
      const n = await pg.evaluate((id) => { const M = SIL.mini; M.open('film', { film: id, done() {} }); return SIL.filmData[id].shots.length; }, id);
      let at = 0;
      for (let i = 0; i < n; i += 2) {
        await pg.evaluate(({ id, i }) => { const g = SIL.mini.active.g, fd = SIL.filmData[id]; let a = 0; for (let k = 0; k < i; k++) a += fd.shots[k].d; g.state.t = a + Math.min(fd.shots[i].d * 0.55, 9); g.state.cues = {}; g.state.subs = []; SIL.mini.tick(0.05); }, { id, i });
        await pg.evaluate(({ id, i }) => { const g = SIL.mini.active.g, fd = SIL.filmData[id], sh = fd.shots[i]; for (const q of (sh.sub || [])) if (q[0] < Math.min(sh.d * 0.55, 9) + 1) g.state.subs.push({ who: q[1], text: q[2], at: g.state.t - 0.5, until: g.state.t + 5 }); }, { id, i });
        await pg.evaluate(() => SIL.mini.tick(0.01));
        await pg.screenshot({ path: '/tmp/film_' + id + '_' + String(i).padStart(2, '0') + '.png' });
      }
      await pg.evaluate(() => SIL.mini.quit());
    }
  }
  chk('keine JS-Fehler', errs.length === 0, errs.slice(0, 5).join(' | '));
  await b.close(); process.exit(ok ? 0 : 1);
})();
