/* Simulation: Uhr, Wetter, Bedürfnisse, Geld, Inventar */
(function () {
  'use strict';
  const SIL = window.SIL, U = SIL.util;
  const Sim = SIL.Sim = {};
  const NEEDS = Sim.NEEDS = ['hunger', 'thirst', 'energy', 'mood', 'hygiene', 'stress'];
  Sim.LABEL = { hunger: 'Hunger', thirst: 'Durst', energy: 'Energie', mood: 'Laune', hygiene: 'Hygiene', stress: 'Stress' };

  Sim.makeChar = function (id) {
    const d = SIL.data.chars[id];
    return { id, money: d.money, needs: { hunger: 80, thirst: 80, energy: 90, mood: 70, hygiene: 85, stress: id === 'franz' ? 25 : 12 }, inv: {}, unlocked: id === 'franz', loc: { s: 'away' }, x: 0, y: 0, dir: 'd', rel: {}, trust: 50 };
  };

  // ---- Uhr ----
  Sim.weekday = G => (G.day % 7) + 1;           // Tag 0 = Montag
  Sim.clockText = G => U.hhmm(G.min);
  Sim.dayName = G => U.WEEKDAYS[Sim.weekday(G) - 1];
  Sim.dateText = G => { const d = new Date(2026, 10, 23 + G.day); return d.getDate() + '. ' + U.MONTHS[d.getMonth()]; };
  // Dunkelheit 0..1 nach Uhrzeit (Spätherbst: Sonne ca. 07:15–16:45)
  Sim.night = min => {
    const m = min;
    if (m >= 17 * 60 + 30 || m < 6 * 60 + 15) return 1;
    if (m < 7 * 60 + 15) return 1 - (m - (6 * 60 + 15)) / 60;
    if (m > 16 * 60 + 15) return (m - (16 * 60 + 15)) / 75;
    return 0;
  };
  Sim.advance = function (G, dtMin) {
    G.min += dtMin;
    while (G.min >= 1440) { G.min -= 1440; G.day++; Sim.newDay(G); }
  };
  // Wetter eines beliebigen Tages (deterministisch; auch für die Tagespläne der NPCs)
  Sim.weatherFor = day => { const r = U.rng(1000 + day * 7)(); return r < 0.35 ? 'snow' : r < 0.55 ? 'rain' : r < 0.7 ? 'fog' : 'clear'; };
  Sim.newDay = function (G) {
    const w = G.weather; w.type = Sim.weatherFor(G.day);
    G.flags['day_' + G.day] = true;
    if (SIL.Quest) SIL.Quest.onNewDay(G);
    if (SIL.phone) SIL.phone.onNewDay(G);
  };
  Sim.weatherEnv = function (G, env, dt) {
    const w = G.weather; const tgtS = w.type === 'snow' ? 1 : 0;
    env.snow += (tgtS - env.snow) * Math.min(1, dt * 0.02);
    env.snow = U.clamp(env.snow, 0, 1); env.wet = w.type === 'rain' || (w.type === 'snow' && env.snow > .1); env.rain = w.type === 'rain' ? 1 : 0; env.fog = w.type === 'fog' ? 1 : 0;
  };

  // ---- Bedürfnisse (Werte 0..100; Stress: hoch = schlecht) ----
  Sim.tick = function (c, dtMin, ctx) {
    const n = c.needs, k = dtMin; ctx = ctx || {};
    const act = ctx.running ? 1.8 : ctx.moving ? 1.2 : 1;
    if (ctx.sleeping) { n.hunger -= 0.018 * k; n.thirst -= 0.025 * k; n.energy += 0.19 * k; n.stress -= 0.05 * k; }
    else { n.hunger -= 0.055 * k * act; n.thirst -= 0.085 * k * act; n.energy -= 0.036 * k * act; n.hygiene -= 0.02 * k * act; }
    // Stress/Laune-Kopplung
    if (n.hunger < 20 || n.thirst < 20) { n.mood -= 0.04 * k; n.stress += 0.03 * k; }
    if (n.energy < 20) { n.mood -= 0.03 * k; n.stress += 0.025 * k; }
    if (n.hygiene < 25) n.mood -= 0.015 * k;
    if (!ctx.sleeping && n.stress > 0) n.stress -= 0.006 * k; // leichte Erholung
    for (const a of NEEDS) n[a] = U.clamp(n[a], 0, 100);
    // Gesundheit: Verhungern / Verdursten (Durst tötet schneller)
    if (c.health == null) c.health = 100;
    let loss = 0; if (n.thirst <= 0.5) loss += 0.16 * k; else if (n.thirst < 8) loss += 0.025 * k; if (n.hunger <= 0.5) loss += 0.07 * k; else if (n.hunger < 8) loss += 0.012 * k;
    if (loss > 0) { c.health -= loss; if (n.thirst <= 0.5 && 0.16 >= (n.hunger <= 0.5 ? 0.07 : 0)) c.cause = 'thirst'; else c.cause = 'hunger'; }
    else if (n.hunger > 25 && n.thirst > 25 && c.health < 100) c.health = Math.min(100, c.health + 0.035 * k);
    c.health = Math.max(0, c.health);
  };
  Sim.apply = function (c, fx) {
    for (const k in fx) { c.needs[k] = U.clamp(c.needs[k] + fx[k], 0, 100); }
  };
  Sim.critical = c => {
    const n = c.needs, out = [];
    if (n.hunger < 15) out.push('hungrig'); if (n.thirst < 15) out.push('durstig'); if (n.energy < 12) out.push('erschöpft');
    if (n.stress > 85) out.push('am Limit'); return out;
  };
  // Franz' Nervosität: 0..1 ab Stress 60
  Sim.nervous = c => c.id === 'franz' ? U.clamp((c.needs.stress - 60) / 40, 0, 1) : 0;

  // ---- Geld/Inventar ----
  Sim.fmt = U.money;
  Sim.pay = function (c, amt) { if (c.money + 1e-6 < amt) return false; c.money = Math.round((c.money - amt) * 100) / 100; return true; };
  Sim.earn = function (c, amt) { c.money = Math.round((c.money + amt) * 100) / 100; };
  Sim.give = function (c, id, n) { c.inv[id] = (c.inv[id] || 0) + (n || 1); };
  Sim.take = function (c, id, n) { n = n || 1; if ((c.inv[id] || 0) < n) return false; c.inv[id] -= n; if (c.inv[id] <= 0) delete c.inv[id]; return true; };
  Sim.has = (c, id) => (c.inv[id] || 0) > 0;
  Sim.use = function (c, id) {
    const it = SIL.data.items[id]; if (!it || !Sim.has(c, id)) return false;
    if (it.type === 'key' || it.type === 'ticket') return false;
    Sim.take(c, id); Sim.apply(c, it.fx || {}); return true;
  };
})();
