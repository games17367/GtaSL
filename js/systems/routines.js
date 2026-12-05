/* Tagesabläufe: Jeder Einheimische hat pro Tag einen Plan (Minuten 0..1800), abhängig von
   Wochentag, Beruf/Typ, Wetter und Veranstaltungen. Ziele sind
     'home' / 'home_<id>'   Wohnhaus (drinnen, unsichtbar)      'spot:<name>'   Platz im Freien
     'front:<ort>'          vor einem Gebäude stehen            'fence:<id>'    am Gartenzaun des Nachbarn
     '<ort>'                in einem Lokal/Geschäft (drinnen)   'away'          unterwegs außerhalb (Arbeit, Wandern …)
   Der Plan ist deterministisch (Seed aus Name + Tag), daher spielt Laden/Speichern keine Rolle. */
(function () {
  'use strict';
  const SIL = window.SIL, U = SIL.util;
  const R = SIL.Routines = { cache: {} };
  const T = (h, m) => h * 60 + (m || 0);
  const hash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
  const SHOPS = ['spar', 'billa', 'hofer', 'mpreis'];
  const OUT_P = { clear: 0.95, fog: 0.75, rain: 0.35, snow: 0.55 };
  R.OUT_P = OUT_P;

  /* ---------- Bewohner ---------- */
  // p = Typ. sex für Aussehen/Stammtisch. job = Arbeitsplatz im Ort (Öffnungszeiten). staffAt = Personal eines Lokals.
  const V = [
    { id: 'v_hilde', name: 'Hilde Unterweger', p: 'pension', sex: 'f' }, { id: 'v_sepp', name: 'Sepp Egger', p: 'pension', sex: 'm' },
    { id: 'v_resi', name: 'Resi Außerlechner', p: 'pension', sex: 'f' }, { id: 'v_walter', name: 'Walter Lusser', p: 'pension', sex: 'm' },
    { id: 'v_gerti', name: 'Gerti Mühlburger', p: 'pension', sex: 'f' },
    { id: 'v_martina', name: 'Martina Troger', p: 'eltern', sex: 'f' }, { id: 'v_sabine', name: 'Sabine Idl', p: 'eltern', sex: 'f' },
    { id: 'v_johanna', name: 'Johanna Tschurtschenthaler', p: 'eltern', sex: 'f' }, { id: 'v_kathi', name: 'Katharina Rainer', p: 'eltern', sex: 'f' },
    { id: 'v_peter', name: 'Peter Wurzer', p: 'pendler', sex: 'm' }, { id: 'v_martin', name: 'Martin Kreuzer', p: 'pendler', sex: 'm' },
    { id: 'v_georg', name: 'Georg Oberhammer', p: 'pendler', sex: 'm' }, { id: 'v_elisabeth', name: 'Elisabeth Steidl', p: 'pendler', sex: 'f' },
    { id: 'v_toni', name: 'Toni Bachmann', p: 'landwirt', sex: 'm' }, { id: 'v_hannes', name: 'Hannes Ortner', p: 'landwirt', sex: 'm' },
    { id: 'v_lukas', name: 'Lukas Mair', p: 'schueler', sex: 'm' }, { id: 'v_lena', name: 'Lena Gasser', p: 'schueler', sex: 'f' },
    { id: 'v_jakob', name: 'Jakob Hanser', p: 'schueler', sex: 'm' },
    { id: 'v_tobias', name: 'Tobias Egger', p: 'jung', sex: 'm' }, { id: 'v_julia', name: 'Julia Mayr', p: 'jung', sex: 'f' }, { id: 'v_stefan', name: 'Stefan Idl', p: 'jung', sex: 'm' }, { id: 'v_nina', name: 'Nina Bacher', p: 'jung', sex: 'f' },
    { id: 'v_florian', name: 'Florian Salcher', p: 'jung', sex: 'm' }, { id: 'v_verena', name: 'Verena Kollreider', p: 'jung', sex: 'f' },
    { id: 'v_andreas', name: 'Andreas Bodner', p: 'jung', sex: 'm' },
    // Arbeit im Ort
    { id: 'v_mpreis', name: 'Frau Lercher', p: 'job', sex: 'f', job: 'mpreis' }, { id: 'v_billa', name: 'Herr Webhofer', p: 'job', sex: 'm', job: 'billa' },
    { id: 'v_hofer', name: 'Frau Tasser', p: 'job', sex: 'f', job: 'hofer' }, { id: 'v_sparkasse', name: 'Herr Stolz', p: 'job', sex: 'm', job: 'sparkasse' },
    { id: 'v_lehrer1', name: 'Frau Prof. Kofler-Mair', p: 'job', sex: 'f', job: 'schule' }, { id: 'v_lehrer2', name: 'Herr Prof. Weiskopf', p: 'job', sex: 'm', job: 'schule' },
    { id: 'v_vs', name: 'Frau Dir. Aichner', p: 'job', sex: 'f', job: 'volksschule' }, { id: 'v_werkstatt', name: 'Herr Schett', p: 'job', sex: 'm', job: 'werkstatt' },
    // Personal der Lokale
    { id: 'st_gasthof', name: 'Wirtin Rosi', p: 'staff', sex: 'f', staffAt: 'gasthof', dlg: 'st_gasthof' }, { id: 'st_cafe', name: 'Burgi (Café Alpenrose)', p: 'staff', sex: 'f', staffAt: 'cafe', dlg: 'st_cafe' },
    { id: 'st_bar', name: 'Max (Bar Zum Stern)', p: 'staff', sex: 'm', staffAt: 'bar', dlg: 'st_bar' }, { id: 'st_kino', name: 'Frau Hofmann (Kino)', p: 'staff', sex: 'f', staffAt: 'kino', dlg: 'st_kino' },
    { id: 'st_disco', name: 'Jonas (Almrausch)', p: 'staff', sex: 'm', staffAt: 'disco', dlg: 'st_disco' }, { id: 'st_bad', name: 'Bademeister Kurti', p: 'staff', sex: 'm', staffAt: 'bad', dlg: 'st_bad' },
    // Krampuslauf (nur am 5. Dezember sichtbar)
    { id: 'v_krampus1', name: 'Krampus', p: 'krampus', sex: 'm', homeless: true }, { id: 'v_krampus2', name: 'Krampus', p: 'krampus', sex: 'm', homeless: true },
    { id: 'v_krampus3', name: 'Krampus', p: 'krampus', sex: 'm', homeless: true }
  ];
  R.villagers = V;

  R.makeDef = function (v) {
    const rng = U.rng(hash(v.id) % 99991 + 17);
    const old = v.p === 'pension', young = v.p === 'schueler' || v.p === 'jung';
    const skins = ['#e8b896', '#e3b090', '#d9a384', '#eebf9d'];
    const hairsOld = ['#b8b8b8', '#8a8a8a', '#d8d8d8', '#5e4e40'], hairs = ['#2b2118', '#5e4e40', '#7a5330', '#c89a5a', '#1a1a1a'];
    const tops = ['#3f5f7a', '#a8403a', '#3c6e47', '#7a4fa0', '#c9a24a', '#556', '#8a5a3a', '#4a6a5a'];
    const stylesF = ['bun', 'pony', 'long', 'short'], stylesM = ['short', 'short', 'bald'];
    const look = { skin: U.pick(rng, skins), hair: U.pick(rng, old ? hairsOld : hairs), style: v.sex === 'f' ? U.pick(rng, old ? ['bun', 'short'] : stylesF) : U.pick(rng, old ? ['short', 'bald'] : stylesM), top: U.pick(rng, tops), pants: U.pick(rng, ['#2f3640', '#334a6a', '#4a3a2a']), shoes: '#222' };
    if (v.sex === 'm' && !young && rng() < 0.25) look.cap = '#3a3a3a';
    if (rng() < 0.12) look.glasses = true;
    if (v.p === 'landwirt') { look.vest = true; look.cap = '#5a4a2a'; }
    if (v.p === 'krampus') { look.skin = '#4a3a30'; look.hair = '#201814'; look.style = 'long'; look.top = '#3a2a20'; look.pants = '#2a1c14'; look.cap = '#2a1c14'; }
    if (v.id === 'st_bar' || v.id === 'st_disco') look.top = '#222';
    if (v.id === 'st_bad') look.top = '#e8f4fa';
    return { id: v.id, name: v.name, look, scale: (young ? 0.93 : 0.9) + rng() * 0.12, role: roleOf(v), pers: v.p, sex: v.sex, job: v.job, staffAt: v.staffAt, dlg: v.dlg, villager: true, homeless: !!v.homeless };
  };
  const roleOf = v => v.staffAt ? 'Personal' : v.job ? 'Arbeitet im Ort' : ({ pension: 'Pensionist/in', eltern: 'Einheimische/r', pendler: 'Pendler/in', landwirt: 'Landwirt', schueler: 'Schüler/in', jung: 'Einheimische/r', krampus: 'Krampus' })[v.p] || 'Einheimische/r';

  /* ---------- Wetter & Datum ---------- */
  R.wx = function (G, day) { return day === G.day && G.weather ? G.weather.type : SIL.Sim.weatherFor(day); };
  R.date = day => new Date(2026, 10, 23 + day);

  /* ---------- Plan-Erzeugung ---------- */
  class Plan {
    constructor() { this.t = new Array(1800); this.lock = new Uint8Array(1800); }
    free(a, b) { a = Math.max(0, a | 0); b = Math.min(1800, b | 0); if (b <= a) return false; for (let i = a; i < b; i++) if (this.t[i] !== undefined) return false; return true; }
    fill(a, b, t, lock) { a = Math.max(0, a | 0); b = Math.min(1800, b | 0); for (let i = a; i < b; i++) { this.t[i] = t; if (lock) this.lock[i] = 1; } }
  }

  // Alle Pläne eines Tages (Map id → Plan)
  R.dayPlans = function (G, day) {
    const c = R.cache[day]; if (c) return c;
    const NPCs = SIL.NPCs, wd = (day % 7) + 1, wx = R.wx(G, day), date = R.date(day), month = date.getMonth(), plans = new Map();
    const evs = SIL.events ? SIL.events.forDay(day) : [];
    const rngDay = U.rng(day * 7919 + 13);
    const recs = NPCs.recs;
    // 1) feste Blöcke (Arbeit, Schule, Dienstplan)
    for (const r of recs) {
      const d = r.def, P = new Plan(); plans.set(d.id, P);
      const rng = U.rng(hash(d.id) * 31 + day * 977 + 5);
      const outOK = rng() < OUT_P[wx];
      const home = d.homeless ? 'away' : (d.id === 'maria' ? 'home' : 'home_' + d.id);
      r.homeKey = home;
      const ctx = { P, d, rng, wd, wx, month, day, outOK, evs, G, home, wd7: wd };
      ctx.rnd = n => Math.floor(rng() * n);
      ctx.open = (pl, t) => SIL.isOpen(pl, wd, t);
      ctx.visit = (pl, a, dur) => { if (!ctx.open(pl, a + 3) || !P.free(a, a + dur)) return false; P.fill(a, a + dur, pl); return true; };
      ctx.idle = (sp, a, dur) => { if (!P.free(a, a + dur)) return false; P.fill(a, a + dur, sp); return true; };
      ctx.stroll = (a, dur) => { const k = R.strollCount || 12; let ok = false; for (let t = a; t < a + dur; t += 13) { const n = Math.min(13, a + dur - t); if (P.free(t, t + n)) { P.fill(t, t + n, 'spot:s' + ((hash(d.id) + t + day * 3) % k)); ok = true; } } return ok; };
      ctx.shop = () => SHOPS[(hash(d.id) + day) % 4 === 0 ? ctx.rnd(4) : (hash(d.id) % 4)]; // meist der "eigene" Laden
      ctx.anyShop = () => SHOPS[ctx.rnd(4)];
      ctx.hike = R.hike;
      R.fixed(ctx);
      d._ctx = ctx;
    }
    // 2) Veranstaltungen (Priorität vor dem Alltag)
    for (const ev of evs) for (const r of recs) {
      const d = r.def, ctx = d._ctx; if (!ctx || d.staffAt || d.job || d.id === 'maria' && R.pinned(G, d)) continue;
      const who = ev.who || {}; let pr = who[d.pers || (d.id.startsWith('st_') ? 'staff' : 'story')] || who[d.id] || 0;
      if (ev.sex && d.sex !== ev.sex) pr *= 0.15; if (ev.outdoor) pr *= (wx === 'rain' ? 0.5 : wx === 'snow' ? 0.8 : 1);
      if (d.pers === 'krampus') pr = ev.id === 'krampus' ? 1 : 0;
      if (ctx.rng() >= pr) continue;
      let a, b;
      if (d.pers === 'krampus') { a = ev.from; b = ev.to; }
      else if (ev.stay) { const span = Math.max(10, ev.to - ev.from - ev.stay[0]); a = ev.from + ctx.rnd(span); b = Math.min(ev.to, a + ev.stay[0] + ctx.rnd(ev.stay[1] - ev.stay[0] + 1)); }
      else { a = ev.from + ctx.rnd(25) - 8; b = ev.to - ctx.rnd(35); }
      if (ctx.P.free(a, b)) { ctx.P.fill(a, b, ev.spot || ev.place); ctx.P.ev = ev.id; }
    }
    // 3) Alltag in den freien Zeitfenstern
    for (const r of recs) { const ctx = r.def._ctx; if (ctx) R.routine(ctx); }
    // 4) Gespräche am Gartenzaun / Bankerl (zwei Leute, gleiche Zeit)
    R.pairs(G, plans, recs, wd, wx, rngDay);
    for (const r of recs) delete r.def._ctx;
    // nur heute und gestern merken
    for (const k of Object.keys(R.cache)) if (+k < day - 1) delete R.cache[k];
    R.cache[day] = plans; return plans;
  };
  R.plan = (G, id, day) => R.dayPlans(G, day).get(id);
  R.pinned = (G, d) => typeof d.pin === 'function' && d.pin(G);

  // feste Blöcke
  R.fixed = function (c) {
    const { P, d, wd, rng, rnd } = c, pers = d.pers;
    const slots = pl => { const h = SIL.data.places[pl] && SIL.data.places[pl].hours; return h && h[wd] ? h[wd] : []; };
    if (d.sched && !d.villager && d.id !== 'maria') { // Geschichte: bestehender Dienstplan bleibt unverändert
      for (const s of d.sched.slice().reverse()) { const a = U.parseHM(s.from), b = U.parseHM(s.to); P.fill(a, b, s.place || 'away', true); }
    }
    if (d.staffAt) { for (const [a, b] of slots(d.staffAt)) P.fill(U.parseHM(a) - 15, U.parseHM(b) + 8, d.staffAt, true); }
    if (d.job) { for (const [a, b] of slots(d.job)) P.fill(U.parseHM(a) - 12, U.parseHM(b) + 6, d.job, true); }
    if (pers === 'schueler' && wd <= 5) { const a = T(7, 35) + rnd(12); P.fill(a, T(13, 5) + rnd(30), 'schule', true); }
    if (pers === 'pendler' && wd <= 5) { const j = rnd(20); P.fill(T(6, 38) + j, T(6, 52) + j, 'front:bahnhof', true); P.fill(T(6, 52) + j, T(wd === 5 ? 15 : 16, 58) + rnd(20), 'away', true); const r = T(wd === 5 ? 16 : 17, 8) + rnd(15); P.fill(r - 20, r, 'away', true); P.fill(r, r + 9, 'front:bahnhof', true); }
    if (pers === 'jung' && wd <= 5) { P.fill(T(7, 20) + rnd(25), T(16, 40) + rnd(40), 'away', true); }
    if (pers === 'landwirt') { if (wd <= 6) { P.fill(T(5, 40), T(11, 30), 'away', true); P.fill(T(13, 30), T(wd === 6 ? 15 : 17, 40), 'away', true); } else P.fill(T(6, 30), T(8, 40), 'away', true); }
    if (pers === 'eltern' && wd <= 5) { P.fill(T(11, 45), T(12, 20), 'front:volksschule', true); }
  };

  // Alltagsroutine je Typ (nur in freien Zeitfenstern)
  R.routine = function (c) {
    const { P, d, wd, wx, rng, rnd, outOK, month } = c, pers = d.pers, sat = wd === 6, sun = wd === 7, winter = month >= 10 || month <= 2;
    const vis = (pl, a, dur) => c.visit(pl, a, dur);
    if (d.id === 'maria') { // zuerst gesperrt (Geschichte); danach kleine Besorgungen
      if (R.pinned(c.G, d)) { P.fill(0, 1800, 'home', true); return; }
      P.fill(0, T(9, 25), 'home', true);
      if (!sun) { vis('baeckerei', T(9, 40), 18); vis(c.anyShop(), T(10, 20), 28 + rnd(10)); }
      if (outOK && !winter || outOK && rng() < 0.5) c.stroll(T(11, 20), 30);
      if (wd === 3 || sat) vis('cafe', T(14, 40), 50);
      if (sun) { vis('kirche', T(8, 55), 55); }
      P.fill(T(17, 0), 1800, 'home', true);
      return;
    }
    if (d.sched && !d.villager) return R.storyFill(c);
    if (pers === 'pension') {
      const early = T(6, 50) + rnd(40);
      if (!sun) vis('baeckerei', early + 10, 12 + rnd(8)); else { vis('kirche', T(8, 50) + rnd(8), 55); c.idle('front:kirche', T(9, 50) + rnd(8), 15 + rnd(15)); }
      if (outOK) c.stroll(T(9, 20) + rnd(50), 38 + rnd(30));
      if (outOK && rng() < 0.5) c.stroll(T(15, 30) + rnd(50), 30 + rnd(25));
      if (!sun && rng() < 0.7) vis(c.shop(), T(10, 40) + rnd(40), 20 + rnd(10));
      if (outOK && wx !== 'snow' && rng() < 0.6) c.idle('spot:plaza', T(11, 10) + rnd(50), 40 + rnd(45));
      if (rng() < (outOK ? 0.55 : 0.85)) vis('cafe', T(14, 40) + rnd(50), 55 + rnd(30));
      if (!sun && rng() < 0.35) vis('apotheke', T(8, 40) + rnd(60), 10 + rnd(8));
      if (wd === 1 && d.sex === 'f') vis('kirche', T(19, 25), 80); // Kirchenchor/Rosenkranz
      if (sun && rng() < 0.5) vis('gasthof', T(11, 25) + rnd(15), 85 + rnd(30));
      if (!sun && !sat && rng() < 0.2) vis('bank', T(9, 0) + rnd(150), 12);
    } else if (pers === 'eltern') {
      if (!sun) vis('baeckerei', T(7, 50) + rnd(40), 10 + rnd(6));
      if (wd <= 6) vis(c.shop(), T(9, 20) + rnd(60), 22 + rnd(15));
      if (outOK && wd <= 5) c.stroll(T(13, 5) + rnd(20), 35 + rnd(25));
      if (wd === 3 || wd === 5) vis('bad', T(14, 40), 70 + rnd(30));
      if (sat) { vis(c.anyShop(), T(9, 10) + rnd(60), 30); if (rng() < 0.6) vis('bad', T(14, 0), 80); if (rng() < 0.4) vis('cafe', T(14, 40), 55); if (rng() < 0.35) vis('kino', T(15, 5), 120); }
      if (sun) { vis('kirche', T(8, 55) + rnd(5), 55); c.idle('front:kirche', T(9, 55), 15 + rnd(12)); if (rng() < 0.4) vis('gasthof', T(11, 25), 90); if (rng() < 0.55) vis('bad', T(13, 30), 80); if (outOK && rng() < 0.5) c.stroll(T(14, 10), 70); }
      if (wd <= 5 && rng() < 0.35) vis('cafe', T(15, 20) + rnd(40), 50);
      if (wd <= 5 && rng() < 0.15) vis('apotheke', T(14, 5), 10);
      if (wd <= 5 && rng() < 0.15) vis('gemeinde', T(9, 10) + rnd(30), 14);
    } else if (pers === 'pendler') {
      if (wd <= 5) {
        if (rng() < 0.25) vis('baeckerei', T(6, 12) + rnd(15), 8);
        if (rng() < 0.4) vis(c.anyShop(), T(17, 40) + rnd(25), 18);
        if (wd === 5 && rng() < 0.45) vis(rng() < 0.5 ? 'gasthof' : 'bar', T(19, 40) + rnd(40), 100 + rnd(60));
        if (wd === 3 && rng() < 0.3) vis('bad', T(18, 0), 70);
      }
      if (sat) { vis(c.anyShop(), T(8, 30) + rnd(60), 30); if (rng() < 0.4 && outOK) c.stroll(T(10, 40), 40); if (rng() < 0.45) vis('disco', T(22, 30) + rnd(40), 170); if (rng() < 0.5) vis(rng() < 0.55 ? 'gasthof' : 'bar', T(19, 30) + rnd(40), 120 + rnd(50)); }
      if (sun) { vis('kirche', T(8, 55), 55); if (rng() < 0.5 && wx !== 'snow') c.hike(c); else if (rng() < 0.4) vis('gasthof', T(11, 25), 90); }
    } else if (pers === 'landwirt') {
      if (!sun) vis('baeckerei', T(5, 20), 8);
      if (sun) vis('kirche', T(8, 55), 55);
      if (sun && rng() < 0.6) vis('gasthof', T(11, 30) + rnd(15), 110);
      if (wd === 5 && rng() < 0.5) vis('gasthof', T(19, 30) + rnd(30), 130);
    } else if (pers === 'schueler') {
      if (wd <= 5) {
        if (rng() < 0.5) vis('baeckerei', T(7, 8) + rnd(8), 6);
        if (outOK && wx !== 'snow') c.idle('spot:pitch', T(15, 30) + rnd(30), 70 + rnd(40)); else if (rng() < 0.5) vis('cafe', T(15, 10) + rnd(30), 60);
        if (rng() < 0.3) vis(c.anyShop(), T(13, 40) + rnd(20), 14);
      } else {
        if (rng() < 0.6) vis('kino', sat ? T(15, 22) : T(15, 22), 115);
        else if (outOK) c.idle('spot:park', T(14, 0) + rnd(40), 70 + rnd(60));
        if (sat && rng() < 0.7) vis('disco', T(22, 30), 105);
        if (rng() < 0.85) vis('bad', T(13, 30) + rnd(15), 75);
      }
    } else if (pers === 'jung') {
      if (wd <= 5) {
        if (rng() < 0.3) vis(c.anyShop(), T(17, 30) + rnd(30), 18);
        if (wd === 2 && outOK) c.idle('spot:pitch', T(18, 30), 90); // Training
        if ((wd === 4 || wd === 5) && rng() < 0.7) vis('bar', T(20, 10) + rnd(40), wd === 5 ? 75 + rnd(30) : 120 + rnd(80));
        if (wd === 3) vis('bad', T(18, 20), 75);
        if (wd === 5 && rng() < 0.6) vis('kino', T(20, 22), 125);
        if (wd === 5 && rng() < 0.95) vis('disco', T(22, 40) + rnd(30), 190);
      } else {
        if (sat) { vis('cafe', T(10, 30), 60); if (rng() < 0.6) vis('kino', T(19, 52), 118); else if (rng() < 0.5) vis('kino', T(17, 38), 112); vis('bar', T(20, 0) + rnd(30), 95); if (rng() < 0.95) vis('disco', T(22, 40) + rnd(30), 210); }
        if (sun) { if (wx !== 'snow' && rng() < 0.65) c.hike(c); else vis('gasthof', T(11, 25), 100); }
      }
    }
  };
  // Wandern/Radfahren: Treffpunkt Talstation, dann Stunden unterwegs
  R.hike = function (c) {
    const { P, rnd } = c, a = T(8, 20) + rnd(40), b = a + 270 + rnd(90);
    if (P.free(a, b)) { P.fill(a, a + 12, 'front:talstation'); P.fill(a + 12, b - 12, 'away'); P.fill(b - 12, b, 'front:talstation'); P.hiking = true; }
  };
  // Geschichte-Figuren: Dienstplan bleibt, die Lücken werden mit Alltag gefüllt
  R.storyFill = function (c) {
    const { P, d, wd, rng, rnd, outOK } = c, id = d.id, vis = (pl, a, dur) => c.visit(pl, a, dur);
    if (id === 'moser') { vis('spar', T(12, 40) + rnd(10), 18); if (wd === 1) vis('kirche', T(19, 25), 80); if (wd === 3 && rng() < 0.5) vis('cafe', T(17, 40), 45); if (wd === 7) vis('kirche', T(8, 55), 55); }
    else if (id === 'steiner') { if (wd === 4) vis('gasthof', T(19, 40), 160); else if (wd === 7) vis('kirche', T(8, 55), 55); if (wd === 5 && rng() < 0.4) vis('bar', T(19, 40), 90); }
    else if (id === 'huber') { if (wd === 4) vis('gasthof', T(20, 0), 120); else if (wd === 6 && rng() < 0.6) vis('bar', T(20, 30), 90); }
    else if (id === 'kurt') { if (wd === 2) vis('gasthof', T(19, 0), 180); else if (wd === 5) vis('bar', T(19, 50), 120); vis('baeckerei', T(6, 5), 6); }
    else if (id === 'bank') { if (wd === 3) vis('cafe', T(16, 12), 45); if (wd === 5 && outOK) c.stroll(T(16, 15), 40); if (wd === 2) vis('bad', T(17, 30), 70); }
    else if (id === 'apo') { if (outOK) c.stroll(T(18, 15), 35); if (wd === 2) vis('kirche', T(19, 25), 80); }
    else if (id === 'gemeinde') { vis('baeckerei', T(12, 8), 10); vis('hofer', T(12, 20), 20); if (outOK) c.stroll(T(13, 0), 40); if (wd === 6) vis('cafe', T(10, 0), 60); }
    else if (id === 'wirt') { /* Luca: Casale bis Betriebsschluss */ }
    else if (id === 'schalter') { if (wd === 7) vis('kirche', T(8, 55), 55); }
    else if (id === 'tank') { if (wd === 5 && rng() < 0.5) vis('bar', T(21, 30), 90); }
  };

  // Zwei Leute plaudern am Gartenzaun / auf der Bank
  R.pairs = function (G, plans, recs, wd, wx, rng) {
    const cand = recs.filter(r => ['pension', 'eltern'].includes(r.def.pers) && !r.def.homeless);
    const outOK = rng() < OUT_P[wx];
    const windows = [T(10, 30), T(11, 0), T(14, 30), T(15, 30), T(16, 15)];
    const shuf = cand.slice().sort((a, b) => hash(a.def.id + wd) - hash(b.def.id + wd));
    let made = 0;
    for (let i = 0; i + 1 < shuf.length && made < 3; i += 2) {
      const A = shuf[i], B = shuf[i + 1], a = windows[Math.floor(rng() * windows.length)], dur = 22 + Math.floor(rng() * 18);
      if (wd === 7 || !outOK && rng() < 0.7) continue;
      const PA = plans.get(A.def.id), PB = plans.get(B.def.id); if (!PA || !PB) continue;
      if (PA.free(a - 8, a + dur + 8) && PB.free(a - 8, a + dur + 8)) { const sp = 'fence:' + A.def.id; PA.fill(a, a + dur, sp); PB.fill(a, a + dur, sp); made++; }
    }
  };

  /* ---------- Abfrage ---------- */
  // Zielort für jetzt (oder null = unterwegs/außerhalb)
  R.desired = function (G, r) {
    const d = r.def, min = Math.floor(G.min);
    if (d.id === 'maria' && R.pinned(G, d)) return 'home';
    if (d.onlyIf && !d.onlyIf(G)) return null;
    if (d.override) { const o = d.override(G); if (o) return o; }
    const P = R.plan(G, d.id, G.day); if (!P) return null;
    let v = P.t[min];
    if (v === undefined && min < 360) { const Y = R.plan(G, d.id, G.day - 1); if (Y && Y.t[min + 1440] !== undefined) v = Y.t[min + 1440]; }
    if (v === undefined) v = r.homeKey || 'home_' + d.id;
    return v === 'away' ? null : v;
  };
  // Was tut die Person gerade? (für Gespräche)
  R.activity = function (G, r) {
    const t = r.place || '', pl = SIL.data.places[t];
    if (r.state === 'walking') return 'unterwegs';
    if (t.startsWith('spot:s')) return 'beim Spazieren';
    if (t === 'spot:plaza') return 'auf der Bank';
    if (t.startsWith('fence:')) return 'plaudert';
    if (pl) return pl.kind === 'shop' ? 'beim Einkaufen' : pl.kind === 'food' ? 'beim Essen' : 'im ' + pl.short;
    return '';
  };

  /* ---------- Gesprächsstoff ---------- */
  const WX = { snow: ['Schon wieder Schnee – aber so soll es im Advent sein.', 'Der Schnee bleibt heuer früh liegen.', 'Bei dem Schnee fährt man besser langsam.'], rain: ['Dieser Regen hört gar nicht mehr auf.', 'Bei dem Wetter jagt man keinen Hund hinaus.', 'Nasskalt ist es, was?'], fog: ['Der Nebel hängt wieder im Tal.', 'Man sieht ja kaum bis zum Kirchturm.', 'Nebel im November, wie immer.'], clear: ['Schönes Wetter heute, die Lienzer Dolomiten leuchten richtig.', 'Endlich Sonne im Tal!', 'Bei so einem Tag geht man gern hinaus.'] };
  const PERS = {
    pension: ['Früher war im Ort mehr los. Aber ruhig ist es auch schön.', 'Die Jugend fährt alle nach Lienz oder Innsbruck.', 'Beim Stammtisch erfährt man alles.', 'Mein Knie spürt das Wetter schon vorher.'],
    eltern: ['Der Bub hat schon wieder Fußball im Kopf.', 'Der Einkauf frisst jede Woche mehr vom Geld.', 'Im Hallenbad ist es am Mittwoch am ruhigsten.', 'Die Schulbusse sind morgens überfüllt.'],
    pendler: ['Der Zug nach Lienz war heute wieder voll.', 'Pendeln ist lang, aber hier wohnt man schön.', 'Am Freitag gibt’s ein Bier im Gasthof, das muss sein.'],
    landwirt: ['Die Kühe wollen immer zuerst versorgt werden.', 'Das Heu war heuer gut, aber das Futter wird knapp.', 'Ohne Arbeit gibt’s keinen Hof.'],
    schueler: ['Mathe ist das Schlimmste. Alles andere geht.', 'Am Wochenende ist Disco im Almrausch – wenn man schon darf.', 'Im Kino läuft was Gutes, glaub ich.'],
    jung: ['Am Wochenende ist in Sillian doch mehr los, als man glaubt.', 'Wandern am Thurntaler – das ist mein Ausgleich.', 'Nach der Arbeit noch auf ein Bier in die Bar.'],
    job: ['Heute ist es eher ruhig bei uns.', 'Die Stammkunden kenne ich alle beim Namen.'],
    staff: ['Heute ist es gemütlich hier.', 'Kommen Sie ruhig öfter vorbei.'],
    krampus: ['Hrrr! Hast du brav gebetet?', 'Grrr … und die Rute bekommt nur, wer sie verdient!'],
    story: []
  };
  R.chatter = function (G, rec) {
    const d = rec.def, rng = Math.random, out = [];
    const wx = G.weather ? G.weather.type : 'clear';
    const pl = PERS[d.pers] || [];
    const hour = G.min / 60, wd = (G.day % 7) + 1;
    if (hour < 9) out.push('Guten Morgen! Früh unterwegs heute.'); else if (hour > 19) out.push('Schon so spät. Der Tag geht schnell vorbei.');
    out.push(U.pick(rng, WX[wx] || WX.clear));
    if (pl.length) out.push(U.pick(rng, pl));
    if (SIL.events) { const t = SIL.events.hintFor(G); if (t) out.push(t); }
    if (wd === 7) out.push('Sonntag – da ist der Ort ganz still.');
    if (rng() < 0.4) out.push(U.pick(rng, SIL.story.smalltalk));
    const act = R.activity(G, rec); if (act === 'beim Einkaufen') out.push('Nur schnell was besorgen, dann geht’s heim.');
    return U.pick(rng, out);
  };
})();
