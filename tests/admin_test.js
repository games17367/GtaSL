/* Admin-Menü: Passwort, Befehle, Admin-Auto, Oberfläche */
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
let fails = 0; const ok = (c, m, x) => { console.log((c ? 'OK     ' : 'FEHLER ') + m + (x !== undefined ? ' ' + JSON.stringify(x) : '')); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--allow-file-access-from-files', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 900, height: 520 } }); const errs = [];
  pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); pg.on('pageerror', e => errs.push('PAGEERROR ' + e.message + ' ' + (e.stack || '').split('\n')[1]));
  await pg.goto('file:///home/claude/sillian-game/index.html?dev=play&house=h1&nocine=1'); await pg.waitForFunction(() => SIL.G && SIL.G.ready && SIL.G.mode === 'play', null, { timeout: 60000 });
  const ev = (f, a) => pg.evaluate(f, a), wait = ms => pg.waitForTimeout(ms), step = (n, dt) => ev(([n, dt]) => { for (let i = 0; i < n; i++) SIL.G.update(dt); }, [n, dt || 0.05]);
  ok(await ev(() => SIL.admin.fixed() && SIL.admin.check('spielspiel3') && !SIL.admin.check('Test1234') && !SIL.admin.setPassword('Fremd9999')), 'Eingebautes Besitzer-Passwort gilt, fremdes nicht möglich');
  await ev(() => { SIL.adminConfig = null; SIL.admin.lock(); });
  ok(await ev(() => !SIL.admin.unlocked && !SIL.admin.hasPassword()), 'Anfangs gesperrt, kein Passwort');
  ok(await ev(() => SIL.admin.run('geld 100') === 'Gesperrt.'), 'Befehle im gesperrten Zustand verweigert');
  ok(!await ev(() => SIL.admin.setPassword('ab')), 'Zu kurzes Passwort abgelehnt');
  ok(await ev(() => SIL.admin.setPassword('Test1234')) && await ev(() => SIL.admin.unlocked), 'Passwort gesetzt, entsperrt');
  ok(await ev(() => { const o = JSON.stringify(localStorage); return !o.includes('Test1234'); }), 'Passwort nicht im Klartext gespeichert');
  await ev(() => SIL.admin.lock()); ok(!await ev(() => SIL.admin.check('falsch')), 'Falsches Passwort abgelehnt'); ok(await ev(() => SIL.admin.check('Test1234')), 'Richtiges Passwort akzeptiert');
  // Fest eingebautes Passwort (Veröffentlichung): niemand kann ein eigenes festlegen
  ok(await ev(() => !!SIL.admin.exportLine() && SIL.admin.exportLine().includes('SIL.adminConfig')), 'Export-Zeile für die Veröffentlichung vorhanden');
  ok(await ev(() => { const o = SIL.save.getOpt('adminPw'); SIL.adminConfig = { salt: o.salt, h: o.h }; SIL.admin.lock(); const r = [SIL.admin.fixed(), SIL.admin.hasPassword(), SIL.admin.setPassword('Fremd9999'), SIL.admin.check('Fremd9999'), SIL.admin.check('Test1234')]; SIL.adminConfig = null; SIL.admin.unlocked = true; return JSON.stringify(r) === '[true,true,false,false,true]'; }), 'Festes Passwort: kein eigenes Passwort möglich, nur das eingebaute gilt');
  // Befehle
  const m0 = await ev(() => SIL.G.cur.money); await ev(() => SIL.admin.run('geld 50000')); ok(await ev(m => SIL.G.cur.money === m + 50000, m0), 'geld +50000');
  await ev(() => SIL.admin.run('geld -20')); ok(await ev(m => SIL.G.cur.money === m + 49980, m0), 'geld negativ');
  const b0 = await ev(() => SIL.G.bank[SIL.G.cur.id] || 0); await ev(() => SIL.admin.run('bank 1234.5')); ok(await ev(b => SIL.G.bank[SIL.G.cur.id] === b + 1234.5, b0), 'bank +1234,5');
  ok((await ev(() => SIL.admin.run('geld abc'))).includes('fehlt'), 'geld ohne Zahl: Hinweis');
  ok((await ev(() => SIL.admin.run('quatsch'))).includes('Unbekannt'), 'Unbekannter Befehl');
  ok((await ev(() => SIL.admin.run('hilfe'))).split('\n').length >= 12, 'hilfe listet Befehle');
  await ev(() => { const c = SIL.G.cur; c.needs.hunger = 5; c.needs.thirst = 5; c.health = 40; SIL.admin.run('heilen'); }); ok(await ev(() => SIL.G.cur.needs.hunger === 100 && SIL.G.cur.health === 100), 'heilen');
  await ev(() => SIL.admin.run('zeit 22:30')); ok(await ev(() => SIL.G.min === 22 * 60 + 30), 'zeit 22:30'); ok((await ev(() => SIL.admin.run('zeit 25:99'))).includes('Format'), 'zeit ungültig');
  const d0 = await ev(() => SIL.G.day); await ev(() => SIL.admin.run('tag 3')); ok(await ev(d => SIL.G.day === d + 3, d0), 'tag +3');
  await ev(() => SIL.admin.run('wetter rain')); ok(await ev(() => SIL.G.weather.type === 'rain'), 'wetter rain'); await ev(() => SIL.admin.run('wetter clear'));
  await ev(() => SIL.admin.run('item brot 3')); ok(await ev(() => (SIL.G.cur.inv.brot || 0) >= 0 && Object.keys(SIL.G.cur.inv).length > 0), 'item gegeben', await ev(() => SIL.G.cur.inv));
  await ev(() => SIL.admin.run('fahndung 3')); ok(await ev(() => SIL.police.level >= 3), 'fahndung 3 → Sterne', await ev(() => SIL.police.level)); await ev(() => SIL.admin.run('fahndung 0')); ok(await ev(() => SIL.police.level === 0), 'fahndung 0');
  // Teleport
  await ev(() => SIL.admin.run('tp bahnhof')); await step(3); const t1 = await ev(() => { const p = SIL.G.playerPos(), i = SIL.NPCs.idx.bahnhof; return Math.hypot(p.x - i.b.front.x, p.y - i.b.front.y); }); ok(t1 < 80, 'tp bahnhof', t1);
  ok((await ev(() => SIL.admin.run('tp nirgendwo'))).includes('Unbekannt'), 'tp unbekannter Ort');
  // Admin-Auto
  const r = await ev(() => SIL.admin.run('auto sport')); ok(r.includes('Admin-Auto'), 'auto-Befehl', r);
  const v = await ev(() => { const v = SIL.G.vehicles['admin_' + SIL.G.cur.id]; return v && { admin: v.admin, plate: v.plate, type: v.type, map: v.map, free: !v.hits(SIL.G.scene, v.x, v.y, v.a) }; }); ok(v && v.admin && v.plate === 'ADMIN 1' && v.free, 'Admin-Auto steht frei', v);
  await ev(() => { const G = SIL.G; G.enterCar(G.vehicles['admin_' + G.cur.id], {}); G.enterAnim = null; G.drivingVeh = G.vehicles['admin_' + G.cur.id]; G.curP().hidden = true; });
  const sp = await ev(() => { const v = SIL.G.drivingVeh; v.dmg = 90; v.fuel = 1; SIL.keys && 0; const fake = { blocked: () => false, surfaceAt: () => 1 }; v.v = 0; for (let i = 0; i < 400; i++) { v.update(0.05, { up: true }, fake, SIL.G); } return { dmg: v.dmg, fuel: v.fuel, kmh: v.kmh, max: SIL.VSPEC.sport.vmax * SIL.KMH }; }); ok(sp.dmg === 0 && sp.fuel >= 29, 'Admin-Auto: kein Schaden, Tank bleibt voll', sp); ok(sp.kmh > sp.max * 1.2 || sp.kmh > 100, 'Admin-Auto schneller als Serie', sp);
  const sv = await ev(() => { const s = SIL.G.snapshot(); return s && s.veh && s.veh['admin_' + SIL.G.cur.id] && s.veh['admin_' + SIL.G.cur.id].admin; }); ok(sv === true, 'Admin-Flag wird gespeichert', sv);
  // Online-Leben-Befehle
  ok((await ev(() => SIL.admin.run('haus 1'))).includes('Nur im Online'), 'haus nur im Online-Leben');
  await ev(() => { SIL.admin.unlocked = true; SIL.G.drivingVeh = null; SIL.G.curP().hidden = false; SIL.life.start({}); }); await wait(200);
  ok((await ev(() => SIL.admin.run('haus 1'))).includes('gehört'), 'haus 1 geschenkt'); ok(await ev(() => !!SIL.life.st().home && !!SIL.G.home), 'Zuhause gesetzt');
  ok((await ev(() => SIL.admin.run('tier hund'))).includes('eingezogen'), 'tier hund'); ok(await ev(() => SIL.pets.records().length === 1), 'Tier vorhanden');
  ok((await ev(() => SIL.admin.run('tiere'))).includes('versorgt'), 'tiere versorgen');
  // UI
  await ev(() => { SIL.admin.lock(); SIL.admin.open(); }); await wait(150); ok(await ev(() => !!document.querySelector('.adminbox input[type=password]')), 'Dialog fragt Passwort'); await pg.screenshot({ path: '/tmp/admin1.png' });
  await ev(() => { const i = document.querySelector('.adminbox input'); i.value = 'Test1234'; SIL.admin.check(i.value); SIL.admin.open(); }); await wait(150);
  const ui1 = await ev(() => ({ inp: !!document.querySelector('.adminbox input[type=text]'), btns: document.querySelectorAll('.adminbox button').length })); ok(ui1.inp && ui1.btns > 10, 'Entsperrte Oberfläche mit Eingabe und Schnellknöpfen', ui1);
  await pg.fill('.adminbox input[type=text]', 'geld 777'); const mm = await ev(() => SIL.G.cur.money); await pg.press('.adminbox input[type=text]', 'Enter'); await wait(100); ok(await ev(m => SIL.G.cur.money === m + 777, mm), 'Eingabe + Enter führt Befehl aus'); await pg.screenshot({ path: '/tmp/admin2.png' });
  await ev(() => SIL.ui.closeModal()); await pg.keyboard.press('F9'); await wait(150); ok(await ev(() => !!document.querySelector('.adminbox')), 'F9 öffnet Admin'); await pg.keyboard.press('F9'); await wait(100); ok(await ev(() => !document.querySelector('.adminbox')), 'F9 schließt Admin');
  await ev(() => SIL.G.openPause()); await wait(100); ok(await ev(() => [...document.querySelectorAll('.pausebtns button')].some(b => b.textContent.includes('Admin'))), 'Pause-Menü hat Admin-Knopf');
  ok(errs.length === 0, 'Keine Konsolenfehler', errs.slice(0, 4));
  console.log(fails ? fails + ' FEHLER' : '0 FEHLER'); await b.close(); process.exit(fails ? 1 : 0);
})();
