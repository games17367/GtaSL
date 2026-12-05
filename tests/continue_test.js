// Test: Titel -> Neues Spiel (ohne Film) -> speichern -> Seite neu laden -> "Weiterspielen" -> Menü weg, Spiel läuft
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--allow-file-access-from-files'] });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } });
  const pg = await ctx.newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const url = 'file:///home/claude/sillian-game/index.html?nocine=1';
  let ok = true; const chk = (n, c) => { console.log(c ? 'OK    ' : 'FEHLER', n); if (!c) ok = false; };
  await pg.goto(url); await pg.waitForFunction(() => SIL.G && SIL.G.ready, null, { timeout: 60000 });
  await pg.evaluate(() => SIL.G.startNew(SIL.G.scenes.sillian.map.candidates[0]));
  await pg.waitForTimeout(1500);
  await pg.evaluate(() => SIL.G.saveGame('auto'));
  const min0 = await pg.evaluate(() => SIL.G.min);
  await pg.goto(url); await pg.waitForFunction(() => SIL.G && SIL.G.ready, null, { timeout: 60000 });
  await pg.waitForTimeout(800);
  const btn = pg.locator('button', { hasText: 'Weiterspielen' }); chk('Button Weiterspielen sichtbar', await btn.count() > 0);
  await btn.first().click(); await pg.waitForTimeout(1500);
  chk('Kein Modal offen', await pg.evaluate(() => SIL.ui.modalOpen === 0 || !SIL.ui.modalOpen));
  chk('Titelmenü weg', await pg.evaluate(() => !document.querySelector('#modal .btn') || getComputedStyle(document.querySelector('#modal')).display === 'none' || document.querySelector('#modal').children.length === 0));
  chk('Spieler existiert', await pg.evaluate(() => !!SIL.G.curP()));
  const p0 = await pg.evaluate(() => { const p = SIL.G.curP(); return [p.x, p.y]; });
  await pg.keyboard.down('KeyD'); await pg.waitForTimeout(800); await pg.keyboard.up('KeyD');
  const p1 = await pg.evaluate(() => { const p = SIL.G.curP(); return [p.x, p.y]; });
  chk('Figur bewegt sich nach Laden', Math.abs(p1[0] - p0[0]) + Math.abs(p1[1] - p0[1]) > 5);
  await pg.screenshot({ path: '/tmp/continue.png' });
  console.log(errs.length ? errs.join('\n') : 'Keine Konsolenfehler'); if (errs.length) ok = false;
  console.log(ok ? 'ALLE WEITERSPIELEN-PRÜFUNGEN BESTANDEN' : 'FEHLGESCHLAGEN'); await b.close(); process.exit(ok ? 0 : 1);
})();
