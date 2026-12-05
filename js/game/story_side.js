/* Nebenmissionen (Handy-App „Aufträge“), Zufallsereignisse, Alltagsdialoge der Story-Figuren */
(function () {
  'use strict';
  const SIL = window.SIL, G = SIL.G, UI = SIL.ui, S = SIL.Sim, T = SIL.T, U = SIL.util, h = U.h, P = SIL.phone, Q = SIL.Quest;
  const story = SIL.story, D = story.dialogs, H = story.helpers, fight = H.fight, chase = H.chase, card = H.card;
  const say = (who, text, extra) => Object.assign({ who, text }, extra || {});
  const night = g => g.min >= 21 * 60 || g.min < 4 * 60;

  /* ================= Nebenmissionen ================= */
  const JOBS = story.jobs = [
    { id: 's_schrott', who: 'franz', title: 'Schrott zu Gold', where: 'Hannes’ Schrottplatz (Sillia)', at: { place: 'schrottplatz', r: 260 }, avail: g => g.flags.k1_1_done && (g.flags.s_schrott_n || 0) < 2,
      desc: 'Besorge seltene Tuning- und Panzerungsteile aus bewachten Garagen in Lienz, um den Familienwagen zu panzern und schneller zu machen.',
      play: [
        { t: 'say', lines: [{ who: 'Hannes', text: '„In Lienz stehen drei Garagen voller Teile, die niemand vermisst. Gut bewacht – aber du bist ja leise, wenn du willst.“', dur: 4 }] },
        { t: 'fn', fn: H.toLienz('lienz_imbiss') },
        fight({ scene: 'warehouse', mode: 'stealth', goal: 'item', title: 'Schrott zu Gold: Garage in Lienz', brief: 'Schleich dich in die bewachte Garage, nimm die Teile mit und verschwinde unbemerkt.', start: { x: 60, y: 480 }, item: { x: 800, y: 130 }, itemLabel: 'Tuningteile', exit: { x: 900, y: 490, r: 32, label: 'Hintertür' },
          enemies: [{ x: 320, y: 320, t: 'guard', a: 0, patrol: [[320, 320], [520, 320]] }, { x: 650, y: 220, t: 'guard', a: 3, patrol: [[650, 220], [650, 400]] }], hides: [[170, 400, 80, 60], [440, 120, 70, 60]], night: true }, { who: 'franz', soft: false }),
        { t: 'fn', fn: (g, n) => { g.flags.s_schrott_n = (g.flags.s_schrott_n || 0) + 1; g.flags.tune = g.flags.tune || {}; g.flags.tune.armor = Math.min(2, (g.flags.tune.armor || 0) + 1); g.flags.tune.engine = Math.min(2, (g.flags.tune.engine || 0) + 1); T.money('franz', 300); UI.toast('Panzerung und Motor verbessert (+300 € Verkauf der Reste).', 'good'); n(); } },
        { t: 'fn', fn: H.toSillian('schrottplatz') }, { t: 'skip', min: 90 }
      ] },
    { id: 's_rechnung', who: 'franz', title: 'Alte Rechnungen', where: 'Gasthaus „Zum Alten Pass“ (Sillia)', at: { interior: 'gasthof' }, avail: g => g.flags.k1_1_done,
      desc: 'Hilf einem alten Freund und Sägewerksbesitzer, der von Krolls Schlägern erpresst wird, indem du ihre Baustellenfahrzeuge sabotierst.', once: true,
      play: [
        { t: 'dlg', lines: [say('Bertl', '„Franz! Setz dich. Krolls Leute holen jede Woche ‚Schutzgeld‘ aus dem Sägewerk. Wenn ich nicht zahle, brennt’s. Ihre Bagger stehen auf der Baustelle am Bach – ohne Bagger keine Drohungen.“', { ask: [{ t: 'Ich kümmere mich darum.', v: 'ok' }, { t: 'Das klingt nach noch mehr Ärger mit Kroll …', v: 'hmm', say: [say('Bertl', '„Mehr Ärger als wir haben, geht kaum.“')] }] })] },
        fight({ scene: 'warehouse', mode: 'stealth', goal: 'item', title: 'Baustelle am Bach', brief: 'Sabotiere Krolls Baustellenfahrzeuge: schleich dich zu den Baggern (Ziel), dann unbemerkt zurück zum Ausgang.', start: { x: 60, y: 480 }, item: { x: 760, y: 140 }, itemLabel: 'Bagger', exit: { x: 900, y: 490, r: 32, label: 'Zaun' },
          enemies: [{ x: 360, y: 300, t: 'guard', a: 0, patrol: [[360, 300], [560, 300]] }], hides: [[200, 400, 80, 60], [470, 130, 70, 60]], night: true }, { who: 'franz' }),
        { t: 'pay', who: 'franz', n: 1200, msg: 'Bertl gibt dir 1.200 €. Der Ruf in Sillia steigt.' }, { t: 'set', stat: 'schutz', n: 1 }, { t: 'skip', min: 60 }
      ] },
    { id: 's_kurier', who: 'simon', title: 'Nachtkurier', where: 'Bahnhof Sillia (Nacht)', at: { place: 'bahnhof', r: 260 }, avail: g => g.flags.k2_1_done && night(g),
      desc: 'Riskante Zeitfahrten auf dem Motorrad über Schleichwege, Wanderpfade und Dächer zwischen beiden Orten, ohne von Kameras erfasst zu werden.',
      play: [chase({ scene: 'night', title: 'Nachtkurier', vehicle: 'bike', color: '#3c6e47', dist: 5200, curve: 1.0, traffic: 0.1, obstacles: 0.4, checkpoints: [1700, 3400], timeLimit: 95, cpBonus: 25, finishLabel: 'Übergabe', brief: 'Bring das Paket über die Schleichwege vor Ablauf der Zeit ans Ziel. Jeder Kontrollpunkt bringt Zeit.', pursuers: [] }, { who: 'simon', tune: false }),
        { t: 'pay', who: 'simon', n: 600, msg: '+600 € für Simon' }, { t: 'skip', min: 50 }] },
    { id: 's_pass', who: 'simon', title: 'König der Passstraße', where: 'Bergpass / Alte Bergstation', at: { place: 'talstation', r: 340 }, avail: g => g.flags.k2_1_done && night(g) && (g.flags.s_pass_n || 0) < 3,
      desc: 'Eine Reihe illegaler Bergrennen bei Regen und Nacht gegen die besten Fahrer aus Lienz.',
      play: [chase({ scene: 'rain', title: 'König der Passstraße', vehicle: 'bike', color: '#3c6e47', dist: 4800, curve: 1.2, traffic: 0, obstacles: 0.45, checkpoints: [1600, 3200], timeLimit: 70, cpBonus: 20, finishLabel: 'Passhöhe', brief: 'Bergrennen bei Regen: Kurven schneiden, Kontrollpunkte erwischen und vor der Zeit oben sein.', pursuers: [] }, { who: 'simon', tune: false }),
        { t: 'fn', fn: (g, n) => { g.flags.s_pass_n = (g.flags.s_pass_n || 0) + 1; T.money('simon', 800); UI.toast('Rennen gewonnen: +800 € für Simon.', 'good'); n(); } }, { t: 'skip', min: 60 }] },
    { id: 's_buecher', who: 'maria', title: 'Saubere Bücher', where: 'Café Stadtplatz (Lienz)', at: { place: 'cafe_lienz', r: 300 }, avail: g => g.flags.k2_3_done && (g.flags.s_buecher_n || 0) < 2,
      desc: 'Infiltriere Firmenfeiern, manipuliere Bilanzen korrupter Geschäftspartner und wasche das Geld der Familie über unauffällige Immobilien in Sillia.',
      play: [{ t: 'dlg', lines: [say('Kontakt', '„Frau Egger, die Bilanz der Tiroler Immobilien GmbH hat ‚Unschönheiten‘. Wenn jemand sie freundlich aufräumt …“', { ask: [{ t: 'Ich räume auf – gegen Anteil. (Geldwäsche)', v: 'wash', do: g => { T.stat('gier', 1); g.flags.s_buecher_wash = true; } }, { t: 'Nur ehrliche Korrekturen. Meine Gebühr: 600 €.', v: 'honest', do: g => { T.stat('ehrlich', 1); } }] })] },
        { t: 'hack', o: { title: 'Saubere Bücher', brief: 'Manipuliere/korrigiere die Bilanz unbemerkt, bevor die Prüferin zurückkommt.', tiles: [{ id: 'bil', label: 'Bilanz', icon: '📒' }, { id: 'kto', label: 'Konten', icon: '🏦' }, { id: 'log', label: 'Prüfpfad', icon: '🧾' }], tasks: [{ tile: 'bil', label: 'Bilanz öffnen', time: 6 }, { tile: 'kto', label: 'Konten abgleichen', time: 7 }, { tile: 'log', label: 'Prüfpfad glätten', time: 7 }], alarmMax: 100 }, who: 'maria', soft: true },
        { t: 'fn', fn: (g, n) => { g.flags.s_buecher_n = (g.flags.s_buecher_n || 0) + 1; T.money('maria', g.flags.s_buecher_wash ? 1500 : 600); UI.toast(g.flags.s_buecher_wash ? '+1.500 € für Maria.' : '+600 € für Maria.', 'good'); g.flags.s_buecher_wash = false; n(); } }, { t: 'skip', min: 120 }] },
    { id: 's_gefallen', who: 'maria', title: 'Gefallen unter Freunden', where: 'Rathausplatz Lienz', at: { place: 'rathaus_lienz', r: 300 }, avail: g => g.flags.k2_3_done && (g.flags.fahndung == null || g.flags.fahndung > 0),
      desc: 'Erpresse oder überzeuge Beamte, damit Polizeifahndungen gegen Franz und Simon dauerhaft reduziert werden.',
      play: [{ t: 'dlg', lines: [say('Beamter', '„Frau Egger … Ich weiß, wer Sie sind. Was wollen Sie?“', { ask: [{ t: 'Ihnen einen Gefallen erweisen – und einen erbitten. (Überzeugen)', v: 'persuade', do: g => { g.flags.fahndung = Math.max(0, (g.flags.fahndung == null ? 3 : g.flags.fahndung) - 1); T.stat('ehrlich', 1); } }, { t: 'Ich habe Fotos von Ihnen und Herrn Kroll. (Erpressen)', v: 'blackmail', do: g => { g.flags.fahndung = Math.max(0, (g.flags.fahndung == null ? 3 : g.flags.fahndung) - 2); T.stat('gier', 1); T.stat('kroll', 1); } }] }), say('Beamter', '„Ich … sehe, was ich tun kann. Die Fahndungsstufe wird gesenkt.“')] },
        { t: 'fn', fn: (g, n) => { UI.toast('Fahndungsstufe gesenkt (jetzt ' + (g.flags.fahndung == null ? 3 : g.flags.fahndung) + ').', 'good'); n(); } }, { t: 'skip', min: 60 }] },
    { id: 's_geister', who: 'nadine', title: 'Geister im Netz', where: 'Alte Bergstation (Alte Sternwarte)', at: { place: 'talstation', r: 340 }, avail: g => g.flags.k2_5_done && (g.flags.s_geister_n || 0) < 3,
      desc: 'Hacke Überwachungskameras und Funkmasten im ganzen Tal, um versteckte Beutekisten und Polizei-Positionen aufzudecken.',
      play: [{ t: 'hack', o: { title: 'Geister im Netz', brief: 'Hacke Kameras und Funkmasten im Tal und höre den Polizeifunk mit.', tiles: [{ id: 'c1', label: 'Kamera Sillia', icon: '📷' }, { id: 'c2', label: 'Kamera Lienz', icon: '📷' }, { id: 'mast', label: 'Funkmast', icon: '📡' }], tasks: [{ tile: 'c1', label: 'Kamera Sillia hacken', time: 6 }, { tile: 'c2', label: 'Kamera Lienz hacken', time: 6 }, { tile: 'mast', label: 'Funkmast anzapfen', time: 7 }], alarmMax: 100 }, who: 'nadine', soft: true },
        { t: 'fn', fn: (g, n) => { g.flags.s_geister_n = (g.flags.s_geister_n || 0) + 1; g.flags.cams_hacked = true; T.money('nadine', 400); g.addNote('Verstecke im Tal', 'Nadine hat versteckte Beutekisten und Streifenposten kartiert: Kisten am Forstdepot, hinter dem Lagerhaus und im Tunnel. Polizeikontrollen werden im Voraus gemeldet.'); n(); } }, { t: 'skip', min: 90 }] },
    { id: 's_nachmittag', who: 'any', title: 'Ein freier Nachmittag', where: 'Zuhause in Sillia', at: { home: true }, avail: g => g.flags.prolog_done && (g.flags.s_nm_n || 0) < 3 && g.flags.s_nm_day !== g.day && g.min >= 12 * 60 && g.min < 17 * 60,
      desc: 'Bring David zum Angeln an den Bergsee oder fahre mit ihm Eis essen nach Lienz – ruhige, emotionale Momente, die den Zusammenhalt stärken.',
      play: [{ t: 'dlg', lines: [say('David', '„Papa … Mama … Habt ihr Zeit? Nur ein bisschen?“', { ask: [{ t: 'Wir gehen zum Bergsee angeln.', v: 'see' }, { t: 'Wir fahren nach Lienz Eis essen.', v: 'eis' }] })] },
        { t: 'say', lines: g => [T.last === 'eis' ? { who: 'David', text: '„Mit Streuseln! Und du isst auch eins, Papa!“', dur: 3, at: 'player', zoom: 1.2 } : { who: 'David', text: '„Ich hab einen! Schau, Papa, er ist ganz silbern!“', dur: 3, zoom: 1.2 }, { who: 'Erzähler', text: 'Für ein paar Stunden gibt es keine Schulden, keine Autos mit Lienzer Kennzeichen. Nur den See, die Berge – oder das Eis in der Sonne.', dur: 4.4, music: 'sad' }] },
        { t: 'fn', fn: (g, n) => { g.flags.s_nm_n = (g.flags.s_nm_n || 0) + 1; g.flags.s_nm_day = g.day; T.stat('schutz', 1); S.apply(g.cur, { mood: 18, stress: -28 }); g.addTrust(4); UI.toast('Familienzusammenhalt gestärkt (' + g.flags.s_nm_n + '/3).', 'good'); n(); } }, { t: 'skip', min: 200 }] }
  ];
  const jobOk = (g, j) => (j.who === 'any' || j.who === g.cur.id) && j.avail(g) && !(j.once && g.flags['done_' + j.id]);
  G.startJob = function (id) {
    const j = JOBS.find(x => x.id === id); if (!j || !jobOk(G, j)) return false;
    if (!Q.near(G, j.at)) { UI.toast('Fahre zu: ' + j.where, 'info'); return false; }
    if (Q.mission.busy) return false; Q.mission.busy = true;
    T.play(j.play, ok => { Q.mission.busy = false; if (ok !== false) { G.flags['done_' + j.id] = true; UI.toast('Nebenauftrag erledigt: ' + j.title, 'good'); } else UI.toast('Nicht geschafft – versuch es später noch einmal.', 'info'); if (G.autoSaveSoon) G.autoSaveSoon(); });
    return true;
  };
  P.apps.push({ id: 'jobs', name: 'Aufträge', icon: '📋', flag: 'k1_1_done', render(g, go) {
    const o = h('div', {}, h('h3', {}, 'Aufträge'), h('p', { class: 'muted' }, 'Nebenaufträge von deinen Kontakten. Fahre zum genannten Ort und tippe auf „Starten“.'));
    const mine = JOBS.filter(j => j.who === 'any' || j.who === g.cur.id);
    if (!mine.length) o.appendChild(h('p', {}, 'Für ' + SIL.data.chars[g.cur.id].name + ' gibt es gerade keine Aufträge.'));
    for (const j of mine) {
      const done = j.once && g.flags['done_' + j.id], ok = jobOk(g, j);
      o.appendChild(h('div', { class: 'wb-art' }, h('b', {}, j.title), h('div', {}, j.desc), h('small', {}, 'Ort: ' + j.where + (done ? ' · erledigt' : ok ? '' : ' · derzeit nicht verfügbar')),
        ok ? h('div', {}, SIL.ui.btn('Starten', () => { UI.closeModal(); setTimeout(() => G.startJob(j.id), 50); }, 'sm')) : ''));
    }
    return o; } });

  /* ================= Zufallsereignisse ================= */
  const EV = story.events = [
    { id: 'kontrolle', title: 'Polizeikontrolle', ok: g => g.drivingVeh && (g.outMap === 'sillian' || g.outMap === 'lienz'), w: g => 1 + (g.flags.fahndung == null ? 3 : g.flags.fahndung) * 0.4 - (g.flags.cams_hacked ? 0.5 : 0),
      play: g => [{ t: 'say', lines: [{ who: 'Erzähler', text: 'Streifenwagen sperren plötzlich die Fahrspur: eine spontane Kontrolle auf der Talstraße.', dur: 3, sfx: 'bell', hit: 'sting' }] },
        { t: 'dlg', lines: [say('Franz', 'Hinten im Kofferraum liegt vielleicht mehr, als dir lieb ist …', { ask: [{ t: 'Anhalten und kontrollieren lassen.', v: 'stop', do: gg => { S.pay(gg.cur, 40); UI.toast('Kontrolle ohne Beanstandung – 40 € Strafe wegen Reifen.', 'info'); } }, { t: 'Gas geben und über den Forstweg ausweichen!', v: 'run' }] })] },
        gg => T.last === 'run' ? chase({ scene: 'forest', title: 'Ausweichen über den Forstweg', vehicle: 'hatch', color: '#26282a', dist: 3200, curve: 1.0, traffic: 0, obstacles: 0.4, shakeMode: true, shakeTime: 5, finishLabel: 'Forstweg', brief: 'Weiche der Sperre aus und hänge die Streife ab.', pursuers: [{ kind: 'police', type: 'police', at: 260 }, { kind: 'police', type: 'police', at: 520 }] }, { who: gg.cur.id, soft: true, after: r => { gg.flags.fahndung = Math.min(3, (gg.flags.fahndung == null ? 3 : gg.flags.fahndung) + (r.win ? 0 : 1)); } }) : null] },
    { id: 'transporter', title: 'Überfall auf einen Transporter', ok: g => g.drivingVeh && g.outMap === 'sillian' && g.cur.id !== 'david', w: () => 1,
      play: g => [{ t: 'say', lines: [{ who: 'Erzähler', text: 'Auf der Bundesstraße liefern sich Krolls Männer und rivalisierende Schmuggler ein Feuergefecht um einen Warentransporter.', dur: 3.4, sfx: 'whoosh', hit: 'sting' }] },
        { t: 'dlg', lines: [say('Erzähler', 'Du kannst eingreifen, die Beute stehlen oder einfach verschwinden.', { ask: [{ t: 'Eingreifen und die Beute sichern.', v: 'fight' }, { t: 'Weiterfahren.', v: 'go' }] })] },
        gg => T.last === 'fight' ? fight({ scene: 'hill', mode: 'shoot', goal: 'clear', title: 'Überfall auf der Bundesstraße', brief: 'Zwei Banden liefern sich ein Gefecht – schalte sie aus und sichere die Ware.', start: { x: 100, y: 270 }, enemies: [{ x: 560, y: 160 }, { x: 640, y: 320 }, { x: 740, y: 230 }], covers: [[260, 180, 60, 40], [260, 340, 60, 40]], hp: 110 }, { who: gg.cur.id, soft: true, after: r => { if (r.win) { T.money(gg.cur.id, 900); T.stat('gier', 1); T.stat('kills', r.kills || 0); UI.toast('Beute gesichert: +900 €.', 'good'); } } }) : null] },
    { id: 'schule', title: 'Notruf: verdächtiges Auto vor Davids Schule', ok: g => g.scene.kind === 'out' && g.outMap === 'lienz' && g.cur.id !== 'nadine' && g.cur.id !== 'david' && g.min >= 8 * 60 && g.min < 15 * 60, w: () => 0.8,
      play: g => [{ t: 'say', lines: [{ who: 'Erzähler', text: 'Das Handy klingelt: Nadine.', dur: 2, sfx: 'ring' }, { who: 'Nadine', text: '„Ein dunkles Auto parkt vor Davids Schule. Der Fahrer starrt auf den Eingang! Kommt – sofort!“', dur: 4 }] },
        chase({ scene: 'day', title: '30 Minuten Vollgas', vehicle: 'hatch', color: '#26282a', dist: 6000, curve: 0.8, traffic: 0.4, obstacles: 0.3, timeLimit: 130, cpBonus: 20, checkpoints: [3000], finishLabel: 'Volksschule', brief: 'Rase zurück nach Sillia und vertreibe den Fahrer vor Davids Schule!', pursuers: [] }, { who: g.cur.id, soft: true }),
        { t: 'fn', fn: H.toSillian('volksschule') },
        { t: 'say', lines: [{ who: 'Erzähler', text: 'Als du ankommst, setzt der Fahrer zurück und rast davon. David winkt aus dem Klassenfenster – er hat nichts gemerkt.', dur: 4 }] },
        { t: 'set', stat: 'schutz', n: 1 }] },
    { id: 'informant', title: 'Der Informant im Tunnel', ok: g => g.drivingVeh && g.outMap === 'sillian', w: () => 0.8,
      play: g => [{ t: 'say', lines: [{ who: 'Erzähler', text: 'Im langen Verbindungstunnel winkt dir ein verletzter Mann zu – ein Kontakt aus Marias Netzwerk.', dur: 3.4, hit: 'sting' }] },
        { t: 'dlg', lines: [say('Informant', '„Bitte … nimm mich mit. Ich habe Namen. Aber sie sind hinter mir her.“', { ask: [{ t: 'Einsteigen lassen.', v: 'take', do: gg => { T.stat('schutz', 1); } }, { t: 'Weiterfahren – zu gefährlich.', v: 'no' }] })] },
        gg => T.last === 'take' ? chase({ scene: 'night', title: 'Zwei schwarze Limousinen', vehicle: 'hatch', color: '#26282a', dist: 4000, curve: 0.9, traffic: 0.2, obstacles: 0.3, shakeMode: true, shakeTime: 6, finishLabel: 'Lienz', brief: 'Zwei schwarze Limousinen verfolgen dich bis nach Lienz – hänge sie ab!', pursuers: [{ kind: 'ram', type: 'van', color: '#0e0e10', at: 260 }, { kind: 'shoot', type: 'van', color: '#16161a', at: 460 }] }, { who: gg.cur.id, soft: true, after: r => { if (r.win) { T.money(gg.cur.id, 300); gg.addNote('Namen vom Informanten', 'Der Informant nannte Namen aus Brenners Umfeld: Zahlungen laufen über das Café Stadtplatz und die Kroll-Lagerhalle.'); } } }) : null] },
    { id: 'nachtrennen', title: 'Illegales Nachtrennen in Lienz', ok: g => g.cur.id === 'simon' && g.scene.kind === 'out' && g.outMap === 'lienz' && (g.min >= 22 * 60 || g.min < 3 * 60), w: () => 1.5,
      play: g => [{ t: 'say', lines: [{ who: 'Fahrer', text: '„Na, kleiner Cross-Fahrer? Sprint durch die Altstadt – zwei Minuten, wer zuerst am Brunnen ist?“', dur: 3.6 }, { who: 'Simon', text: '„Abgemacht.“', dur: 1.6 }] },
        chase({ scene: 'city', title: 'Nachtrennen durch die Altstadt', vehicle: 'bike', color: '#3c6e47', dist: 4400, curve: 1.0, traffic: 0.2, obstacles: 0.4, checkpoints: [1500, 3000], timeLimit: 70, cpBonus: 18, finishLabel: 'Brunnen', brief: 'Sprint durch die Altstadt: schnell, aber lass dich nicht erwischen.', pursuers: [] }, { who: 'simon', tune: false, soft: true, after: r => { if (r.win) { T.money('simon', 350); UI.toast('Rennen gewonnen: +350 €.', 'good'); } } })] },
    { id: 'laster', title: 'Brennender Holzlaster', ok: g => g.cur.id === 'franz' && g.scene.kind === 'out' && g.outMap === 'sillian', w: () => 1,
      play: g => [{ t: 'say', lines: [{ who: 'Erzähler', text: 'Ein Holzlaster brennt auf der Passstraße: ein Sabotageakt blockiert die Fahrbahn. Im Führerhaus hängt der Fahrer fest, der Tank zischt bereits.', dur: 4.4, hit: 'sting', sfx: 'whoosh', shake: 8 }] },
        { t: 'hack', o: { mash: { label: 'Fahrer aus dem Führerhaus ziehen!', time: 9, need: 24 }, title: 'Brennender Holzlaster', brief: 'Tür aufreißen, Gurt lösen, Fahrer herausziehen – bevor der Tank explodiert! (Taste/Tippen schnell wiederholen)' }, who: 'franz', soft: true, after: r => { if (r.win) { T.stat('schutz', 1); G.addTrust(2); UI.toast('Der Fahrer ist gerettet – dein Ruf in Sillia steigt.', 'good'); } } }] }
  ];
  let acc = 0, cd = 150, stale = 0;
  story.tick = function (dt) {
    if (G.mode !== 'play') return;
    acc += dt; if (acc < 1) return; const step = acc; acc = 0;
    if (cd > 0) { cd -= step; return; }
    if (!G.flags.k1_1_done || G.cine || (SIL.mini && SIL.mini.active) || UI.dlgActive || UI.modalOpen || Q.mission.busy || G.scene.kind !== 'out' || G.flags.story_done === 'x') return;
    if (Math.random() > step / 55) return;
    const list = EV.filter(e => e.ok(G) && (G.flags.ev_last !== e.id)); if (!list.length) return;
    let tot = 0; for (const e of list) tot += Math.max(0.05, e.w(G)); let r = Math.random() * tot, pick = list[0];
    for (const e of list) { r -= Math.max(0.05, e.w(G)); if (r <= 0) { pick = e; break; } }
    story.runEvent(pick.id);
  };
  story.runEvent = function (id) {
    const e = EV.find(x => x.id === id); if (!e || Q.mission.busy) return false;
    Q.mission.busy = true; G.flags.ev_last = id; G.flags.ev_n = (G.flags.ev_n || 0) + 1; UI.toast('Zufallsereignis: ' + e.title, 'info');
    T.play(e.play(G), () => { Q.mission.busy = false; cd = 240 + Math.random() * 180; });
    return true;
  };

  /* ================= Alltagsdialoge: Familie, Hannes, Rico ================= */
  const trustLine = g => (g.chars.franz.trust || 50) < 35 ? 'angespannt' : 'okay';
  const famTalk = id => g => {
    const f = g.flags;
    const L = {
      maria: f.act3_done ? 'Es ist vorbei … glaube ich. Lass uns einfach atmen.' : f.k2_5_done ? 'Wir müssen Brenner zu Fall bringen. Ohne Fehler. Ich bin bereit.' : f.k2_3_done ? 'Ich habe zum ersten Mal seit Jahren wieder Zahlen unter Kontrolle.' : f.k2_2_done ? 'Ich schlafe nicht mehr, Franz. Jedes Auto, das vorbeifährt, ist ein Auto von denen.' : f.k1_2_done ? 'Zwischen uns steht ein Verband im Mülleimer. Das vergesse ich nicht.' : f.prolog_done ? 'Der Wagen sah gestern anders aus. Und du auch.' : 'Guten Morgen, Franz.',
      simon: f.k1_done ? 'Sag nicht, ich soll still sein. Ich war da oben im Wald. Ich weiß, was ich kann.' : f.k1_3_done ? 'Ich hab nur geholfen, weil du mir nichts erzählst.' : 'Sillia ist so langweilig. Wenn nur etwas passieren würde …',
      nadine: f.k2_5_done ? 'Ich habe das Kameranetz im Kopf. Fragt mich bloß nicht, wie viele Schlösser das waren.' : 'Ich beobachte nur. Aber ich sehe mehr, als ihr denkt.',
      david: f.k3_2_done ? 'Der Stick ist unser Geheimnis, ja? Ich hab ihn ganz fest gehalten.' : f.k1_2_done ? 'Mein Auto hat jetzt eine Garage! Aus Bauklötzen!' : 'Papa, spielst du mit mir?'
    };
    return L[id];
  };
  for (const id of ['maria', 'simon', 'nadine', 'david']) {
    D['fam_' + id] = { start: 'a', nodes: { a: say(SIL.data.chars[id].name, g => famTalk(id)(g), { choices: [{ t: 'Ein freier Nachmittag? (Zusammenhalt)', go: null, do: g => { if (g.flags.prolog_done && (g.flags.s_nm_n || 0) < 3 && g.flags.s_nm_day !== g.day && g.min >= 12 * 60 && g.min < 17 * 60) setTimeout(() => g.startJob('s_nachmittag'), 50); else UI.toast('Gerade passt es nicht (mittags/nachmittags, höchstens einmal pro Tag).', 'info'); }, if: g => g.cur.id !== id }, { t: 'Danke.', go: null }] }) } };
    story.talk[id] = () => 'fam_' + id;
  }
  D.hannes = { start: 'a', nodes: {
    a: say('Hannes', g => g.flags.k1_1_done ? 'Servus, Franz. Kroll vergisst nie – ich auch nicht. Wenn du was brauchst: Teile, Infos, einen Gefallen …' : 'Servus. Setz dich, der Kaffee wird kalt.', { choices: [
      { t: 'Hast du seltene Teile für den Wagen? (Schrott zu Gold)', go: 'j', if: g => g.flags.k1_1_done }, { t: 'Was hört man über Kroll?', go: 'k' }, { t: 'Später, Hannes.', go: null }] }),
    j: say('Hannes', 'In Lienz stehen ein paar bewachte Garagen voller Teile. Schau in dein Handy unter „Aufträge“ – und fahr zu meinem Schrottplatz.', { do: g => g.addNote('Hannes: Schrott zu Gold', 'Fahre zu Hannes’ Schrottplatz (Sillia) und starte den Auftrag über das Handy (Aufträge).'), choices: [{ t: 'Verstanden.', go: null }] }),
    k: say('Hannes', 'Viktor Kroll kontrolliert das halbe Tal – Bau, Transport, Politik. Aber über ihm steht jemand. Wer immer es ist: Er trägt Uniform.', { choices: [{ t: 'Uniform?', go: null }] })
  } };
  story.talk.hannes = () => 'hannes';
  D.rico = { start: 'a', nodes: { a: say('Rico', 'Nicht jetzt, Franz. Viktor ruft an, wenn er dich braucht.', { choices: [{ t: '(gehen)', go: null }] }) } };
  story.talk.rico = () => 'rico';
  D.leitner = { start: 'a', nodes: { a: say('Dr. Leitner', g => g.flags.k2_3_done ? 'Ich habe nichts zu sagen. Nichts, was Sie nicht ohnehin wissen.' : 'Kroll Bau & Logistik, Rechtsabteilung. Haben Sie einen Termin?', { choices: [{ t: 'Nur eine Frage.', go: null }] }) } };
  story.talk.leitner = () => 'leitner';
  story.talk.huber = g => 'huber';

  // Hannes & Maria als Kontakte im Handy
  P.contacts.push({ id: 'hannes', name: 'Hannes (Schrott)', num: '0664 / 555 0142', flag: 'k1_1_done' }, { id: 'rico', name: 'Rico', num: '0664 / 555 0199', flag: 'k1_1_done' });
  P.callHooks.hannes = () => '„Hannes. Wenn’s um Teile geht: Schau auf mein Platz vorbei. Alles andere nicht am Telefon.“';
  P.callHooks.rico = () => '„Wenn Viktor dich braucht, rufen wir an. Nicht umgekehrt.“';
})();
