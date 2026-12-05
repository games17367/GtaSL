/* GELD-WEGE (nur Online-Leben): 
   ILLEGAL – Bankraub: Waffe + Brecheisen vom Schwarzmarkt (Handy-Browser: schwarzmarkt.onion), Überfall am Schalter, stiller Alarm (~80 s),
     Kasse / Geldautomaten / Tresor leeren, rechtzeitig fliehen (sonst Festnahme, Beute weg), danach Fahndung. Bank danach 2 Tage gesperrt.
   LEGAL – Tagesbonus (+40 % auf die erste abgeschlossene Schicht jedes Tages) und Rubbellose (Glücksspiel: im Schnitt ca. 85 % Auszahlung,
     selten große Gewinne – das ist Unterhaltung, kein verlässliches Einkommen). */
(function () {
  'use strict';
  const SIL = window.SIL, U = SIL.util, h = U.h, S = SIL.Sim, ui = SIL.ui;
  const g = () => SIL.G, dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), eur = n => S.fmt(Math.round(n * 100) / 100);
  const H = SIL.heist = { active: null, ch: null };
  const on = () => !!(SIL.life && SIL.life.on(g()));
  const rnd = (a, b) => Math.round(a + Math.random() * (b - a));
  const CFG = { alarm: 80, kasse: { t: 5, lo: 1200, hi: 2800 }, atm: { t: 10, lo: 700, hi: 1400 }, vault: { t: 18, lo: 6000, hi: 12000 }, heatMask: 70, heatNoMask: 130, cooldownDays: 2, fine: 450 };
  H.CFG = CFG;

  /* ---------- Gegenstände ---------- */
  const I = SIL.data.items;
  I.pistole = { name: 'Pistole (Schreckschuss-Optik)', icon: '🔫', type: 'key', price: 1800, fx: {}, illegal: true, desc: 'Illegal. Wer damit erwischt wird, hat Ärger.' };
  I.sturmhaube = { name: 'Sturmhaube', icon: '🥷', type: 'key', price: 45, fx: {}, illegal: true, desc: 'Verdeckt dein Gesicht – die Fahndung nach einem Überfall fällt geringer aus.' };
  I.brecheisen = { name: 'Brecheisen', icon: '🔨', type: 'key', price: 70, fx: {}, illegal: true, desc: 'Für Geldautomaten und Tresortüren.' };
  I.rubbellos = { name: 'Rubbellos', icon: '🎟️', type: 'misc', price: 5, fx: {}, desc: 'Aufrubbeln und hoffen. Glücksspiel – im Schnitt verlierst du.' };
  SIL.lifeItems = (SIL.lifeItems || []).concat(['rubbellos']);
  for (const k of ['spar', 'billa', 'hofer', 'mpreis', 'tank']) if (SIL.data.shops[k] && !SIL.data.shops[k].includes('rubbellos')) SIL.data.shops[k].push('rubbellos');
  const has = id => S.has(g().cur, id);
  const fl = () => { const f = g().flags; return f.heist || (f.heist = { hit: {}, tip: false, stats: { raids: 0, loot: 0, busted: 0 }, scratch: { n: 0, spent: 0, won: 0 }, shiftDay: -1 }); };
  H.state = fl;

  /* ---------- Schwarzmarkt (Handy-Browser) ---------- */
  SIL.phone.sites['schwarzmarkt.onion'] = { title: '…', hidden: true, render(G, nav) {
    const c = G.cur; if (!on()) return h('div', {}, h('h3', {}, '404 – Seite nicht gefunden'), h('p', { class: 'muted' }, 'Diese Adresse gibt es im Silnet nicht (oder noch nicht).'));
    const o = h('div', {}, h('h3', {}, '🕶 Schwarzmarkt'), h('p', { class: 'muted' }, 'Nur Barzahlung. Übergabe sofort im Briefkasten. Keine Fragen. Bargeld: ' + eur(c.money)));
    for (const id of ['pistole', 'sturmhaube', 'brecheisen']) { const it = I[id]; o.appendChild(h('div', { class: 'good' }, h('span', { class: 'ic' }, it.icon), h('span', { class: 'nm' }, it.name + (has(id) ? ' (hast du)' : ''), h('small', {}, eur(it.price) + ' – ' + it.desc)), h('button', { class: 'btn sm', onclick: () => { if (!S.pay(c, it.price)) { ui.toast('Nur Barzahlung – du hast zu wenig Bargeld dabei.', 'bad'); SIL.audio.sfx('error'); return; } S.give(c, id, 1); SIL.audio.sfx('buy'); ui.toast(it.name + ' liegt in deiner Tasche.', 'info'); nav('schwarzmarkt.onion'); } }, 'Kaufen'))); }
    o.appendChild(h('p', { class: 'muted' }, 'Hinweis: Ein Überfall ist eine Straftat. Im Spiel droht dir Festnahme, Geldstrafe und die Beschlagnahmung deiner Beute.'));
    return o; } };
  SIL.phone.sites['404'] = SIL.phone.sites['404'] || {};

  /* ---------- Banküberfall ---------- */
  const bankSc = () => { const sc = g().scene; return sc && sc.kind === 'in' && sc.def && sc.def.t === 'bank' ? sc : null; };
  const targets = sc => {
    const out = []; let n = 0;
    for (const f of sc.furn) { const x = f.x + 20, y = f.y + 24; if (f.c === 'A') out.push({ id: 'atm' + (n++), kind: 'atm', x, y, label: 'Geldautomat aufbrechen', needs: 'brecheisen' }); else if (f.c === 'X') out.push({ id: 'vault', kind: 'vault', x, y, label: 'Tresortür aufbrechen', needs: 'brecheisen' }); }
    const cn = sc.furn.filter(f => f.c === 'C'); if (cn.length) { const f = cn[Math.min(cn.length - 1, 2)]; out.push({ id: 'kasse', kind: 'kasse', x: f.x + 20, y: f.y + 40, label: 'Kasse leeren lassen', needs: null }); }
    return out;
  };
  H.cooling = pid => { const d = fl().hit[pid]; return d != null && g().day - d < CFG.cooldownDays; };
  H.start = function () {
    const G = g(), sc = bankSc(); if (!sc || H.active || !on()) return;
    if (!has('pistole')) { ui.toast('Ohne Waffe ist das nur ein dummer Scherz. (Schwarzmarkt im Handy-Browser …)', 'bad'); return; }
    if (SIL.police.arrestBusy || G.cine) return;
    const mask = has('sturmhaube');
    H.active = { pid: sc.placeId, t: 0, alarm: CFG.alarm, loot: 0, done: {}, prog: {}, mask, tg: targets(sc), start: G.day * 1440 + G.min };
    H.ch = null; const f = fl(); f.hit[sc.placeId] = G.day; f.stats.raids++;
    try { const n = (sc.npcs || [])[0]; if (n) n.say('Bitte … nicht schießen!', 4); } catch (e) { /* */ }
    ui.toast('ÜBERFALL! Der stille Alarm läuft – in ' + CFG.alarm + ' s ist die Polizei da. Raffe zusammen, was geht, und hau ab!', 'bad'); SIL.audio.sfx('fine'); hud(true); G.cam.shake && G.cam.shake(2);
  };
  H.reset = function () { H.active = null; H.ch = null; hud(false); };
  const targetNear = () => { const A = H.active; if (!A) return null; const p = g().playerPos(); let b = null, bd = 62; for (const t of A.tg) { if (A.done[t.id]) continue; const d = dist(t, p); if (d < bd) { bd = d; b = t; } } return b; };
  H.update = function (dt) {
    const G = g(); if (!on() || G.mode !== 'play') return;
    // Tipp-SMS einmalig
    const f = fl(); if (!f.tip && G.day >= 1 && !G.cine) { f.tip = true; G.addSms('Unbekannt', 'Wer schnelles Geld braucht und keine Fragen mag: schwarzmarkt.onion – im Silnet-Browser eintippen. Nachricht danach löschen.'); }
    const A = H.active; if (!A) return;
    if (!bankSc()) { H.reset(); return; }
    A.t += dt; A.alarm -= dt;
    if (H.ch) {
      const t = H.ch.t, p = G.playerPos();
      if (dist(t, p) > 76) { ui.toast('Abgebrochen – du bist zu weit weg.', 'info'); H.ch = null; }
      else { A.prog[t.id] = (A.prog[t.id] || 0) + dt; const need = CFG[t.kind].t; if (t.kind !== 'kasse' && Math.random() < dt * 4) SIL.audio.sfx('click'); if (A.prog[t.id] >= need) { const v = rnd(CFG[t.kind].lo, CFG[t.kind].hi); A.loot += v; A.done[t.id] = true; H.ch = null; ui.toast('+ ' + eur(v) + ' Beute (' + (t.kind === 'kasse' ? 'Kasse' : t.kind === 'vault' ? 'Tresor' : 'Geldautomat') + ')', 'good'); SIL.audio.sfx('buy'); } }
    }
    if (A.alarm <= 0) { H.busted(); return; }
    hud(true);
  };
  H.interaction = function () {
    const A = H.active; if (!A || H.ch) return null; const t = targetNear(); if (!t) return null;
    if (t.needs && !has(t.needs)) return { kind: 'heist', t, blocked: true, text: 'Dafür brauchst du ein ' + I[t.needs].name };
    const done = A.prog[t.id] || 0; return { kind: 'heist', t, text: 'E: ' + t.label + (done > 0 ? ' (weiter)' : '') };
  };
  H.use = function (it) { if (it.blocked) { ui.toast(it.text + ' – Schwarzmarkt im Handy.', 'bad'); SIL.audio.sfx('error'); return; } if (!H.active) return; H.ch = { t: it.t }; ui.toast(it.t.kind === 'kasse' ? 'Die Kassiererin füllt zitternd den Beutel …' : 'Du setzt das Brecheisen an … bleib in der Nähe!', 'info'); };
  H.exitCheck = function () { // Spieler verlässt die Bank
    const A = H.active; if (!A) return; const G = g(), P = SIL.police, pos = G.playerPos(); const loot = A.loot, mask = A.mask; const f = fl();
    H.reset();
    if (loot > 0) { S.earn(G.cur, loot); f.stats.loot += loot; }
    P.raise(loot > 0 ? (mask ? CFG.heatMask : CFG.heatNoMask) : 45, pos, true);
    ui.toast(loot > 0 ? 'Du bist mit ' + eur(loot) + ' Beute raus! Die Polizei ist alarmiert – verschwinde!' : 'Du bist ohne Beute abgehauen – die Polizei sucht dich trotzdem.', loot > 0 ? 'good' : 'info');
  };
  H.busted = function () {
    const G = g(), P = SIL.police, A = H.active; if (P.arrestBusy || G.cine || !A) return; P.arrestBusy = true; const f = fl(); f.stats.busted++; const lost = A.loot; H.reset();
    const c = G.cur; if (has('pistole')) S.take(c, 'pistole'); const fine = CFG.fine + Math.round(lost * 0.1);
    try { SIL.audio.siren && SIL.audio.siren(true, 0.5); } catch (e) { /* */ }
    const station = G.scenes.sillian.map.buildings.find(b => b.place === 'polizei');
    ui.toast('Die Polizei stürmt die Bank!', 'bad');
    G.playCine([
      { at: 'player', zoom: 1.7, dur: 3, who: 'Polizist', text: '„Polizei! Waffe fallen lassen! Hände hoch!“', hit: 'sting', shake: 3 },
      { black: true, card: 'FESTGENOMMEN', cardSub: 'Bewaffneter Raubüberfall', dur: 2.6, at: 'player', zoom: 1.2, sfx: 'door', fn: () => { try { G.exitInterior(); } catch (e) { /* */ } P.processArrest(station, null); } },
      { at: 'player', zoom: 1.5, dur: 4.2, who: 'Beamter', text: '„Bankraub … Die Beute (' + eur(lost) + ') ist beschlagnahmt, die Waffe auch. Dazu ' + eur(fine) + ' Strafe.“' },
      { at: 'player', zoom: 1.5, dur: 3, who: 'Beamter', text: '„Sie können gehen. Das war Ihr erster und letzter Versuch. Hoffen wir.“', fn: () => P.payFine(fine) }
    ], () => { const gg = g(); try { gg.exitInterior(); } catch (e) { /* */ } const pp = gg.curP(); pp.armsUp = false; P.arrestBusy = false; P.catchT = 0; P.boxT = 0; gg.cam.snap(pp.x, pp.y); ui.toast('Du bist wieder frei. Beute weg, Strafe ' + eur(fine) + '.', 'info'); });
  };

  /* ---------- HUD ---------- */
  let box = null;
  function hud(show) {
    const A = H.active; if (!show || !A) { if (box) box.style.display = 'none'; return; }
    if (!box) { box = h('div', { id: 'heisthud', style: 'position:fixed;left:50%;top:64px;transform:translateX(-50%);z-index:30;background:rgba(120,10,10,.82);border:2px solid #ff4a3a;color:#fff;padding:6px 12px;border-radius:8px;font:600 14px system-ui;text-align:center;pointer-events:none;min-width:200px' }); document.body.appendChild(box); }
    const pulse = Math.floor(A.t * 3) % 2 ? '#ff4a3a' : '#7a0a0a'; box.style.display = 'block'; box.style.borderColor = pulse;
    const ch = H.ch, pr = ch ? Math.min(1, (A.prog[ch.t.id] || 0) / CFG[ch.t.kind].t) : 0;
    box.innerHTML = '🚨 Polizei in ' + Math.max(0, Math.ceil(A.alarm)) + ' s &nbsp;·&nbsp; Beute ' + eur(A.loot) + (ch ? '<div style="margin-top:4px;height:8px;background:#400;border-radius:4px;overflow:hidden"><div style="height:8px;width:' + Math.round(pr * 100) + '%;background:#ffd24a"></div></div>' : '');
  }

  /* ---------- Rubbellos ---------- */
  const TABLE = [[11, 5], [6, 10], [2.5, 25], [1.2, 100], [0.08, 1000], [0.01, 5000]];  // [Wahrscheinlichkeit %, Gewinn]
  H.TABLE = TABLE;
  H.roll = () => { let r = Math.random() * 100, a = 0; for (const [p, w] of TABLE) { a += p; if (r < a) return w; } return 0; };
  H.scratch = function () {
    const G = g(), c = G.cur; if (!S.has(c, 'rubbellos')) return false; S.take(c, 'rubbellos'); const win = H.roll(), f = fl().scratch; f.n++; f.spent += I.rubbellos.price; f.won += win;
    const sym = ['🍀', '⭐', '🍒', '🔔', '💎', '🍋'], pickS = () => sym[Math.floor(Math.random() * sym.length)];
    let s3; if (win > 0) { const x = pickS(); s3 = [x, x, x]; } else { do { s3 = [pickS(), pickS(), pickS()]; } while (s3[0] === s3[1] && s3[1] === s3[2]); }
    const seen = [false, false, false]; const res = h('div', { style: 'margin-top:10px;min-height:28px;font-weight:700' });
    const cells = s3.map((x, i) => h('button', { class: 'btn big', style: 'font-size:34px;width:78px;height:78px;margin:4px', onclick: e => { if (seen[i]) return; seen[i] = true; e.target.textContent = x; SIL.audio.sfx('click'); if (seen.every(Boolean)) { if (win > 0) { S.earn(c, win); res.textContent = '🎉 Dreimal ' + x + ' – du gewinnst ' + eur(win) + '!'; SIL.audio.sfx('buy'); } else res.textContent = 'Leider nichts. Nächstes Mal.'; } } }, '▒'));
    ui.modal('🎟️ Rubbellos', h('div', { style: 'text-align:center' }, h('p', { class: 'muted' }, 'Rubble alle drei Felder frei. Dreimal dasselbe Symbol gewinnt.'), h('div', {}, ...cells), res, h('p', { class: 'muted' }, 'Bisher: ' + f.n + ' Lose · ' + eur(f.spent) + ' ausgegeben · ' + eur(f.won) + ' gewonnen')), { onClose: () => setTimeout(() => { try { if (g().mode === 'play') ui.inventory(g()); } catch (e) { /* */ } }, 0) });
    return true;
  };
  const baseUse = S.use; S.use = function (c, id) { if (id === 'rubbellos') { if (!on()) return false; setTimeout(() => H.scratch(), 0); return false; } return baseUse.apply(S, arguments); };

  /* ---------- Tagesbonus auf die erste Schicht des Tages ---------- */
  (function () {
    const J = SIL.jobs; if (!J) return; const baseEnd = J.end;
    J.end = function (finished) {
      const s = J.active, G = g();
      if (s && finished && on()) { const f = fl(); if (f.shiftDay !== G.day) { f.shiftDay = G.day; const hrs = Math.max(1, Math.min(8, (G.day * 1440 + G.min - s.t0) / 60)), rm = [1, 1.2, 1.5, 1.9][s.rank] || 1, extra = Math.round(s.d.wage * hrs * rm * 0.4 * 100) / 100; s.bonus = (s.bonus || 0) + extra; setTimeout(() => ui.toast('☀️ Tagesbonus für die erste Schicht des Tages: +' + eur(extra), 'good'), 900); } }
      return baseEnd.apply(J, arguments);
    };
  })();

  /* ---------- Einhängen ---------- */
  const G = SIL.G;
  const baseFind = G.findInteraction; G.findInteraction = function () { if (H.active && G.mode === 'play') { const it = H.interaction(); if (it) return it; } return baseFind.apply(G, arguments); };
  const baseInteract = G.interact; G.interact = function () { const it = G._it; if (it && it.kind === 'heist' && !G.enterAnim) { H.use(it); return; } return baseInteract.apply(G, arguments); };
  const baseUseObj = G.useObject; G.useObject = function (o) {
    if (on() && !H.active && G.scene && G.scene.kind === 'in' && o.act === 'counter' && bankSc()) {
      const e = [{ name: 'Normal am Schalter bedienen', btn: 'Sprechen', go: () => { ui.closeModal(); baseUseObj.call(G, o); return false; } }, { name: '🔫 Überfall starten', sub: has('pistole') ? 'Hohes Risiko. Stiller Alarm ' + CFG.alarm + ' s. Beute: Kasse, Automaten, Tresor.' : 'Du brauchst eine Waffe (Schwarzmarkt).', btn: 'Los!', go: () => { ui.closeModal(); setTimeout(() => H.start(), 50); return false; } }];
      ui.menu('Schalter', e, G); return;
    }
    return baseUseObj.apply(G, arguments);
  };
  const baseSpecial = G.specialMenu; G.specialMenu = function (kind) { if (kind === 'vault') { ui.toast(H.active ? 'Die Tresortür ist massiv – mit einem Brecheisen kommst du ran.' : 'Die Tresortür der Bank. Zeitschloss, hier kommt man nicht einfach rein.', 'info'); return; } return baseSpecial.apply(G, arguments); };
  const baseObjText = G.objText; G.objText = function (o) { if (o.act === 'special' && o.special === 'vault') return 'E: Tresortür'; return baseObjText.apply(G, arguments); };
  const baseExit = G.exitInterior; G.exitInterior = function () { const was = H.active; const r = baseExit.apply(G, arguments); if (was) { try { H.exitCheck(); } catch (e) { console.error(e); } } return r; };
  const baseSwitch = G.switchMap; G.switchMap = function () { if (H.active) H.reset(); return baseSwitch.apply(G, arguments); };
  const baseTry = G.tryEnter; G.tryEnter = function (b, pid) { const pl = SIL.data.places[pid]; if (on() && pl && pl.interior === 'bank' && H.cooling(pid)) { ui.toast(pl.name + ': Polizeiabsperrung nach dem Überfall – geschlossen.', 'bad'); SIL.audio.sfx('error'); return; } return baseTry.apply(G, arguments); };
  const baseUpd = G.update; G.update = function (dt) { baseUpd.apply(G, arguments); try { H.update(dt); } catch (e) { console.error(e); } };
})();
