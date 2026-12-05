/* ONLINE-LEBEN: eigenes Leben ohne Story. Start: Bahnhof Sillian, wenig Bargeld, kein Zuhause, keine Familie, keine Missionen.
   Erst Wohnung/Haus (Handy-App „Immobilien“: mieten oder kaufen), dann Jobs (Jobbörse). Eigener Spielstand-Slot „life“. */
(function () {
  'use strict';
  const SIL = window.SIL, U = SIL.util, h = U.h, S = SIL.Sim;
  const L = SIL.life = { START_CASH: 600, orig: null };
  const g = () => SIL.G;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  L.on = G => !!(G && G.flags && G.flags.life);
  L.st = () => g().flags.life;
  const eur = n => S.fmt(Math.round(n * 100) / 100);

  /* ---------- Identität (Name/Aussehen des Online-Avatars statt „Franz“) ---------- */
  L.reset = function () { // beim Start eines normalen Spiels/Ladens: Originalwerte zurück
    if (!L.orig) return; const d = SIL.data.chars.franz; d.name = L.orig.name; d.fullName = L.orig.fullName; d.look = L.orig.look; L.orig = null;
  };
  L.identity = function (G) {
    const d = SIL.data.chars.franz, a = SIL.net.avatar(); if (!L.orig) L.orig = { name: d.name, fullName: d.fullName, look: d.look };
    const nm = (a.name || '').trim().slice(0, 14) || 'Spieler', look = { skin: a.skin, hair: a.hair, style: a.style, top: a.top, pants: a.pants, shoes: '#2a2a2a', cap: a.cap ? '#2a4a8a' : undefined, beard: a.beard ? 'rgba(90,70,50,.6)' : undefined };
    d.name = nm; d.fullName = nm; d.look = look; const p = G.people.franz; if (p) { p.name = nm; p.look = look; p.def = d; }
  };

  /* ---------- Start ---------- */
  L.start = function (opts) {
    opts = opts || {}; const G = g(), UI = SIL.ui;
    if (SIL.net.role !== 'off') SIL.net.leave();
    if (G.cine) G.endCine(true); UI.closeDialog && UI.closeDialog(); UI.els.modal.classList.remove('titlebg'); UI.closeModal();
    G.resetState(); // setzt auch die Identität zurück
    G.flags.life = { on: true, homeless: true, home: null, rent: null, since: 0, deposit: 0, world: opts.world ? opts.world.id : null }; G.flags.prolog_done = true;
    const map = G.scenes.sillian.map, cand = map.candidates[0];
    G.home = { id: cand.id, bid: cand.bid, name: 'Kein Zuhause' };
    G.cur = G.chars.franz; L.identity(G); G.cur.money = L.START_CASH; G.bank.franz = 0; G.vehicles = {}; G.fridge = {};
    G.min = 8 * 60; G.day = 0; SIL.NPCs.index(G);
    SIL.NPCs.init(G); SIL.police.reset(); SIL.encounters.clear(); G._evDay = undefined; G.mode = 'play'; G.drivingVeh = null;
    const bf = SIL.NPCs.idx.bahnhof.b.front, p = G.curP(); G.scene = null;
    G.switchMap('sillian', bf.x, bf.y + 40); p.hidden = false; p.dir = 'd'; G.cur.loc = { s: 'out', map: 'sillian' };
    UI.setHudVisible(true); UI.hud(G); G.cam.snap(p.x, p.y); S.weatherEnv(G, G.env, 100);
    UI.toast('Willkommen in Sillian! Du hast kein Zuhause: Handy → Immobilien (mieten/kaufen), dann Jobbörse.', 'info');
    G.autoSave();
    if (opts.net === 'host') setTimeout(() => SIL.net.host(opts.world && opts.world.code).then(() => SIL.net.panel()), 400);
    else if (opts.net === 'join') setTimeout(() => SIL.net.join(opts.code).then(() => SIL.net.panel()), 400);
  };
  // Welt anlegen (neu) bzw. öffnen (gespeicherter Stand wird geladen) und verbinden
  L.createWorld = function (name) { const w = SIL.save.addWorld(name, SIL.net.newCode(), 'host'); L.start({ world: w, net: 'host' }); return w; };
  L.joinWorld = function (code) {
    code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8); if (code.length < 4) { SIL.ui.toast('Gib den Code des Hosts ein.', 'info'); return null; }
    let w = SIL.save.worlds().find(x => x.code === code && x.role === 'guest'); if (!w) w = SIL.save.addWorld('Welt ' + code, code, 'guest'); L.openWorld(w); return w;
  };
  L.openWorld = function (w) {
    const G = g(), slot = SIL.save.worldSlot(w.id);
    if (SIL.net.role !== 'off') SIL.net.leave();
    if (SIL.save.read(slot)) { G.loadGame(slot); if (G.flags.life) G.flags.life.world = w.id; setTimeout(() => (w.role === 'host' ? SIL.net.host(w.code) : SIL.net.join(w.code)).then(() => SIL.net.panel()), 500); }
    else L.start({ world: w, net: w.role === 'host' ? 'host' : 'join', code: w.code });
  };

  /* ---------- Tod: Aufwachen vor dem Krankenhaus (Rotes Kreuz & Bergrettung) ---------- */
  L.respawn = function (cause) {
    const G = g(), c = G.cur, UI = SIL.ui;
    if (SIL.jobs && SIL.jobs.active) SIL.jobs.clear(); if (SIL.gang && SIL.gang.clear) SIL.gang.clear(); SIL.police.reset();
    G.dead = false; G.drivingVeh = null; SIL.audio.engine(false, 0); G.fainting = false;
    const fee = Math.min(250, Math.round((c.money || 0) * 0.1)); c.money = Math.round(((c.money || 0) - fee) * 100) / 100;
    c.health = 60; c.cause = null; c.needs.hunger = Math.max(c.needs.hunger, 60); c.needs.thirst = Math.max(c.needs.thirst, 70); c.needs.energy = Math.max(c.needs.energy, 55);
    const f = SIL.NPCs.idx.rotkreuz.b.front, p = G.curP(); G.scene = null; G.switchMap('sillian', f.x, f.y + 46); p.hidden = false; p.dir = 'u'; c.loc = { s: 'out', map: 'sillian' };
    G.skip(6 * 60, true); UI.setHudVisible(true); UI.hud(G); G.cam.snap(p.x, p.y); UI.fade && UI.fade(false, 600);
    UI.toast('Du bist vor dem Rotes Kreuz (Krankenhaus-Station) aufgewacht. Behandlungskosten: ' + eur(fee) + '. Pass auf Essen und Trinken auf!', 'bad');
    if (G.autoSave) G.autoSave();
  };

  /* ---------- Immobilien ---------- */
  const houseList = () => {
    const G = g(), sc = G.scenes.sillian, map = sc.map, taken = new Set(Object.values(SIL.NPCs.homes || {}));
    const plaza = { x: 5050, y: 3492 };
    const ok = b => b.kind === 'house' && b.front && b.reachable !== false && !taken.has(b.id);
    const cands = (map.candidates || []).map(c => map.buildings.find(b => b.id === c.bid)).filter(Boolean);
    const gen = map.buildings.filter(b => ok(b) && !cands.includes(b) && b.stub).sort((a, b) => dist(a, plaza) - dist(b, plaza)).slice(0, 9);
    const nameOf = (b, i) => { const c = (map.candidates || []).find(x => x.bid === b.id); return c ? c.name : 'Wohnhaus ' + (i + 1) + (dist(b, plaza) < 700 ? ' (Ortskern)' : ' (Ortsrand)'); };
    return cands.concat(gen).map((b, i) => { const area = Math.round(b.w * b.h / 130); const price = Math.round((22000 + b.w * b.h * 2.4) / 500) * 500; return { b, name: nameOf(b, i), area, price, rent: Math.round(price * 0.0035 / 5) * 5 }; });
  };
  L.houses = houseList;
  const funds = () => { const G = g(); return G.cur.money + (G.bank[G.cur.id] || 0); };
  function pay(amount) { const G = g(), c = G.cur; if (funds() + 1e-6 < amount) return false; let rest = amount; const fromBank = Math.min(rest, G.bank[c.id] || 0); G.bank[c.id] -= fromBank; rest -= fromBank; c.money = Math.round((c.money - rest) * 100) / 100; return true; }
  L.pay = pay; L.funds = funds; L.setHome = (hs, mode) => setHome(hs, mode);
  const setHome = (hs, mode) => { const G = g(), st = L.st(); G.home = { id: 'life', bid: hs.b.id, name: hs.name }; st.homeless = false; st.home = { bid: hs.b.id, name: hs.name, mode, price: hs.price }; SIL.NPCs.index(G); G.setGpsXY && G.setGpsXY(hs.b.front.x, hs.b.front.y, hs.name); };
  L.rent = function (hs) {
    const G = g(), st = L.st(); if (st.home && st.home.mode === 'kauf') { SIL.ui.toast('Du besitzt bereits ein Haus.', 'info'); return false; }
    const need = hs.rent * 2; if (funds() < need) { SIL.ui.toast('Zu wenig Geld: ' + eur(need) + ' nötig (erste Wochenmiete + Kaution).', 'bad'); return false; }
    if (st.home && st.rent) st.deposit && (g().cur.money += st.deposit); // alte Kaution zurück
    pay(need); st.deposit = hs.rent; st.rent = { amount: hs.rent, due: G.day + 7, warned: false }; setHome(hs, 'miete');
    SIL.audio.sfx('coin'); SIL.ui.toast('Mietvertrag: ' + hs.name + ' – ' + eur(hs.rent) + ' pro Woche. Navi zeigt zum Haus.', 'good'); if (G.autoSaveSoon) G.autoSaveSoon(); return true;
  };
  L.buy = function (hs) {
    const G = g(), st = L.st(); if (st.home && st.home.mode === 'kauf') { SIL.ui.toast('Du besitzt bereits ein Haus.', 'info'); return false; }
    if (funds() < hs.price) { SIL.ui.toast('Zu wenig Geld: ' + eur(hs.price) + ' nötig.', 'bad'); return false; }
    if (st.home && st.rent) g().cur.money += st.deposit || 0; pay(hs.price); st.rent = null; st.deposit = 0; setHome(hs, 'kauf');
    SIL.audio.sfx('coin'); SIL.ui.toast('Haus gekauft: ' + hs.name + '! Es gehört dir.', 'good'); if (G.autoSaveSoon) G.autoSaveSoon(); return true;
  };
  L.leave = function (reason) {
    const G = g(), st = L.st(); if (!st.home || st.home.mode === 'kauf') return;
    if (reason !== 'eviction') G.cur.money += st.deposit || 0; st.deposit = 0; st.rent = null; st.homeless = true; st.home = null; G.home = { id: 'x', bid: G.home.bid, name: 'Kein Zuhause' };
    if (G.scene && G.scene.kind === 'in' && G.exitInterior) G.exitInterior();
    SIL.NPCs.index(G);
  };
  L.update = function (dt) {
    const G = g(), st = G.flags.life; if (!st || G.mode !== 'play') return; const r = st.rent; if (!r) return;
    if (G.day >= r.due) {
      if (pay(r.amount)) { r.due += 7; r.warned = false; SIL.ui.toast('Miete bezahlt: ' + eur(r.amount) + ' (' + st.home.name + ').', 'info'); }
      else { if (!r.warned) { r.warned = true; SIL.ui.toast('Miete fällig (' + eur(r.amount) + ')! Zahle bis in 2 Tagen, sonst verlierst du die Wohnung.', 'bad'); } if (G.day >= r.due + 2 && G.scene.kind === 'out') { L.leave('eviction'); SIL.ui.toast('Gekündigt: Du konntest die Miete nicht zahlen und hast keine Wohnung mehr.', 'bad'); } }
    }
  };

  function appRender(G, go) {
    const st = L.st(), o = h('div', {}, h('h3', {}, '🏡 Immobilien'));
    const mine = st.home;
    o.appendChild(h('p', {}, mine ? h('span', {}, 'Dein Zuhause: ', h('b', {}, mine.name), ' (' + (mine.mode === 'kauf' ? 'gekauft' : 'gemietet, ' + eur(st.rent.amount) + '/Woche, nächste Miete Tag ' + (st.rent.due + 1)) + ')') : h('b', {}, 'Du hast noch kein Zuhause.')));
    o.appendChild(h('p', { class: 'muted' }, 'Bargeld + Konto: ' + eur(funds()) + '. Miete wird wöchentlich (7 Spieltage) automatisch abgebucht. Ohne Zahlung droht nach 2 Tagen die Kündigung. Preise sind für das Spiel ausbalanciert.'));
    if (mine && mine.mode === 'miete') o.appendChild(h('button', { class: 'btn sm', onclick: () => { SIL.ui.closeModal(); L.leave(); } }, 'Mietvertrag kündigen (Kaution zurück)'));
    for (const hs of L.houses()) {
      const cur = mine && mine.bid === hs.b.id;
      o.appendChild(h('div', { class: 'wb-art' + (cur ? ' mine' : '') }, h('b', {}, '🏠 ' + hs.name), h('div', {}, '≈ ' + hs.area + ' m² Wohnfläche'), h('small', {}, 'Kaufpreis ' + eur(hs.price) + ' · Miete ' + eur(hs.rent) + '/Woche (+ 1 Woche Kaution)'),
        h('div', {}, cur ? h('small', { class: 'muted' }, mine.mode === 'kauf' ? 'Dein Haus' : 'Du wohnst hier') : h('span', {},
          h('button', { class: 'btn sm', onclick: () => { SIL.ui.closeModal(); L.rent(hs); } }, 'Mieten'), ' ', h('button', { class: 'btn sm', onclick: () => { SIL.ui.closeModal(); L.buy(hs); } }, 'Kaufen'), ' ',
          h('button', { class: 'btn sm', onclick: () => { G.gps = { map: 'sillian', x: hs.b.front.x, y: hs.b.front.y, label: hs.name }; SIL.ui.toast('GPS: ' + hs.name, 'info'); } }, 'GPS')))));
    }
    return o;
  }
  if (SIL.phone && SIL.phone.apps) SIL.phone.apps.push({ id: 'immo', name: 'Immobilien', icon: '🏡', flag: 'life', render: appRender });
})();
