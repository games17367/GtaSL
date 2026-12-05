/* AUTOHAUS Alpental: Autos kaufen (Katalog, Farben, Zulassung, Übergabe vor dem Autohaus) und eigene gekaufte Autos verkaufen. */
(function () {
  'use strict';
  const SIL = window.SIL, U = SIL.util, h = U.h, S = SIL.Sim;
  const Dl = SIL.dealer = {};
  const g = () => SIL.G, eur = n => S.fmt(Math.round(n * 100) / 100);
  const REG_FEE = 180;
  const COLORS = [['Weiß', '#f2f2ee'], ['Schwarz', '#1c1d20'], ['Silber', '#b4b9bf'], ['Rot', '#b3231f'], ['Blau', '#2b4c8a'], ['Grün', '#2f6a45']];
  const SPORT_COLORS = [['Rot', '#c21f1f'], ['Gelb', '#e8c21a'], ['Schwarz', '#15171a'], ['Weiß', '#f2f2ee'], ['Orange', '#e07a10']];
  Dl.catalog = [
    { type: 'hatch', model: 'Kleinwagen', price: 9900, desc: 'Sparsam und wendig – das Alltagsauto für Sillian.' },
    { type: 'sedan', model: 'Limousine', price: 17900, desc: 'Lang, komfortabel, guter Kofferraum.' },
    { type: 'suv', model: 'SUV', price: 24900, desc: 'Hoch, breit, viel Platz – auch für den Winter.' },
    { type: 'van', model: 'Transporter', price: 19900, desc: 'Viel Ladefläche für Umzüge und Lieferungen.' },
    { type: 'sport', model: 'Sportwagen', price: 54900, desc: 'Flach, breit und schnell. Selten im Angebot!', rare: true }
  ];
  // Wochentag: Tag 0 = Montag. Der Sportwagen steht nur freitags und samstags im Autohaus.
  Dl.inStock = c => !c.rare || [4, 5].includes(((g().day % 7) + 7) % 7);
  const funds = () => g().cur.money + (g().bank[g().cur.id] || 0);
  function pay(a) { const G = g(), c = G.cur; if (funds() + 1e-6 < a) return false; let r = a; const fb = Math.min(r, G.bank[c.id] || 0); G.bank[c.id] = (G.bank[c.id] || 0) - fb; r -= fb; c.money = Math.round((c.money - r) * 100) / 100; return true; }
  const plate = () => 'LZ ' + (100 + Math.floor(Math.random() * 899)) + ' ' + 'ABCDEFGHKLMNPRSTUVXZ'[Math.floor(Math.random() * 20)] + 'ABCDEFGHKLMNPRSTUVXZ'[Math.floor(Math.random() * 20)];
  const stat = t => { const s = SIL.vspec(t); return 'Spitze ' + Math.round(s.vmax * SIL.KMH * 1.0) + ' km/h'; };
  Dl.front = () => { const i = SIL.NPCs.idx.autohaus; return i && i.b.front ? { x: i.b.front.x, y: i.b.front.y } : null; };

  Dl.buy = function (c, color, colorName) {
    const G = g(), f = Dl.front(); if (!f) return false;
    if (!Dl.inStock(c)) { SIL.ui.toast('Dieses Modell ist heute nicht auf Lager.', 'info'); return false; }
    const total = c.price + REG_FEE; if (funds() < total) { SIL.ui.toast('Zu wenig Geld: ' + eur(total) + ' nötig (Kaufpreis + Zulassung).', 'bad'); return false; }
    const v = new SIL.Vehicle({ type: c.type, color, owner: G.cur.id, name: c.model + ' (' + colorName + ')', plate: plate(), x: f.x, y: f.y, a: 0, fuel: 30, parked: true }); v.map = 'sillian'; v.bought = true; v.price = c.price;
    let placed = false; const sc = G.scenes.sillian;
    for (const r of [90, 130, 180, 240, 300]) { for (let k = 0; k < 12 && !placed; k++) for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) { const an = k * Math.PI / 6, x = f.x + Math.cos(an) * r, y = f.y + 40 + Math.sin(an) * r * 0.6; v.x = x; v.y = y; v.a = a; if (!v.hits(sc, x, y, a) && !G.vehOverlap(v)) { placed = true; break; } } if (placed) break; }
    if (!placed) { v.x = f.x + 120; v.y = f.y + 60; }
    pay(total); G.vehicles['kauf_' + Date.now().toString(36)] = v;
    SIL.audio.sfx('coin'); G.gps = { map: 'sillian', x: v.x, y: v.y, label: 'Dein neues Auto' };
    SIL.ui.toast(c.model + ' gekauft (' + eur(total) + ' inkl. Zulassung). Es steht vor dem Autohaus – Navi zeigt hin.', 'good');
    if (G.autoSaveSoon) G.autoSaveSoon(); else if (G.autoSave) G.autoSave(); return true;
  };

  Dl.sellValue = v => Math.max(500, Math.round((v.price || SIL.dealer.catalog.find(c => c.type === v.type).price * 0.9) * (0.6 - Math.min(0.35, (v.dmg || 0) / 200)) / 50) * 50);
  Dl.sell = function (key) {
    const G = g(), v = G.vehicles[key]; if (!v || !v.bought) return false; if (G.drivingVeh === v) { SIL.ui.toast('Steige zuerst aus.', 'info'); return false; }
    const val = Dl.sellValue(v); delete G.vehicles[key]; G.cur.money = Math.round((G.cur.money + val) * 100) / 100; SIL.audio.sfx('coin');
    SIL.ui.toast(v.name + ' verkauft: ' + eur(val) + '.', 'good'); if (G.autoSave) G.autoSave(); return true;
  };

  Dl.open = function () {
    const G = g(), UI = SIL.ui, wrap = h('div', { class: 'dealer' }, h('div', { class: 'money' }, 'Bargeld + Konto: ' + eur(funds())), h('p', { class: 'muted' }, 'Alle Preise inkl. USt. Zulassung & Kennzeichen: ' + eur(REG_FEE) + '. Übergabe sofort vor dem Autohaus (halber Tank).'));
    for (const c of Dl.catalog) {
      const stock = Dl.inStock(c), cols = c.type === 'sport' ? SPORT_COLORS : COLORS; let sel = cols[0];
      const sw = h('div', { class: 'dl-sw' }, ...cols.map(cl => { const b = h('button', { class: 'dl-c' + (cl === sel ? ' on' : ''), title: cl[0], style: 'background:' + cl[1], onclick: e => { e.stopPropagation(); sel = cl; [...sw.children].forEach(x => x.classList.toggle('on', x === b)); } }); return b; }));
      wrap.appendChild(h('div', { class: 'wb-art dl-card' }, h('b', {}, '🚗 ' + c.model + ' – ' + eur(c.price)), h('div', {}, c.desc), h('small', {}, stat(c.type) + ' · ' + (stock ? 'auf Lager' : 'heute nicht auf Lager (Fr/Sa)')), sw,
        h('button', { class: 'btn sm', disabled: !stock, onclick: () => { if (Dl.buy(c, sel[1], sel[0])) { UI.closeModal(); } } }, 'Kaufen')));
    }
    wrap.appendChild(h('button', { class: 'btn sm', onclick: () => { UI.closeModal(); setTimeout(Dl.sellMenu, 0); } }, 'Mein Auto verkaufen …'));
    UI.modal('Autohaus Alpental', wrap);
  };
  Dl.sellMenu = function () {
    const G = g(), UI = SIL.ui, list = Object.keys(G.vehicles).filter(k => G.vehicles[k].bought);
    const body = h('div', {}, list.length ? list.map(k => { const v = G.vehicles[k]; return h('div', { class: 'wb-art' }, h('b', {}, v.name + ' · ' + v.plate), h('small', {}, 'Schaden ' + Math.round(v.dmg || 0) + ' % · Ankaufspreis ' + eur(Dl.sellValue(v))), h('div', {}, h('button', { class: 'btn sm', onclick: () => { UI.closeModal(); Dl.sell(k); } }, 'Verkaufen'))); }) : [h('p', { class: 'muted' }, 'Du hast kein hier gekauftes Auto zum Verkaufen.')]);
    UI.modal('Auto verkaufen', body);
  };

  const D = SIL.story && SIL.story.dialogs;
  if (D) D.job_autohaus = { start: 'a', nodes: { a: { who: 'Herr Gruber', text: 'Grüß Gott im Autohaus Alpental! Neuwagen vom Kleinwagen bis zum SUV – und wenn der Freitag günstig steht, auch mal ein Sportwagen.', choices: [{ t: 'Autos ansehen & kaufen', go: null, do: () => setTimeout(Dl.open, 0) }, { t: 'Mein Auto verkaufen', go: null, do: () => setTimeout(Dl.sellMenu, 0) }, { t: 'Nur schauen.', go: null }] } } };
})();
