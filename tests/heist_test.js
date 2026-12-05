/* Geld-Wege: Bankraub (Schwarzmarkt, Alarm, Beute, Flucht, Festnahme, Sperre), Rubbellose, Tagesbonus */
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
let fails = 0; const ok = (c, m, x) => { console.log((c ? 'OK     ' : 'FEHLER ') + m + (x !== undefined ? ' ' + JSON.stringify(x) : '')); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--allow-file-access-from-files', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 900, height: 520 } }); const errs = [];
  pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); pg.on('pageerror', e => errs.push('PAGEERROR ' + e.message + ' ' + (e.stack || '').split('\n')[1]));
  await pg.goto('file:///home/claude/sillian-game/index.html?dev=play&house=h1&nocine=1'); await pg.waitForFunction(() => SIL.G && SIL.G.ready && SIL.G.mode === 'play', null, { timeout: 60000 });
  const ev = (f, a) => pg.evaluate(f, a), wait = ms => pg.waitForTimeout(ms), step = (n, dt) => ev(([n, dt]) => { for (let i = 0; i < n; i++) SIL.G.update(dt); }, [n, dt || 0.05]);
  const enterBank = () => ev(() => { const G = SIL.G; if (G.scene.kind === 'in') G.exitInterior(); G.min = 10 * 60; const b = SIL.NPCs.idx.bank.b; G.tryEnter(b, 'bank'); return G.scene.kind + ':' + G.scene.placeId; });
  const nearTarget = id => ev(id => { const G = SIL.G, A = SIL.heist.active, t = A.tg.find(x => x.id === id), p = G.curP(); p.x = t.x; p.y = t.y + 6; return !!t; }, id);
  // Story-Modus: kein Überfall, kein Schwarzmarkt
  ok(await ev(() => !SIL.heist.active), 'Anfangs kein Überfall');
  ok(await ev(() => { const el = SIL.phone.sites['schwarzmarkt.onion'].render(SIL.G, () => {}); return el.textContent.includes('404'); }), 'Schwarzmarkt im Story-Modus: 404');
  ok(await ev(() => !SIL.data.shops.spar.includes('xx') && SIL.data.items.rubbellos.price === 5), 'Rubbellos-Item vorhanden');
  await ev(() => SIL.life.start({})); await wait(300);
  ok(await ev(() => SIL.phone.sites['schwarzmarkt.onion'].render(SIL.G, () => {}).textContent.includes('Schwarzmarkt')), 'Schwarzmarkt im Online-Leben sichtbar');
  // Kauf
  await ev(() => { SIL.G.cur.money = 3000; });
  ok(await ev(() => { const el = SIL.phone.sites['schwarzmarkt.onion'].render(SIL.G, () => {}); const btns = [...el.querySelectorAll('button')]; btns.forEach(b => b.click()); return SIL.Sim.has(SIL.G.cur, 'pistole') && SIL.Sim.has(SIL.G.cur, 'brecheisen') && SIL.Sim.has(SIL.G.cur, 'sturmhaube'); }), 'Alle drei Illegal-Artikel gekauft');
  ok(await ev(() => Math.abs(SIL.G.cur.money - (3000 - 1800 - 45 - 70)) < 0.01), 'Bargeld abgezogen', await ev(() => SIL.G.cur.money));
  ok(await ev(() => { SIL.G.cur.money = 10; const el = SIL.phone.sites['schwarzmarkt.onion'].render(SIL.G, () => {}); SIL.Sim.take(SIL.G.cur, 'brecheisen'); [...el.querySelectorAll('button')][2].click(); return !SIL.Sim.has(SIL.G.cur, 'brecheisen'); }), 'Zu wenig Geld: Kauf abgelehnt'); await ev(() => SIL.Sim.give(SIL.G.cur, 'brecheisen', 1));
  // Tipp-SMS
  await ev(() => { SIL.G.day = 1; }); await step(2); ok(await ev(() => SIL.G.sms.some(s => s.text.includes('schwarzmarkt.onion'))), 'Tipp-SMS kam an');
  // Bank betreten
  ok((await enterBank()) === 'in:bank', 'Bank betreten');
  ok(await ev(() => !!document.querySelector('canvas') && SIL.G.scene.furn.some(f => f.c === 'X') && SIL.G.scene.def.t === 'bank'), 'Tresor im Raum');
  // Überfall ohne Waffe
  await ev(() => { SIL.Sim.take(SIL.G.cur, 'pistole'); SIL.heist.start(); }); ok(await ev(() => !SIL.heist.active), 'Ohne Waffe kein Überfall'); await ev(() => SIL.Sim.give(SIL.G.cur, 'pistole', 1));
  // Schaltermenü
  await ev(() => { const sc = SIL.G.scene, o = sc.nearest(sc.furn.find(f => f.c === 'C').x + 20, sc.furn.find(f => f.c === 'C').y + 44, 60); SIL.G.useObject(o); }); await wait(100);
  ok(await ev(() => [...document.querySelectorAll('.goods .good')].some(x => x.textContent.includes('Überfall'))), 'Schaltermenü bietet Überfall an'); await pg.screenshot({ path: '/tmp/heist1.png' });
  await ev(() => { SIL.ui.closeModal(); SIL.heist.start(); }); ok(await ev(() => !!SIL.heist.active && SIL.heist.active.mask && SIL.heist.active.tg.length === 4), 'Überfall gestartet (Maske, 4 Ziele)', await ev(() => SIL.heist.active && SIL.heist.active.tg.map(t => t.id)));
  await step(4); ok(await ev(() => document.getElementById('heisthud') && document.getElementById('heisthud').style.display === 'block' && document.getElementById('heisthud').textContent.includes('Polizei in')), 'Alarm-HUD sichtbar');
  // Kasse
  await nearTarget('kasse'); await ev(() => { const it = SIL.G.findInteraction(); SIL.G._it = it; SIL.G.interact(); }); ok(await ev(() => !!SIL.heist.ch && SIL.heist.ch.t.id === 'kasse'), 'Kasse: Kanal gestartet');
  await step(140); ok(await ev(() => SIL.heist.active.done.kasse && SIL.heist.active.loot >= 1200 && SIL.heist.active.loot <= 2800), 'Kasse geleert', await ev(() => SIL.heist.active.loot));
  // Abbruch bei Entfernung
  await nearTarget('atm0'); await ev(() => { SIL.G._it = SIL.G.findInteraction(); SIL.G.interact(); }); await step(20); const pr = await ev(() => SIL.heist.active.prog.atm0); ok(pr > 0.5, 'Automat: Fortschritt läuft', pr);
  await ev(() => { const p = SIL.G.curP(); p.x += 300; }); await step(2); ok(await ev(() => !SIL.heist.ch), 'Zu weit weg → Kanal abgebrochen');
  await nearTarget('atm0'); await ev(() => { SIL.G._it = SIL.G.findInteraction(); SIL.G.interact(); }); await step(190); ok(await ev(() => SIL.heist.active.done.atm0), 'Automat 1 geleert (Fortschritt blieb erhalten)');
  // ohne Brecheisen blockiert
  await ev(() => SIL.Sim.take(SIL.G.cur, 'brecheisen')); await nearTarget('vault'); ok(await ev(() => { const it = SIL.G.findInteraction(); return it && it.kind === 'heist' && it.blocked; }), 'Tresor ohne Brecheisen blockiert'); await ev(() => SIL.Sim.give(SIL.G.cur, 'brecheisen', 1));
  await ev(() => { SIL.G._it = SIL.G.findInteraction(); SIL.G.interact(); }); await step(380); const lootAll = await ev(() => SIL.heist.active.loot); ok(await ev(() => SIL.heist.active.done.vault) && lootAll >= 1200 + 700 + 6000, 'Tresor geleert', lootAll);
  await pg.screenshot({ path: '/tmp/heist2.png' });
  // Flucht
  const m0 = await ev(() => SIL.G.cur.money); await ev(() => SIL.G.exitInterior()); await step(2);
  ok(await ev(() => !SIL.heist.active && SIL.G.scene.kind === 'out'), 'Draußen, Überfall beendet'); ok(await ev(m => Math.abs(SIL.G.cur.money - (m + 0)) > 1000, m0), 'Beute ausgezahlt', await ev(m => SIL.G.cur.money - m, m0));
  ok(await ev(() => SIL.police.level >= 2 && SIL.police.level <= 3), 'Fahndung mit Maske moderat (2–3 Sterne)', await ev(() => SIL.police.level));
  ok(await ev(() => SIL.heist.state().stats.raids === 1 && SIL.heist.state().stats.loot > 7000), 'Statistik gezählt');
  // Sperre
  await ev(() => SIL.police.clear('x')); const bl = await ev(() => { const G = SIL.G; G.min = 10 * 60; G.tryEnter(SIL.NPCs.idx.bank.b, 'bank'); return G.scene.kind; }); ok(bl === 'out', 'Bank gesperrt (Absperrung)');
  await ev(() => { SIL.G.day += 3; }); ok((await enterBank()) === 'in:bank', 'Nach 3 Tagen wieder offen');
  // Festnahme durch Alarmablauf
  await ev(() => SIL.heist.start()); await nearTarget('kasse'); await ev(() => { SIL.G._it = SIL.G.findInteraction(); SIL.G.interact(); }); await step(140);
  const lootB = await ev(() => SIL.heist.active.loot); const mB = await ev(() => SIL.G.cur.money); ok(lootB > 0, 'Zweiter Überfall: Beute im Beutel', lootB);
  await ev(() => { SIL.heist.active.alarm = 0.2; }); await step(8);
  ok(await ev(() => !SIL.heist.active && SIL.police.arrestBusy), 'Alarm abgelaufen → Festnahme');
  for (let i = 0; i < 120 && await ev(() => !!SIL.G.cine || SIL.police.arrestBusy); i++) { await ev(() => { if (SIL.G.cine) SIL.G.endCine(true); SIL.G.update(0.1); }); }
  ok(await ev(() => !SIL.police.arrestBusy && SIL.G.mode === 'play'), 'Festnahme-Ablauf endet');
  ok(await ev(m => SIL.G.cur.money <= m + 1, mB), 'Beute beschlagnahmt (kein Gewinn)', await ev(m => SIL.G.cur.money - m, mB));
  ok(await ev(() => !SIL.Sim.has(SIL.G.cur, 'pistole') && SIL.heist.state().stats.busted === 1), 'Waffe beschlagnahmt, Festnahme gezählt');
  // Rubbellose
  ok(await ev(() => { const T = SIL.heist.TABLE, p = T.reduce((a, x) => a + x[0], 0), ev0 = T.reduce((a, x) => a + x[0] / 100 * x[1], 0); window._ev = ev0; return p < 100 && ev0 > 0.6 * 5 && ev0 < 5; }), 'Rubbellos: Erwartungswert unter dem Preis', await ev(() => window._ev));
  const tot = await ev(() => { let w = 0; for (let i = 0; i < 20000; i++) w += SIL.heist.roll(); return w / 20000; }); ok(tot > 2 && tot < 7, 'Simulation 20000 Lose: Ø Gewinn plausibel', tot);
  await ev(() => { SIL.G.cur.money = 100; SIL.G.cur.inv = {}; SIL.G.openShopFor('spar'); }); await wait(250); ok(await ev(() => document.body.textContent.includes('Rubbellos')), 'Rubbellos im SPAR (Online-Leben)'); await ev(() => SIL.ui.closeModal());
  await ev(() => SIL.Sim.give(SIL.G.cur, 'rubbellos', 1)); const m1 = await ev(() => SIL.G.cur.money); await ev(() => { SIL.Sim.use(SIL.G.cur, 'rubbellos'); }); await wait(150);
  ok(await ev(() => document.body.textContent.includes('Rubbellos') && document.querySelectorAll('.box .btn.big').length >= 3 && !SIL.Sim.has(SIL.G.cur, 'rubbellos')), 'Rubbellos-Dialog, Los verbraucht'); await pg.screenshot({ path: '/tmp/heist3.png' });
  await ev(() => { window._w = 0; const orig = SIL.heist.roll; SIL.heist.roll = () => 25; SIL.Sim.give(SIL.G.cur, 'rubbellos', 1); SIL.heist.scratch(); SIL.heist.roll = orig; }); await ev(() => { document.querySelectorAll('.box .btn.big').forEach(b => b.click()); }); await wait(100);
  ok(await ev(m => Math.abs(SIL.G.cur.money - (m + 25)) < 0.01, m1), 'Gewinn 25 € gutgeschrieben', await ev(m => SIL.G.cur.money - m, m1)); ok(await ev(() => document.body.textContent.includes('gewinnst')), 'Gewinn-Text angezeigt');
  await ev(() => SIL.ui.closeModal());
  // Tagesbonus
  const bonus = await ev(() => {
    const G = SIL.G, J = SIL.jobs, f = SIL.heist.state(); f.shiftDay = -1; G.day = 10; const out = [];
    for (let k = 0; k < 2; k++) { J.active = { d: { id: 'taxi', name: 'Taxi', wage: 12, ranks: ['a', 'b', 'c', 'd'] }, rank: 0, t0: G.day * 1440 + G.min - 120, bonus: 0, tips: 0, sales: 0, perf: [0.8], tasks: [], i: 0, veh: null }; J.end(true); out.push(J.active === null); }
    return { out, shiftDay: f.shiftDay };
  }); ok(bonus.out.every(Boolean) && bonus.shiftDay === 10, 'Tagesbonus nur einmal pro Tag vergeben', bonus);
  ok(errs.length === 0, 'Keine Konsolenfehler', errs.slice(0, 4));
  console.log(fails ? fails + ' FEHLER' : '0 FEHLER'); await b.close(); process.exit(fails ? 1 : 0);
})();
