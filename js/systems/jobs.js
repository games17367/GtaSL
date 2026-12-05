/* BERUFE & WIRTSCHAFT (Phase 2): 15 Berufe mit Schichten, Aufgaben, Gehalt, Rängen und Jobbörse-App im Handy.
   Ablauf: Jobbörse → bewerben → am Dienstort „Dienst starten“ → Aufgaben der Reihe nach erledigen (GPS-Ziel, Zeitlimit, Qualität) →
   Gehaltsabrechnung (Stundenlohn × Rang aufs Bankkonto, Prämien/Trinkgeld bar) → Rang steigt mit Erfahrung.
   Fahrjobs nutzen Dienstwagen (Taxi, Bus, Lkw, Streifenwagen, Feuerwehr, Rettung …), Stationsjobs laufen mit kleinen Spielen am Arbeitsplatz. */
(function () {
  'use strict';
  const SIL = window.SIL, U = SIL.util, h = U.h, S = SIL.Sim;
  const J = SIL.jobs = { active: null, ents: [], fires: [] };
  const g = () => SIL.G;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const rnd = (a, b) => a + Math.random() * (b - a), pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const shuffle = arr => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const RANK_MULT = [1, 1.2, 1.5, 1.9], RANK_XP = [0, 20, 55, 120];
  const sc = () => g().scenes.sillian;
  const front = id => { const i = SIL.NPCs.idx[id]; return i && i.b.front ? { x: i.b.front.x, y: i.b.front.y } : null; };
  const houses = () => sc().map.buildings.filter(b => b.kind === 'house' && b.front && b.reachable !== false && !(g().home && b.id === g().home.bid));
  const houseNear = (from, lo, hi) => { const l = houses().filter(b => { const d = dist(b.front, from); return d >= lo && d <= hi; }); const b = l.length ? pick(l) : pick(houses()); return { b, pos: { x: b.front.x, y: b.front.y } }; };
  const eur = n => S.fmt(Math.round(n * 100) / 100);

  /* ---------- Berufsdaten ---------- */
  const MARKETS = ['spar', 'billa', 'hofer', 'mpreis'];
  const DEFS = J.defs = [
    { id: 'supermarkt', name: 'Supermarkt', icon: '🛒', minAge: 16, wage: 13, hours: [7, 20], depot: () => pick(MARKETS), ranks: ['Aushilfe', 'Mitarbeiter/in', 'Kassenleitung', 'Filialleitung'], desc: 'Kassieren und Regale einräumen bei SPAR, BILLA, HOFER oder MPREIS.' },
    { id: 'kellner', name: 'Kellner/in', icon: '🍽️', minAge: 16, wage: 11, hours: [11, 23], depot: () => pick(['gasthof', 'cafe', 'casale']), ranks: ['Servierhilfe', 'Kellner/in', 'Oberkellner/in', 'Restaurantleitung'], desc: 'Bestellungen merken und richtig servieren – gutes Gedächtnis bringt Trinkgeld.' },
    { id: 'koch', name: 'Koch/Köchin', icon: '👨‍🍳', minAge: 16, wage: 14, hours: [10, 22], depot: () => pick(['gasthof', 'casale']), ranks: ['Küchenhilfe', 'Jungkoch/-köchin', 'Koch/Köchin', 'Küchenchef/in'], desc: 'Rezepte merken, Zutaten wählen und Gerichte auf den Punkt garen.' },
    { id: 'lieferdienst', name: 'Lieferdienst', icon: '📦', minAge: 16, wage: 11, hours: [8, 19], depot: () => 'lagerhaus', veh: ['van', '#e7e7e0', 'Lieferwagen'], ranks: ['Zusteller/in', 'Paketbote/-botin', 'Tourenfahrer/in', 'Depotleitung'], desc: 'Pakete im Ort zustellen – je schneller, desto mehr Prämie.' },
    { id: 'pizza', name: 'Pizzalieferant', icon: '🍕', minAge: 16, wage: 10, hours: [11, 23], depot: () => 'casale', veh: ['hatch', '#c9302c', 'Pizza-Flitzer'], ranks: ['Fahrer/in', 'Stammfahrer/in', 'Tourenfahrer/in', 'Schichtleitung'], desc: 'Heiße Pizza ausliefern. Wird sie kalt, gibt es kein Trinkgeld.' },
    { id: 'taxi', name: 'Taxifahrer/in', icon: '🚕', minAge: 18, wage: 12, hours: [6, 24], depot: () => 'bahnhof', veh: ['hatch', '#e6b800', 'Taxi'], ranks: ['Aushilfsfahrer/in', 'Taxifahrer/in', 'Nachtfahrer/in', 'Flottenleitung'], desc: 'Fahrgäste abholen und ans Ziel bringen. Sanft fahren gibt Trinkgeld.' },
    { id: 'bus', name: 'Busfahrer/in', icon: '🚌', minAge: 18, wage: 17, hours: [5, 22], depot: () => 'bahnhof', veh: ['bus', '#d8d8d2', 'Linienbus'], ranks: ['Fahrer/in', 'Linienfahrer/in', 'Fahrdienstleiter/in', 'Betriebsleiter/in'], desc: 'Linie abfahren, an den Haltestellen exakt halten, pünktlich bleiben.' },
    { id: 'lkw', name: 'LKW-Fahrer/in', icon: '🚛', minAge: 18, wage: 18, hours: [5, 20], depot: () => 'lagerhaus', veh: ['truck', '#2f6f9f', 'Sattelzug'], ranks: ['Nahverkehr', 'Fernfahrer/in', 'Gefahrgutfahrer/in', 'Logistikleitung'], desc: 'Ladung zwischen Lager, Sägewerk, Bahnhof und Depot transportieren.' },
    { id: 'mechaniker', name: 'Mechaniker/in', icon: '🔧', minAge: 16, wage: 15, hours: [7, 17], depot: () => 'werkstatt', ranks: ['Lehrling', 'Geselle/Gesellin', 'Kfz-Meister/in', 'Werkstattleitung'], desc: 'Fehler diagnostizieren und Reparaturen sauber ausführen (Egger Kfz).' },
    { id: 'bau', name: 'Bauarbeiter/in', icon: '🏗️', minAge: 18, wage: 16, hours: [6, 16], depot: () => 'zollhaus', ranks: ['Hilfsarbeiter/in', 'Maurer/in', 'Vorarbeiter/in', 'Polier/in'], desc: 'Mauern, Material holen – Sanierung des Alten Zollhauses.' },
    { id: 'makler', name: 'Immobilienmakler/in', icon: '🏠', minAge: 18, wage: 12, hours: [9, 18], depot: () => 'sparkasse', veh: null, ranks: ['Assistent/in', 'Makler/in', 'Senior-Makler/in', 'Maklerleitung'], desc: 'Kunden zu Häusern fahren und das passende Objekt anbieten – Provision!' },
    { id: 'autohandel', name: 'Autohändler/in', icon: '🚗', minAge: 18, wage: 12, hours: [8, 18], depot: () => 'autohaus', veh: ['hatch', '#3b6fb5', 'Vorführwagen'], ranks: ['Verkäufer/in', 'Fachberater/in', 'Verkaufsleiter/in', 'Autohaus-Chef/in'], desc: 'Im Autohaus Alpental Kunden beraten, Probefahrten machen, Autos verkaufen – Provision.' },
    { id: 'polizei', name: 'Polizei', icon: '👮', minAge: 18, wage: 18, hours: [0, 24], depot: () => 'polizei', veh: ['police', '#f2f2f2', 'Streifenwagen'], test: true, ranks: ['Aspirant/in', 'Inspektor/in', 'Gruppeninspektor/in', 'Revierinspektor/in'], desc: 'Streife fahren, Falschparker aufschreiben und Verdächtige festnehmen.' },
    { id: 'feuerwehr', name: 'Feuerwehr', icon: '🚒', minAge: 18, wage: 17, hours: [0, 24], depot: () => 'feuerwehr', veh: ['firetruck', '#c0221f', 'Löschfahrzeug'], test: true, ranks: ['Probefeuerwehrmann/-frau', 'Feuerwehrmann/-frau', 'Löschmeister/in', 'Kommandant/in'], desc: 'Zu Bränden ausrücken und die Flammen vor Ort löschen.' },
    { id: 'rettung', name: 'Rettungsdienst', icon: '🚑', minAge: 18, wage: 16, hours: [0, 24], depot: () => 'rotkreuz', veh: ['ambulance', '#f4f4f4', 'Rettungswagen'], test: true, ranks: ['Zivildiener/in', 'Rettungssanitäter/in', 'Notfallsanitäter/in', 'Einsatzleiter/in'], desc: 'Patienten versorgen und zur Rettungsstation bringen.' }
  ];
  const def = id => DEFS.find(d => d.id === id);

  /* ---------- Spielstand je Figur (in G.flags) ---------- */
  const st = () => { const G = g(); G.flags.jobs = G.flags.jobs || {}; const id = G.cur.id; G.flags.jobs[id] = G.flags.jobs[id] || { cur: null, prog: {} }; return G.flags.jobs[id]; };
  const prog = id => { const s = st(); s.prog[id] = s.prog[id] || { xp: 0, shifts: 0, earned: 0 }; return s.prog[id]; };
  const rankOf = id => { const xp = prog(id).xp; let r = 0; for (let i = 0; i < RANK_XP.length; i++) if (xp >= RANK_XP[i]) r = i; return r; };
  J.state = st; J.rankOf = rankOf; J.prog = prog;

  /* ---------- Hilfen: Fahrzeug, Figuren ---------- */
  function spawnVeh(type, color, name, near) {
    const G = g(), sc0 = sc(), old = Object.keys(G.vehicles).find(k => G.vehicles[k].jobVeh); if (old) delete G.vehicles[old];
    const v = new SIL.Vehicle({ type, color, owner: G.cur.id, name: 'Dienstwagen · ' + name, plate: 'LZ ' + (100 + Math.floor(Math.random() * 800)) + ' DW', x: near.x, y: near.y, a: 0, fuel: 45, parked: true }); v.map = 'sillian'; v.jobVeh = true;
    for (const r of [80, 120, 170, 230, 300]) for (let k = 0; k < 8; k++) for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) { const an = k * Math.PI / 4, x = near.x + Math.cos(an) * r, y = near.y + Math.sin(an) * r; v.x = x; v.y = y; v.a = a; if (!v.hits(sc0, x, y, a) && !G.vehOverlap(v)) { G.vehicles['dienst_' + G.cur.id] = v; return v; } }
    v.x = near.x + 100; v.y = near.y + 40; G.vehicles['dienst_' + G.cur.id] = v; return v;
  }
  const LOOK = { skins: ['#f1c9a5', '#d6a583', '#b98863', '#8a5d3f'], hairs: ['#2a2018', '#6b4a2a', '#b8892f', '#c8c8c8', '#8a2a1a'], tops: ['#3a5a8a', '#a33a3a', '#3a8a5a', '#d6b13a', '#4a4a52', '#e8e8e8', '#7a3a8a'] };
  const NAMES = ['Herr Kofler', 'Frau Steiner', 'Herr Mair', 'Frau Gasser', 'Herr Berger', 'Frau Wieser', 'Herr Trojer', 'Frau Oberhauser', 'Herr Bachler', 'Frau Lugger', 'Herr Ortner', 'Frau Mayr'];
  let entN = 0;
  function mkEnt(pos, name, extra) {
    const e = new SIL.Person({ id: 'job' + (++entN), name: name || pick(NAMES), look: { skin: pick(LOOK.skins), hair: pick(LOOK.hairs), style: pick(['short', 'long', 'pony', 'bald']), top: pick(LOOK.tops), pants: '#2a2e3a', shoes: '#2a2a2a' } });
    e.x = pos.x + rnd(-20, 20); e.y = pos.y + rnd(20, 40); e.dir = 'd'; e.tag = e.name; e.jobEnt = true; Object.assign(e, extra || {}); J.ents.push(e); return e;
  }
  const rmEnt = e => { const i = J.ents.indexOf(e); if (i >= 0) J.ents.splice(i, 1); };

  /* ---------- Minispiele (DOM) ---------- */
  let overlay = null, keyH = null;
  function showMini(title, node, onKey) {
    const ui = SIL.ui; overlay = ui.modal(title, node, { noClose: true, cls: 'jobmini' });
    if (keyH) window.removeEventListener('keydown', keyH); keyH = e => { if (!overlay || !overlay.isConnected) return; if (onKey && (e.code === 'Space' || e.code === 'KeyE' || e.code === 'Enter')) { e.preventDefault(); onKey(); } }; window.addEventListener('keydown', keyH);
  }
  function endMini() { if (keyH) { window.removeEventListener('keydown', keyH); keyH = null; } SIL.ui.closeModal(); overlay = null; }
  const btn = (t, f, cls) => h('button', { class: 'btn ' + (cls || ''), onclick: e => { e.stopPropagation(); SIL.audio.sfx('click'); f(e); } }, t);

  // Timing-Spiel: Marker läuft hin und her, im grünen Bereich „Jetzt!“ drücken
  J.timing = function (o, cb) {
    let round = 0, hits = 0, pos = 0, dir = 1, zone = o.zone || 0.22, zc = 0.5, raf = 0, last = 0, locked = false;
    const bar = h('div', { class: 'tm-bar' }), zn = h('div', { class: 'tm-zone' }), mk = h('div', { class: 'tm-mark' }), icon = h('div', { class: 'tm-icon' }, o.icons ? o.icons[0] : '🔨'), info = h('div', { class: 'muted' }, ''), res = h('div', { class: 'tm-res' }, '');
    bar.append(zn, mk);
    const newRound = () => { icon.textContent = o.icons ? o.icons[round % o.icons.length] : icon.textContent; zone = Math.max(0.1, (o.zone || 0.22) - round * 0.012); zc = rnd(zone / 2 + 0.05, 1 - zone / 2 - 0.05); zn.style.left = ((zc - zone / 2) * 100) + '%'; zn.style.width = (zone * 100) + '%'; info.textContent = (o.label || 'Treffer') + ' ' + (round + 1) + '/' + o.n; };
    const hit = () => {
      if (locked) return; const ok = Math.abs(pos - zc) <= zone / 2; if (ok) { hits++; SIL.audio.sfx('pickup'); res.textContent = '✔ Treffer'; res.style.color = '#7be08f'; } else { SIL.audio.sfx('crash'); res.textContent = '✘ Daneben'; res.style.color = '#ff8a8a'; }
      round++; if (round >= o.n) { locked = true; cancelAnimationFrame(raf); setTimeout(() => { endMini(); cb(hits / o.n); }, 450); } else newRound();
    };
    const tick = ts => { if (!bar.isConnected) return; const dt = Math.min(0.05, (ts - (last || ts)) / 1000); last = ts; pos += dir * dt * (o.speed || 0.9) * (1 + round * 0.12); if (pos > 1) { pos = 1; dir = -1; } if (pos < 0) { pos = 0; dir = 1; } mk.style.left = (pos * 100) + '%'; raf = requestAnimationFrame(tick); };
    newRound(); showMini(o.title, h('div', { class: 'tm' }, h('p', { class: 'muted' }, o.text || ''), icon, bar, info, res, btn('Jetzt! (Leertaste)', hit, 'big')), hit); raf = requestAnimationFrame(tick);
  };
  // Merkspiel: Folge einprägen, dann in derselben Reihenfolge antippen
  J.memory = function (o, cb) {
    const seq = o.seq, pool = shuffle(o.pool); let idx = 0, right = 0, phase = 'show';
    const row = h('div', { class: 'mem-row' }), tr = h('div', { class: 'mem-pool' }), msg = h('p', {}, ''), body = h('div', {}, h('p', { class: 'muted' }, o.text || ''), row, msg, tr);
    const render = () => { row.innerHTML = ''; seq.forEach((s, i) => row.appendChild(h('span', { class: 'mem-i' + (phase === 'ask' && i < idx ? ' ok' : '') }, phase === 'show' ? s : (i < idx ? s : '❔')))); };
    render(); msg.textContent = 'Merke dir die Reihenfolge …'; const t0 = setTimeout(() => { phase = 'ask'; render(); msg.textContent = 'Jetzt in derselben Reihenfolge antippen!'; for (const p of pool) tr.appendChild(btn(p, () => { if (phase !== 'ask') return; if (p === seq[idx]) right++; idx++; render(); if (idx >= seq.length) { phase = 'done'; setTimeout(() => { endMini(); cb(right / seq.length); }, 400); } }, 'mem-b')); }, o.showMs || 3200);
    showMini(o.title, body); overlay._t = t0;
  };
  // Fragen mit Antwortwahl (Score pro Frage: opt.s oder 1/0)
  J.quiz = function (o, cb) {
    let i = 0, sum = 0; const body = h('div', { class: 'quiz' });
    const ask = () => { body.innerHTML = ''; const q = o.qs[i]; body.append(h('p', { class: 'muted' }, o.text || ''), h('p', { class: 'qq' }, q.q), ...shuffle(q.opts.map((t, k) => ({ t, k }))).map(op => btn(op.t, () => { const sc1 = q.opts[op.k] && q.score ? q.score[op.k] : (op.k === q.ok ? 1 : 0); sum += sc1; i++; SIL.audio.sfx(sc1 >= 1 ? 'pickup' : 'click'); if (i >= o.qs.length) { endMini(); cb(sum / o.qs.length); } else ask(); }, 'quiz-b'))); };
    ask(); showMini(o.title, body);
  };

  const MINIS = {
    scan: cb => J.timing({ title: 'Kasse', text: 'Scanne jeden Artikel, wenn er im grünen Bereich ist.', icons: ['🥛', '🍞', '🧀', '🍎', '🥫', '🍫', '🥚', '🍝'], n: 8, speed: 1.1, zone: 0.26, label: 'Artikel' }, cb),
    sort: cb => J.quiz({ title: 'Regale einräumen', text: 'Wohin gehört der Artikel?', qs: shuffle([{ q: '🥛 Milch', opts: ['Kühlregal', 'Konserven', 'Backwaren', 'Getränke'], ok: 0 }, { q: '🍞 Semmeln', opts: ['Backwaren', 'Tiefkühl', 'Obst', 'Reinigung'], ok: 0 }, { q: '🍎 Äpfel', opts: ['Obst & Gemüse', 'Süßwaren', 'Tiefkühl', 'Konserven'], ok: 0 }, { q: '🥫 Tomaten (Dose)', opts: ['Konserven', 'Kühlregal', 'Backwaren', 'Obst'], ok: 0 }, { q: '🍫 Schokolade', opts: ['Süßwaren', 'Konserven', 'Getränke', 'Obst'], ok: 0 }, { q: '🧊 Eiscreme', opts: ['Tiefkühl', 'Backwaren', 'Konserven', 'Getränke'], ok: 0 }]).slice(0, 4) }, cb),
    serve: cb => { const menu = ['🍺', '🥗', '🍝', '🍕', '🥩', '🍰', '☕', '🍷', '🥟', '🍲']; const m = shuffle(menu); J.memory({ title: 'Bestellung aufnehmen', text: 'Der Gast bestellt – merke dir alles und serviere in derselben Reihenfolge.', seq: m.slice(0, 3 + (J.active ? J.active.rank : 0) % 2), pool: m.slice(0, 6) }, cb); },
    cook: cb => { const ing = ['🍅', '🧄', '🧀', '🍄', '🥩', '🌶️', '🥔', '🧅']; const m = shuffle(ing); J.memory({ title: 'Rezept', text: 'Merke dir die Zutaten und gib sie in der richtigen Reihenfolge in den Topf.', seq: m.slice(0, 4), pool: m.slice(0, 7), showMs: 3000 }, s1 => J.timing({ title: 'Garpunkt', text: 'Nimm das Gericht im richtigen Moment vom Herd.', icons: ['🔥', '🔥', '🍳'], n: 3, speed: 0.8, zone: 0.22, label: 'Garpunkt' }, s2 => cb(s1 * 0.55 + s2 * 0.45))); },
    brick: cb => J.timing({ title: 'Mauern', text: 'Setze jeden Stein genau auf die Markierung.', icons: ['🧱'], n: 5, speed: 0.9, zone: 0.2, label: 'Stein' }, cb),
    diag: cb => { const f = pick([{ s: 'Der Motor ruckelt und die Motorkontrolle leuchtet.', ok: 'Zündkerzen / Zündspule', w: ['Scheibenwischer', 'Reifendruck', 'Radio'] }, { s: 'Beim Bremsen quietscht es laut und das Lenkrad vibriert.', ok: 'Bremsscheiben / Beläge', w: ['Luftfilter', 'Batterie', 'Klimaanlage'] }, { s: 'Das Auto springt morgens nicht an, die Lichter sind schwach.', ok: 'Batterie', w: ['Auspuff', 'Bremsflüssigkeit', 'Stoßdämpfer'] }, { s: 'Das Auto zieht nach rechts, der Reifen sieht abgefahren aus.', ok: 'Spur / Reifen', w: ['Zündspule', 'Kühler', 'Tankdeckel'] }, { s: 'Weißer Dampf kommt aus der Motorhaube, die Temperaturanzeige ist rot.', ok: 'Kühlmittel / Kühler', w: ['Radio', 'Bremsen', 'Reifen'] }]); J.quiz({ title: 'Diagnose', text: 'Kundenauto in der Werkstatt:', qs: [{ q: f.s, opts: [f.ok].concat(f.w), ok: 0 }] }, cb); },
    fix: cb => J.timing({ title: 'Reparatur', text: 'Ziehe die Schrauben im richtigen Moment fest.', icons: ['🔩'], n: 3, speed: 1.0, zone: 0.22, label: 'Schraube' }, cb),
    treat: cb => J.timing({ title: 'Erste Hilfe', text: 'Herzdruckmassage: im richtigen Takt drücken!', icons: ['❤️'], n: 6, speed: 1.15, zone: 0.24, label: 'Druck' }, cb),
    realty: cb => { const wants = pick([{ t: 'Junge Familie, Budget bis 260.000 €, mindestens 100 m² Wohnfläche.', maxP: 260000, minA: 100 }, { t: 'Pensionistenpaar, Budget bis 190.000 €, ab 70 m², möglichst klein und pflegeleicht.', maxP: 190000, minA: 70 }, { t: 'Zugezogener Arzt, Budget bis 420.000 €, mindestens 150 m².', maxP: 420000, minA: 150 }]); const offers = [{ a: Math.round(wants.minA + rnd(8, 30)), p: Math.round(wants.maxP * rnd(0.72, 0.95) / 1000) * 1000, ok: 1 }, { a: Math.round(wants.minA + rnd(10, 40)), p: Math.round(wants.maxP * rnd(1.12, 1.4) / 1000) * 1000, ok: 0 }, { a: Math.round(wants.minA * rnd(0.6, 0.85)), p: Math.round(wants.maxP * rnd(0.5, 0.8) / 1000) * 1000, ok: 0 }]; const names = shuffle(['Haus Sonnenhang', 'Haus Dorfblick', 'Haus Drauweg', 'Haus Bergsicht']).slice(0, 3); const o = offers.map((x, i) => Object.assign({ n: names[i] }, x)); const sh = shuffle(o); J.quiz({ title: 'Besichtigung', text: 'Kundenwunsch: ' + wants.t, qs: [{ q: 'Welches Objekt bietest du an?', opts: sh.map(x => x.n + ' – ' + x.a + ' m² – ' + x.p.toLocaleString('de-AT') + ' €'), score: sh.map(x => x.ok ? 1 : 0), ok: 0 }] }, s => { if (J.active) J.active.sale = s >= 1 ? (o.find(x => x.ok).p) : 0; cb(s); }); },
    cars: cb => { const prof = pick([{ t: 'Pendler: viel Strecke, sparsam, Budget bis 14.000 €.', ok: 'hatch' }, { t: 'Familie mit drei Kindern: viel Platz, Budget bis 22.000 €.', ok: 'van' }, { t: 'Sportfahrer: will Leistung, Budget bis 50.000 €.', ok: 'sport' }]); const price = { hatch: 11900, van: 17900, sport: 39900 }, lab = { hatch: 'Kleinwagen', van: 'Transporter', sport: 'Sportwagen' }; const ks = shuffle(['hatch', 'van', 'sport']); J.quiz({ title: 'Verkaufsgespräch', text: 'Kundenwunsch: ' + prof.t, qs: [{ q: 'Welches Auto empfiehlst du?', opts: ks.map(k => lab[k] + ' – ' + price[k].toLocaleString('de-AT') + ' €'), score: ks.map(k => k === prof.ok ? 1 : 0.35), ok: 0 }] }, s => { if (J.active) J.active.sale = s >= 1 ? price[prof.ok] : s > 0 ? price[ks.find(k => k !== prof.ok)] * 0.6 : 0; cb(s); }); }
  };

  /* Fahrziele auf die Straße legen: liegt ein Ziel (Haustür/Hof) weiter als ~60 % des Zielradius von der Fahrbahn, wird es auf die Fahrspur
     davor gesetzt (nie in Hausecken, Höfe, hinter Zäune). Ergebnis: x/y = Fahrspur, sx/sy = Gehsteig daneben. */
  const roadPoint = (pos, r) => {
    const sc0 = sc(), m = sc0.map, car = q => q.type === 'main' || q.type === 'street', g0 = m.roadGap(pos.x, pos.y, car);
    if (!g0.seg || g0.gap <= Math.max(30, (r || 100) * 0.6)) return { x: pos.x, y: pos.y, sx: pos.x, sy: pos.y + 30 };
    const c = g0.seg, hw = c.r.hw; let ux = pos.x - c.x, uy = pos.y - c.y; const L = Math.hypot(ux, uy) || 1; ux /= L; uy /= L;
    for (const k of [0.62, 0.4, 0]) { const x = c.x + ux * hw * k, y = c.y + uy * hw * k; if (!sc0.blocked(x, y, 10, null)) return { x, y, sx: c.x + ux * (hw + 8), sy: c.y + uy * (hw + 8), snapped: true }; }
    return { x: pos.x, y: pos.y, sx: pos.x, sy: pos.y + 30 };
  };

  /* ---------- Aufgaben-Erzeuger ---------- */
  const T = {
    goto: (pos, label, o) => {
      const t = Object.assign({ k: 'goto', pos, r: 90, label, pay: 12 }, o);
      if (t.needVeh && !t.first && !t.noScore) {   // Fahrziele nie in Hausecken/Höfen: auf die Fahrspur vor dem Ziel setzen, wenn das Ziel weit von der Straße liegt
        const q = roadPoint(t.pos, t.r);
        if (q.snapped) { t.pos = { x: q.x, y: q.y }; if (t.ent) { t.ent.x = q.sx + rnd(-6, 6); t.ent.y = q.sy; } }
      }
      return t;
    },
    work: (pos, label, action, mini, o) => Object.assign({ k: 'work', pos, r: 80, label, action, mini, pay: 16 }, o)
  };
  const stationTasks = (dp, n, make) => { const t = []; for (let i = 0; i < n; i++) t.push(...make(i)); return t; };
  const GEN = {
    supermarkt: (s, dp, n) => stationTasks(dp, n, i => [T.work(dp, 'Kasse', 'Kasse bedienen', 'scan', { pay: 16, delay: i ? 7 : 0 }), T.work(dp, 'Regale', 'Regale einräumen', 'sort', { pay: 14, delay: 5 })]),
    kellner: (s, dp, n) => stationTasks(dp, n + 1, i => [T.work(dp, 'Gäste bedienen', 'Bestellung aufnehmen', 'serve', { pay: 12, tip: 0.5, delay: i ? 7 : 0 })]),
    koch: (s, dp, n) => stationTasks(dp, n, i => [T.work(dp, 'Küche', 'Gericht kochen', 'cook', { pay: 22, delay: i ? 8 : 0 })]),
    mechaniker: (s, dp, n) => stationTasks(dp, n, i => [T.work(dp, 'Kundenauto', 'Fehler diagnostizieren', 'diag', { pay: 14, delay: i ? 8 : 0 }), T.work(dp, 'Reparatur', 'Reparieren', 'fix', { pay: 24 })]),
    bau: (s, dp, n) => { const lag = front('lagerhaus'); const t = []; for (let i = 0; i < n; i++) { t.push(T.work(dp, 'Baustelle', 'Mauern', 'brick', { pay: 24 })); if (lag && i < n - 1) { t.push(T.goto(lag, 'Material holen (Lagerhalle)', { foot: true, pay: 10, r: 110 })); t.push(T.goto(dp, 'Material zur Baustelle bringen', { foot: true, pay: 10, r: 110 })); } } return t; },
    makler: (s, dp, n) => { const t = []; let from = dp; for (let i = 0; i < Math.max(1, n - 1); i++) { const hh = houseNear(from, 500, 2600); t.push(T.goto(hh.pos, 'Kundentermin am Objekt', { pay: 8, limit: 120, client: true, r: 110 })); t.push(T.work(hh.pos, 'Besichtigung', 'Objekt anbieten', 'realty', { pay: 20, r: 140, commission: 0.0006 })); from = hh.pos; } return t; },
    autohandel: (s, dp, n) => { const t = []; for (let i = 0; i < Math.max(1, n - 1); i++) { t.push(T.work(dp, 'Kundengespräch', 'Kunden beraten', 'cars', { pay: 18, delay: i ? 8 : 0, commission: 0.006 })); const far = houseNear(dp, 700, 1800); t.push(T.goto(far.pos, 'Probefahrt: Ziel erreichen', { needVeh: true, pay: 12, limit: 80, r: 120 })); t.push(T.goto(dp, 'Probefahrt: zurück zum Autohaus', { needVeh: true, pay: 10, limit: 90, r: 120 })); } return t; },
    lieferdienst: (s, dp, n) => { const t = []; let from = dp; for (let i = 0; i < n + 2; i++) { const hh = houseNear(from, 400, 2400); t.push(T.goto(hh.pos, 'Paket zustellen', { pay: 15, limit: Math.max(45, dist(from, hh.pos) / 85 + 18), r: 100, say: 'Paket übergeben.' })); from = hh.pos; } return t; },
    pizza: (s, dp, n) => { const t = []; let from = dp; for (let i = 0; i < n + 1; i++) { const hh = houseNear(from, 450, 2600); t.push(T.goto(hh.pos, 'Pizza liefern (noch heiß!)', { pay: 14, tip: 0.7, limit: Math.max(40, dist(from, hh.pos) / 100 + 14), r: 100, needVeh: true, say: 'Pizza übergeben.' })); from = hh.pos; } return t; },
    taxi: (s, dp, n) => { const t = []; let from = dp; for (let i = 0; i < n + 1; i++) { const a = i === 0 ? houseNear(from, 300, 1600) : houseNear(from, 300, 2000), b = houseNear(a.pos, 900, 2800); const e = mkEnt(a.pos, null, { hiddenUntil: i }); t.push(T.goto(a.pos, 'Fahrgast abholen', { pay: 0, needVeh: true, stop: true, limit: Math.max(40, dist(from, a.pos) / 90 + 15), r: 100, ent: e, pickup: true, say: 'Fahrgast steigt ein.' })); const fare = 8 + dist(a.pos, b.pos) / 130; t.push(T.goto(b.pos, 'Fahrgast zum Ziel bringen', { pay: fare, tip: 0.35, needVeh: true, stop: true, limit: dist(a.pos, b.pos) / 80 + 22, r: 100, passenger: true, say: 'Fahrgast ausgestiegen.' })); from = b.pos; } return t; },
    bus: (s, dp, n) => { const stops = (sc().map.busStops || []).map(p => ({ x: p.x, y: p.y })).filter(p => Number.isFinite(p.x)); let route = stops.length >= 4 ? shuffle(stops).slice(0, Math.min(stops.length, 3 + n)) : Array.from({ length: 3 + n }, () => houseNear(dp, 400, 3000).pos); { const rest = route.slice(), ord = []; let cur = dp; while (rest.length) { let bi = 0; for (let k = 1; k < rest.length; k++) if (dist(cur, rest[k]) < dist(cur, rest[bi])) bi = k; cur = rest.splice(bi, 1)[0]; ord.push(cur); } route = ord; }   /* Haltestellen der Reihe nach abfahren (nächste zuerst), keine Zickzack-Linie */ const t = []; let from = dp; route.forEach((p, i) => { t.push(T.goto(p, 'Haltestelle ' + (i + 1) + '/' + route.length + ' (anhalten)', { pay: 18, needVeh: true, stop: true, limit: Math.max(45, dist(from, p) / 80 + 20), r: 90, say: 'Fahrgäste ein- und ausgestiegen.' })); from = p; }); t.push(T.goto(dp, 'Zurück zum Bahnhof', { pay: 10, needVeh: true, limit: 120, r: 130 })); return t; },
    lkw: (s, dp, n) => { const ids = shuffle(['saegewerk', 'schrottplatz', 'forstdepot', 'bahnhof', 'omv', 'tankstelle_ost', 'zollhaus']).filter(id => front(id)).slice(0, 2 + Math.min(2, n)); const t = []; let from = dp; ids.forEach((id, i) => { const p = front(id); t.push(T.goto(p, (i % 2 ? 'Ladung abliefern: ' : 'Ladung aufnehmen: ') + SIL.data.places[id].name, { pay: 12 + dist(from, p) / 90, needVeh: true, stop: true, limit: dist(from, p) / 55 + 40, r: 130, say: i % 2 ? 'Ladung abgeladen.' : 'Ladung verladen.' })); from = p; }); t.push(T.goto(dp, 'Zurück zum Depot', { pay: 8, needVeh: true, limit: 150, r: 140 })); return t; },
    polizei: (s, dp, n) => { const t = []; let from = dp; for (let i = 0; i < n; i++) { const kind = i % 3; if (kind === 0) { const hh = houseNear(from, 500, 2500); t.push(T.goto(hh.pos, 'Streifenpunkt anfahren', { pay: 14, needVeh: true, limit: dist(from, hh.pos) / 85 + 25, r: 120, say: 'Streifenpunkt kontrolliert.' })); from = hh.pos; } else if (kind === 1) { const car = pick(sc().cars || []); const p = car ? { x: car.x, y: car.y } : houseNear(from, 400, 2000).pos; t.push(T.goto(p, 'Falschparker: hinfahren', { pay: 8, limit: dist(from, p) / 85 + 25, r: 150 })); t.push({ k: 'ticket', pos: p, r: 110, label: 'Falschparker', action: 'Strafzettel ausstellen', pay: 16 }); from = p; } else { const hh = houseNear(from, 600, 2400); const e = mkEnt(hh.pos, 'Verdächtiger', { flee: true, tag: 'Verdächtiger' }); t.push(T.goto(hh.pos, 'Einsatz: Ladendiebstahl – zum Tatort', { pay: 10, needVeh: true, limit: dist(from, hh.pos) / 85 + 22, r: 260 })); t.push({ k: 'chase', pos: hh.pos, ent: e, label: 'Verdächtigen festnehmen!', pay: 40, limit: 60 }); from = hh.pos; } } return t; },
    feuerwehr: (s, dp, n) => { const t = []; let from = dp; for (let i = 0; i < Math.max(1, Math.ceil(n / 2)); i++) { const hh = houseNear(from, 600, 2600); t.push(T.goto(hh.pos, 'Brandeinsatz – ausrücken!', { pay: 12, needVeh: true, limit: dist(from, hh.pos) / 90 + 25, r: 240 })); t.push({ k: 'fire', pos: hh.pos, label: 'Brand löschen: zu Fuß an die Flammen!', pay: 45, limit: 140 }); from = hh.pos; } t.push(T.goto(dp, 'Zurück zur Feuerwache', { pay: 6, needVeh: true, limit: 150, r: 150 })); return t; },
    rettung: (s, dp, n) => { const t = []; let from = dp; const rz = front('rotkreuz') || dp; for (let i = 0; i < Math.max(1, Math.ceil(n / 1.5)); i++) { const hh = houseNear(from, 500, 2600); const e = mkEnt(hh.pos, 'Patient', { tag: 'Patient' }); t.push(T.goto(hh.pos, 'Notruf – zum Patienten!', { pay: 12, needVeh: true, limit: dist(from, hh.pos) / 90 + 22, r: 240 })); t.push(T.work(hh.pos, 'Patient', 'Erstversorgung', 'treat', { pay: 30, r: 120, ent: e })); t.push(T.goto(rz, 'Patient zur Rettungsstation bringen', { pay: 14, needVeh: true, limit: dist(hh.pos, rz) / 85 + 25, r: 150, say: 'Patient übergeben.', removeEnt: e })); from = rz; } return t; }
  };

  /* ---------- Schicht ---------- */
  J.canWork = function (id) {
    const G = g(), d = def(id), age = SIL.data.chars[G.cur.id].age;
    if (!d) return 'Unbekannter Beruf.'; if (age < d.minAge) return 'Ab ' + d.minAge + ' Jahren (' + SIL.data.chars[G.cur.id].name + ' ist ' + age + ').';
    return null;
  };
  J.hoursOk = d => { const hr = g().min / 60; return d.hours[0] === 0 && d.hours[1] === 24 ? true : hr >= d.hours[0] && hr < d.hours[1]; };
  J.apply = function (id, cb) {
    const G = g(), d = def(id), err = J.canWork(id); if (err) { SIL.ui.toast(err, 'bad'); return; }
    const done = () => { st().cur = id; SIL.audio.sfx('notify'); SIL.ui.toast('Eingestellt als ' + d.name + ' (' + d.ranks[rankOf(id)] + ').', 'good'); if (cb) cb(); };
    if (!d.test || prog(id).passed) { done(); return; }
    const Q = { polizei: [{ q: 'Du siehst einen Einbruch. Was tust du zuerst?', opts: ['Eigensicherung, Verstärkung rufen', 'Allein hineinstürmen', 'Wegschauen'], ok: 0 }, { q: 'Wie viele Sterne hat die höchste Fahndungsstufe im Spiel?', opts: ['5', '3', '10'], ok: 0 }, { q: 'Ein Falschparker blockiert eine Einfahrt. Maßnahme?', opts: ['Strafzettel ausstellen', 'Auto abschleppen lassen ohne Frist', 'Ignorieren'], ok: 0 }], feuerwehr: [{ q: 'Welche Notrufnummer gilt in Österreich für die Feuerwehr?', opts: ['122', '133', '144'], ok: 0 }, { q: 'Womit löscht man einen Fettbrand?', opts: ['Deckel/Löschdecke', 'Wasser', 'Sand im Wind'], ok: 0 }, { q: 'Wo stellst du das Löschfahrzeug ab?', opts: ['Nah am Brand, Zufahrt frei lassen', 'Mitten in der Einfahrt der Nachbarn', 'Weit weg'], ok: 0 }], rettung: [{ q: 'Welche Notrufnummer hat der Rettungsdienst?', opts: ['144', '133', '122'], ok: 0 }, { q: 'Ein Patient ist bewusstlos und atmet. Was tust du?', opts: ['Stabile Seitenlage', 'Aufsetzen und trinken lassen', 'Alleine lassen'], ok: 0 }, { q: 'Wie schnell drückt man bei der Herzdruckmassage (pro Minute)?', opts: ['100–120', '40–60', '200–240'], ok: 0 }] }[id];
    J.quiz({ title: 'Aufnahmetest ' + d.name, text: 'Bestehe mindestens 2 von 3 Fragen.', qs: Q }, s => { if (s >= 0.66) { prog(id).passed = true; done(); } else SIL.ui.toast('Test nicht bestanden – versuche es später noch einmal.', 'bad'); });
  };
  J.quit = function () { const s = st(); if (J.active) J.end(false); s.cur = null; SIL.ui.toast('Gekündigt. Fortschritt in den Berufen bleibt erhalten.', 'info'); };

  J.start = function (id) {
    const G = g(), d = def(id); if (!d || J.active) return false; const err = J.canWork(id); if (err) { SIL.ui.toast(err, 'bad'); return false; }
    if (st().cur !== id) { SIL.ui.toast('Bewirb dich zuerst in der Jobbörse.', 'info'); return false; }
    if (!J.hoursOk(d)) { SIL.ui.toast('Dienstzeit ' + String(d.hours[0]).padStart(2, '0') + ':00–' + String(d.hours[1]).padStart(2, '0') + ':00 Uhr – jetzt ist geschlossen.', 'info'); return false; }
    if (G.scene.kind !== 'out' || G.outMap !== 'sillian') { SIL.ui.toast('Der Dienst beginnt im Freien in Sillian.', 'info'); return false; }
    if (G.drivingVeh && !d.veh) { SIL.ui.toast('Steige zuerst aus dem Auto.', 'info'); return false; }
    if (SIL.police && SIL.police.level > 0) { SIL.ui.toast('Du wirst gesucht – so kannst du nicht arbeiten.', 'bad'); return false; }
    if (!d._dep) d._dep = null; const depId = J.depotId(d), dp = front(depId); if (!dp) { SIL.ui.toast('Dienstort nicht gefunden.', 'bad'); return false; }
    const p = G.playerPos();
    if (dist(p, dp) > 420) { G.gps = { map: 'sillian', x: dp.x, y: dp.y, label: 'Dienstort: ' + SIL.data.places[depId].name }; SIL.ui.toast('Dienstbeginn am Dienstort: ' + SIL.data.places[depId].name + ' (GPS gesetzt).', 'info'); return false; }
    const rank = rankOf(id), n = 3 + rank; J.ents.length = 0; J.fires.length = 0;
    const s = { d, rank, depId, dp, tasks: [], i: 0, t0: G.day * 1440 + G.min, bonus: 0, tips: 0, perf: [], sales: 0, lines: [], veh: null, veh0: 0 };
    J.active = s;
    if (d.veh) { const v = spawnVeh(d.veh[0], d.veh[1], d.veh[2], dp); s.veh = v; s.veh0 = v.dmg || 0; s.tasks.push(T.goto({ x: v.x, y: v.y }, 'Dienstwagen übernehmen: ' + d.veh[2], { pay: 0, needVeh: true, r: 140, noScore: true, first: true })); }
    else if (id === 'autohandel') { }
    s.tasks.push(...GEN[id](s, dp, n));
    s.tasks.forEach((t, k) => { t.n = k; }); hud(true); SIL.audio.sfx('notify');
    SIL.ui.toast('Dienst gestartet: ' + d.name + ' (' + d.ranks[rank] + ') – ' + s.tasks.length + ' Aufgaben.', 'good'); return true;
  };
  J.depotId = d => { const s = st(), key = 'dep_' + d.id; const G = g(); if (!G.flags[key] || G.flags[key + '_d'] !== G.day) { G.flags[key] = d.depot(); G.flags[key + '_d'] = G.day; } return G.flags[key]; };

  const timeScore = t => { if (!t.limit) return 1; const x = (t.t || 0) / t.limit; return x <= 0.6 ? 1 : x <= 1 ? 1 - 0.4 * (x - 0.6) / 0.4 : Math.max(0.2, 0.6 - 0.4 * (x - 1)); };
  function complete(t, quality) {
    const s = J.active, rm = RANK_MULT[s.rank];
    const q = t.noScore ? 1 : Math.max(0, Math.min(1, quality)) * timeScore(t) * (s.veh && t.needVeh ? 1 - Math.min(0.5, Math.max(0, (s.veh.dmg || 0) - s.veh0) / 60) : 1);
    if (!t.noScore) s.perf.push(q);
    if (t.pay) { const add = t.pay * rm * (0.4 + 0.8 * q); s.bonus += add; }
    if (t.tip) { const tp = t.pay * t.tip * rm * (q > 0.7 ? q : q * 0.3); s.tips += tp; }
    if (t.commission && s.sale) { const c = s.sale * t.commission * rm; s.sales += c; s.bonus += c; s.sale = 0; }
    if (t.pickup) s.passenger = t.ent;
    if (t.passenger) s.passenger = null;
    if (t.ent && t.pickup) rmEnt(t.ent); if (t.removeEnt) rmEnt(t.removeEnt);
    if (t.say) SIL.ui.toast(t.say, 'good');
    if (!t.noScore) SIL.audio.sfx(q > 0.6 ? 'pickup' : 'click');
    s.i++; const nx = s.tasks[s.i]; if (nx && nx.delay) { nx.wait = nx.delay; } if (!nx) J.end(true); else { hud(); }
  }
  J.completeTask = complete;

  J.update = function (dt) {
    J.tick(dt); const s = J.active, G = g(); if (!s) return;
    for (const e of J.ents) { e.update(dt); if (e.flee && s.tasks[s.i] && s.tasks[s.i].ent === e && s.tasks[s.i].started) flee(e, dt); else e.moving = false, e.stepAnim && e.stepAnim(dt, false, 90); }
    for (const f of J.fires) { f.t += dt; }
    if (G.mode !== 'play' || G.cine || (SIL.mini && SIL.mini.active) || G.scene.kind !== 'out' || G.outMap !== 'sillian') return;
    const t = s.tasks[s.i]; if (!t) return; const p = G.playerPos();
    if (t.wait > 0) { t.wait -= dt; if (t.wait <= 0) { t.wait = 0; SIL.ui.toast('Neue Aufgabe: ' + t.label, 'info'); } hud(); return; }
    if (!t.started) { t.started = true; t.t = 0; if (t.k === 'chase' && t.ent) { t.ent.flee = true; } if (t.k === 'fire') { for (let i = 0; i < 3; i++) { const a = i * 2.1 + rnd(0, 0.5); J.fires.push({ x: t.pos.x + Math.cos(a) * 70, y: t.pos.y - 40 + Math.sin(a) * 50, hp: 5, max: 5, t: 0 }); } } }
    t.t += dt;
    if (t.pos) G.gps = { map: 'sillian', x: t.pos.x, y: t.pos.y, label: t.label };
    if (t.limit && t.t > t.limit * 1.8 && t.k !== 'fire') { SIL.ui.toast('Zu langsam – Aufgabe verfehlt.', 'bad'); if (t.k === 'chase') { rmEnt(t.ent); } complete(t, 0); return; }
    if (t.k === 'goto') {
      if (t.needVeh && (!G.drivingVeh || (s.veh && G.drivingVeh !== s.veh))) { hud(); return; } if (t.foot && G.drivingVeh) { hud(); return; }
      if (dist(p, t.pos) < t.r) {
        if (t.stop) { const spd = G.drivingVeh ? G.drivingVeh.kmh : 0; if (spd < 12) { t.stopT = (t.stopT || 0) + dt; if (t.stopT > 1.2) complete(t, 1); } else t.stopT = 0; }
        else complete(t, 1);
      }
    } else if (t.k === 'chase') { /* über Interaktion */ }
    else if (t.k === 'fire') {
      let left = 0; for (const f of J.fires) { if (f.hp > 0) { if (!G.drivingVeh && dist(p, f) < 120) f.hp -= dt; else f.hp = Math.min(f.max, f.hp + dt * 0.12); if (f.hp > 0) left++; } }
      if (left === 0) { J.fires.length = 0; const full = t.t / t.limit; complete(t, 1); }
      else if (t.t > t.limit) { J.fires.length = 0; SIL.ui.toast('Das Feuer hat sich ausgebreitet – Einsatz mit Schaden beendet.', 'bad'); complete(t, 0.1); }
    }
    hud();
  };

  function flee(e, dt) {
    const G = g(), p = G.playerPos(), sc0 = G.scene, d = dist(e, p); if (d > 320) { e.moving = false; e.stepAnim(dt, false, 100); return; }
    let ax = e.x - p.x, ay = e.y - p.y; const m = Math.hypot(ax, ay) || 1; ax /= m; ay /= m; let moved = false; const sp = 118;
    for (const [dx, dy] of [[ax, ay], [-ay, ax], [ay, -ax], [ax, 0], [0, ay]]) { const nx = e.x + dx * sp * dt, ny = e.y + dy * sp * dt; if (!sc0.blocked(nx, ny, 9, null)) { e.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'r' : 'l') : (dy > 0 ? 'd' : 'u'); e.x = nx; e.y = ny; moved = true; break; } }
    e.moving = moved; e.stepAnim(dt, moved, 120);
  }

  J.interaction = function (G, p) {
    const s = J.active; if (!s || G.drivingVeh || G.scene.kind !== 'out' || G.outMap !== 'sillian') return null; const t = s.tasks[s.i]; if (!t || t.wait > 0 || !t.started) return null;
    if (t.k === 'work' && dist(p, t.pos) < t.r) return { kind: 'job', text: 'E: ' + t.action, run: () => { const mn = MINIS[t.mini]; if (!mn) { complete(t, 1); return; } SIL.audio.sfx('click'); mn(sc1 => { complete(t, sc1); }); } };
    if (t.k === 'ticket' && dist(p, t.pos) < t.r) return { kind: 'job', text: 'E: ' + t.action, run: () => { SIL.ui.toast('Strafzettel ausgestellt (35 €).', 'good'); complete(t, 1); } };
    if (t.k === 'chase' && t.ent && dist(p, t.ent) < 70) return { kind: 'job', text: 'E: Festnehmen', run: () => { SIL.ui.toast('Verdächtiger festgenommen und übergeben.', 'good'); rmEnt(t.ent); complete(t, 1); } };
    return null;
  };

  /* ---------- Ende, Gehaltsabrechnung, Rang ---------- */
  J.end = function (finished) {
    const s = J.active, G = g(); if (!s) return; J.active = null; hud(false);
    const hrs = Math.max(1, Math.min(8, (G.day * 1440 + G.min - s.t0) / 60)), rm = RANK_MULT[s.rank];
    const avg = s.perf.length ? s.perf.reduce((a, b) => a + b, 0) / s.perf.length : 0;
    const wage = finished ? s.d.wage * hrs * rm : s.d.wage * Math.min(hrs, 1) * rm * 0.5, bonus = finished ? s.bonus : s.bonus * 0.5, tips = s.tips;
    const c = G.cur; G.bank[c.id] = (G.bank[c.id] || 0) + Math.round(wage * 100) / 100; S.earn(c, Math.round((bonus + tips) * 100) / 100);
    const pg = prog(s.d.id), oldRank = rankOf(s.d.id); const xp = finished ? Math.round(3 + avg * 10) : 0; pg.xp += xp; pg.shifts += finished ? 1 : 0; pg.earned += wage + bonus + tips; const newRank = rankOf(s.d.id);
    G.gps = null; J.ents.length = 0; J.fires.length = 0; if (s.veh) { s.veh.despawn = 25; }
    const rows = [['Stundenlohn (' + hrs.toFixed(1) + ' h × ' + eur(s.d.wage * rm) + ')', eur(wage) + ' (aufs Konto)'], ['Leistungsprämie' + (s.sales ? ' inkl. Provision ' + eur(s.sales) : ''), eur(bonus)], ['Trinkgeld', eur(tips)], ['Gesamt', eur(wage + bonus + tips)], ['Leistung', Math.round(avg * 100) + ' %'], ['Erfahrung', '+' + xp + ' (gesamt ' + pg.xp + ')']];
    const body = h('div', { class: 'payslip' }, h('p', { class: 'muted' }, finished ? 'Schicht abgeschlossen.' : 'Schicht abgebrochen – nur halbe Prämie.'), ...rows.map(r => h('div', { class: 'ps-row' }, h('span', {}, r[0]), h('b', {}, r[1]))), newRank > oldRank ? h('p', { class: 'good' }, '🎉 Beförderung zum Rang „' + s.d.ranks[newRank] + '“! Der Stundenlohn steigt.') : h('p', { class: 'muted' }, 'Rang: ' + s.d.ranks[newRank] + (newRank < 3 ? ' · nächster Rang bei ' + RANK_XP[newRank + 1] + ' Erfahrung' : ' (höchster Rang)')), btn('Weiter', () => SIL.ui.closeModal(), 'big'));
    setTimeout(() => { SIL.ui.modal('Gehaltsabrechnung · ' + s.d.name, body); }, 200);
    if (G.autoSaveSoon) G.autoSaveSoon();
  };
  J.clear = function () { J.active = null; J.ents.length = 0; J.fires.length = 0; hud(false); };
  // Dienstwagen nach der Schicht nach kurzer Zeit zurückbringen
  J.tick = function (dt) { const G = g(); for (const k of Object.keys(G.vehicles)) { const v = G.vehicles[k]; if (v.jobVeh && v.despawn != null && v !== G.drivingVeh) { v.despawn -= dt; if (v.despawn <= 0) delete G.vehicles[k]; } } };
  J.entities = G => (J.active && G.scene.kind === 'out' && G.outMap === 'sillian') ? J.ents.map(e => { e.sy = e.y; return e; }) : [];
  J.draw2d = function (ctx) { for (const f of J.fires) { if (f.hp <= 0) continue; const k = 0.6 + f.hp / f.max * 0.6, fl = Math.sin(f.t * 12 + f.x) * 3; ctx.fillStyle = 'rgba(255,90,20,.9)'; ctx.beginPath(); ctx.moveTo(f.x - 14 * k, f.y); ctx.quadraticCurveTo(f.x - 8 * k, f.y - 30 * k + fl, f.x, f.y - 46 * k); ctx.quadraticCurveTo(f.x + 8 * k, f.y - 30 * k - fl, f.x + 14 * k, f.y); ctx.fill(); ctx.fillStyle = 'rgba(255,210,60,.95)'; ctx.beginPath(); ctx.moveTo(f.x - 7 * k, f.y); ctx.quadraticCurveTo(f.x, f.y - 30 * k, f.x + 7 * k, f.y); ctx.fill(); } };

  /* ---------- HUD ---------- */
  function hud(on) {
    let e = document.getElementById('jobHud'); if (!e) { e = document.createElement('div'); e.id = 'jobHud'; (document.getElementById('ui') || document.body).appendChild(e); }
    const s = J.active; if (!s) { e.style.display = 'none'; document.body.classList.remove('jobshift'); return; } document.body.classList.add('jobshift'); e.style.display = '';
    const t = s.tasks[s.i]; if (!t) return; const rem = t.limit && t.started ? Math.max(0, Math.round(t.limit - t.t)) : null;
    let extra = ''; if (t.k === 'fire' && J.fires.length) extra = '<br>🔥 ' + J.fires.filter(f => f.hp > 0).length + ' Brandherde'; if (s.passenger) extra += '<br>🧍 Fahrgast an Bord'; if (g().drivingVeh && (t.k === 'work' || t.k === 'ticket' || t.k === 'chase' || t.k === 'fire' || t.foot) && !(t.wait > 0)) extra += '<br>🚶 Steige aus dem Fahrzeug (E)';
    e.innerHTML = '<b>' + s.d.icon + ' ' + s.d.name + '</b> · ' + Math.min(s.i + 1, s.tasks.length) + '/' + s.tasks.length + (rem != null ? ' · ⏱ ' + rem + ' s' : '') + '<br><small>' + (t.wait > 0 ? 'Nächste Aufgabe in ' + Math.ceil(t.wait) + ' s …' : t.label) + '</small>' + extra + '<br><small>Prämie bisher ' + eur(s.bonus + s.tips) + '</small>';
  }
  J.hud = hud;

  /* ---------- Handy-App „Jobbörse“ ---------- */
  function appRender(G, go) {
    const c = G.cur, cs = st(), o = h('div', {}, h('h3', {}, '💼 Jobbörse'));
    const act = J.active;
    if (act) o.appendChild(h('div', { class: 'wb-art' }, h('b', {}, 'Laufende Schicht: ' + act.d.name), h('div', {}, 'Aufgabe ' + Math.min(act.i + 1, act.tasks.length) + ' von ' + act.tasks.length), btn('Schicht abbrechen', () => { SIL.ui.closeModal(); J.end(false); }, 'sm')));
    else if (cs.cur) { const d = def(cs.cur); o.appendChild(h('p', {}, 'Dein Job: ', h('b', {}, d.icon + ' ' + d.name), ' · Rang ', h('b', {}, d.ranks[rankOf(d.id)]))); }
    o.appendChild(h('p', { class: 'muted' }, 'Stundenlohn aufs Konto, Prämien und Trinkgeld bar. Dienst starten: am Dienstort (GPS) – Beförderung durch Erfahrung. ' + c.id.charAt(0).toUpperCase() + c.id.slice(1) + ' ist ' + SIL.data.chars[c.id].age + ' Jahre alt.'));
    for (const d of DEFS) {
      const err = J.canWork(d.id), mine = cs.cur === d.id, pg = prog(d.id), rk = rankOf(d.id), hrs = d.hours[0] === 0 && d.hours[1] === 24 ? 'rund um die Uhr' : String(d.hours[0]).padStart(2, '0') + '–' + String(d.hours[1]).padStart(2, '0') + ' Uhr';
      const btns = [];
      if (err) btns.push(h('small', { class: 'muted' }, err));
      else if (!mine) btns.push(btn(d.test && !pg.passed ? 'Bewerben (Aufnahmetest)' : 'Bewerben', () => { SIL.ui.closeModal(); J.apply(d.id, () => setTimeout(() => SIL.ui.phone(G, 'x:jobs2'), 80)); }, 'sm'));
      else { if (!act) btns.push(btn('Dienst starten', () => { SIL.ui.closeModal(); setTimeout(() => J.start(d.id), 60); }, 'sm')); btns.push(btn('GPS zum Dienstort', () => { const p = front(J.depotId(d)); if (p) { G.gps = { map: 'sillian', x: p.x, y: p.y, label: 'Dienstort: ' + SIL.data.places[J.depotId(d)].name }; SIL.ui.toast('GPS: ' + SIL.data.places[J.depotId(d)].name, 'info'); } }, 'sm'), btn('Kündigen', () => { J.quit(); setTimeout(() => SIL.ui.phone(G, 'x:jobs2'), 60); }, 'sm')); }
      o.appendChild(h('div', { class: 'wb-art' + (mine ? ' mine' : '') }, h('b', {}, d.icon + ' ' + d.name), h('div', {}, d.desc), h('small', {}, 'Lohn ' + eur(d.wage) + '/h (Rang ' + (rk + 1) + ': ' + eur(d.wage * RANK_MULT[rk]) + '/h) · ' + hrs + ' · Rang: ' + d.ranks[rk] + (pg.shifts ? ' · ' + pg.shifts + ' Schichten, verdient ' + eur(pg.earned) : '')), h('div', {}, ...btns)));
    }
    return o;
  }
  if (SIL.phone && SIL.phone.apps) SIL.phone.apps.push({ id: 'jobs2', name: 'Jobbörse', icon: '💼', render: appRender });
  J.appRender = appRender; J.minis = MINIS;
})();
