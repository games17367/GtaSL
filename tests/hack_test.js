const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--allow-file-access-from-files'] });
  const pg = await (await b.newContext({ viewport: { width: 1000, height: 600 } })).newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  let ok = true; const chk = (n, c, x) => { console.log(c ? 'OK    ' : 'FEHLER', n, x === undefined ? '' : x); if (!c) ok = false; };
  await pg.goto('file:///home/claude/sillian-game/index.html?nocine=1'); await pg.waitForFunction(() => SIL.G && SIL.G.ready, null, { timeout: 60000 });
  await pg.evaluate(() => { SIL.ui.closeModal(); const G = SIL.G; G.startNew(G.scenes.sillian.map.candidates[0]); G.exitInterior(); });
  const tiles = [{ id: 'c1', label: 'Kamera 1' }, { id: 'c2', label: 'Kamera 2' }, { id: 'fl', label: 'Flutlicht' }, { id: 'sc', label: 'Schranke' }, { id: 'fu', label: 'Funk' }, { id: 'tu', label: 'Tor' }];
  const tasks = [{ tile: 'c1', label: 'Kamera 1 aus', time: 5 }, { tile: 'fl', label: 'Flutlicht aus', time: 5 }, { tile: 'tu', label: 'Tor öffnen', time: 5 }];
  const A = await pg.evaluate(([tiles, tasks]) => { const M = SIL.mini, I = SIL.input; let res = null; const g = M.open('hack', { tiles, tasks, done: r => res = r }); I.hit.Space = true; M.tick(0.05); I.hit.Space = false;
    for (let n = 0; n < 400 && M.active; n++) { const s = g.state(); if (s.phase === 'play') { const cur = g.api.current(); if (cur) { const i = tiles.findIndex(t => t.id === cur.tile); I.hit['Digit' + (i + 1)] = true; } } else if (s.phase === 'win') M.ptr.clicked = true; M.tick(0.05); for (let k = 1; k < 8; k++) I.hit['Digit' + k] = false; }
    return res; }, [tiles, tasks]);
  chk('Hack: alle Aufträge gelöst', A && A.win && A.alarm === 0, JSON.stringify(A));
  const B = await pg.evaluate(([tiles, tasks]) => { const M = SIL.mini, I = SIL.input; let res = null; const g = M.open('hack', { tiles, tasks, alarmMax: 100, done: r => res = r }); I.hit.Space = true; M.tick(0.05); I.hit.Space = false; let n = 0; while (M.active && g.state().phase !== 'lose' && n < 2000) { M.tick(0.05); n++; } return { ph: g.state().phase, alarm: g.state().alarm }; }, [tiles, tasks]);
  chk('Hack: Untätigkeit löst Alarm aus (Niederlage)', B.ph === 'lose', JSON.stringify(B));
  const C = await pg.evaluate(() => { const M = SIL.mini, I = SIL.input; let res = null; const g = M.open('hack', { mash: { label: 'Zieh ihn raus!', time: 8, need: 12 }, done: r => res = r }); I.hit.Space = true; M.tick(0.05); I.hit.Space = false; for (let n = 0; n < 400 && M.active; n++) { const s = g.state(); if (s.phase === 'play') I.hit.KeyE = n % 2 === 0; else if (s.phase === 'win') M.ptr.clicked = true; M.tick(0.05); I.hit.KeyE = false; } return res; });
  chk('Tasten-Hämmern gewinnbar', C && C.win, JSON.stringify(C));
  chk('Keine JS-Fehler', errs.length === 0, errs.slice(0, 3).join(' | '));
  await b.close(); console.log(ok ? 'ALLE HACK-PRÜFUNGEN BESTANDEN' : 'FEHLER VORHANDEN'); process.exit(ok ? 0 : 1);
})();
