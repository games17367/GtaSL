// Gibt Konsolenfehler beim Laden aus: node tests/errs.js [query]
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--allow-file-access-from-files'] });
  const pg = await b.newPage({ viewport: { width: 1280, height: 720 } });
  pg.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log(m.type() + ': ' + m.text()); }); pg.on('pageerror', e => console.log('PAGEERROR ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n')));
  await pg.goto('file:///home/claude/sillian-game/index.html?' + (process.argv[2] || ''));
  await pg.waitForTimeout(6000); console.log('ready?', await pg.evaluate(() => !!(window.SIL && SIL.G && SIL.G.ready)));
  await b.close();
})();
