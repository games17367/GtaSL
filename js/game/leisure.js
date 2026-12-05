/* Freizeit: Kegeln, Kino, Darts, Tanzen, Schwimmen · Personal-Dialoge · Eintritt · Termine · Zufallsbegegnungen */
(function () {
  'use strict';
  const SIL = window.SIL, U = SIL.util, S = SIL.Sim, UI = SIL.ui, G = SIL.G, E = SIL.events, D = SIL.story.dialogs;
  const say = (who, text, extra) => Object.assign({ who, text }, extra || {});
  const money = n => S.fmt(n);

  /* ---------- Speisekarten ---------- */
  SIL.data.menu.disco = SIL.data.menu.bar.map(m => Object.assign({}, m, { id: 'd_' + m.id, price: Math.round(m.price * 1.25 * 10) / 10 }));

  /* ---------- Personal-Dialoge ---------- */
  const wd = () => S.weekday(G);
  D.st_gasthof = { start: 'a', nodes: { a: say('Wirtin Rosi', g => { const w = S.weekday(g); return w === 2 ? 'Grüß Gott! Heute ist Kegelabend – die Bahn hinten ist frei, wenn du magst.' : w === 4 ? 'Servus! Heute Stammtisch, da wird’s ab halb acht gemütlich.' : w === 7 ? 'Grüß Gott! Sonntagsbraten ist aus, aber Gröstl gibt’s noch.' : 'Grüß Gott! Was darf’s sein – Gröstl, Knödel, ein Bier?'; }, { choices: [{ t: 'Zur Speisekarte', go: null, do: g => g.openMenu('gasthof') }, { t: 'Gibt es eine Kegelbahn?', go: 'k' }, { t: 'Kegeln wir eine Runde, Rosi? (' + money(4) + ')', go: null, do: g => setTimeout(() => startMini('bowl', 4, { vs: { name: 'Rosi', skill: 0.5 } }, bowlDone), 0) }, { t: 'Nur ein Glas Wasser.', go: null, do: g => S.apply(g.cur, { thirst: 20 }) }, { t: 'Später.', go: null }] }), k: say('Wirtin Rosi', 'Ja, hinten rechts, vier Bahnen. Vier Euro pro Runde – Kugel und Schuhe sind dabei.', { choices: [{ t: 'Danke.', go: null }] }) } };
  D.st_cafe = { start: 'a', nodes: { a: say('Burgi', 'Grüß dich! Frischen Kuchen hab ich heute auch.', { choices: [{ t: 'Zur Karte', go: null, do: g => g.openMenu('cafe') }, { t: 'Nur schauen.', go: null }] }) } };
  D.st_bar = { start: 'a', nodes: { a: say('Max', g => g.min > 22 * 60 ? 'Na, noch ein letztes?' : 'Was trinkst du? Hinten hängt eine Dartscheibe, falls dir langweilig ist.', { choices: [{ t: 'Zur Getränkekarte', go: null, do: g => g.openMenu('bar') }, { t: 'Spielen wir Darts, Max?', go: null, do: g => setTimeout(() => startMini('darts', 0, { vs: { name: 'Max', skill: 0.55 } }, dartsDone), 0) }, { t: 'Eine Partie Schach, Max?', go: null, do: g => setTimeout(() => startMini('chess', 0, { vs: { name: 'Max', level: 2 } }, chessDone), 0) }, { t: 'Was gibt’s Neues im Ort?', go: 'n' }, { t: 'Nur ein Wasser.', go: null, do: g => S.apply(g.cur, { thirst: 20 }) }, { t: 'Später.', go: null }] }), n: say('Max', () => U.pick(Math.random, GOSSIP), { choices: [{ t: 'Interessant.', go: null }] }) } };
  D.st_kino = { start: 'a', nodes: { a: say('Frau Hofmann', g => { const fs = E.films(g.day), sh = E.shows(g.day); return 'Willkommen im Kino Sillian! Saal 1: „' + fs[0].t + '“ (' + fs[0].g + '), Saal 2: „' + fs[1].t + '“ (' + fs[1].g + '). Vorstellungen: ' + (sh.length ? sh.map(E.fmt).join(', ') + ' Uhr.' : 'heute keine.'); }, { choices: [{ t: 'Karte kaufen / warten', go: null, do: g => setTimeout(() => g.leisureMenu('screen'), 0) }, { t: 'Popcorn & Getränke', go: null, do: g => g.openMenu('kino') }, { t: 'Nur schauen.', go: null }] }) } };
  D.st_disco = { start: 'a', nodes: { a: say('Jonas', 'Servus! Eintritt hast du schon bezahlt. Getränke gibt’s hier an der Bar.', { choices: [{ t: 'Zur Getränkekarte', go: null, do: g => g.openMenu('disco') }, { t: 'Später.', go: null }] }) } };
  D.st_bad = { start: 'a', nodes: { a: say('Bademeister Kurti', 'Servus! Kein Rennen am Beckenrand, sonst gibt’s Ärger. Das Becken ist 25 Meter lang.', { choices: [{ t: 'Eine Runde schwimmen', go: null, do: g => setTimeout(() => g.leisureMenu('pool'), 0) }, { t: 'Danke.', go: null }] }) } };
  const jobLines = { mpreis: 'Willkommen bei MPREIS! Brauchen Sie was Bestimmtes?', billa: 'Guten Tag, kann ich helfen?', hofer: 'Hallo! Heute sind die Aktionsartikel vorne.' };
  for (const j of Object.keys(jobLines)) D['job_' + j] = { start: 'a', nodes: { a: say('Verkäufer/in', jobLines[j], { choices: [{ t: 'Etwas kaufen', go: null, do: g => g.openShopFor(j) }, { t: 'Nur schauen.', go: null }] }) } };
  D.job_sparkasse = { start: 'a', nodes: { a: say('Herr Stolz', 'Sparkasse Sillian, guten Tag. Geldautomat ist gleich da vorne.', { choices: [{ t: 'Danke.', go: null }] }) } };
  D.job_schule = { start: 'a', nodes: { a: say('Lehrer/in', 'Bitte nicht auf dem Gang laufen – Unterricht! Aber grüß Gott.', { choices: [{ t: 'Entschuldigung.', go: null }] }) } };
  D.job_volksschule = D.job_schule;
  D.job_werkstatt = { start: 'a', nodes: { a: say('Herr Schett', 'Reifenwechsel ist erst wieder nächste Woche frei. Wenn’s brennt, schaut man’s sich trotzdem an.', { choices: [{ t: 'Gut zu wissen.', go: null }] }) } };

  /* ---------- Minispiele starten ---------- */
  const FIRST = ['Sepp', 'Loisl', 'Hias', 'Toni', 'Burgi', 'Resi', 'Franzl', 'Gerti'];
  function pickOpponent() {
    const list = (G.scene.npcs || []).filter(p => p && !p.hidden && !/^st_/.test(p.id) && p.id !== G.cur.id); if (!list.length) return null;
    const name = list[Math.floor(Math.random() * list.length)].name; let h = 0; for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) % 997;
    return { name, first: name.split(' ')[0], skill: 0.25 + (h % 60) / 100 };
  }
  // Bezahlen, Menü schließen, Minispiel öffnen; done(result) verteilt Folgen
  function startMini(id, price, opts, done) {
    if (price && !S.pay(G.cur, price)) { UI.toast('Nicht genug Geld.', 'bad'); return false; }
    UI.closeModal(); SIL.input.reset();
    opts = Object.assign({}, opts, { done: r => { SIL.input.reset(); if (r && r.aborted && !r.minutes) { UI.toast('Abgebrochen.', 'info'); return; } done(r || {}); } });
    SIL.mini.open(id, opts); return false;
  }
  G.startMini = startMini;
  function bowlDone(r) {
    const c = G.cur, pts = r.score || 0, won = r.res === 'win', lost = r.res === 'lose';
    G.skip(r.minutes || 40); S.apply(c, { mood: 6 + Math.min(10, Math.round(pts / 10)) + (won ? 5 : 0), stress: -12, energy: -4, thirst: -8, hunger: -5 });
    UI.toast('Kegeln: ' + pts + ' Punkte' + (r.vs ? (won ? ' – du schlägst ' + r.vs + ' (' + r.opp + ')!' : lost ? ' – ' + r.vs + ' gewinnt mit ' + r.opp + '.' : ' – Unentschieden.') : '.'), won || !r.vs ? 'good' : 'info');
  }
  function dartsDone(r) {
    const c = G.cur, won = r.res === 'win'; G.skip(r.minutes || 25); S.apply(c, { mood: won ? 11 : 5, stress: -8, thirst: -3 });
    UI.toast(won ? 'Darts: Du gewinnst gegen ' + r.vs + '!' : 'Darts: ' + r.vs + ' war heute besser.', won ? 'good' : 'info');
  }
  function danceDone(r) {
    const c = G.cur, st = r.stars || 1; G.skip(r.minutes || 20);
    S.apply(c, { mood: 6 + st * 2, stress: -(6 + st * 2), energy: -(6 + st), hygiene: -5, thirst: -10 });
    UI.toast('Disco: ' + (r.song || 'Tanzen') + ' – ' + '★'.repeat(st) + ' (' + (r.score || 0) + ' Punkte)', st >= 3 ? 'good' : 'info');
  }
  function chessDone(r) {
    const c = G.cur; G.skip(r.minutes || 15); const won = r.res === 'win', lost = r.res === 'lose';
    S.apply(c, { mood: won ? 12 : lost ? 1 : 6, stress: won ? -10 : lost ? -2 : -6, energy: -3 });
    UI.toast(won ? 'Schach: Gewonnen gegen ' + r.vs + '!' : lost ? 'Schach: ' + r.vs + ' gewinnt diesmal.' : r.res === 'draw' ? 'Schach: Remis.' : 'Partie beendet.', won ? 'good' : 'info');
  }


  /* ---------- Gespräche mit Dorfbewohnern (Plaudern, Neuigkeiten, einen ausgeben, herausfordern) ---------- */
  const GOSSIP = ['Die Brenner-Lkw fahren nachts wieder – hast du das auch gehört? Ich sag nur: komisch.', 'Bei der Raiffeisen soll’s bald eine neue Filialleiterin geben, heißt es.', 'Der Wirt vom Gasthof braut angeblich selber Schnaps. Sagt aber keiner laut.', 'Im Winter ist es hier schon sehr still. Dafür haben die Kinder im Schnee ihre Gaudi.', 'Die Feuerwehr will heuer eine neue Spritze. Der Kommandant bettelt schon seit Wochen.', 'Wenn die Dolomiten rot leuchten, ist der Tag gerettet – meine Oma hat das immer gesagt.', 'Früher hat man sich noch am Dorfplatz getroffen. Jetzt sitzen alle vorm Handy.', 'In Lienz soll ein neues Kaffeehaus aufmachen. Mal sehen, ob das was wird.'];
  const VENUE = { bar: 'Bar', gasthof: 'Gasthof', cafe: 'Café', disco: 'Disco', kino: 'Kino', bad: 'Hallenbad' };
  G.socialDialog = function (rec) {
    const d = rec.def, c = G.cur, pid = G.scene.kind === 'in' ? G.scene.placeId : null, line = SIL.Routines.chatter(G, rec);
    const opp = () => { let h = 0; for (const ch of d.name) h = (h * 31 + ch.charCodeAt(0)) % 997; return { name: d.name.split(' ')[0], skill: 0.25 + (h % 60) / 100 }; };
    const ch = [{ t: 'Ein bisschen plaudern', go: 'b', do: g => S.apply(g.cur, { mood: 2, stress: -2 }) }, { t: 'Was gibt’s Neues im Ort?', go: 'c' }];
    if (pid === 'bar' || pid === 'gasthof' || pid === 'cafe' || pid === 'disco') ch.push({ t: 'Ich geb dir was aus (' + money(3.5) + ')', go: 'd' });
    if (pid === 'bar') { ch.push({ t: 'Lust auf eine Runde Darts?', go: null, do: g => setTimeout(() => startMini('darts', 0, { vs: { name: opp().name, skill: opp().skill } }, dartsDone), 0) }); ch.push({ t: 'Eine Partie Schach?', go: null, do: g => { const o = opp(); setTimeout(() => startMini('chess', 0, { vs: { name: o.name, level: o.skill > 0.65 ? 3 : o.skill > 0.4 ? 2 : 1 } }, chessDone), 0); } }); }
    if (pid === 'gasthof') ch.push({ t: 'Magst du eine Runde kegeln? (' + money(4) + ')', go: null, do: g => { const o = opp(); setTimeout(() => startMini('bowl', 4, { vs: { name: o.name, skill: o.skill } }, bowlDone), 0); } });
    ch.push({ t: 'Bis dann.', go: null });
    G.runDialog({ start: 'a', nodes: {
      a: { who: d.name, text: pid && VENUE[pid] && Math.random() < 0.5 ? U.pick(Math.random, ['Setz dich doch dazu.', 'Schön, dass man sich hier trifft.', 'Na, auch hier? Das Lokal ist heute gut besucht.', 'Servus! Schönes Fleckerl, gell?']) : line, choices: ch },
      b: { who: d.name, text: SIL.Routines.chatter(G, rec), choices: [{ t: 'Mhm.', go: 'a' }, { t: 'Bis dann.', go: null }] },
      c: { who: d.name, text: U.pick(Math.random, GOSSIP), choices: [{ t: 'Interessant.', go: 'a' }, { t: 'Bis dann.', go: null }] },
      d: { who: d.name, text: 'Na, das ist nett von dir! Prost!', choices: [{ t: 'Prost!', go: null, do: g => { if (!S.pay(g.cur, 3.5)) { UI.toast('Nicht genug Geld.', 'bad'); return; } S.apply(g.cur, { mood: 5, thirst: 8, stress: -3 }); SIL.audio.sfx('select'); UI.toast('Ihr stoßt an. Das Gespräch wird gleich lockerer.', 'good'); } }, { t: 'Doch nicht.', go: 'a' }] }
    } });
  };

  /* ---------- Aktivitäten ---------- */
  const done = (title, text) => { UI.closeModal(); UI.info(title, text); };
  const crowd = () => (G.scene.npcs || []).length;

  /* ---------- Freizeit im Freien: Sportplatz, Bänke, Wanderwege, Park ---------- */
  const todNow = () => { const h = G.min / 60 % 24; return h < 7 ? 0.95 : h < 11 ? 0.05 : h < 16 ? 0.15 : h < 19 ? 0.5 : 0.95; };
  const snowNow = () => G.weather && G.weather.type === 'snow';
  G.outdoorSpot = function (p) {
    const m = G.scene.map; if (!m || G.scene.kind !== 'out') return null;
    const pit = m.areas.find(a => a.type === 'pitch'); if (pit && p.x > pit.x - 20 && p.x < pit.x + pit.w + 20 && p.y > pit.y - 20 && p.y < pit.y + pit.h + 20) return { kind: 'outdoor', sub: 'pitch', text: 'E: Elfmeterschießen' };
    const park = m.areas.find(a => a.type === 'park'); if (park && p.x > park.x && p.x < park.x + park.w && p.y > park.y && p.y < park.y + park.h) return { kind: 'outdoor', sub: 'park', text: 'E: Park – Radtour & mehr' };
    const bn = m.props.find(o => o.t === 'bench' && Math.hypot(o.x - p.x, o.y - p.y) < 62); if (bn) return { kind: 'outdoor', sub: 'bench', text: 'E: Auf der Bank rasten' };
    for (const rd of m.roads) { if (rd.type !== 'hike' || !rd.pts) continue; const n = U.nearestOnPoly(rd.pts, p.x, p.y); if (n && n.d < 36) return { kind: 'outdoor', sub: 'trail', text: 'E: Wanderweg – Tiere beobachten' }; }
    return null;
  };
  function penaltyDone(r) {
    const c = G.cur, won = r.res === 'win'; G.skip(r.minutes || 35); S.apply(c, { mood: won ? 12 : r.res === 'draw' ? 8 : 5, stress: -10, energy: -9, thirst: -7, hunger: -4, hygiene: -3 });
    UI.toast('Elfmeter: ' + r.mine + ' : ' + r.theirs + (won ? ' – du gewinnst gegen ' + r.vs + '!' : r.res === 'draw' ? ' – Unentschieden.' : ' – ' + r.vs + ' gewinnt.'), won ? 'good' : 'info');
  }
  function safariDone(r) {
    const c = G.cur; G.skip(r.minutes || 40); S.apply(c, { mood: 4 + Math.min(12, Math.round((r.photos || 0) * 1.6)) + (r.rare ? 5 : 0), stress: -(8 + Math.min(8, r.photos || 0)), energy: -5, thirst: -4 });
    UI.toast('Fotosafari: ' + (r.photos || 0) + ' Fotos, ' + (r.species || 0) + ' Arten' + (r.rare ? ', ' + r.rare + ' Seltenheit(en)!' : '.'), (r.photos || 0) >= 4 ? 'good' : 'info');
  }
  function bikeDone(r) {
    const c = G.cur; G.skip(r.minutes || 60); S.apply(c, { mood: 8 + Math.min(6, r.coins || 0) - (r.hits || 0), stress: -10, energy: -14, thirst: -12, hunger: -8, hygiene: -4 });
    UI.toast('Radtour geschafft: ' + (r.dist || 0) + ' m, ' + (r.coins || 0) + ' Brezen, ' + (r.hits || 0) + ' Stürze.', (r.hits || 0) <= 1 ? 'good' : 'info');
  }
  G.outdoorMenu = function (kind) {
    const c = G.cur, p = G.curP();
    const safari = (secs, where) => startMini('safari', 0, { tod: todNow(), snow: snowNow(), secs }, safariDone);
    if (kind === 'pitch') {
      const n = SIL.NPCs.nearest(G, p.x, p.y, 320); let h = 0; const nm = n ? n.def.name : 'Toni'; for (const ch of nm) h = (h * 31 + ch.charCodeAt(0)) % 997;
      UI.menu('Sportplatz', [{ name: 'Elfmeterschießen gegen ' + nm.split(' ')[0], sub: 'Je 5 Schüsse: einmal Schütze, einmal Torwart', btn: 'Spielen', go: () => startMini('penalty', 0, { vs: { name: nm.split(' ')[0], skill: 0.25 + (h % 55) / 100 } }, penaltyDone) }], G); return;
    }
    if (kind === 'park') {
      UI.menu('Park', [{ name: '🚲 Radtour (Leihrad)', sub: 'Feldweg, Hindernisse, Brezen · 4 €', price: 4, btn: 'Losradeln', go: () => startMini('bike', 4, { tod: todNow(), snow: snowNow() }, bikeDone) },
        { name: '📷 Tiere beobachten', sub: 'Fotosafari im Grünen', btn: 'Los', go: () => safari(60) },
        { name: 'Ein bisschen spazieren', sub: '20 Minuten Luft schnappen', btn: 'Gehen', go: () => { UI.closeModal(); G.skip(20); S.apply(c, { mood: 3, stress: -6, energy: -2 }); UI.toast('Ein ruhiger Spaziergang.', 'good'); return false; } }], G); return;
    }
    if (kind === 'bench') {
      UI.menu('Bank', [{ name: '📷 Aussicht genießen – Tiere beobachten', sub: 'Fotosafari · kurze Rast', btn: 'Los', go: () => safari(45) },
        { name: 'Einfach sitzen und ausruhen', sub: '20 Minuten', btn: 'Rasten', go: () => { UI.closeModal(); G.skip(20); S.apply(c, { mood: 2, stress: -7, energy: 4 }); UI.toast('Du lässt den Blick schweifen und atmest durch.', 'good'); return false; } }], G); return;
    }
    if (kind === 'trail') {
      UI.menu('Wanderweg', [{ name: '📷 Wildtiere beobachten', sub: 'Fotosafari am Wanderweg · mehr Zeit, seltene Tiere', btn: 'Los', go: () => safari(80) }], G); return;
    }
  };

  G.leisureMenu = function (kind) {
    const c = G.cur;
    if (kind === 'bowl') {
      const price = 4, opp = pickOpponent();
      const entries = [{ name: 'Allein kegeln', sub: '6 Runden · Schuhe & Kugel inklusive', price, btn: 'Spielen', go: () => startMini('bowl', price, {}, bowlDone) }];
      if (opp) entries.push({ name: 'Gegen ' + opp.name + ' kegeln', sub: 'Wer hat nach 6 Runden mehr Punkte?', price, btn: 'Herausfordern', go: () => startMini('bowl', price, { vs: { name: opp.first, skill: opp.skill } }, bowlDone) });
      entries.push({ name: 'Regeln', sub: 'Position und Richtung per Tipp festlegen. Alle Neune = +5 Punkte, Abräumen im 2. Wurf = +3.', btn: 'OK', go: () => false });
      UI.menu('Kegelbahn', entries, G); return true;
    }
    if (kind === 'jukebox') {
      const tr = [['polka', 'Böhmische Polka', 'Tuba, Klarinette, Akkordeon'], ['schlager', 'Schlager-Hit', 'Mitsummen erlaubt'], ['rock', 'Rock am Abend', 'Gitarre und Schlagzeug'], ['ballade', 'Ruhige Ballade', 'Klavier und Streicher'], ['walzer', 'Wiener Walzer', 'Drei Viertel Takt']];
      UI.menu('Jukebox', tr.map(([id, nm, sub]) => ({ name: '🎵 ' + nm, sub: sub + ' · 40 Minuten', price: 1, btn: 'Einwerfen', go: () => { if (!S.pay(G.cur, 1)) { UI.toast('Nicht genug Geld.', 'bad'); return false; } G.jukebox = { track: id, name: nm, day: G.day, until: G.min + 40 }; SIL.music.play(id); SIL.audio.sfx('select'); S.apply(G.cur, { mood: 3, stress: -4 }); UI.toast('Jukebox: ' + nm + ' läuft.', 'good'); UI.closeModal(); return false; } })), G); return true;
    }
    if (kind === 'screen') {
      const day = G.day, films = E.films(day), shows = E.shows(day), next = E.nextShow(day, G.min);
      const entries = [];
      const watch = (f, wait) => {
        const price = f.g === 'Kinderfilm' ? 7.5 : 9.5;
        if (c.money < price) { UI.toast('Nicht genug Geld.', 'bad'); return false; }
        if (wait > 0) G.skip(wait);
        return startMini('film', price, { film: f.id, len: f.len }, r => {
          const fr = r.frac == null ? 1 : r.frac, th = f.g === 'Thriller', ch = f.g === 'Komödie' || f.g === 'Liebeskomödie' || f.g === 'Kinderfilm';
          G.skip(Math.round(f.len * fr) + (fr > 0.97 ? 8 : 2));
          S.apply(c, { mood: Math.round((th ? 9 : ch ? 14 : 12) * fr), stress: Math.round((th ? 2 : -14) * fr), energy: -Math.round(5 * fr), hunger: -Math.round(6 * fr) });
          UI.toast(fr > 0.97 ? '„' + f.t + '“ – ' + (th ? 'Du gehst mit klopfendem Herzen hinaus.' : ch ? 'Du gehst gut gelaunt aus dem Saal.' : 'Das Licht geht an. Das war ein Erlebnis.') : 'Du verlässt den Saal vor dem Ende.', fr > 0.97 ? 'good' : 'info');
        });
      };
      films.forEach((f, i) => {
        const base = { name: '🎬 Saal ' + (i + 1) + ': ' + f.t, sub: f.g + ' · ' + f.len + ' Min. · ca. 4 Min. im Spiel · Vorstellungen: ' + (shows.length ? shows.map(E.fmt).join(' · ') : 'keine') };
        const price = f.g === 'Kinderfilm' ? 7.5 : 9.5;
        if (next === null) entries.push(Object.assign(base, { btn: 'Heute vorbei', go: () => false }));
        else if (next - G.min <= 15) entries.push(Object.assign(base, { price, btn: 'Ansehen', go: () => watch(f, Math.max(0, next - G.min)) }));
        else entries.push(Object.assign(base, { price, btn: 'Warten (' + E.fmt(next) + ')', go: () => watch(f, next - G.min) }));
      });
      entries.push({ name: 'Hinweis', sub: 'Leertaste = Pause, F = 2× Tempo, Esc/Gehen = Saal verlassen.', btn: 'OK', go: () => false });
      UI.menu('Kino Sillian', entries, G); return true;
    }
    if (kind === 'darts') {
      const opp = pickOpponent() || { name: 'Max (Wirt)', first: 'Max', skill: 0.5 };
      UI.menu('Dartscheibe', [{ name: 'Darts 301 gegen ' + opp.first, sub: 'Zielen: halten, loslassen wirft. Genau auf 0 spielen.', btn: 'Spielen', go: () => startMini('darts', 0, { vs: { name: opp.first, skill: opp.skill } }, dartsDone) }], G); return true;
    }
    if (kind === 'chess') {
      const opp = pickOpponent() || { name: 'Max (Wirt)', first: 'Max', skill: 0.5 };
      UI.menu('Schachtisch', [{ name: 'Schach gegen ' + opp.first, sub: 'Volle Regeln · Spielstärke wählbar', btn: 'Spielen', go: () => startMini('chess', 0, { vs: { name: opp.first, level: opp.skill > 0.65 ? 3 : opp.skill > 0.4 ? 2 : 1 } }, chessDone) }], G); return true;
    }
    if (kind === 'dance') {
      UI.menu('Tanzfläche', [{ name: 'Tanzen – Rhythmusspiel', sub: 'Drei Songs · Pfeiltasten oder Felder antippen · etwa 1–2 Std. Spielzeit', btn: 'Tanzen', go: () => startMini('dance', 0, {}, danceDone) }], G); return true;
    }
    if (kind === 'poolexit') { SIL.swim.exit(G); return true; }
    if (kind === 'pool') {
      UI.menu('Hallenbecken', [{ name: 'Ins Wasser steigen', sub: 'Brust, Kraul, Rücken, Tauchen · Bahnen zählen · Tauchringe sammeln', btn: 'Springen', go: () => { UI.closeModal(); SIL.swim.enter(G); return false; } }], G); return true;
    }
    return false;
  };

  /* ---------- Eintritt (Disco, Hallenbad) ---------- */
  G.entryFee = function (pid) {
    const pl = SIL.data.places[pid]; if (!pl || !pl.fee) return true;
    if (!S.pay(G.cur, pl.fee)) { UI.toast('Eintritt ' + money(pl.fee) + ' – du hast nicht genug Geld dabei.', 'bad'); SIL.audio.sfx('error'); return false; }
    UI.toast('Eintritt bezahlt: ' + money(pl.fee), 'info'); return true;
  };

  /* ---------- Termine & Öffnungszeiten ---------- */
  G.openEvents = function () {
    const up = E.upcoming(G, 7), lines = [];
    lines.push('KOMMENDE TERMINE');
    if (!up.length) lines.push('Diese Woche ist nichts Besonderes geplant.');
    for (const e of up) lines.push(e.label + ' · ' + e.time + ' · ' + e.name + ' (' + e.where + ')');
    lines.push('', 'KINO HEUTE', E.film(G.day).t + ' – ' + (E.shows(G.day).map(E.fmt).join(', ') || 'keine Vorstellung'));
    lines.push('', 'ÖFFNUNGSZEITEN');
    for (const id of ['cafe', 'gasthof', 'casale', 'bar', 'kino', 'disco', 'bad']) lines.push(SIL.data.places[id].short + ': ' + SIL.hoursText(id));
    UI.info('Termine & Freizeit in Sillian', lines.join('\n'));
  };

  /* ====================== Zufallsbegegnungen ====================== */
  const Enc = SIL.encounters = { list: [], t: 45, count: 0, log: [] };
  const lookTourist = () => ({ skin: '#e8b896', hair: '#7a5330', style: 'pony', top: '#c8372d', pants: '#334a6a', shoes: '#222', cap: '#2a5a8a' });
  class Dog {
    constructor(x, y) { this.x = x; this.y = y; this.sy = y; this.a = Math.random() * 6.28; this.t = 0; this.life = 160; this.bubble = null; this.bt = 0; this.kind = 'dog'; this.hx = x; this.hy = y; this.sniff = 0; }
    update(dt, G) {
      this.t += dt; this.life -= dt; if (this.bt > 0) { this.bt -= dt; if (this.bt <= 0) this.bubble = null; }
      if (this.sniff > 0) { this.sniff -= dt; return; }
      if (Math.random() < dt * 0.5) this.a += (Math.random() - 0.5) * 2.4;
      const sp = 46, nx = this.x + Math.cos(this.a) * sp * dt, ny = this.y + Math.sin(this.a) * sp * dt, sc = G.scene;
      if (Math.hypot(nx - this.hx, ny - this.hy) > 220 || (sc.blocked && sc.blocked(nx, ny, 8, null))) { this.a += Math.PI * 0.7; if (Math.random() < 0.3) this.sniff = 1.5; return; }
      this.x = nx; this.y = ny; this.sy = this.y;
      const p = G.playerPos(); if (!this.bubble && Math.hypot(p.x - this.x, p.y - this.y) < 130 && Math.random() < dt * 0.4) { this.bubble = 'Wuff!'; this.bt = 1.6; }
    }
    draw(ctx) {
      const x = this.x, y = this.y, dx = Math.cos(this.a), l = dx >= 0 ? 1 : -1, w = Math.sin(this.t * 9) * 2.5;
      ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(x, y + 7, 12, 4, 0, 0, 6.3); ctx.fill();
      ctx.fillStyle = '#8a5a2e'; ctx.beginPath(); ctx.ellipse(x, y, 11, 6.5, 0, 0, 6.3); ctx.fill();
      ctx.fillRect(x - 8, y + 3, 3, 6 + w * 0.3); ctx.fillRect(x + 5, y + 3, 3, 6 - w * 0.3);
      ctx.beginPath(); ctx.arc(x + l * 11, y - 3, 5.2, 0, 6.3); ctx.fill(); ctx.fillStyle = '#5a3a1c'; ctx.fillRect(x + l * 11 - 3 + (l > 0 ? 2 : -2), y - 9, 4, 5);
      ctx.strokeStyle = '#8a5a2e'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - l * 10, y - 2); ctx.lineTo(x - l * 16, y - 8 + w); ctx.stroke();
      if (this.bubble) { ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center'; const tw = ctx.measureText(this.bubble).width + 12; ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.fillRect(x - tw / 2, y - 34, tw, 18); ctx.fillStyle = '#222'; ctx.fillText(this.bubble, x, y - 21); }
    }
    use(G) { S.apply(G.cur, { mood: 4, stress: -5 }); G.curP().say('Brav, wer ist ein Guter?', 2); SIL.audio.sfx('select'); UI.toast('Der Hund lässt sich kraulen. Das tut gut.', 'good'); this.life = Math.min(this.life, 20); }
    text() { return 'E: Hund streicheln'; }
  }
  class Coins {
    constructor(x, y, amt) { this.x = x; this.y = y; this.sy = y; this.amt = amt; this.life = 300; this.kind = 'coins'; this.t = 0; }
    update(dt) { this.t += dt; this.life -= dt; }
    draw(ctx) { const g = 0.5 + 0.5 * Math.sin(this.t * 4); ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(this.x, this.y + 3, 7, 2.5, 0, 0, 6.3); ctx.fill(); ctx.fillStyle = '#e8b800'; ctx.beginPath(); ctx.arc(this.x - 3, this.y, 3.6, 0, 6.3); ctx.arc(this.x + 3, this.y + 1, 3.6, 0, 6.3); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,' + (0.3 + g * 0.5) + ')'; ctx.fillRect(this.x - 4, this.y - 2, 2, 2); }
    use(G) { S.earn(G.cur, this.amt); SIL.audio.sfx('buy'); UI.toast('Du findest ' + money(this.amt) + ' auf dem Gehsteig.', 'good'); this.life = 0; }
    text() { return 'E: Münzen aufheben'; }
  }
  class Tourist {
    constructor(x, y) { this.p = new SIL.Person({ id: 'enc_tourist', name: 'Wanderer', look: lookTourist(), scale: 0.98 }); this.p.x = x; this.p.y = y; this.p.dir = 'd'; this.p.loc = { s: 'out' }; this.x = x; this.y = y; this.sy = y; this.life = 200; this.kind = 'tourist'; this.ask = 6; this.helped = false; }
    update(dt, G) {
      this.p.update(dt); this.life -= dt; this.x = this.p.x; this.y = this.p.y; this.sy = this.y;
      const pp = G.playerPos(), d = Math.hypot(pp.x - this.x, pp.y - this.y); this.ask -= dt;
      if (d < 260) this.p.face(pp.x - this.x, pp.y - this.y);
      if (d < 220 && this.ask <= 0 && !this.p.bubble && !this.helped) { this.ask = 9; this.p.say('Entschuldigung …?', 2.6); }
    }
    draw(ctx, env) { this.p.draw(ctx, env); }
    use(G) {
      const self = this; G.curP().face(this.x - G.curP().x, this.y - G.curP().y);
      G.runDialog({ start: 'a', nodes: {
        a: say('Wanderer', 'Grüß Gott! Wir suchen die Talstation vom Thurntaler. Geht es hier entlang?', { choices: [{ t: 'Ich markiere sie dir auf dem Navi.', go: 'b' }, { t: 'Immer der B100 nach, dann ausgeschildert.', go: 'c' }, { t: 'Keine Ahnung, tut mir leid.', go: null }] }),
        b: say('Wanderer', 'Wunderbar, vielen Dank! Hier oben ist es wirklich schön.', { do: g => { g.setGps('talstation'); self.helped = true; S.apply(g.cur, { mood: 4 }); self.life = Math.min(self.life, 25); }, choices: [{ t: 'Viel Spaß!', go: null }] }),
        c: say('Wanderer', 'Danke dir! Ein bisschen Bewegung tut gut.', { do: g => { self.helped = true; S.apply(g.cur, { mood: 3 }); self.life = Math.min(self.life, 25); }, choices: [{ t: 'Schönen Tag!', go: null }] })
      } });
    }
    text() { return 'E: Mit dem Wanderer sprechen'; }
  }
  Enc.near = function (x, y, d) { let best = null, bd = d || 60; for (const e of Enc.list) { const dd = Math.hypot(e.x - x, e.y - y); if (dd < bd) { bd = dd; best = e; } } return best; };
  Enc.clear = function () { Enc.list = []; Enc.t = 40; };
  // Platz in Sichtweite finden (erreichbarer Gehsteig-Knoten)
  const spawnPoint = function (G) {
    const sc = G.scene, nav = sc.nav, p = G.playerPos(); if (!nav) return null;
    for (let k = 0; k < 24; k++) {
      const a = Math.random() * 6.28, r = 260 + Math.random() * 220, x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r;
      const i = nav.near(x, y, 120, j => nav.tag[j] && nav.tag[j] !== 'door' && nav.tag[j] !== 'stub' && nav.tag[j].indexOf('area:') !== 0);
      if (i >= 0 && Math.hypot(nav.x[i] - p.x, nav.y[i] - p.y) > 220 && !sc.blocked(nav.x[i], nav.y[i], 10, null)) return { x: nav.x[i], y: nav.y[i] };
    }
    return null;
  };
  Enc.update = function (G, dt) {
    const ok = G.mode === 'play' && !G.cine && G.scene && G.scene.kind === 'out' && G.outMap === 'sillian';
    if (!ok) { if (G.scene && G.scene.kind !== 'out' && Enc.list.length) Enc.list = []; return; }
    const p = G.playerPos();
    for (const e of Enc.list) e.update(dt, G);
    Enc.list = Enc.list.filter(e => e.life > 0 && Math.hypot(e.x - p.x, e.y - p.y) < 1500);
    Enc.t -= dt;
    if (Enc.t > 0) return;
    Enc.t = 60 + Math.random() * 80;
    if (G.drivingVeh || G.nightEventActive || G.min < 7.5 * 60 || G.min > 21 * 60 || Enc.list.length >= 2) return;
    const wx = G.weather.type, r = Math.random(), sp = spawnPoint(G); if (!sp) return;
    let e = null;
    if (r < 0.38) e = new Dog(sp.x, sp.y);
    else if (r < 0.62) e = new Coins(sp.x, sp.y, Math.round((0.5 + Math.random() * 2.5) * 10) / 10);
    else if (r < 0.9 && wx !== 'rain') e = new Tourist(sp.x, sp.y);
    else if (r >= 0.9) { // ein bekannter Einheimischer ruft herüber
      const near = SIL.NPCs.outdoor(G).filter(q => Math.hypot(q.x - p.x, q.y - p.y) < 500 && !q.bubble)[0]; if (near) { near.say(U.pick(Math.random, ['Na, auch unterwegs?', 'Servus, schön dich zu sehen!', 'Kommt, gleich hat’s wieder Schnee!']), 3); Enc.count++; Enc.log.push('greet'); }
      return;
    }
    if (e) { Enc.list.push(e); Enc.count++; Enc.log.push(e.kind); }
  };
  Enc.entities = () => Enc.list.map(e => (e.kind === 'tourist' ? e : e));
  // Für den Test: Begegnung erzwingen
  Enc.force = function (kind) { const sp = spawnPoint(G); if (!sp) return null; const e = kind === 'dog' ? new Dog(sp.x, sp.y) : kind === 'coins' ? new Coins(sp.x, sp.y, 1.5) : new Tourist(sp.x, sp.y); Enc.list.push(e); return e; };

  /* ---------- Musik je Lokal ---------- */
  const VENUE_MUSIC = { gasthof: 'polka', cafe: 'heimat', bar: 'schlager', disco: 'disco', bad: 'pool', kino: 'ballade' };
  const basePick = G.musicPick;
  G.musicPick = function () {
    if (G.cine || (SIL.mini && SIL.mini.active) || (SIL.film && SIL.film.active)) return;
    if (G.mode === 'play' && G.scene.kind === 'in') {
      const pid = G.scene.placeId, jb = G.jukebox;
      if (pid === 'bar' && jb && jb.day === G.day && G.min < jb.until) { SIL.music.play(jb.track); return; }
      if (VENUE_MUSIC[pid]) { SIL.music.play(VENUE_MUSIC[pid]); return; }
    }
    basePick();
  };
})();
