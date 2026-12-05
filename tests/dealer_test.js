/* Autohaus: Gebäude, Showroom, Verkäufer, Kauf/Verkauf, flache Autos, Respawn nach Tod (Online-Leben) */
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
let fails = 0; const ok = (c, m, x) => { console.log((c ? 'OK     ' : 'FEHLER ') + m + (x !== undefined ? ' ' + JSON.stringify(x) : '')); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--allow-file-access-from-files', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1000, height: 640 } }); const errs = [];
  pg.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); }); pg.on('pageerror', e => errs.push('PAGEERROR ' + e.message + ' ' + (e.stack || '').split('\n')[1]));
  await pg.goto('file:///home/claude/sillian-game/index.html?dev=play&house=h1&nocine=1&r3d=1'); await pg.waitForFunction(() => SIL.G && SIL.G.ready && SIL.G.mode === 'play', null, { timeout: 60000 });
  const ev = (f, a) => pg.evaluate(f, a), wait = ms => pg.waitForTimeout(ms);
  await ev(() => { SIL.r3d.setQuality('high'); SIL.G.exitInterior(); });
  const info = await ev(() => { const i = SIL.NPCs.idx.autohaus; return i && { front: !!i.b.front, reachable: i.b.reachable !== false, w: i.b.w, place: i.b.place }; }); ok(info && info.front && info.place === 'autohaus', 'Autohaus-Gebäude steht an der Gewerbestraße', info);
  ok(await ev(() => ['hatch', 'sedan', 'suv', 'sport'].every(t => SIL.draw.carTypes[t] && SIL.vspec(t))), 'Autotypen Kleinwagen/Limousine/SUV/Sportwagen vorhanden');
  const dims = await ev(() => ['hatch', 'sedan', 'suv', 'sport', 'van'].map(t => t + ':' + SIL.draw.carTypes[t].L + 'x' + SIL.draw.carTypes[t].W)); console.log(dims.join(' '));
  // Verkehr: Sportwagen selten
  const mix = await ev(() => { const T = SIL.Traffic; const tr = SIL.G.traffic.sillian; const n = { sport: 0, all: 0 }; for (let i = 0; i < 400; i++) { tr.spawn(false); const c = tr.cars[tr.cars.length - 1]; n.all++; if (c.type === 'sport') n.sport++; } return n; });
  ok(mix.sport > 0 && mix.sport / mix.all < 0.12, 'Sportwagen im Verkehr selten (≈5 %)', mix);
  // Innenraum + Verkäufer
  await ev(() => { const G = SIL.G, i = SIL.NPCs.idx.autohaus; G.min = 10 * 60; G.day = 0; G.tryEnter(i.b, 'autohaus'); }); await wait(800);
  const inn = await ev(() => { const G = SIL.G; for (let k = 0; k < 20; k++) G.update(0.1); return { kind: G.scene.kind, place: G.scene.placeId, npcs: (G.scene.npcs || []).map(n => n.name), x: G.scene.furn.filter(f => f.c === 'X').length }; });
  ok(inn.kind === 'in' && inn.place === 'autohaus', 'Showroom lässt sich betreten', inn);
  ok(inn.x >= 8 && inn.npcs.some(n => /Gruber/.test(n)), 'Showroom hat Ausstellungsautos und Verkäufer Gruber', inn);
  await wait(500); await pg.screenshot({ path: '/tmp/showroom.png' });
  // Katalog / Kauf
  await ev(() => SIL.dealer.open()); await wait(200);
  ok(await ev(() => document.querySelectorAll('#modal .dl-card').length === 5), 'Katalog zeigt 5 Modelle');
  await ev(() => SIL.ui.closeModal());
  ok(!await ev(() => { const c = SIL.dealer.catalog[0]; SIL.G.cur.money = 100; SIL.G.bank.franz = 0; return SIL.dealer.buy(c, '#fff', 'Weiß'); }), 'Kauf ohne Geld abgelehnt');
  await ev(() => { SIL.G.exitInterior(); SIL.G.cur.money = 90000; SIL.G.day = 0; });
  ok(!await ev(() => SIL.dealer.buy(SIL.dealer.catalog[4], '#c21f1f', 'Rot')), 'Sportwagen am Montag nicht auf Lager (selten)');
  const nV = await ev(() => Object.keys(SIL.G.vehicles).length);
  ok(await ev(() => SIL.dealer.buy(SIL.dealer.catalog[2], '#2b4c8a', 'Blau')), 'SUV gekauft');
  const r = await ev(() => { const G = SIL.G, ks = Object.keys(G.vehicles), v = G.vehicles[ks[ks.length - 1]], f = SIL.dealer.front(); return { n: ks.length, type: v.type, owner: v.owner, plate: v.plate, money: G.cur.money, d: Math.round(Math.hypot(v.x - f.x, v.y - f.y)), bought: v.bought }; });
  ok(r.n === nV + 1 && r.type === 'suv' && r.owner === 'franz' && /^LZ \d{3} [A-Z]{2}$/.test(r.plate) && r.bought && Math.abs(r.money - (90000 - 24900 - 180)) < 0.01 && r.d < 450, 'Auto steht zugelassen vor dem Autohaus, Preis abgebucht', r);
  await ev(() => { SIL.G.day = 4; }); ok(await ev(() => SIL.dealer.buy(SIL.dealer.catalog[4], '#c21f1f', 'Rot')), 'Sportwagen am Freitag lieferbar');
  // Auto einsteigbar + speichern/laden
  const snap = await ev(() => { const s = SIL.G.snapshot(); return Object.values(s.veh).filter(v => v.type === 'suv' || v.type === 'sport').length; }); ok(snap === 2, 'Gekaufte Autos im Spielstand', snap);
  const lo = await ev(() => { const G = SIL.G, s = JSON.parse(JSON.stringify(G.snapshot())); const k = Object.keys(G.vehicles).find(k => G.vehicles[k].type === 'sport'); const v = new SIL.Vehicle(Object.assign({ owner: k }, s.veh[k])); return { owner: v.owner, bought: v.bought, price: v.price }; }); ok(lo.owner === 'franz' && lo.bought && lo.price === 54900, 'Besitzer/Kaufdaten bleiben nach Laden erhalten', lo);
  // Verkaufen
  const sv = await ev(() => { const G = SIL.G, k = Object.keys(G.vehicles).find(k => G.vehicles[k].type === 'suv'), m0 = G.cur.money, val = SIL.dealer.sellValue(G.vehicles[k]); const okk = SIL.dealer.sell(k); return { okk, gain: Math.round((G.cur.money - m0) * 100) / 100, val, gone: !G.vehicles[k] }; });
  ok(sv.okk && sv.gone && sv.gain === sv.val && sv.val > 5000 && sv.val < 24900, 'Verkauf: Auto weg, Ankaufspreis gutgeschrieben', sv);
  // Autohändler-Job nutzt das Autohaus
  ok(await ev(() => SIL.NPCs.idx[SIL.jobs.depotId(SIL.jobs.defs.find(d => d.id === 'autohandel'))] === SIL.NPCs.idx.autohaus), 'Autohändler-Job arbeitet im Autohaus');
  // Sichtprüfung 3D: Fahrzeuge verschiedener Größe
  // Tod im Online-Leben → Krankenhaus (Rotes Kreuz), bleibt im Online-Leben
  await ev(() => { SIL.save.setOpt('avatar', Object.assign(SIL.net.defaultAvatar(), { name: 'Testi' })); SIL.life.start({}); }); await wait(400);
  await ev(() => { const G = SIL.G; G.cur.money = 1000; G.cur.needs.thirst = 0; G.cur.health = 0; G.cur.cause = 'thirst'; G.die('thirst'); }); await wait(200);
  const dth = await ev(() => ({ dead: SIL.G.dead, btns: [...document.querySelectorAll('#death button')].map(b => b.textContent), txt: document.getElementById('death').innerText.slice(0, 60) }));
  ok(dth.dead && dth.btns.includes('Im Krankenhaus aufwachen') && !dth.btns.some(t => /Neu beginnen|Spielstand/.test(t)), 'Todes-Bildschirm im Online-Leben bietet Krankenhaus statt Story an', dth);
  await ev(() => [...document.querySelectorAll('#death button')].find(b => /Krankenhaus/.test(b.textContent)).click()); await wait(900);
  const rs = await ev(() => { const G = SIL.G, p = G.curP(), f = SIL.NPCs.idx.rotkreuz.b.front; return { dead: G.dead, life: !!G.flags.life, scene: G.scene.kind, d: Math.round(Math.hypot(p.x - f.x, p.y - f.y)), hp: G.cur.health, money: G.cur.money, thirst: G.cur.needs.thirst, name: SIL.data.chars.franz.name, hud: !document.getElementById('hud') || !document.getElementById('hud').classList.contains('hidden') }; });
  ok(!rs.dead && rs.life && rs.scene === 'out' && rs.d < 120 && rs.hp >= 50 && rs.thirst > 50 && rs.money === 900 && rs.name === 'Testi', 'Respawn vor Rotes Kreuz, Behandlung 100 €, Online-Leben bleibt', rs);
  await ev(() => { for (let i = 0; i < 40; i++) SIL.G.update(0.25); }); ok(await ev(() => !SIL.G.dead && SIL.G.mode === 'play'), 'Spiel läuft nach dem Respawn weiter');
  console.log('JS-Fehler:', errs.length ? errs : 'keine'); if (errs.length) fails++;
  await b.close(); process.exit(fails ? 1 : 0);
})();
