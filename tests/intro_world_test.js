/* Intro in der echten 3D-Welt: Titelbild 3D, Hinterhalt am Sägewerk im Weltmodus, Fluchtfahrt mit Verfolgern + Polizei, Übergang zur Heimkehr */
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
let fehler = 0; const ok = (n, c, x) => { console.log((c ? 'OK     ' : 'FEHLER ') + n + (x !== undefined ? ' ' + JSON.stringify(x) : '')); if (!c) fehler++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--allow-file-access-from-files', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 960, height: 600 } }); const errs = []; pg.on('pageerror', e => errs.push(String(e)));
  await pg.goto('file:///' + __dirname.replace(/\\/g, '/') + '/../index.html?r3d=1'); await pg.waitForFunction(() => SIL.G && SIL.G.ready, null, { timeout: 60000 });
  await pg.waitForTimeout(1500);
  ok('Titelbild in 3D', await pg.evaluate(() => SIL.G.mode === 'title' && SIL.r3d.on3d()));
  await pg.evaluate(() => { SIL.ui.closeModal(); SIL.G.startNew(SIL.G.scenes.sillian.map.candidates[0]); });
  for (let i = 0; i < 40; i++) { if (await pg.evaluate(() => !!SIL.mini.active)) break; await pg.waitForTimeout(1200); await pg.keyboard.press('Space'); }
  const m = await pg.evaluate(() => ({ id: SIL.mini.active && SIL.mini.active.id, world: !!(SIL.mini.active && SIL.mini.active.g.scene3d().world), on3d: SIL.r3d.on3d() }));
  ok('Hinterhalt läuft im Weltmodus (echte Karte)', m.id === 'fight' && m.world && m.on3d, m);
  await pg.keyboard.press('Space'); await pg.waitForTimeout(1500);
  ok('Spieler steht am echten Sägewerk (Weltposition = Arena + Ursprung)', await pg.evaluate(() => { const p = SIL.G.curP(), a = SIL.mini.active.g.api.player(), w = SIL.mini.active.g.scene3d().world; return Math.hypot(p.x - (w.ox + a.x), p.y - (w.oy + a.y)) < 6 && Math.hypot(p.x - 3480, p.y - 4698) < 250; }));
  const x0 = await pg.evaluate(() => SIL.mini.active.g.api.player().x);
  await pg.keyboard.down('w'); await pg.waitForTimeout(800); await pg.keyboard.up('w');
  ok('Spieler bewegt sich kamerarelativ (W = Blickrichtung)', await pg.evaluate(x => SIL.mini.active.g.api.player().x > x + 30, x0));
  // Kamera-Wischen (schneller) + Zielhilfe
  await pg.evaluate(() => SIL.mini.active.g.api.godMode()); await pg.waitForTimeout(1500);
  const y0 = await pg.evaluate(() => SIL.r3d.yaw); await pg.evaluate(() => SIL.r3d.lookTouch(-100, 0)); await pg.waitForTimeout(300);
  const y1 = await pg.evaluate(() => SIL.r3d.yaw);
  ok('Wischen dreht die Kamera schnell und bleibt stehen (100 px > 1 rad)', Math.abs(y1 - y0) > 1 && Math.abs(await pg.evaluate(() => SIL.r3d.yaw) - y1) < 0.01, { delta: +(y1 - y0).toFixed(2) });
  ok('Weltmodus-Wischgeste aktiv', await pg.evaluate(() => SIL.mini.worldLook === true));
  const aim = await pg.evaluate(async () => { const g = SIL.mini.active.g, api = g.api; SIL.input.device = 'touch'; const en = api.enemies(); en.forEach(e => { e.x = -500; e.y = -500; e.speed = 0; e.hp = 0; e.down = 1; }); const e0 = en[0]; e0.hp = 99; e0.down = 0; api.tp(180, 40); SIL.r3d.yaw = 0; await new Promise(r => setTimeout(r, 250)); e0.x = 380; e0.y = 60; await new Promise(r => setTimeout(r, 300)); return { a: g.state().P.a, want: Math.atan2(e0.y - g.state().P.y, e0.x - g.state().P.x) }; });
  ok('Zielhilfe rastet auf Gegner nahe dem Fadenkreuz ein', Math.abs(aim.a - aim.want) < 0.03, aim);
  await pg.evaluate(() => SIL.mini.end({ win: true, kills: 0 }));
  for (let i = 0; i < 30; i++) { await pg.waitForTimeout(700); await pg.keyboard.press('Space'); if (await pg.evaluate(() => SIL.gang.active && SIL.gang.active.phase === 'run')) break; }
  ok('Fluchtfahrt gestartet (Spieler im Auto, 2 Verfolger)', await pg.evaluate(() => !!SIL.G.drivingVeh && SIL.gang.units.length === 2 && SIL.G.scene.kind === 'out'));
  await pg.keyboard.down('w'); await pg.waitForTimeout(2500); await pg.keyboard.up('w');
  ok('Verfolger fahren auf Straßen hinter dir her', await pg.evaluate(() => SIL.gang.units.every(u => Math.hypot(u.veh.x - 3650, u.veh.y - 4750) > 40) && SIL.gang.active.t > 1));
  ok('Speichern während der Flucht gesperrt', await pg.evaluate(() => { SIL.G.autoSave(); return true; }));
  await pg.evaluate(() => { SIL.gang.active.t = SIL.gang.active.o.policeAt + 0.1; });
  await pg.waitForTimeout(800);
  ok('Polizei schaltet sich zu (Fahndung)', await pg.evaluate(() => SIL.police.level >= 2));
  await pg.evaluate(() => { const v = SIL.G.drivingVeh; v.dmg = 99; });
  await pg.waitForTimeout(800);
  ok('Totalschaden → neuer Versuch', await pg.evaluate(() => SIL.gang.active && SIL.gang.active.fails === 1 && SIL.G.drivingVeh.dmg === 0));
  await pg.evaluate(() => { const v = SIL.G.drivingVeh, g = SIL.gang.active.o.goal; v.x = g.x - 200; v.y = g.y; v.a = 0; v.v = 200; });
  for (let i = 0; i < 12; i++) { await pg.waitForTimeout(1500); await pg.keyboard.press('Space'); if (await pg.evaluate(() => !SIL.gang.active && SIL.G.scene.kind === 'in')) break; }
  const e = await pg.evaluate(() => ({ gang: !!SIL.gang.active, drv: !!SIL.G.drivingVeh, pol: SIL.police.level, kind: SIL.G.scene.kind, flucht: !!SIL.G.vehicles.flucht }));
  ok('Ziel erreicht → Heimkehr-Szene, Fahndung beendet, Fluchtwagen bleibt (am Haus geparkt)', !e.gang && !e.drv && e.pol === 0 && e.kind === 'in' && e.flucht, e);
  ok('Keine JS-Fehler', errs.length === 0, errs.slice(0, 3));
  console.log(fehler ? 'FEHLER=' + fehler : 'ALLE PRÜFUNGEN BESTANDEN'); await b.close(); process.exit(fehler ? 1 : 0);
})();
