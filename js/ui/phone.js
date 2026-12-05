/* Handy: Smartphone mit Apps und Fake-Internet („Silnet“). Ersetzt das einfache Handy-Menü aus ui.js.
   Erweiterbar für die Story: SIL.phone.sites / contacts / news / callHooks (siehe docs/phone.md). */
(function () {
  'use strict';
  const SIL = window.SIL, U = SIL.util, h = U.h, ui = SIL.ui, P = SIL.phone = { sites: {}, contacts: [], news: [], callHooks: {}, apps: [] };
  const S = () => SIL.Sim;
  const btn = ui.btn;

  /* ---------- Zustand (liegt in G.flags.ph, wird also mitgespeichert) ---------- */
  P.state = function (G) {
    const f = G.flags; if (!f.ph) f.ph = { mail: [], notes: [], orders: [], photos: [], calls: {}, posted: -1, liked: {}, read: {} };
    return f.ph;
  };
  const stamp = G => S().dayName(G).slice(0, 2) + ' ' + S().clockText(G);
  SIL.G.addMail = function (from, subject, text) { const p = P.state(SIL.G); p.mail.push({ from, subject, text, time: stamp(SIL.G), read: false }); if (p.mail.length > 40) p.mail.shift(); SIL.audio.sfx('phone'); ui.toast('✉ Neue E-Mail: ' + subject, 'info'); };
  SIL.G.addNote = function (title, text) { const p = P.state(SIL.G); if (p.notes.some(n => n.title === title)) return; p.notes.push({ title, text, time: stamp(SIL.G) }); ui.toast('📝 Notiz gespeichert: ' + title, 'info'); };
  SIL.G.addContact = function (id) { P.state(SIL.G).extra = P.state(SIL.G).extra || {}; P.state(SIL.G).extra[id] = 1; };

  /* ---------- Fake-Internet: Inhalte ---------- */
  const NEWS = [
    ['Lawinenwarnstufe 2 in den Lienzer Dolomiten', 'Der Lawinenwarndienst Tirol rät Tourengehern zur Vorsicht an steilen, schattigen Hängen oberhalb von 2.000 Metern.'],
    ['Neue Radwegbeschilderung entlang der Drau', 'Die Gemeinden im Bezirk erneuern die Beschilderung des Drauradwegs. Bis zum Frühjahr sollen alle Tafeln getauscht sein.'],
    ['Gemeinderat Sillian beschließt Budget', 'Mit knapper Mehrheit wurde das Budget für das kommende Jahr beschlossen. Größter Posten: die Sanierung der Volksschule.'],
    ['Bahnsperre zwischen Sillian und Innichen am Wochenende', 'Wegen Bauarbeiten fährt am Samstag ein Schienenersatzverkehr. Fahrgäste sollen zehn Minuten mehr einplanen.'],
    ['Bäckerei in Lienz feiert Jubiläum', 'Seit 75 Jahren backt die Familie dort täglich frisch. Zum Jubiläum gibt es am Freitag Gratis-Zelten für alle Kunden.'],
    ['Feuerwehr Sillian rückt zu Kellerbrand aus', 'Nach kurzer Zeit war das Feuer unter Kontrolle. Verletzt wurde niemand, die Ursache ist noch unklar.'],
    ['Grenzverkehr: Mehr Pendler zwischen Südtirol und Osttirol', 'Immer mehr Arbeitskräfte pendeln täglich über den Grenzübergang bei Arnbach. Die B100 ist zur Stoßzeit stark ausgelastet.'],
    ['Wildwechsel: Jäger bitten um Rücksicht', 'In der Dämmerung sind auf den Bergstraßen vermehrt Rehe unterwegs. Die Bezirksjägerschaft rät zu angepasstem Tempo.'],
    ['Kino Sillian zeigt Heimatfilm-Retrospektive', 'Bis Monatsende laufen Klassiker und neue Produktionen aus der Region. Die Abendvorstellung am Samstag ist fast ausverkauft.'],
    ['Streusalz knapp? Bauhof gibt Entwarnung', 'Die Lager seien gefüllt, heißt es aus dem Bauhof. Man sei auf den Winter bestens vorbereitet.'],
    ['Alpenverein sucht Freiwillige für Wegepflege', 'Am Thurntaler-Weg werden Helferinnen und Helfer gesucht. Jause und Getränke sind inklusive.'],
    ['Kurioses: Kuh blockiert Dorfstraße in Arnbach', 'Eine entlaufene Kuh hielt am Vormittag den Verkehr auf. Der Besitzer konnte sie mit Karotten zurücklocken.'],
    ['Lkw-Kontrollen auf der B100 verstärkt', 'Die Polizei kündigt Schwerpunktaktionen gegen überladene Fahrzeuge an. Auch Ruhezeiten werden überprüft.'],
    ['Neuer Wanderführer für das Villgratental erschienen', 'Das Büchlein beschreibt 24 Touren, von der gemütlichen Almrunde bis zur Gipfelbesteigung.'],
    ['Wetter: Föhn bringt milde Temperaturen', 'Ein kräftiger Südwind lässt das Thermometer im Tal auf zweistellige Werte steigen – in den Bergen wird es stürmisch.'],
    ['Weihnachtsmarkt Lienz öffnet Ende November', 'Rund 40 Stände, Kinderprogramm und Livemusik: Der Markt läuft bis zum 23. Dezember.']
  ];
  const WIKI = {
    sillian: ['Sillian', 'Marktgemeinde in Osttirol (Bezirk Lienz) an der Drau, direkt an der Grenze zu Südtirol (Innichen). Rund 2.000 Einwohner. Der Ort liegt an der B100 (Drautalstraße) und an der Pustertalbahn. Im Spiel ist Sillian stark verfremdet dargestellt.'],
    lienz: ['Lienz', 'Bezirkshauptstadt von Osttirol, etwa 35 Kilometer östlich von Sillian. Die Stadt liegt an der Mündung der Isel in die Drau und ist Sitz vieler Betriebe, Behörden und Einkaufsmöglichkeiten.'],
    thurntaler: ['Thurntaler', 'Markanter Berg (2.407 m) oberhalb von Sillian. Beliebtes Wander- und Skigebiet mit Blick auf die Dolomiten und die Lienzer Berge.'],
    drau: ['Drau', 'Fluss, der in Südtirol entspringt und durch Osttirol und Kärnten fließt. Entlang der Drau verläuft der beliebte Drauradweg.'],
    b100: ['B100 Drautal Straße', 'Wichtige Verbindung zwischen Lienz und der Grenze bei Sillian. Für den Güter- und Pendlerverkehr von großer Bedeutung.'],
    osttirol: ['Osttirol', 'Bezirk Lienz: ohne direkte Landverbindung zum Rest Nordtirols, mit Nationalpark Hohe Tauern, Dolomiten und viel Natur.'],
    villgraten: ['Villgratental', 'Seitental bei Sillian, bekannt für ruhige Almen, Wanderwege und traditionelle Landwirtschaft.'],
    pustertalbahn: ['Pustertalbahn', 'Bahnstrecke von Franzensfeste über Innichen und Sillian nach Lienz. Die Fahrt von Sillian nach Lienz dauert rund 35 Minuten.']
  };
  const PEOPLE = ['almliesl', 'sepp_tirol', 'lienzerin92', 'dolomitenblick', 'bergfuchs', 'kaffee_kathi', 'radl_rudi', 'thurntaler_tom', 'mia.im.tal', 'schnee_schorsch'];
  const POSTS = ['Kaiserwetter heute! ☀️ Wer kommt mit auf den Thurntaler?', 'Schon wieder Stau auf der B100… 🚗', 'Frisch gebackene Krapfen beim Bäcker, ich sag nur: Suchtgefahr.', 'Wer hat meinen Schal im Bus liegen lassen? Rote Wolle, Fransen.', 'Nebel im Tal, Sonne am Berg. Das Beste aus beiden Welten.', 'Training heute Abend um 19 Uhr, Turnhalle. Bringt Wasser mit!', 'Der Hund vom Nachbarn hat wieder die Post sortiert. 🐕', 'Kleiner Spaziergang an der Drau, so ruhig…', 'Sonnenuntergang über den Dolomiten. Gänsehaut. 🏔️', 'Weiß jemand, ob die Bank heute länger offen hat?', 'Heuer wird der Winter lang. Meine Oma spürt es im Knie.', 'Lkw-Fahrer, bitte langsam durchs Dorf! Danke.', 'Kaffee, Kuchen, Wochenende. Mehr braucht man nicht.', 'Hat jemand einen Tipp für gute Winterreifen?'];
  const SHOP = [['batterie', 4.9], ['baldrian', 8.9], ['zeitung', 2.3], ['schoko', 1.7], ['duschgel', 3.3], ['tee', 2.4], ['buch', 12.9], ['vitamine', 7.5], ['taschenlampe', 14.9], ['powerbank', 19.9]];
  const TRAINS = [[5 * 60 + 38, 'Regionalzug Lienz'], [6 * 60 + 38, 'Regionalzug Lienz'], [7 * 60 + 38, 'Regionalzug Lienz'], [9 * 60 + 38, 'Regionalzug Lienz'], [11 * 60 + 38, 'Regionalzug Lienz'], [13 * 60 + 38, 'Regionalzug Lienz'], [15 * 60 + 38, 'Regionalzug Lienz'], [16 * 60 + 38, 'Regionalzug Lienz'], [17 * 60 + 38, 'Regionalzug Lienz'], [19 * 60 + 38, 'Regionalzug Lienz'], [21 * 60 + 38, 'Regionalzug Lienz']];
  const WXT = { clear: ['☀️', 'Sonnig', 7], rain: ['🌧️', 'Regen', 5], snow: ['❄️', 'Schneefall', -2], fog: ['🌫️', 'Nebel', 2] };
  const dateOf = day => { const d = new Date(2026, 10, 23 + day); return d.getDate() + '.' + (d.getMonth() + 1) + '.' + d.getFullYear(); };
  const pick = (arr, seed, n) => { const r = U.rng(seed), a = arr.slice(), o = []; while (o.length < n && a.length) o.push(a.splice(Math.floor(r() * a.length), 1)[0]); return o; };

  /* Seiten: render(G, nav) -> DOM; kw = Suchbegriffe; hidden = nur über Link/Adresse erreichbar */
  const T = (t) => h('h3', {}, t), Pp = (t) => h('p', {}, t), Muted = (t) => h('p', { class: 'muted' }, t);
  const S_ = P.sites;
  S_['silnet.at'] = { title: 'Silnet – Startseite', kw: ['start', 'silnet', 'home', 'internet'], render(G, nav) {
    const w = WXT[G.weather.type] || WXT.clear;
    return h('div', {}, h('div', { class: 'wb-hero' }, h('b', {}, 'Silnet'), h('small', {}, 'Das Internet für Osttirol')),
      h('div', { class: 'wb-grid' }, ...[['osttirol-kurier.at', '📰 Osttirol Kurier'], ['wetter.silnet.at', w[0] + ' Wetter'], ['oebb-fahrplan.at', '🚆 Fahrplan'], ['gipfelgram.at', '📸 Gipfelgram'], ['almazon.at', '📦 Almazon'], ['wikitirol.at', '📚 WikiTirol'], ['gemeinde-sillian.at', '🏛 Gemeinde'], ['angebote.silnet.at', '🏷 Angebote'], ['firmenbuch.silnet.at', '📂 Firmenbuch'], ['karte.silnet.at', '🗺 Karte']].map(([u, t]) => btn(t, () => nav(u), 'wbtile'))),
      Muted('Tipp: Tippe oben einen Suchbegriff oder eine Adresse ein.')); } };
  S_['osttirol-kurier.at'] = { title: 'Osttirol Kurier', kw: ['nachrichten', 'news', 'zeitung', 'kurier', 'aktuell', 'meldung'], render(G, nav) {
    const p = P.state(G), o = h('div', {}, T('Osttirol Kurier – ' + dateOf(G.day)));
    const extra = P.news.filter(n => !n.flag || G.flags[n.flag]).slice(-4).reverse();
    for (const n of extra) o.appendChild(h('div', { class: 'wb-art top' }, h('b', {}, '🔴 ' + n.title), h('div', {}, n.text)));
    for (const i of pick(NEWS.map((_, i) => i), 77 + G.day, 5)) o.appendChild(h('div', { class: 'wb-art' }, h('b', {}, NEWS[i][0]), h('div', {}, NEWS[i][1])));
    return o; } };
  S_['wetter.silnet.at'] = { title: 'Wetter Sillian', kw: ['wetter', 'regen', 'schnee', 'temperatur', 'prognose'], render(G) {
    const o = h('div', {}, T('Wetter in Sillian')), cols = h('div', { class: 'wb-wx' });
    for (let i = 0; i < 5; i++) { const t = i === 0 ? G.weather.type : S().weatherFor(G.day + i), w = WXT[t], d = new Date(2026, 10, 23 + G.day + i); const base = w[2] + [0, 1, -1, 2, 0][(G.day + i) % 5] - (i === 0 && S().night && S().night(G.min) > 0.5 ? 3 : 0); cols.appendChild(h('div', { class: 'wx' }, h('small', {}, i === 0 ? 'Heute' : U.WD[(G.day + i) % 7]), h('div', { class: 'big' }, w[0]), h('b', {}, base + ' °C'), h('small', {}, w[1]))); }
    o.append(cols, Muted('Straßenverhältnisse: ' + (G.weather.type === 'snow' ? 'Schneefahrbahn möglich – Winterreifen und Vorsicht!' : G.weather.type === 'rain' ? 'Nasse Fahrbahn.' : G.weather.type === 'fog' ? 'Sichtweite stellenweise unter 100 m.' : 'Trocken.')));
    return o; } };
  S_['oebb-fahrplan.at'] = { title: 'Fahrplan Sillian – Lienz', kw: ['zug', 'fahrplan', 'bahn', 'bus', 'abfahrt', 'öbb', 'oebb'], render(G) {
    const o = h('div', {}, T('Abfahrten Sillian → Lienz')), next = TRAINS.filter(t => t[0] >= G.min).slice(0, 5); const list = next.length ? next : TRAINS.slice(0, 3);
    for (const t of list) o.appendChild(h('div', { class: 'wb-art' }, h('b', {}, U.hhmm(t[0])), h('span', {}, ' ' + t[1] + ' · Gleis 1 · Fahrzeit 35 min')));
    o.appendChild(Muted(next.length ? 'Fahrkarten gibt es am Bahnhof Sillian.' : 'Heute keine Abfahrten mehr – ab morgen ' + U.hhmm(TRAINS[0][0]) + '.')); return o; } };
  S_['gipfelgram.at'] = { title: 'Gipfelgram', kw: ['gipfelgram', 'social', 'posts', 'freunde', 'instagram', 'chat'], render(G, nav) {
    const p = P.state(G), o = h('div', {}, T('Gipfelgram – Feed'));
    o.appendChild(h('div', { class: 'wb-post me' }, btn(p.posted === G.day ? '✔ Heute schon gepostet' : '📷 Ausblick posten', () => { if (p.posted === G.day) return; p.posted = G.day; S().apply(G.cur, { mood: 3, stress: -2 }); ui.toast('Beitrag gepostet – 12 Herzen!', 'good'); nav('gipfelgram.at'); })));
    const posts = pick(POSTS.map((_, i) => i), 31 + G.day * 3, 6);
    posts.forEach((i, k) => { const key = G.day + ':' + i, name = PEOPLE[(i + G.day) % PEOPLE.length]; o.appendChild(h('div', { class: 'wb-post' }, h('b', {}, '@' + name), h('div', {}, POSTS[i]), btn((p.liked[key] ? '❤️ ' : '🤍 ') + (7 + (i * 5 + k * 3) % 40 + (p.liked[key] ? 1 : 0)), () => { p.liked[key] = !p.liked[key]; nav('gipfelgram.at'); }, 'like'))); });
    return o; } };
  S_['almazon.at'] = { title: 'Almazon – Onlineshop', kw: ['shop', 'kaufen', 'bestellen', 'almazon', 'online', 'paket'], render(G, nav) {
    const c = G.cur, o = h('div', {}, T('Almazon'), Muted('Bezahlung vom Konto (' + S().fmt(G.bank[c.id] || 0) + '). Lieferung am nächsten Tag zu dir nach Hause.'));
    for (const [id, price] of SHOP) { const it = SIL.data.items[id]; if (!it) continue; o.appendChild(h('div', { class: 'good' }, h('span', { class: 'ic' }, it.icon), h('span', { class: 'nm' }, it.name, h('small', {}, S().fmt(price + 3.9 * 0) + (it.desc ? ' – ' + it.desc : ''))), btn('Bestellen', () => { if ((G.bank[c.id] || 0) < price) { ui.toast('Zu wenig Geld am Konto.', 'bad'); return; } G.bank[c.id] -= price; P.state(G).orders.push({ id, day: G.day + 1, who: c.id }); SIL.audio.sfx('buy'); ui.toast(it.name + ' bestellt – Lieferung morgen.', 'good'); nav('almazon.at'); }))); }
    const od = P.state(G).orders; if (od.length) o.appendChild(Muted('Unterwegs: ' + od.map(x => SIL.data.items[x.id].name).join(', ')));
    return o; } };
  S_['wikitirol.at'] = { title: 'WikiTirol', kw: ['wiki', 'lexikon', 'wikitirol', 'wissen', 'sillian', 'lienz', 'thurntaler', 'drau', 'b100', 'osttirol', 'villgraten', 'pustertalbahn'], render(G, nav) {
    return h('div', {}, T('WikiTirol'), ...Object.keys(WIKI).map(k => h('div', { class: 'wb-art' }, btn(WIKI[k][0], () => nav('wikitirol.at/' + k), 'lnk'))), Muted('Freies Lexikon für die Region.')); } };
  for (const k in WIKI) S_['wikitirol.at/' + k] = { title: WIKI[k][0] + ' – WikiTirol', kw: [k, WIKI[k][0].toLowerCase()], render() { return h('div', {}, T(WIKI[k][0]), Pp(WIKI[k][1])); } };
  S_['gemeinde-sillian.at'] = { title: 'Marktgemeinde Sillian', kw: ['gemeinde', 'öffnungszeiten', 'amt', 'behörde', 'geschäfte', 'offen'], render(G) {
    const o = h('div', {}, T('Öffnungszeiten – jetzt'), Muted(S().dayName(G) + ' ' + S().clockText(G)));
    for (const id of ['bank', 'apotheke', 'spar', 'billa', 'hofer', 'mpreis', 'baeckerei', 'gemeinde', 'cafe', 'gasthof', 'bar', 'kino', 'bad', 'polizei']) { const p = SIL.data.places[id]; if (!p) continue; const open = SIL.isOpen(id, S().weekday(G), G.min); o.appendChild(h('div', { class: 'wb-art' }, h('b', {}, (open ? '🟢 ' : '🔴 ') + p.name), h('small', {}, ' ' + SIL.hoursText(id)))); }
    return o; } };
  S_['angebote.silnet.at'] = { title: 'Wochenangebote', kw: ['angebote', 'aktion', 'rabatt', 'billig', 'prospekt'], render(G) {
    const o = h('div', {}, T('Angebote der Woche')); const L = [['MPREIS', 'Bauernbrot 500 g', 2.99], ['Billa', 'Apfelsaft 1 l', 1.49], ['Hofer', 'Nudeln 500 g', 0.99], ['Spar', 'Tiroler Almkäse 100 g', 2.49], ['MPREIS', 'Topfenstrudel', 2.49], ['Hofer', 'Batterien 4er', 3.99], ['Billa', 'Kaffee 250 g', 3.99], ['Spar', 'Eier 10 Stk.', 3.19]];
    for (const i of pick(L.map((_, i) => i), 5 + Math.floor(G.day / 7), 5)) o.appendChild(h('div', { class: 'wb-art' }, h('b', {}, L[i][0] + ': '), L[i][1] + ' – ' + S().fmt(L[i][2]))); return o; } };
  S_['karte.silnet.at'] = { title: 'Silnet Karte', kw: ['karte', 'route', 'navi', 'maps', 'weg'], render(G, nav) { return h('div', {}, T('Karte & Navigation'), Pp('Die Kartenansicht öffnet sich im Spiel.'), btn('🗺 Karte öffnen', () => { ui.closeModal(); G.openMap(); }, 'big')); } };
  S_['firmenbuch.silnet.at'] = { title: 'Firmenbuch Online', kw: ['firmenbuch', 'firma', 'handelsregister', 'impressum', 'kroll', 'unternehmen'], render(G, nav) {
    const o = h('div', {}, T('Firmenbuch Online'), Muted('Auszüge aus dem öffentlichen Firmenbuch.'));
    o.appendChild(h('div', { class: 'wb-art' }, h('b', {}, 'Kroll Bau & Logistik GmbH'), h('div', {}, 'Sitz: Lienz · Gegenstand: Transport, Lagerung, Bauleistungen · Geschäftsführer: Viktor Kroll · Beschäftigte: ca. 40')));
    for (const e of (P.firmen || [])) if (!e.flag || G.flags[e.flag]) o.appendChild(h('div', { class: 'wb-art top' }, h('b', {}, e.name), h('div', {}, e.text)));
    return o; } };
  S_['404'] = { title: 'Seite nicht gefunden', render() { return h('div', {}, T('404 – Seite nicht gefunden'), Pp('Diese Adresse gibt es im Silnet nicht (oder noch nicht).')); } };

  const search = function (G, q) {
    q = q.trim().toLowerCase(); if (!q) return null; if (S_[q]) return q; if (S_['www.' + q] || S_[q.replace(/^www\./, '')]) return q.replace(/^www\./, '');
    const hits = []; for (const u in S_) { const s = S_[u]; if (s.hidden || !s.kw) continue; let sc = 0; for (const k of s.kw) if (q.includes(k) || k.includes(q)) sc += k === q ? 3 : 1; if (s.title.toLowerCase().includes(q)) sc += 2; if (sc) hits.push([sc, u]); }
    hits.sort((a, b) => b[0] - a[0]); return hits.slice(0, 6).map(x => x[1]);
  };

  /* ---------- Anrufe ---------- */
  const FAMREPLY = { maria: ['„Hallo Schatz! Ich bin gerade in der Arbeit, aber schön, dich zu hören.“', '„Ja, alles gut hier. Komm bitte nicht zu spät zum Essen.“'], simon: ['„Ey, was gibt’s? … Ja, ja, ich mach’s gleich.“', '„Kann ich später zurückrufen? Bin grad beschäftigt.“'], nadine: ['„Hey! Ich bin mit Freundinnen unterwegs, was ist los?“', '„Ich hab dich auch lieb, jetzt leg schon auf!“'], david: ['„Hallo! Ich hab einen Frosch gefunden!“', '„Wann kommst du heim? Spielst du mit mir?“'], franz: ['„Egger.“ – „Ach, du bist’s. Alles in Ordnung?“', '„Ich komm bald heim, mach dir keine Sorgen.“'] };
  const contacts = G => {
    const o = [], me = G.cur.id;
    for (const id of SIL.data.charOrder) if (id !== me && G.chars[id].unlocked) o.push({ id, name: SIL.data.chars[id].name, num: 'Familie', fam: true });
    o.push({ id: 'pannen', name: 'Pannendienst Osttirol', num: '120' }, { id: 'polizei', name: 'Polizei', num: '133' }, { id: 'notruf', name: 'Notruf', num: '112' }, { id: 'bank', name: 'Raiffeisenbank Sillian', num: '04842 / 6300' }, { id: 'gasthof', name: 'Gasthof (Reservierung)', num: '04842 / 6123' });
    for (const c of P.contacts) if (!c.flag || G.flags[c.flag]) o.push(c);
    return o;
  };
  const call = function (G, c, show) {
    const p = P.state(G); let txt, fx = null;
    const hk = P.callHooks[c.id]; if (hk) { const r = hk(G, c); if (r) txt = r; }
    if (!txt) {
      if (c.fam) { const now = G.day * 1440 + G.min, last = p.calls[c.id]; const rr = FAMREPLY[c.id] || ['„Hallo?“']; txt = rr[Math.floor(G.day + now) % rr.length]; if (last == null || now - last > 180) { fx = { mood: 4, stress: -4 }; txt += '\n(Das Gespräch tut gut.)'; } p.calls[c.id] = now; }
      else if (c.id === 'pannen') { txt = 'Der Pannendienst schleppt dein Auto an den Straßenrand. (Kostenlos in diesem Spiel.)'; setTimeout(() => G.carToRoad(), 50); }
      else if (c.id === 'polizei') txt = '„Polizeiinspektion Sillian, grüß Gott. Wenn es nicht dringend ist, kommen Sie bitte persönlich vorbei.“';
      else if (c.id === 'notruf') txt = '„Euro-Notruf. Wo ist der Notfall?“ – Du legst wieder auf: Es ist ja nichts passiert. (Missbrauch des Notrufs ist strafbar!)';
      else if (c.id === 'bank') txt = '„Raiffeisenbank, Sie sprechen mit dem Schalter. Details zu Ihrem Konto finden Sie in der Bank-App.“';
      else if (c.id === 'gasthof') txt = '„Gasthof, grüß Gott! Reservieren brauchen Sie unter der Woche nicht – kommen Sie einfach vorbei.“';
      else txt = '„Die gewünschte Nummer ist zurzeit nicht erreichbar.“';
    }
    if (fx) S().apply(G.cur, fx);
    SIL.audio.sfx('phone'); show(txt);
  };

  /* ---------- Kamera ---------- */
  P.takePhoto = function (G) {
    ui.closeModal();
    setTimeout(() => {
      try {
        const src = SIL.engine.canvas, cv = document.createElement('canvas'); cv.width = 240; cv.height = 135; const g = cv.getContext('2d');
        g.drawImage(src, 0, 0, src.width, src.height, 0, 0, 240, 135);
        const url = cv.toDataURL('image/jpeg', 0.55), p = P.state(G); p.photos.push({ url, time: dateOf(G.day) + ' ' + S().clockText(G) }); if (p.photos.length > 6) p.photos.shift();
        G.flags.photo_any = (G.flags.photo_any || 0) + 1; SIL.audio.sfx('select'); ui.toast('📷 Foto gespeichert (Handy → Galerie).', 'good');
      } catch (e) { ui.toast('Foto fehlgeschlagen.', 'bad'); }
    }, 120);
  };

  /* ---------- Lieferungen ---------- */
  P.onNewDay = function (G) {
    const p = P.state(G), left = [];
    for (const o of p.orders) { if (o.day <= G.day) { const c = G.chars[o.who]; if (c) { S().give(c, o.id, 1); G.addSms('Almazon', 'Dein Paket (' + SIL.data.items[o.id].name + ') wurde zugestellt und liegt in der Tasche.'); } } else left.push(o); }
    p.orders = left;
  };

  /* ---------- Handy-Oberfläche ---------- */
  const APPS = [['sms', '💬', 'Nachrichten'], ['call', '📞', 'Telefon'], ['web', '🌐', 'Silnet'], ['mail', '✉️', 'Mail'], ['map', '📍', 'Navi'], ['bank', '€', 'Bank'], ['quest', '📋', 'Aufgaben'], ['notes', '📝', 'Notizen'], ['cam', '📷', 'Kamera'], ['gal', '🖼️', 'Galerie'], ['cal', '📅', 'Kalender'], ['fam', '👪', 'Familie'], ['calc', '🧮', 'Rechner'], ['wx', '⛅', 'Wetter']];

  ui.phone = function (G, tab, arg) {
    const c = G.cur, p = P.state(G); tab = tab || 'home';
    const go = (t, a) => ui.phone(G, t, a);
    const unread = p.mail.filter(m => !m.read).length;
    const bat = Math.max(8, Math.round(100 - ((G.min >= 390 ? G.min - 390 : G.min + 1050) / 1050) * 78));
    const status = h('div', { class: 'ph-status' }, h('span', {}, S().clockText(G)), h('span', {}, 'Silnet 4G ▂▄▆  🔋' + bat + '%'));
    const body = h('div', { class: 'ph-screen' });
    const back = () => h('button', { class: 'btn ph-back', onclick: () => { SIL.audio.sfx('click'); go('home'); } }, '‹ Start');
    if (tab === 'home') {
      body.appendChild(h('div', { class: 'ph-clock' }, h('b', {}, S().clockText(G)), h('small', {}, S().dayName(G) + ', ' + dateOf(G.day))));
      const grid = h('div', { class: 'ph-grid' });
      for (const [k, ic, nm] of APPS) { const badge = k === 'mail' && unread ? h('i', { class: 'bd' }, String(unread)) : k === 'sms' && G.sms.length && !p.smsSeen ? '' : ''; grid.appendChild(h('button', { class: 'btn ph-app', onclick: () => { SIL.audio.sfx('click'); go(k); } }, h('span', { class: 'ico' }, ic, badge), h('small', {}, nm))); }
      for (const a of P.apps) if (!a.flag || G.flags[a.flag]) grid.appendChild(h('button', { class: 'btn ph-app', onclick: () => { SIL.audio.sfx('click'); go('x:' + a.id); } }, h('span', { class: 'ico' }, a.icon), h('small', {}, a.name)));
      body.appendChild(grid);
    } else {
      body.appendChild(back());
      if (tab === 'sms') {
        const th = {}; for (const s of G.sms) (th[s.from] = th[s.from] || []).push(s);
        const names = Object.keys(th).reverse(); body.appendChild(h('h4', {}, 'Nachrichten'));
        if (!names.length) body.appendChild(Muted('Keine Nachrichten.'));
        if (arg && th[arg]) { body.appendChild(h('b', {}, arg)); for (const s of th[arg].slice(-8)) body.appendChild(h('div', { class: 'ph-bub' }, h('small', {}, s.time), h('div', {}, s.text))); const fam = SIL.data.charOrder.find(id => SIL.data.chars[id].name === arg); if (fam) for (const t of ['Bin gleich da.', 'Alles in Ordnung?']) body.appendChild(btn('↩ ' + t, () => { G.sms.push({ from: 'Du → ' + arg, text: t, time: stamp(G) }); ui.toast('Gesendet.', 'good'); go('sms', arg); }, 'sm')); }
        else for (const n of names) { const l = th[n][th[n].length - 1]; body.appendChild(h('button', { class: 'btn ph-row', onclick: () => go('sms', n) }, h('b', {}, n), h('small', {}, ' ' + l.time), h('div', { class: 'muted' }, l.text.length > 70 ? l.text.slice(0, 70) + '…' : l.text))); }
      }
      if (tab === 'call') {
        body.appendChild(h('h4', {}, 'Telefon'));
        if (arg) { const ct = contacts(G).find(x => x.id === arg), out = h('div', { class: 'ph-callbox' }, h('b', {}, '📞 ' + ct.name), h('small', {}, ct.num)); body.appendChild(out); call(G, ct, txt => { out.appendChild(h('p', { class: 'ph-say' }, ...txt.split('\n').map(l => h('div', {}, l)))); }); body.appendChild(btn('Auflegen', () => go('call'), 'sm')); }
        else for (const ct of contacts(G)) body.appendChild(h('div', { class: 'good' }, h('span', { class: 'nm' }, ct.name, h('small', {}, ct.num)), btn('Anrufen', () => go('call', ct.id))));
      }
      if (tab === 'web') {
        const st = P.br = P.br || { url: 'silnet.at', hist: [] };
        const nav = (u, push) => { if (push !== false && st.url !== u) st.hist.push(st.url); st.url = u; go('web'); };
        const inp = h('input', { class: 'ph-url', value: st.url, placeholder: 'Suchen oder Adresse …', type: 'text' });
        const goBtn = btn('Los', () => { const r = search(G, inp.value); if (typeof r === 'string') nav(r); else if (r && r.length) { st.results = r; st.q = inp.value; nav('search:' + inp.value); } else if (!inp.value.trim()) return; else { st.results = []; st.q = inp.value; nav('search:' + inp.value); } }, 'sm');
        inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') goBtn.click(); }); inp.addEventListener('keyup', e => e.stopPropagation());
        body.appendChild(h('div', { class: 'ph-bar' }, btn('◀', () => { if (st.hist.length) nav(st.hist.pop(), false); }, 'sm'), inp, goBtn));
        const page = h('div', { class: 'wb' });
        if (st.url.startsWith('search:')) { page.appendChild(T('Suche: „' + st.q + '“')); if (!st.results || !st.results.length) page.appendChild(Pp('Keine Treffer. Versuche „Wetter“, „Zug“, „Nachrichten“, „Shop“ oder „Gemeinde“.')); else for (const u of st.results) page.appendChild(h('div', { class: 'wb-art' }, btn(S_[u].title, () => nav(u), 'lnk'), h('small', {}, ' ' + u))); }
        else { const s = S_[st.url] || S_['404']; page.appendChild(s.render(G, nav)); if (s.onView) s.onView(G); }
        body.appendChild(page);
      }
      if (tab === 'mail') {
        body.appendChild(h('h4', {}, 'Mail'));
        if (arg != null && p.mail[arg]) { const m = p.mail[arg]; m.read = true; body.appendChild(h('div', { class: 'ph-mailv' }, h('b', {}, m.subject), h('small', {}, 'Von: ' + m.from + ' · ' + m.time), ...String(m.text).split('\n').map(l => h('p', {}, l)))); body.appendChild(btn('Zurück zum Postfach', () => go('mail'), 'sm')); }
        else { if (!p.mail.length) body.appendChild(Muted('Keine E-Mails.')); p.mail.map((m, i) => [m, i]).reverse().forEach(([m, i]) => body.appendChild(h('button', { class: 'btn ph-row', onclick: () => go('mail', i) }, h('b', {}, (m.read ? '' : '● ') + m.subject), h('small', {}, ' ' + m.from + ' · ' + m.time)))); }
      }
      if (tab === 'map') {
        body.appendChild(h('h4', {}, 'Navi'));
        body.appendChild(btn('🗺 Große Karte öffnen', () => { ui.closeModal(); G.openMap(); }, 'sm'));
        body.appendChild(Muted('Ziel wählen – ein Pfeil zeigt dir den Weg.'));
        const pl = SIL.data.places; for (const id of G.gpsList()) body.appendChild(h('div', { class: 'good' }, h('span', { class: 'nm' }, pl[id].name), btn('Los', () => { G.setGps(id); ui.closeModal(); })));
        body.appendChild(btn('Navi aus', () => { G.gps = null; ui.closeModal(); }, 'sm'));
      }
      if (tab === 'bank') {
        body.appendChild(h('h4', {}, 'Raiffeisen Online-Banking'));
        body.appendChild(h('div', { class: 'ph-bal' }, h('small', {}, 'Konto ' + SIL.data.chars[c.id].name), h('b', {}, S().fmt(G.bank[c.id] || 0)), h('small', {}, 'Bargeld: ' + S().fmt(c.money))));
        body.appendChild(h('p', { class: 'muted' }, 'Überweisung an Familienmitglieder:'));
        const others = SIL.data.charOrder.filter(id => id !== c.id && G.chars[id].unlocked);
        if (!others.length) body.appendChild(Muted('Noch niemand aus der Familie am Konto freigeschaltet.'));
        for (const id of others) { const row = h('div', { class: 'good' }, h('span', { class: 'nm' }, SIL.data.chars[id].name, h('small', {}, S().fmt(G.bank[id] || 0))), ...[20, 50, 100].map(a => btn('+' + a + ' €', () => { if ((G.bank[c.id] || 0) < a) { ui.toast('Zu wenig Geld am Konto.', 'bad'); return; } G.bank[c.id] -= a; G.bank[id] = (G.bank[id] || 0) + a; SIL.audio.sfx('buy'); ui.toast(a + ' € an ' + SIL.data.chars[id].name + ' überwiesen.', 'good'); go('bank'); }, 'sm'))); body.appendChild(row); }
        body.appendChild(Muted('Ein- und Auszahlungen: am Bankschalter oder Automaten.'));
      }
      if (tab === 'quest') { body.appendChild(h('h4', {}, 'Aufgaben')); for (const e of SIL.Quest.log(G)) { const bx = h('div', { class: 'ph-bub' }, h('b', {}, (e.done ? '✔ ' : '▸ ') + e.title), h('div', { class: 'muted' }, e.text)); if (!e.done && e.id) { const row = h('div', { style: 'margin-top:6px;display:flex;gap:6px;flex-wrap:wrap' }); row.appendChild(btn('📍 Zum Ziel', () => { if (SIL.Quest.teleport(G, e.id)) ui.closeModal(); else ui.toast('Kein fester Zielort.', 'info'); }, 'sm')); if (e.canSkip) { row.appendChild(btn('⏭ Schritt überspringen', () => { SIL.Quest.skipStep(G, e.id); ui.closeModal(); }, 'sm')); } bx.appendChild(row); } body.appendChild(bx); } }
      if (tab === 'notes') { body.appendChild(h('h4', {}, 'Notizen & Hinweise')); if (!p.notes.length) body.appendChild(Muted('Noch nichts notiert. Wichtige Hinweise aus Gesprächen landen automatisch hier.')); for (const n of p.notes.slice().reverse()) body.appendChild(h('div', { class: 'ph-bub' }, h('b', {}, n.title), h('small', {}, ' ' + n.time), h('div', {}, n.text))); }
      if (tab === 'cam') { body.appendChild(h('h4', {}, 'Kamera')); body.appendChild(Pp(G.scene && G.scene.kind === 'out' ? 'Das Handy schießt ein Foto von dem, was du gerade siehst.' : 'Im Innenraum werden die Fotos etwas dunkel – geht aber auch.')); body.appendChild(btn('📷 Foto machen', () => P.takePhoto(G), 'big')); }
      if (tab === 'gal') { body.appendChild(h('h4', {}, 'Galerie')); if (!p.photos.length) body.appendChild(Muted('Keine Fotos.')); const gr = h('div', { class: 'ph-gal' }); p.photos.slice().reverse().forEach((f, i) => gr.appendChild(h('figure', {}, h('img', { src: f.url }), h('figcaption', {}, f.time)))); body.appendChild(gr); }
      if (tab === 'cal') { body.appendChild(h('h4', {}, 'Kalender')); const up = SIL.events.upcoming(G, 7); if (!up.length) body.appendChild(Muted('Keine Termine in den nächsten Tagen.')); for (const e of up) body.appendChild(h('div', { class: 'ph-bub' }, h('b', {}, e.label + (e.time ? ' · ' + e.time : '')), h('div', {}, e.name))); }
      if (tab === 'fam') { body.appendChild(h('h4', {}, 'Familie')); for (const id of SIL.data.charOrder) { const d = SIL.data.chars[id], cc = G.chars[id]; body.appendChild(h('div', { class: 'good' }, h('img', { class: 'av2', src: SIL.draw.avatar(d.look, 44) }), h('span', { class: 'nm' }, d.name + ' (' + d.age + ')', h('small', {}, cc.unlocked ? 'Stress ' + Math.round(cc.needs.stress) + ' · ' + S().fmt(cc.money) : d.unlock.hint)))); } }
      if (tab === 'wx') { const w = WXT[G.weather.type] || WXT.clear; body.appendChild(h('h4', {}, 'Wetter')); body.appendChild(h('div', { class: 'ph-bal' }, h('b', {}, w[0] + ' ' + w[1]), h('small', {}, 'Sillian · ' + dateOf(G.day)))); body.appendChild(btn('5-Tage-Prognose im Silnet', () => { P.br = { url: 'wetter.silnet.at', hist: [] }; go('web'); }, 'sm')); }
      if (tab === 'calc') {
        const st = P.cc = P.cc || { a: '', op: null, v: null }; const disp = h('div', { class: 'ph-disp' }, st.a || '0'); body.appendChild(disp);
        const press = k => { if (k === 'C') { st.a = ''; st.op = null; st.v = null; } else if ('+-×÷'.includes(k)) { if (st.a) { st.v = parseFloat(st.a.replace(',', '.')); st.op = k; st.a = ''; } } else if (k === '=') { if (st.op && st.a) { const b = parseFloat(st.a.replace(',', '.')), a = st.v; const r = st.op === '+' ? a + b : st.op === '-' ? a - b : st.op === '×' ? a * b : (b ? a / b : NaN); st.a = isFinite(r) ? String(Math.round(r * 1e6) / 1e6).replace('.', ',') : 'Fehler'; st.op = null; } } else if (st.a.length < 12) st.a += k; disp.textContent = st.a || (st.op ? st.v + ' ' + st.op : '0'); };
        const g = h('div', { class: 'ph-calc' }); for (const k of ['7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', '-', '0', ',', '=', '+', 'C']) g.appendChild(btn(k, () => press(k), 'sm')); body.appendChild(g);
      }
      if (tab.startsWith('x:')) { const a = P.apps.find(x => 'x:' + x.id === tab); if (a) body.appendChild(a.render(G, go)); }
    }
    ui.modal('📱 Handy', h('div', { class: 'phone2' }, status, body), { cls: 'phonebox' });
  };
})();
