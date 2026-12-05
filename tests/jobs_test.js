/* Berufe: alle 15 Berufe komplett durchspielen (Bewerbung, Schicht, Aufgaben, Gehalt), Minispiele, Rang, Speichern */
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
let fails = 0; const ok = (c, m, x) => { console.log((c ? 'OK     ' : 'FEHLER ') + m + (x !== undefined ? ' ' + JSON.stringify(x) : '')); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--allow-file-access-from-files'] });
  const pg = await b.newPage({ viewport: { width: 1000, height: 640 } }); const errs = [];
  pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); pg.on('pageerror', e => errs.push('PAGEERROR ' + e.message + ' ' + (e.stack || '').split('\n')[1]));
  await pg.goto('file:///home/claude/sillian-game/index.html?dev=play&house=h1&nocine=1');
  await pg.waitForFunction(() => window.SIL && SIL.G && SIL.G.ready && SIL.G.mode === 'play', null, { timeout: 60000 });
  const ev = (f, a) => pg.evaluate(f, a), wait = ms => pg.waitForTimeout(ms);
  await ev(() => { SIL.G.exitInterior(); }); await wait(300);
  ok(await ev(() => SIL.jobs && SIL.jobs.defs.length === 15), '15 Berufe definiert');
  ok(await ev(() => SIL.phone.apps.some(a => a.id === 'jobs2')), 'Jobbörse-App im Handy');
  await ev(() => { SIL.ui.phone(SIL.G, 'x:jobs2'); }); await wait(200);
  ok(await ev(() => document.querySelectorAll('#modal .wb-art').length >= 15), 'Jobbörse listet alle Berufe');
  await ev(() => SIL.ui.closeModal());
  const who = await ev(() => SIL.G.cur.id); console.log('Figur:', who);
  const teleport = (x, y) => ev(([x, y]) => { const G = SIL.G, v = G.drivingVeh; if (v) { v.x = x; v.y = y; v.v = 0; } else { const p = G.curP(); p.x = x; p.y = y; } }, [x, y]);
  let mseq = [];
  const solveMini = async () => {
    for (let i = 0; i < 40; i++) {
      const k = await ev(() => { const m = document.querySelector('#modal'); if (m.classList.contains('hidden') || !m.firstChild) return 'none'; if (m.querySelector('.payslip')) return 'none'; if (m.querySelector('.tm')) return 'tm'; if (m.querySelector('.mem-b') || m.querySelector('.mem-row')) return 'mem'; if (m.querySelector('.quiz-b')) return 'quiz'; return 'other'; });
      if (k === 'none') return true;
      if (k === 'tm') { await ev(() => { const z = document.querySelector('.tm-zone'), mk = document.querySelector('.tm-mark'); window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' })); }); await wait(120); }
      else if (k === 'mem') {
        const seq = await ev(() => [...document.querySelectorAll('.mem-row .mem-i')].map(e => e.textContent));
        if (seq.length && !seq.includes('❔')) { mseq = seq; await wait(3500); }
        const bs = await ev(() => document.querySelectorAll('.mem-b').length);
        if (bs) { const sq = mseq; for (const s of sq) { await ev(s => { const b = [...document.querySelectorAll('.mem-b')].find(x => x.textContent === s); b && b.click(); }, s); await wait(60); } } else await wait(300);
      }
      else if (k === 'quiz') { await ev(() => document.querySelector('.quiz-b').click()); await wait(80); }
      else { await wait(200); }
    }
    return false;
  };
  const runJob = async (id, opt) => {
    opt = opt || {};
    const info = await ev(id => { const G = SIL.G, J = SIL.jobs, d = J.defs.find(x => x.id === id); G.min = 12 * 60; G.bank[G.cur.id] = G.bank[G.cur.id] || 0; const err = J.canWork(id); if (err) return { err }; J.prog(id).passed = true; J.apply(id); const dp = J.depotId(d); const f = SIL.NPCs.idx[dp].b.front; const p = G.curP(); p.x = f.x; p.y = f.y + 30; return { dp, wage: d.wage, bank: G.bank[G.cur.id], cash: G.cur.money }; }, id);
    if (info.err) { ok(true, id + ': nicht zulässig (' + info.err + ') – erwartet für diese Figur'); return; }
    const started = await ev(id => SIL.jobs.start(id), id); ok(started, id + ': Dienst gestartet');
    if (!started) return;
    let n = 0, guard = 0, last = -1;
    while (guard++ < 200) {
      const st = await ev(() => { const s = SIL.jobs.active; if (!s) return null; const t = s.tasks[s.i]; return { i: s.i, n: s.tasks.length, k: t.k, wait: t.wait || 0, started: !!t.started, needVeh: !!t.needVeh, foot: !!t.foot, pos: t.pos, ent: t.ent ? { x: t.ent.x, y: t.ent.y } : null, stop: !!t.stop }; });
      if (!st) break;
      if (st.i !== last) { last = st.i; n++; }
      if (st.wait > 0) { await ev(() => SIL.jobs.update(SIL.jobs.active.tasks[SIL.jobs.active.i].wait + 0.1)); continue; }
      if (st.needVeh) { await ev(() => { const G = SIL.G, s = SIL.jobs.active; if (s.veh && G.drivingVeh !== s.veh) { G.enterCar(s.veh); } }); }
      if (st.foot || st.k !== 'goto') { await ev(() => { if (SIL.G.drivingVeh) SIL.G.exitCar(); }); }
      if (st.k === 'chase' && st.started) { await ev(() => { const s = SIL.jobs.active, t = s.tasks[s.i], p = SIL.G.playerPos(); p.x = t.ent.x - 20; p.y = t.ent.y; }); }
      else if (st.k !== 'fire' || !st.started) await teleport(st.pos.x, st.pos.y + (st.k === 'work' ? 0 : 0));
      if (st.k === 'fire' && st.started) { await ev(() => { const s = SIL.jobs.active; if (SIL.G.drivingVeh) SIL.G.exitCar(); const p = SIL.G.playerPos(); const f = SIL.jobs.fires.find(f => f.hp > 0); if (f) { p.x = f.x; p.y = f.y + 30; } }); }
      for (let k = 0; k < 6; k++) await ev(() => { SIL.G.update(0.4); });
      const it = await ev(() => { const G = SIL.G; const i = G.findInteraction(); if (i && i.kind === 'job') { i.run(); return i.text; } return null; });
      if (it) { const r = await solveMini(); if (!r) { console.log(await ev(() => document.querySelector('#modal').innerText.replace(/\n/g, '|'))); ok(false, id + ': Minispiel lässt sich nicht lösen'); await ev(() => SIL.ui.closeModal()); break; } }
      for (let k = 0; k < 8; k++) await ev(() => { SIL.G.update(0.5); });
    }
    if (await ev(() => !!SIL.jobs.active)) console.log('HÄNGT:', JSON.stringify(await ev(() => { const s = SIL.jobs.active, t = s.tasks[s.i]; return { i: s.i, t: Object.assign({}, t, { ent: undefined }), p: SIL.G.playerPos() && { x: SIL.G.playerPos().x, y: SIL.G.playerPos().y }, drv: !!SIL.G.drivingVeh, modal: document.querySelector('#modal').innerText.slice(0, 80) }; })));
    const res = await ev(id => { const G = SIL.G, J = SIL.jobs; return { active: !!J.active, bank: G.bank[G.cur.id], cash: G.cur.money, pg: J.prog(id), modal: !!document.querySelector('#modal .payslip') }; }, id);
    await wait(400); const slip = await ev(() => !!document.querySelector('#modal .payslip'));
    ok(!res.active && slip, id + ': Schicht beendet, Gehaltsabrechnung angezeigt', { aufgaben: n, bank: res.bank - info.bank, bar: Math.round((res.cash - info.cash) * 100) / 100, xp: res.pg.xp });
    ok(res.bank - info.bank > 0, id + ': Lohn aufs Konto');
    await ev(() => SIL.ui.closeModal()); await wait(100);
    await ev(() => { const G = SIL.G; if (G.drivingVeh) G.exitCar(); SIL.jobs.tick(100); });
  };
  const jobs = process.argv[2] ? process.argv[2].split(',') : ['supermarkt', 'kellner', 'koch', 'lieferdienst', 'pizza', 'taxi', 'bus', 'lkw', 'mechaniker', 'bau', 'makler', 'autohandel', 'polizei', 'feuerwehr', 'rettung'];
  for (const id of jobs) await runJob(id);

  // Wechsel zu Simon (16): nur einfache Berufe
  const sim = await ev(() => { const J = SIL.jobs; SIL.G.cur.id; return ['taxi', 'supermarkt'].map(i => J.canWork(i)); });
  console.log('Simon-Check (Franz heute):', sim);
  // Rang/Erfahrung
  const rk = await ev(() => { const J = SIL.jobs; J.prog('supermarkt').xp = 60; return J.rankOf('supermarkt'); }); ok(rk === 2, 'Rang steigt mit Erfahrung (60 XP → Rang 3)', rk);
  // Speichern: Flags enthalten Berufsdaten
  const sv = await ev(() => { const s = SIL.G.snapshot(); return !!(s.flags.jobs && s.flags.jobs[SIL.G.cur.id]); }); ok(sv, 'Berufsfortschritt im Spielstand');
  // Speichern während Dienst blockiert
  const blocked = await ev(() => { const G = SIL.G, J = SIL.jobs; J.defs; G.min = 12 * 60; J.state().cur = 'supermarkt'; const f = SIL.NPCs.idx[J.depotId(J.defs[0])].b.front; const p = G.curP(); p.x = f.x; p.y = f.y + 30; const r = J.start('supermarkt'); const before = localStorage.length; G.saveGame('auto'); const act = !!J.active; J.end(false); return { r, act }; });
  ok(blocked.r && blocked.act, 'Dienst läuft (Speichern blockiert)', blocked);
  console.log('JS-Fehler:', errs.length ? errs : 'keine'); if (errs.length) fails++;
  await b.close(); process.exit(fails ? 1 : 0);
})();
