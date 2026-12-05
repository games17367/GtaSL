/* Spielaktionen: Interaktion, Dialoge, Läden, Bett, Kühlschrank, Arbeit, Zug, Ereignisse */
(function () {
  'use strict';
  const SIL = window.SIL, U = SIL.util, S = SIL.Sim, UI = SIL.ui, G = SIL.G, I = SIL.input;
  G.ui = UI;

  G.openPhone = () => UI.phone(G); G.openInventory = () => UI.inventory(G); G.openMap = () => UI.map(G); G.openPause = () => UI.pause(G);
  G.onBuy = function (id) { const it = SIL.data.items[id]; UI.toast(it.name + ' gekauft.', 'good'); G.flags['bought_' + id] = true; };

  /* ---------- Ziel-Erkennung ---------- */
  const near = (a, b, d) => Math.hypot(a.x - b.x, a.y - b.y) < d;
  G.doorPoint = b => ({ x: b.x + b.door.x, y: b.y + b.h + 8 });
  G.findInteraction = function () {
    const p = G.curP(), sc = G.scene, veh = G.drivingVeh;
    if (veh) {
      const pump = sc.map && sc.map.areas.find(a => a.type === 'pumps' && veh.x > a.x - 40 && veh.x < a.x + a.w + 40 && veh.y > a.y - 40 && veh.y < a.y + a.h + 40);
      return { kind: 'car_exit', text: pump ? 'E: Tanken / Aussteigen' : 'E: Aussteigen', pump: !!pump };
    }
    if (sc.kind === 'out') {
      if (SIL.jobs) { const ji = SIL.jobs.interaction(G, p); if (ji) return ji; }
      for (const v of Object.values(G.vehicles)) if (v.map === G.outMap && v.owner === G.cur.id && near(p, v, 70)) return { kind: 'car_enter', v, text: 'E: In den Renault einsteigen' };
      for (const v of Object.values(G.vehicles)) if (v.map === G.outMap && v.owner !== G.cur.id && v.stolen && near(p, v, 70)) return { kind: 'car_enter', v, text: 'E: In ' + (v.name || 'das gestohlene Auto') + ' einsteigen' };
      for (const v of Object.values(G.vehicles)) if (v.map === G.outMap && v.owner !== G.cur.id && G.chars[v.owner] && G.chars[v.owner].unlocked && near(p, v, 70)) return { kind: 'car_enter', v, text: 'E: In das Auto von ' + SIL.data.chars[v.owner].name + ' einsteigen' };
      if (!G.enterAnim) {
        let bc = null, bd = 64; for (const c of sc.cars) { const d = Math.hypot(c.x - p.x, c.y - p.y); if (d < bd) { bd = d; bc = c; } }
        if (bc) return { kind: 'steal', car: bc, text: 'E: ' + SIL.vspec(bc.type).label + ' aufbrechen und stehlen' };
        const tr = G.traffic[G.outMap]; let jc = null; bd = 70; if (tr) for (const c of tr.cars) { const d = Math.hypot(c.x - p.x, c.y - p.y); if (d < bd && c.v < 70) { bd = d; jc = c; } }
        if (jc) return { kind: 'jack', car: jc, text: 'E: Fahrer aus dem ' + SIL.vspec(jc.type).label + ' ziehen' };
      }
      const en = SIL.encounters && SIL.encounters.near(p.x, p.y, 58); if (en) return { kind: 'enc', e: en, text: en.text() };
      const n = SIL.NPCs.nearest(G, p.x, p.y, 62); if (n) return { kind: 'talk', n, text: 'E: Mit ' + n.def.name + ' sprechen' };
      const homeOpen = !(G.flags.life && G.flags.life.homeless);
      for (const b of sc.map.buildings) { const d = G.doorPoint(b); const isHome = homeOpen && G.home && b.id === G.home.bid; if (near(p, d, 54) && (b.place || isHome)) { const pid = isHome ? 'home' : b.place; return { kind: 'door', b, pid, text: 'E: ' + (pid === 'home' ? 'Haus betreten' : SIL.data.places[pid].name + ' betreten') }; } }
      const tk = sc.map.props.find(o => o.t === 'ticket' && near(p, o, 60)); if (tk) return { kind: 'ticket', text: 'E: Zugticket kaufen' };
      if (G.outdoorSpot) { const sp = G.outdoorSpot(p); if (sp) return sp; }
    } else {
      const n = SIL.NPCs.nearest(G, p.x, p.y, 62); if (n) return { kind: 'talk', n, text: 'E: Mit ' + n.def.name + ' sprechen' };
      const o = sc.nearest(p.x, p.y, 58); if (o) return { kind: 'obj', o, text: G.objText(o) };
    }
    return null;
  };
  G.objText = function (o) {
    const m = { exit: 'E: Hinausgehen', stairs: 'E: Treppe benutzen', counter: 'E: Zum Schalter', shelf: 'E: Regal ansehen', bed: 'E: Bett – schlafen', fridge: 'E: Kühlschrank', cook: 'E: Kochen', shower: 'E: Duschen', sink: 'E: Waschbecken', sofa: 'E: Ausruhen', atm: 'E: Bankautomat', special: 'E: Untersuchen' };
    if (o.act === 'special') { const k = o.special; return k === 'family' ? 'E: Küchentisch' : k === 'crate' ? 'E: Kiste untersuchen' : k === 'safe' ? 'E: Tresor' : k === 'bowl' ? 'E: Kegeln' : k === 'screen' ? 'E: Kinoprogramm / Karte' : k === 'darts' ? 'E: Darts spielen' : k === 'chess' ? 'E: Schach spielen' : k === 'jukebox' ? 'E: Jukebox'  : k === 'dance' ? 'E: Tanzen' : k === 'pool' ? 'E: Ins Wasser steigen' : k === 'poolexit' ? 'E: Aus dem Wasser steigen' : 'E: Zum Gleis'; }
    return m[o.act] || 'E: Benutzen';
  };
  G.interactionHint = function () { const it = G.findInteraction(); const d = I.device; UI.prompt(it ? (d === 'touch' ? it.text.replace(/^E: /, '') : d === 'pad' ? it.text.replace(/^E:/, 'Ⓐ:') : it.text) : null); G._it = it; };
  G.interact = function () {
    const it = G._it; if (!it || G.enterAnim) return;
    switch (it.kind) {
      case 'job': it.run(); break;
      case 'car_enter': G.enterCar(it.v); break;
      case 'steal': G.stealCar(it.car, false); break;
      case 'jack': G.stealCar(it.car, true); break;
      case 'car_exit': if (it.pump) G.pumpMenu(); else G.exitCar(); break;
      case 'talk': G.talk(it.n); break;
      case 'enc': it.e.use(G); break;
      case 'door': G.tryEnter(it.b, it.pid); break;
      case 'obj': G.useObject(it.o); break;
      case 'outdoor': G.outdoorMenu(it.sub); break;
      case 'ticket': UI.shop('Fahrkartenautomat', ['ticket'], G); break;
    }
  };

  /* ---------- Auto ---------- */
  // Einsteigen mit Animation: zur Fahrertür gehen, Tür öffnen, einsteigen, Tür schließt
  G.enterCar = function (v, opt) {
    opt = opt || {}; if (G.enterAnim) return; const p = G.curP();
    const c = Math.cos(v.a), s = Math.sin(v.a), side = ((p.x - v.x) * -s + (p.y - v.y) * c) >= 0 ? 1 : -1, d = v.W / 2 + 12;
    G.enterAnim = { v, t: 0, side, door: { x: v.x - s * side * d + c * v.L * 0.08, y: v.y + c * side * d + s * v.L * 0.08 }, pick: opt.pick || 0, phase: 'walk', onDone: opt.onDone };
    v.doorSide = side; p.hidden = false; v.parked = false;
  };
  G.enterAnimUpdate = function (dt) {
    const A = G.enterAnim, p = G.curP(), v = A.v; A.t += dt;
    const c = Math.cos(v.a), s = Math.sin(v.a), d = v.W / 2 + 12; A.door = { x: v.x - s * A.side * d + c * v.L * 0.08, y: v.y + c * A.side * d + s * v.L * 0.08 };
    if (A.phase === 'walk') {
      const dx = A.door.x - p.x, dy = A.door.y - p.y, l = Math.hypot(dx, dy); p.face(dx, dy);
      if (l > 6 && A.t < 1.6) { const sp = 140; const m = Math.min(l, sp * dt); p.x += dx / l * m; p.y += dy / l * m; p.stepAnim(dt, true, sp); }
      else { p.stepAnim(dt, false, 0); A.phase = A.pick > 0 ? 'pick' : 'open'; A.t = 0; if (A.phase === 'open') SIL.audio.sfx('door'); }
    } else if (A.phase === 'pick') {
      p.face(v.x - p.x, v.y - p.y); p.stepAnim(dt, false, 0);
      if (!A.said) { A.said = true; p.say('*Schloss knacken …*', A.pick); SIL.audio.sfx('select'); if (A.alarm) v.hazard = true; }
      if (Math.floor(A.t * 6) % 2 === 0 && A.t < A.pick) v.shake = 1; else v.shake = 0;
      if (A.t >= A.pick) { v.shake = 0; A.phase = 'open'; A.t = 0; SIL.audio.sfx('door'); }
    } else if (A.phase === 'open') {
      v.door = Math.min(1, A.t / 0.3); p.face(v.x - p.x, v.y - p.y);
      if (A.t > 0.3) { A.phase = 'in'; A.t = 0; }
    } else if (A.phase === 'in') {
      const k = Math.min(1, A.t / 0.4); const tx = v.x, ty = v.y, dx = tx - p.x, dy = ty - p.y; p.x += dx * Math.min(1, dt * 9); p.y += dy * Math.min(1, dt * 9); p.scaleK = 1 - k * 0.9;
      if (A.t > 0.4) { p.scaleK = 1; G.drivingVeh = v; p.hidden = true; v.parked = false; G.enterAnim = null; v.doorClose = 0.5; if (A.onDone) A.onDone(); G.afterEnter(v); }
    }
  };
  G.afterEnter = function (v) {
    SIL.audio.sfx('door'); UI.toast(SIL.input.device === 'touch' ? 'Pfeile lenken · ▲ Gas · ▼ Bremse · Auto-Knopf: Handbremse' : SIL.input.device === 'pad' ? 'Stick lenken · RT Gas · LT Bremse · B Handbremse · A aussteigen' : 'WASD/Pfeile lenken · Leertaste Handbremse · E aussteigen', 'info');
    if (v.fuel < 5) UI.toast('Achtung: wenig Treibstoff (' + v.fuel.toFixed(0) + ' l). Tankstelle: OMV an der B100.', 'bad');
  };
  // Fremdes Auto stehlen (parkend: aufbrechen; fahrend: Fahrer herausziehen)
  G.stealCar = function (car, jack) {
    if (G.enterAnim || G.drivingVeh) return; const sc = G.scene, p = G.curP();
    if (!jack && !car.rect) return;
    const id = 'st_' + (G.stolenN = (G.stolenN || 0) + 1);
    const v = new SIL.Vehicle({ type: car.type, color: car.color, owner: id, name: SIL.vspec(car.type).label, plate: 'LZ ' + (100 + Math.floor(Math.random() * 899)) + ' ' + String.fromCharCode(65 + Math.floor(Math.random() * 26)) + String.fromCharCode(65 + Math.floor(Math.random() * 26)), x: car.x, y: car.y, a: car.a, fuel: 14 + Math.random() * 26, parked: false });
    v.map = G.outMap; v.stolen = true; v.dmg = car.dmg || 0;
    if (jack) { const tr = G.traffic[G.outMap]; const i = tr.cars.indexOf(car); if (i >= 0) tr.cars.splice(i, 1); setTimeout(() => { try { if (tr.cars.length < 12) tr.spawn(false); } catch (e) { /* */ } }, 20000); SIL.police.spawnDriver(car.x + Math.cos(car.a + Math.PI / 2) * 26, car.y + Math.sin(car.a + Math.PI / 2) * 26, car.a); }
    else { const i = sc.cars.indexOf(car); if (i >= 0) sc.cars.splice(i, 1); if (car.rect) sc.removeRect(car.rect); }
    G.vehicles[id] = v; G.cur.flags = G.cur.flags || {};
    SIL.police.crime(jack ? 'jack' : 'theft', { x: car.x, y: car.y });
    G.enterCar(v, { pick: jack ? 0 : 1.4, alarm: !jack && Math.random() < 0.4 });
  };
  // Fahrzeug (z. B. Fluchtwagen) frei am Wohnhaus abstellen
  G.parkNearHome = function (v) {
    if (!v || !G.home) return; const sc = G.scenes.sillian, hb = sc.map.buildings.find(b => b.id === G.home.bid); if (!hb) return;
    const f = hb.front || G.doorPoint(hb), base = G.vehicles.franz && G.vehicles.franz !== v ? G.vehicles.franz : { x: f.x, y: f.y, a: 0 };
    v.map = 'sillian'; const offs = [[0, 90], [0, -90], [170, 0], [-170, 0], [0, 180], [0, -180], [260, 0], [-260, 0], [170, 90], [-170, 90]];
    for (const [dx, dy] of offs) for (const a of [base.a, base.a + Math.PI]) { const x = base.x + dx, y = base.y + dy; v.x = x; v.y = y; v.a = a; if (!v.hits(sc, x, y, a) && !G.vehOverlap(v)) { v.v = 0; v.parked = true; return; } }
    v.x = f.x + 120; v.y = f.y + 40; v.a = 0; v.v = 0; v.parked = true;
  };
  G.exitCar = function () {
    const v = G.drivingVeh; if (!v) return; if (SIL.gang.active) { UI.toast('Keine Zeit zum Aussteigen – fahr weiter!', 'bad'); return; } if (v.kmh > 25) { UI.toast('Erst anhalten.', 'info'); return; }
    const p = G.curP(), sc = G.scene, c = Math.cos(v.a), s = Math.sin(v.a);
    for (const side of [1, -1, 2, -2]) { const x = v.x - s * side * (v.W / 2 + 16), y = v.y + c * side * (v.W / 2 + 16); if (!sc.blocked(x, y, p.r, null)) { p.x = x; p.y = y; p.hidden = false; G.drivingVeh = null; v.v = 0; v.parked = true; v.doorSide = side; v.door = 1; v.doorClose = 1.2; p.face(x - v.x, y - v.y); UI.driveHud(G, null); SIL.audio.sfx('door'); return; } }
    UI.toast('Hier ist kein Platz zum Aussteigen.', 'info');
  };
  G.pumpMenu = function () {
    const v = G.drivingVeh; const price = SIL.data.fuelPrice, need = v.tank - v.fuel, c = G.cur;
    UI.menu('Tankstelle', [
      { name: 'Volltanken (' + need.toFixed(0) + ' l)', sub: price.toFixed(2).replace('.', ',') + ' € pro Liter', price: need * price, btn: 'Tanken', go: () => { const cost = need * price; if (v.fuel >= v.tank - 0.5) { UI.toast('Der Tank ist schon voll.', 'info'); return false; } if (!S.pay(c, Math.round(cost * 100) / 100)) { UI.toast('Nicht genug Bargeld.', 'bad'); return false; } v.fuel = v.tank; SIL.audio.sfx('buy'); UI.toast('Getankt: ' + need.toFixed(0) + ' l.', 'good'); } },
      { name: '20 Liter tanken', price: 20 * price, btn: 'Tanken', go: () => { const l = Math.min(20, v.tank - v.fuel); if (l < 0.5) { UI.toast('Der Tank ist schon voll.', 'info'); return false; } if (!S.pay(c, Math.round(l * price * 100) / 100)) { UI.toast('Nicht genug Bargeld.', 'bad'); return false; } v.fuel += l; SIL.audio.sfx('buy'); } },
      { name: 'Aussteigen', btn: 'Aussteigen', go: () => { UI.closeModal(); G.exitCar(); return false; } }], G);
  };

  /* ---------- Gebäude ---------- */
  G.tryEnter = function (b, pid) {
    if (pid === 'home') { G.enterInterior('home', 'home', G.outMap, b); return; }
    const pl = SIL.data.places[pid];
    if (b.noEnter) { UI.toast('Verschlossen.', 'info'); return; }
    if (!SIL.isOpen(pid, S.weekday(G), G.min)) { UI.toast((pl.closedMsg || pl.name + ' hat jetzt geschlossen.') + ' (' + SIL.hoursText(pid) + ')', 'bad'); SIL.audio.sfx('error'); return; }
    if (G.entryFee && !G.entryFee(pid)) return;
    G.enterInterior(pl.interior || 'office', pid, G.outMap, b);
    if (G.scene.npcs && !G.scene.npcs.length && (G.shopOf(pid))) UI.toast('Niemand am Schalter – bedien dich am Regal.', 'info');
  };
  G.shopOf = pid => { const pl = SIL.data.places[pid]; let id = pl && (pl.shop || pid); if (id === 'tankstelle') id = 'tank'; return SIL.data.shops[id] ? id : null; };
  G.openShopFor = function (shopId) { const ids = SIL.data.shops[shopId] || SIL.data.shops[G.shopOf(shopId)]; if (!ids) return; const nm = (SIL.data.places[shopId] || {}).name || 'Geschäft'; setTimeout(() => UI.shop(nm, ids, G), 0); };
  G.openMenu = function (id) {
    const items = SIL.data.menu[id]; const c = G.cur;
    setTimeout(() => UI.menu('Speisekarte', items.map(m => ({ name: m.name, price: m.price, btn: 'Bestellen & essen', go: () => { if (!S.pay(c, m.price)) { UI.toast('Nicht genug Geld.', 'bad'); return false; } S.apply(c, m.fx); G.skip(25); SIL.audio.sfx('eat'); UI.toast(m.name + ' – lecker.', 'good'); } })), G), 0);
  };
  G.openBank = function () {
    const c = G.cur; const id = c.id;
    const mk = (n, amt, dir) => ({ name: n, btn: 'OK', go: () => { if (dir > 0) { const a = Math.min(amt, c.money); if (a <= 0) { UI.toast('Kein Bargeld.', 'bad'); return false; } c.money -= a; G.bank[id] += a; } else { const a = Math.min(amt, G.bank[id]); if (a <= 0) { UI.toast('Kein Guthaben.', 'bad'); return false; } G.bank[id] -= a; S.earn(c, a); } SIL.audio.sfx('coin'); UI.toast('Konto: ' + S.fmt(G.bank[id]), 'info'); } });
    setTimeout(() => UI.menu('Raiffeisenbank – Konto: ' + S.fmt(G.bank[id]), [mk('100 € einzahlen', 100, 1), mk('500 € einzahlen', 500, 1), mk('100 € abheben', 100, -1), mk('500 € abheben', 500, -1), mk('Alles abheben', G.bank[id], -1)], G), 0);
  };

  /* ---------- Objekte in Innenräumen ---------- */
  G.useObject = function (o) {
    const sc = G.scene, c = G.cur, pid = sc.placeId;
    switch (o.act) {
      case 'exit': G.exitInterior(); break;
      case 'stairs': if (sc.id === 'home') G.enterInterior('keller', 'home', G.outRef.map, G.outRef.b); else G.enterInterior('home', 'home', G.outRef.map, G.outRef.b, { spawnChar: 'R' }); break;
      case 'counter': { const n = (sc.npcs || [])[0]; if (n) G.talk(SIL.NPCs.recs.find(r => r.p === n)); else if (G.shopOf(pid)) UI.toast('Niemand am Schalter.', 'info'); else UI.toast('Hier ist gerade niemand.', 'info'); break; }
      case 'shelf': { const s = G.shopOf(pid); if (s && sc.id !== 'office') G.openShopFor(s === pid ? pid : s); else UI.toast(sc.def.look || 'Nichts Besonderes.', 'info'); break; }
      case 'atm': G.openBank(); break;
      case 'bed': G.bedMenu(); break;
      case 'fridge': G.fridgeMenu(); break;
      case 'cook': G.cookMenu(); break;
      case 'shower': UI.fade(true, 300); setTimeout(() => { G.skip(15); S.apply(c, { hygiene: 80, mood: 4, stress: -6 }); SIL.audio.sfx('water'); UI.fade(false, 400); UI.toast('Frisch geduscht.', 'good'); }, 350); break;
      case 'sink': S.apply(c, { thirst: 15, hygiene: 8 }); SIL.audio.sfx('water'); UI.toast('Du trinkst einen Schluck Wasser und wäschst dir das Gesicht.', 'info'); break;
      case 'sofa': UI.fade(true, 300); setTimeout(() => { G.skip(30); S.apply(c, { energy: 8, stress: -10, mood: 3 }); UI.fade(false, 400); UI.toast('Eine halbe Stunde Ruhe.', 'good'); }, 350); break;
      case 'special': G.specialMenu(o.special); break;
    }
  };
  G.bedMenu = function () {
    const c = G.cur, sleepTo = (m, label) => { UI.closeModal(); UI.fade(true, 500); setTimeout(() => { const t0 = G.min; let mins = (m - G.min + 1440) % 1440; if (mins < 60) mins += 1440; G.skip(mins, true); S.apply(c, { mood: 6, stress: -12, hygiene: -6 }); c.needs.energy = Math.min(100, c.needs.energy); if (G.flags.choice_C) G.flags.slept_after_choice = true; UI.fade(false, 700); UI.toast('Du hast geschlafen. Es ist ' + S.clockText(G) + '.', 'good'); G.autoSave(); }, 600); };
    UI.menu('Bett', [
      { name: 'Schlafen bis 06:30', sub: 'Aktuell ' + S.clockText(G), btn: 'Schlafen', go: () => { sleepTo(390); return false; } },
      { name: 'Schlafen bis 08:00', btn: 'Schlafen', go: () => { sleepTo(480); return false; } },
      { name: 'Kurzes Nickerchen (1 Std.)', btn: 'Dösen', go: () => { UI.closeModal(); G.skip(60, true); S.apply(c, { stress: -3 }); UI.toast('Kurz die Augen zugemacht.', 'info'); return false; } }], G);
  };
  G.fridgeMenu = function () {
    const c = G.cur, items = SIL.data.items, F = G.fridge; const entries = [];
    const hh = Object.keys(c.inv).filter(id => items[id].hh);
    if (hh.length) entries.push({ name: 'Einkauf verstauen', sub: hh.map(id => items[id].name + ' ×' + c.inv[id]).join(', '), btn: 'Einräumen', go: () => { if (S.has(c, 'brot') && S.has(c, 'milch')) G.flags.groceries_home = true; for (const id of hh) { F[id] = (F[id] || 0) + c.inv[id]; delete c.inv[id]; } SIL.audio.sfx('pickup'); UI.toast('Einkauf im Kühlschrank.', 'good'); UI.closeModal(); G.fridgeMenu(); return false; } });
    for (const id of Object.keys(F)) { if (F[id] <= 0) continue; const it = items[id]; entries.push({ name: it.icon + ' ' + it.name + ' ×' + F[id], btn: it.cook ? 'Roh (nicht lecker)' : 'Essen', go: () => { if (it.cook) { UI.toast('Das musst du kochen (Herd).', 'info'); return false; } F[id]--; S.apply(c, it.fx); G.skip(10); SIL.audio.sfx('eat'); UI.closeModal(); G.fridgeMenu(); return false; } }); }
    if (!entries.length) entries.push({ name: 'Der Kühlschrank ist leer.', btn: '–', go: () => false });
    UI.menu('Kühlschrank', entries, G);
  };
  G.cookMenu = function () {
    const c = G.cur, items = SIL.data.items, F = G.fridge; const entries = [];
    for (const id of Object.keys(F)) { if (F[id] <= 0 || !items[id].cook) continue; const it = items[id]; entries.push({ name: it.icon + ' ' + it.name + ' kochen (×' + F[id] + ')', sub: '20 Minuten', btn: 'Kochen', go: () => { F[id]--; G.skip(20); S.apply(c, Object.assign({}, it.fx, { mood: (it.fx.mood || 0) + 4 })); SIL.audio.sfx('eat'); UI.toast(it.name + ' – schmeckt gut.', 'good'); UI.closeModal(); G.cookMenu(); return false; } }); }
    if (!entries.length) entries.push({ name: 'Nichts zum Kochen da (Nudeln/Eier im SPAR kaufen).', btn: '–', go: () => false });
    UI.menu('Herd', entries, G);
  };
  G.specialMenu = function (kind) {
    const c = G.cur, f = G.flags;
    if (kind === 'showcar') { setTimeout(() => SIL.dealer.open(), 0); return; }
    if (kind === 'family') {
      const e = [];
      for (const id of SIL.data.charOrder) if (G.chars[id].unlocked && id !== c.id) e.push({ name: 'Zu ' + SIL.data.chars[id].name + ' wechseln', btn: 'Wechseln', go: () => { UI.closeModal(); G.switchChar(id); return false; } });
      e.push({ name: 'Familienrat (Stand der Dinge)', btn: 'Ansehen', go: () => { UI.closeModal(); UI.info('Familienrat', 'Vertrauen in der Familie: ' + Math.round(G.chars.franz.trust || 50) + ' %.\nGeld: Franz ' + S.fmt(G.chars.franz.money) + (G.chars.maria.unlocked ? ', Maria ' + S.fmt(G.chars.maria.money) : '') + '.', 'Weiter'); return false; } });
      UI.menu('Küchentisch', e, G);
    } else if (kind === 'crate') { UI.toast('Kisten und Paletten – nichts Besonderes.', 'info');
    } else if (kind === 'safe') UI.toast('Ein alter Tresor. Verschlossen – für spätere Akte.', 'info');
    else if (G.leisureMenu && G.leisureMenu(kind)) { /* Freizeit */ }
    else G.platformMenu();
  };
  G.platformMenu = function () {
    const here = G.outRef && G.outRef.placeId, to = here === 'bahnhof' ? 'lienz' : 'sillian'; const c = G.cur;
    const wait = (60 - (G.min % 60)) % 60;
    UI.menu('Gleis', [{ name: 'Zug nach ' + (to === 'lienz' ? 'Lienz' : 'Sillian'), sub: 'Abfahrt stündlich. Wartezeit ca. ' + Math.round(wait) + ' min, Fahrt ca. 40 min. Du brauchst ein Ticket.', btn: 'Einsteigen', go: () => { if (!S.has(c, 'ticket')) { UI.toast('Du hast kein Ticket (Automat oder Schalter).', 'bad'); return false; } S.take(c, 'ticket'); UI.closeModal(); G.takeTrain(to, wait + 40); return false; } }], G);
  };
  G.takeTrain = function (to, mins) {
    UI.fade(true, 500); setTimeout(() => {
      G.skip(mins); const destPlace = to === 'lienz' ? 'lienz_bahnhof' : 'bahnhof'; const info = SIL.NPCs.idx[destPlace];
      const p = G.curP(); G.scene && G.scene.kind === 'in' && SIL.NPCs.exitScene(G, G.scene);
      G.outRef = { map: to, b: info.b, placeId: destPlace }; G.switchMap(to, info.b.front.x, info.b.front.y - 4); p.hidden = false; p.dir = 'd';
      UI.fade(false, 700); UI.toast('Angekommen in ' + (to === 'lienz' ? 'Lienz' : 'Sillian') + '. ' + S.clockText(G), 'good'); G.autoSave();
    }, 600);
  };
  G.workShift = function () {
    const c = G.cur; G.flags.shift_1 = true; G.flags.saw_order = true;
    UI.fade(true, 400); setTimeout(() => {
      G.skip(5 * 60); S.apply(c, { hunger: -10, thirst: -12, stress: 10, energy: -10 }); G.bank[c.id] += 118; UI.fade(false, 600);
      UI.toast('Schicht beendet: +118 € aufs Konto. Dir ist ein Auftrag „Tour 3 – Südtirol – ohne Papiere“ aufgefallen.', 'good');
      G.addSms('Maria', 'Denk an das Abendessen. Kommst du später? Die Kinder fragen.');
    }, 450);
  };

  /* ---------- Gespräche ---------- */
  G.talk = function (rec) {
    if (!rec) return; const d = rec.def, id = d.id, D = SIL.story.dialogs;
    let did = null;
    if (SIL.story.talk[id]) did = SIL.story.talk[id](G); else if (D[id]) did = id;
    if (!did && d.dlg && D[d.dlg]) did = d.dlg; else if (!did && d.job && D['job_' + d.job]) did = 'job_' + d.job;
    rec.p.face(G.curP().x - rec.p.x, G.curP().y - rec.p.y); G.curP().face(rec.p.x - G.curP().x, rec.p.y - G.curP().y);
    if (!did && G.socialDialog) { G.socialDialog(rec); return; }
    if (!did) { const line = SIL.Routines.chatter(G, rec); G.runDialog({ start: 'a', nodes: { a: { who: d.name, text: id === 'maria' ? 'Alles in Ordnung bei dir? Pass auf dich auf.' : line, choices: [{ t: 'Bis dann.', go: null }] } } }); return; }
    G.runDialog(D[did]);
  };
  // Auto steckt fest → auf die nächste Straße setzen (in Fahrtrichtung, freie Stelle)
  G.carToRoad = function () {
    if (G.mode !== 'play' || G.cine || G.scene.kind !== 'out') { UI.toast('Das geht nur im Freien.', 'bad'); return; }
    const sc = G.scene, map = sc.map, p = G.playerPos();
    let v = G.drivingVeh, best = 1e9;
    if (!v) for (const o of Object.values(G.vehicles)) { if (o.map !== G.outMap) continue; const d = Math.hypot(o.x - p.x, o.y - p.y); if ((o.owner === G.cur.id || o.stolen) && d < best) { best = d; v = o; } }
    if (!v || (!G.drivingVeh && best > 400)) { UI.toast('Kein eigenes Auto in der Nähe.', 'bad'); return; }
    let bn = null, r = null;
    for (const rd of map.roads) { if (rd.type === 'path' || !rd.pts || rd.hw < 30) continue; const n = U.nearestOnPoly(rd.pts, v.x, v.y); if (!bn || n.d < bn.d) { bn = n; r = rd; } }
    if (!bn) { UI.toast('Keine Straße in der Nähe gefunden.', 'bad'); return; }
    const g = { seg: { x: bn.x, y: bn.y } }, q0 = r.pts[bn.i], q1 = r.pts[bn.i + 1], ta = Math.atan2(q1[1] - q0[1], q1[0] - q0[0]), tx = Math.cos(ta), ty = Math.sin(ta);
    const lane = r.hw * 0.45, tr = G.traffic[G.outMap];
    const free = (x, y, a) => { const old = [v.x, v.y, v.a]; v.x = x; v.y = y; v.a = a; const bad = v.hits(sc, x, y, a) || Object.values(G.vehicles).some(o => o !== v && o.map === G.outMap && Math.hypot(o.x - x, o.y - y) < 80) || (tr && tr.cars.some(c => Math.hypot(c.x - x, c.y - y) < 130)); v.x = old[0]; v.y = old[1]; v.a = old[2]; return !bad; };
    for (const s2 of [0, 90, -90, 180, -180, 270, -270, 360, -360, 450, -450]) for (const sd of [1, -1]) {
      const x = g.seg.x + tx * s2 - ty * sd * lane, y = g.seg.y + ty * s2 + tx * sd * lane, a = sd > 0 ? ta : ta + Math.PI;
      if (free(x, y, a)) { v.x = x; v.y = y; v.a = a; v.v = 0; v.steer = 0; v.parked = !G.drivingVeh; if (G.drivingVeh) { const pp = G.curP(); pp.x = x; pp.y = y; } G.cam.snap(x, y); SIL.audio.sfx('select'); UI.toast('Auto steht wieder auf der Straße.', 'info'); return; }
    }
    UI.toast('Keine freie Stelle auf der Straße gefunden – fahre ein Stück weiter weg.', 'bad');
  };
  G.runDialog = function (dlg, start) {
    const show = id => {
      const n = dlg.nodes[id]; if (!n) { G.endDialog(); return; }
      if (n.do) n.do(G);
      if (n.choices && n.choices.length === 0) { G.endDialog(); return; }
      const text = typeof n.text === 'function' ? n.text(G) : n.text;
      UI.dialog({ who: n.who, text, choices: n.choices }, (ch) => {
        if (!ch) { if (n.next) show(n.next); else G.endDialog(); return; }
        const go = ch.go; const doit = ch.do;
        if (go) { if (doit) doit(G); show(go); } else { G.endDialog(); if (doit) doit(G); }
      });
    };
    show(start || dlg.start); SIL.audio.sfx('select');
  };
  G.endDialog = function () { UI.closeDialog(); };

  /* ---------- Ereignisse ---------- */
  G.obsPoint = function () { return { x: 0, y: 0 }; };
  G.eventsUpdate = function (dt) { if (SIL.story && SIL.story.tick) SIL.story.tick(dt); };
  G.endNightEvent = function () { G.extra = []; };
  // Zusätzliche Objekte (Lkw, Männer) kollidieren nicht; Männer schauen sich um
  const _upd = G.update; void _upd;
})();
