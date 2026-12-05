// Test: Musik-Scheduler (alle Stücke), Effekte, Sprach-Profile, Navi-Route, Auto-Kollision
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required'] });
  const pg = await (await b.newContext({ viewport: { width: 1000, height: 600 } })).newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  let ok = true; const chk = (n, c, x) => { console.log(c ? 'OK    ' : 'FEHLER', n, x === undefined ? '' : x); if (!c) ok = false; };
  await pg.goto('file:///home/claude/sillian-game/index.html?nocine=1'); await pg.waitForFunction(() => SIL.G && SIL.G.ready, null, { timeout: 60000 });
  await pg.evaluate(() => { SIL.ui.closeModal(); SIL.G.startNew(SIL.G.scenes.sillian.map.candidates[0]); SIL.audio.init(); SIL.music.start(); });
  chk('AudioContext läuft', await pg.evaluate(() => !!SIL.audio.ctx && SIL.audio.ctx.state !== 'closed'), await pg.evaluate(() => SIL.audio.ctx && SIL.audio.ctx.state));
  // Pegel messen
  await pg.evaluate(() => { const A = SIL.audio; A.an = A.ctx.createAnalyser(); A.an.fftSize = 2048; A.master.connect(A.an); });
  for (const name of ['title', 'explore', 'night', 'tense', 'epic', 'sad']) {
    await pg.evaluate(n => { SIL.audio.setEnabled(true); SIL.music.play(n, { ramp: 4 }); }, name); await pg.waitForTimeout(3500);
    const peak = await pg.evaluate(() => { const A = SIL.audio, d = new Float32Array(2048); let pk = 0; for (let k = 0; k < 6; k++) { A.an.getFloatTimeDomainData(d); for (const v of d) pk = Math.max(pk, Math.abs(v)); } return pk; });
    chk('Musik ' + name + ' erzeugt Signal', peak > 0.002, peak.toFixed(3));
  }
  for (const n of ['boom', 'sting', 'riser', 'whoosh', 'thunder', 'carstart', 'siren', 'wind', 'ring']) await pg.evaluate(n => SIL.audio.sfx(n), n);
  await pg.waitForTimeout(800);
  chk('Keine Sprachausgabe mehr im Spiel', await pg.evaluate(() => !SIL.voice));
  // Navi-Route
  await pg.evaluate(() => { const G = SIL.G; G.exitInterior(); G.setGps('baeckerei'); });
  await pg.waitForTimeout(1800);
  const rt = await pg.evaluate(() => { const r = SIL.G.route; return r && r.pts ? r.pts.length : 0; });
  chk('Navi-Route berechnet', rt > 3, rt + ' Punkte');
  chk('GPS-Leiste klein (nicht mittig oben)', await pg.evaluate(() => { const e = document.getElementById('gps'), r = e.getBoundingClientRect(); return r.left > innerWidth * 0.5 && r.height < 30; }));
  await pg.screenshot({ path: '/tmp/nav.png' });
  // Auto an Verkehr vorbeifahren: Gegenverkehr-Spur
  const res = await pg.evaluate(() => new Promise(resolve => {
    const G = SIL.G, tr = G.traffic.sillian, m = G.scenes.sillian.map, hw = m.routes.b100.hw; const v = G.vehicles.franz; G.drivingVeh = v; v.parked = false;
    // Spieler startet rechts, Gegenverkehr in Gegenspur
    const x0 = 3000; v.x = x0; v.y = m.b100y(x0) + hw * 0.45 + 2; v.a = 0; v.v = 0; G.curP().loc = { s: 'out', map: 'sillian' }; G.cur.loc = { s: 'out', map: 'sillian' };
    for (const c of tr.cars) { c.s = -9999; c.x = -9999; c.y = -9999; }
    const c = tr.cars[0]; c.dir = -1; c.s = x0 + 600; c.v = c.vmax; c.type = 'hatch'; c.L = 70; c.W = 36;
    let crashes = 0, t = 0; const old = G.onCrash; G.onCrash = () => { crashes++; };
    const down = SIL.input.down; down.KeyW = true; const iv = setInterval(() => { t += 0.1; if (t > 8) { clearInterval(iv); down.KeyW = false; G.onCrash = old; resolve({ crashes, x: v.x, kmh: Math.round(v.kmh) }); } }, 100);
  }));
  chk('Vorbeifahren an Gegenverkehr ohne Unfall', res.crashes === 0 && res.x > 3300, JSON.stringify(res));
  console.log(errs.length ? errs.join('\n') : 'Keine Konsolenfehler'); if (errs.length) ok = false;
  console.log(ok ? 'ALLE AUDIO/NAVI-PRÜFUNGEN BESTANDEN' : 'FEHLGESCHLAGEN'); await b.close(); process.exit(ok ? 0 : 1);
})();
