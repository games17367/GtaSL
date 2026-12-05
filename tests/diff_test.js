// Schwierigkeit: T.harden skaliert Minispiel-Optionen je Option „diff“
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--allow-file-access-from-files'] });
  const pg = await (await b.newContext({ viewport: { width: 900, height: 500 } })).newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
  let fails = 0; const ok = (c, m) => { console.log((c ? 'OK     ' : 'FEHLER ') + m); if (!c) fails++; };
  await pg.goto('file:///home/claude/sillian-game/index.html?nocine=1&dev=play&house=h1');
  await pg.waitForFunction(() => window.SIL && SIL.G && SIL.G.ready && SIL.G.mode === 'play', null, { timeout: 60000 });
  const r = await pg.evaluate(() => {
    const T = SIL.T, out = {}; const cc = { traffic: 0.3, obstacles: 0.3, timeLimit: 90, fleeSpeed: 0.7, pursuers: [{ kind: 'police', type: 'hatch', at: 300 }, { kind: 'flee', type: 'van', at: -300, hp: 70 }] };
    const fc = { enemies: [{ x: 1, y: 1 }, { x: 2, y: 2 }], hp: 100 }, hc = { alarmMax: 100, tasks: [{ tile: 'a', time: 8 }] };
    for (const lvl of ['leicht', 'normal', 'schwer']) { SIL.save.setOpt('diff', lvl); out[lvl] = { c: T.harden('chase', cc), f: T.harden('fight', fc), h: T.harden('hack', hc) }; }
    SIL.save.setOpt('diff', 'schwer'); return out;
  });
  ok(r.normal.c.assist === undefined && r.normal.c.pursuers.length === 2, 'Normal: unverändert');
  ok(r.leicht.c.assist > 0 && r.leicht.f.assist > 0, 'Leicht: Hilfe aktiv');
  ok(r.schwer.c.assist < 0 && r.schwer.c.pursuers.length === 3, 'Schwer: Verfolger +1, Hilfe negativ');
  ok(r.schwer.c.timeLimit === 79 && r.schwer.c.traffic > 0.3, 'Schwer: Zeitlimit kürzer, mehr Verkehr');
  ok(r.schwer.f.enemies.length === 3 && r.schwer.h.alarmMax === 85 && r.schwer.h.tasks[0].time < 8, 'Schwer: Kampf +1 Gegner, Hacken knapper');
  ok(r.schwer.c.pursuers.find(p => p.kind === 'flee').hp === 91, 'Schwer: Fluchtfahrzeug zäher');
  console.log(errs.length ? errs.slice(0, 3) : 'Keine Konsolenfehler'); console.log(fails ? 'FEHLGESCHLAGEN ' + fails : 'ALLE SCHWIERIGKEITS-PRÜFUNGEN BESTANDEN');
  await b.close(); process.exit(fails || errs.length ? 1 : 0);
})();
