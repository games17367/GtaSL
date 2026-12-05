// Test: Verfolgungsjagd-Minispiel
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--allow-file-access-from-files'] });
  const pg = await (await b.newContext({ viewport: { width: 1000, height: 600 } })).newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  let ok = true; const chk = (n, c, x) => { console.log(c ? 'OK    ' : 'FEHLER', n, x === undefined ? '' : x); if (!c) ok = false; };
  await pg.goto('file:///home/claude/sillian-game/index.html?nocine=1'); await pg.waitForFunction(() => SIL.G && SIL.G.ready, null, { timeout: 60000 });
  await pg.evaluate(() => { SIL.ui.closeModal(); const G = SIL.G; G.startNew(G.scenes.sillian.map.candidates[0]); G.exitInterior();
    window.drive = function (opts, o2) { o2 = o2 || {}; let res = null; const M = SIL.mini, I = SIL.input; const g = M.open('chase', Object.assign({ done: r => res = r }, opts)); if (o2.god) g.api.godMode();
      I.hit.Space = true; M.tick(0.05); I.hit.Space = false; let n = 0, maxP = 0;
      while (M.active && n < 6000) { const s = g.state(); if (s.phase === 'play') { const car = s.car, ty = g.api.cy(car.x + 120 + car.v * 0.2); I.down.KeyW = !o2.idle; I.down.KeyA = car.y > ty + 10 + car.a * 40; I.down.KeyD = car.y < ty - 10 + car.a * 40; maxP = Math.max(maxP, s.pursuers); } else if (s.phase === 'win') { M.ptr.clicked = true; } else if (s.phase === 'lose') break;
        M.tick(0.05); n++; }
      for (const k of ['KeyW', 'KeyA', 'KeyD']) I.down[k] = false; const s = M.active ? g.state() : null; const ph = s && s.phase; if (M.active) M.end({ aborted: true }); return { res, n, ph, maxP }; };
  });
  const A = await pg.evaluate(() => window.drive({ scene: 'rain', dist: 2500, curve: 0.5, vehicle: 'hatch', obstacles: 0.3, traffic: 0.2, pursuers: [{ kind: 'ram', type: 'police' }, { kind: 'shoot', type: 'van', color: '#111' }] }, { god: true }));
  chk('Verfolgung: Ziel erreicht (unverwundbar)', A.res && A.res.win, JSON.stringify(A));
  const B = await pg.evaluate(() => window.drive({ scene: 'day', dist: 3000, curve: 0.4, vehicle: 'bike', checkpoints: [800, 1600, 2400], timeLimit: 120, obstacles: 0.2, traffic: 0.1 }, { god: true }));
  chk('Kurier (Motorrad): drei Übergaben', B.res && B.res.win, JSON.stringify(B));
  const C = await pg.evaluate(() => window.drive({ scene: 'night', dist: 3000, vehicle: 'hatch', pursuers: [{ kind: 'police', type: 'police' }], shakeMode: true, shakeTime: 3 }, { god: true }));
  chk('Abschütteln-Modus wird gewonnen', C.res && C.res.win, JSON.stringify(C));
  const D = await pg.evaluate(() => window.drive({ scene: 'night', dist: 2500, vehicle: 'van', cargoLimit: 50, obstacles: 1, traffic: 0.8 }, {}));
  chk('Ohne Schutz: Hindernisse beschädigen Ladung/Fahrzeug (Verlust oder Treffer)', D.ph === 'lose' || (D.res && (D.res.dmg > 0)), JSON.stringify(D));
  const E = await pg.evaluate(() => window.drive({ scene: 'night', dist: 2500, vehicle: 'hatch', timeLimit: 3 }, { idle: true }));
  chk('Zeitlimit führt zur Niederlage', E.ph === 'lose', JSON.stringify(E));
  const F = await pg.evaluate(() => window.drive({ scene: 'night', dist: 4000, vehicle: 'hatch', ramMode: true, fleeSpeed: 0.7, pursuers: [{ kind: 'flee', type: 'van', at: -400, hp: 60 }, { kind: 'flee', type: 'van', at: -600, hp: 60 }] }, { god: true, ram: true }));
  chk('Rammen-Modus: fliehende Fahrzeuge (Bot schafft es oder verliert regulär)', F.res && (F.res.win !== undefined) || F.ph === 'lose', JSON.stringify(F));
  chk('Keine JS-Fehler', errs.length === 0, errs.slice(0, 3).join(' | '));
  await pg.evaluate(() => { const M = SIL.mini; const g = M.open('chase', { scene: 'rain', dist: 3000, pursuers: [{ kind: 'police', type: 'police' }, { kind: 'ram', type: 'van' }], cargoLimit: 50, brief: 'Test' }); SIL.input.hit.Space = true; M.tick(0.05); SIL.input.hit.Space = false; for (let i = 0; i < 60; i++) { SIL.input.down.KeyW = true; M.tick(0.05); } });
  await pg.screenshot({ path: '/tmp/chase.png' });
  await b.close(); console.log(ok ? 'ALLE VERFOLGUNGS-PRÜFUNGEN BESTANDEN' : 'FEHLER VORHANDEN'); process.exit(ok ? 0 : 1);
})();
