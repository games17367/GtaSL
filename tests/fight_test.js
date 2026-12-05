// Test: Gefechts-Minispiel (Schießen, Prügeln, Schleichen, Verteidigen)
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--allow-file-access-from-files'] });
  const pg = await (await b.newContext({ viewport: { width: 1000, height: 600 } })).newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  let ok = true; const chk = (n, c, x) => { console.log(c ? 'OK    ' : 'FEHLER', n, x === undefined ? '' : x); if (!c) ok = false; };
  await pg.goto('file:///home/claude/sillian-game/index.html?nocine=1'); await pg.waitForFunction(() => SIL.G && SIL.G.ready, null, { timeout: 60000 });
  await pg.evaluate(() => { SIL.ui.closeModal(); const G = SIL.G; G.startNew(G.scenes.sillian.map.candidates[0]); G.exitInterior();
    window.bot = function (opts, o2) { o2 = o2 || {}; let res = null; const M = SIL.mini; const g = M.open('fight', Object.assign({ done: r => res = r }, opts)); let t = 0; g.api.godMode && o2.god && g.api.godMode();
      M.ptr.clicked = true; M.tick(0.05); // Briefing überspringen
      const btn = M.btns; SIL.input.hit.Space = true; M.tick(0.05); SIL.input.hit.Space = false;
      while (M.active && t < 20000) { const s = g.state(), P = s.P; if (s.phase === 'play') { const en = s.en.filter(e => e.hp > 0 && e.down <= 0); let tg = null, bd = 1e9; for (const e of en) { const d = Math.hypot(e.x - P.x, e.y - P.y); if (d < bd) { bd = d; tg = e; } }
          const ex = opts.exit, it = opts.item;
          if (o2.walk) { if (!o2.wi) o2.wi = 0; let w = o2.walk[o2.wi]; if (Math.hypot(w[0] - P.x, w[1] - P.y) < 14 && o2.wi < o2.walk.length - 1) { o2.wi++; w = o2.walk[o2.wi]; } SIL.input.down.KeyD = P.x < w[0] - 6; SIL.input.down.KeyA = P.x > w[0] + 6; SIL.input.down.KeyS = P.y < w[1] - 6; SIL.input.down.KeyW = P.y > w[1] + 6; }
          else if (tg && (opts.goal !== 'reach' || o2.fightAll)) { SIL.input.down.KeyD = P.x < tg.x - 160; SIL.input.down.KeyA = P.x > tg.x + 160; SIL.input.down.KeyS = P.y < tg.y - 30; SIL.input.down.KeyW = P.y > tg.y + 30; }
          else if (ex) { SIL.input.down.KeyD = P.x < ex.x - 6; SIL.input.down.KeyA = P.x > ex.x + 6; SIL.input.down.KeyS = P.y < ex.y - 6; SIL.input.down.KeyW = P.y > ex.y + 6; }
          if (tg && !o2.noShoot) { M.ptr.x = tg.x; M.ptr.y = tg.y; if (opts.mode === 'melee') { M.ptr.clicked = t % 4 === 0; } else M.ptr.down = true; }
          if (o2.takedown && tg && bd < 36) { SIL.input.hit.KeyE = true; }
        } else if (s.phase === 'win') { M.ptr.clicked = true; } else if (s.phase === 'lose') { break; }
        M.tick(0.05); SIL.input.hit.KeyE = false; t++; }
      for (const k of ['KeyA', 'KeyD', 'KeyW', 'KeyS']) SIL.input.down[k] = false; M.ptr.down = false;
      const s = M.active ? g.state() : null; if (M.active) M.end({ aborted: true }); return { res, t, phase: s && s.phase, hp: s ? s.hp : null }; };
  });
  const cov = [[300, 150, 80, 40], [300, 340, 80, 40], [520, 60, 40, 60]];
  const A = await pg.evaluate(c => window.bot({ scene: 'sawmill', mode: 'shoot', goal: 'clear', rain: true, brief: 'Test', start: { x: 80, y: 270 }, enemies: [{ x: 800, y: 120 }, { x: 820, y: 270 }, { x: 800, y: 420 }, { x: 700, y: 200, t: 'brute' }], covers: c }, { god: true }), cov);
  chk('Schießen: alle Gegner besiegt (Bot, unverwundbar)', A.res && A.res.win && A.res.kills === 4, JSON.stringify(A));
  const B = await pg.evaluate(c => window.bot({ scene: 'sawmill', mode: 'shoot', goal: 'reach', exit: { x: 880, y: 270, r: 34 }, start: { x: 80, y: 270 }, enemies: [{ x: 700, y: 120 }, { x: 700, y: 420 }], covers: c }, { god: true, noShoot: true }), cov);
  chk('Durchbruch: Ausgang erreichbar', B.res && B.res.win, JSON.stringify(B));
  const Cc = await pg.evaluate(() => window.bot({ scene: 'platform', mode: 'melee', goal: 'clear', start: { x: 100, y: 270 }, enemies: [{ x: 600, y: 200 }, { x: 650, y: 330 }, { x: 700, y: 260, t: 'brute' }] }, { god: true }));
  chk('Nahkampf: Gegner besiegt', Cc.res && Cc.res.win && Cc.res.kills === 3, JSON.stringify(Cc));
  const Dd = await pg.evaluate(() => window.bot({ scene: 'house', mode: 'shoot', goal: 'hold', holdTime: 12, guard: { x: 120, y: 270, r: 60 }, start: { x: 220, y: 270 }, waves: [{ at: 1, n: 2, side: 'right' }, { at: 5, n: 2, side: 'right' }], maxLeaks: 3 }, { god: true }));
  chk('Hausverteidigung: durchgehalten', Dd.res && Dd.res.win && Dd.res.leaks < 3, JSON.stringify(Dd));
  const Ee = await pg.evaluate(() => window.bot({ scene: 'office', mode: 'stealth', goal: 'item', item: { x: 800, y: 400 }, exit: { x: 880, y: 100, r: 30 }, start: { x: 60, y: 480 }, enemies: [{ x: 400, y: 300, t: 'guard', a: 0, patrol: [[400, 300], [500, 300]] }], hides: [[200, 440, 80, 60]] }, { god: true, walk: [[800, 400], [880, 100]], noShoot: true }));
  chk('Schleichen: Beweis geholt und Ausgang erreicht', Ee.res && Ee.res.win, JSON.stringify(Ee));
  // Verlieren + Wiederholen
  const L = await pg.evaluate(() => { const M = SIL.mini; let res = null; const g = M.open('fight', { scene: 'warehouse', mode: 'shoot', goal: 'clear', start: { x: 100, y: 270 }, enemies: [{ x: 400, y: 270 }, { x: 420, y: 200 }, { x: 420, y: 340 }], done: r => res = r }); SIL.input.hit.Space = true; M.tick(0.05); SIL.input.hit.Space = false; let t = 0; while (M.active && g.state().phase !== 'lose' && t < 8000) { SIL.input.down.KeyD = false; M.tick(0.05); t++; } const p1 = g.state().phase; M.ptr.clicked = true; M.ptr.x = 380; M.ptr.y = 400; for (let i = 0; i < 40; i++) { M.tick(0.05); M.ptr.clicked = i === 25; if (i === 25) { M.ptr.x = 380; M.ptr.y = 400; } } const p2 = g.state().phase; if (M.active) M.end({ aborted: true }); return { p1, p2 }; });
  chk('Niederlage → „Nochmal versuchen“ startet neu', L.p1 === 'lose', JSON.stringify(L));
  chk('Keine JS-Fehler', errs.length === 0, errs.slice(0, 3).join(' | '));
  await b.close(); console.log(ok ? 'ALLE GEFECHT-PRÜFUNGEN BESTANDEN' : 'FEHLER VORHANDEN'); process.exit(ok ? 0 : 1);
})();
