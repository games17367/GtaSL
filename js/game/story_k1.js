/* Story: Prolog „Kalter Motor, heiße Schulden“ + Kapitel 1 „Der Preis des Neustarts“ (Franz) */
(function () {
  'use strict';
  const SIL = window.SIL, G = SIL.G, UI = SIL.ui, S = SIL.Sim, T = SIL.T, story = SIL.story, D = story.dialogs;
  const say = (who, text, extra) => Object.assign({ who, text }, extra || {});
  const loc = (pl, dx, dy) => { const i = SIL.NPCs.idx[pl]; return i ? [i.b.x + i.b.w / 2 + (dx || 0), i.b.y + i.b.h / 2 + (dy || 60)] : 'player'; };
  const homeB = () => G.scenes.sillian.map.buildings.find(b => b.id === G.home.bid);
  const nowAbs = () => G.day * 1440 + G.min;
  const fight = (o, x) => Object.assign({ t: 'fight', o }, x || {});
  const chase = (o, x) => Object.assign({ t: 'chase', o }, x || {});
  story.helpers = { loc, homeB, fight, chase, nowAbs };

  /* ====================== PROLOG ====================== */
  G.storyIntro = function (done) {
    G.flags.prolog = true;
    G.scene = G.scenes.sillian; G.outMap = 'sillian'; G.cam.bounds = null;
    { const pp = G.curP(), sp = loc('saegewerk', 40, 60); if (Array.isArray(sp)) { pp.x = sp[0]; pp.y = sp[1]; pp.hidden = false; pp.dir = 'd'; pp.loc = { s: 'out', map: 'sillian' }; G.cam.snap && G.cam.snap(sp[0], sp[1]); } }
    T.play([
      () => ({ t: 'say', opt: { zoom: 1.0 }, lines: [
        { black: true, at: loc('saegewerk', 0, 40), to: loc('saegewerk', 120, 40), zoom: [0.9, 1.1], dur: 6, fade: 'in', fadeMs: 2600, min: 2 * 60 + 14, weather: 'rain', music: 'tense', sfx: 'wind', card: 'SILLIA', cardSub: 'Schatten im Tal · Prolog: Kalter Motor, heiße Schulden', cardDur: 4.8, textDelay: 5, who: 'Erzähler', text: 'Es ist 02:14 Uhr. Eiskalter Regen prasselt auf das alte Sägewerk am Ortsrand von Sillia.' },
        { at: loc('saegewerk', 50, 60), zoom: 1.3, dur: 3.4, who: 'Franz', text: '„Zwanzigtausend. Letzte Rate. Danach gehört der Name wieder mir.“' },
        { at: loc('saegewerk', 20, 70), to: loc('saegewerk', 120, 80), zoom: 1.05, dur: 8.2, hit: 'sting', shake: 8, sfx: 'whoosh', vehicles: [{ id: 'suv1', type: 'hatch', color: '#15171a', from: [4020, 4737], to: [3615, 4755], dur: 3.6 }, { id: 'suv2', type: 'hatch', color: '#1b1d21', from: [4120, 4735], to: [3705, 4752], dur: 3.9, delay: 0.5 }], cast: [
          { id: 'm1', who: 'Anführer', speaker: true, gun: true, from: 'suv1', side: 1, to: ['player', 110, -10], face: 'player', delay: 4.3, dur: 2.6 },
          { id: 'm2', who: 'Schläger', gun: true, from: 'suv1', side: -1, to: ['player', 80, -60], face: 'player', delay: 4.6, dur: 2.6 },
          { id: 'm3', who: 'Angreifer', gun: true, from: 'suv2', side: 1, to: ['player', 85, 55], face: 'player', delay: 4.8, dur: 2.6 },
          { id: 'm4', name: 'Handlanger', gun: true, from: 'suv2', side: -1, to: ['player', 50, 95], face: 'player', delay: 5.1, dur: 2.6 }], who: 'Erzähler', text: 'Zwei schwarze Geländewagen mit Lienzer Kennzeichen rollen vor das Tor und versperren die Ausfahrt. Vier bewaffnete Männer steigen aus.' },
        { at: loc('saegewerk', 85, 60), zoom: 1.25, dur: 4.2, who: 'Anführer', text: '„Schöne Nacht für eine Abrechnung, Franz! Viktor lässt ausrichten: Die Zinsen sind gestiegen. Du schuldest uns das Doppelte – und deinen Wagen gleich mit.“' },
        { at: loc('saegewerk', 75, 60), zoom: 1.4, dur: 3, who: 'Franz', text: '„Ich hab’s geahnt. Dreckspack.“' }
      ] }),
      fight({
        scene: 'sawmill', mode: 'shoot', goal: 'reach', rain: true, night: true, world: true, title: 'Hinterhalt am Sägewerk',
        brief: 'Überlebe den Hinterhalt: Geh hinter den Holzstapeln in Deckung, weiche mit der Ausweichrolle aus und erreiche den blauen Fluchtwagen im Süden. Du musst nicht alle ausschalten.',
        start: { x: 180, y: 40 }, exit: { x: 830, y: 292, r: 40, label: 'Fluchtwagen' },
        vehicles: [{ type: 'hatch', color: '#15171a', x: 3615, y: 4755, a: Math.PI }, { type: 'hatch', color: '#1b1d21', x: 3705, y: 4752, a: Math.PI }, { type: 'hatch', color: '#2d5aa0', x: 4130, y: 4962, a: 0.2 }],
        enemies: [{ x: 290, y: 30 }, { x: 260, y: -20 }, { x: 265, y: 95 }, { x: 230, y: 135, t: 'brute' }],
        waves: [{ at: 7, n: 1, t: 'thug', side: 'right', msg: 'Schläger: „Er ist allein! Kreist ihn ein!“' }],
        covers: [[300, 152, 90, 40], [440, 232, 90, 40], [550, 112, 40, 70], [640, 242, 60, 40], [720, 162, 60, 40], [400, 332, 60, 40]], hp: 100
      }, { soft: true, after: r => { T.stat('gewalt', (r.kills || 0) >= 3 ? 1 : 0); } }),
      { t: 'say', lines: [{ who: 'Franz', text: '„Verdammt … mein Rücken macht das nicht mehr lange mit.“', dur: 2.5, sfx: 'door' }] },
      { t: 'fn', fn: (g, next) => {
        const m = g.scenes.sillian.map, gx = 9000, gy = m.b100y ? m.b100y(gx) : 3400;
        SIL.gang.begin({
          car: { type: 'hatch', color: '#2d5aa0', x: 4130, y: 4962, a: 0.2 }, goal: { x: gx, y: gy, r: 170, label: 'Ortsausfahrt Richtung Lienz' },
          pursuers: [{ kind: 'ram', type: 'hatch', color: '#15171a', x: 3640, y: 4758, a: 0.05 }, { kind: 'shoot', type: 'hatch', color: '#1b1d21', x: 3700, y: 4752, a: 0.05, delay: 1.2 }],
          policeAt: 16, policeHeat: 85, start: 'Raus aus Sillia! Fahr zur B100 und Richtung Lienz – zwei schwarze Wagen sind hinter dir, bald auch die Polizei. Rammen erlaubt.',
          done: () => { try { G.parkNearHome(g.vehicles.flucht); } catch (e) { /* */ } next(); }
        });
      } },
      /* Heimkehr */
      { t: 'fn', fn: (g, next) => { T.scene([{ black: true, text: '', dur: 1.2, fn: gg => { gg.enterInterior('home', 'home', 'sillian', homeB(), { spawnChar: 'B' }); gg.min = 4 * 60 + 40; gg.weather.type = 'fog'; gg.cur.needs.stress += 22; } },
        { at: 'player', zoom: 1.5, dur: 4, fade: 'in', fadeMs: 2000, music: 'night', who: 'Erzähler', text: '04:40 Uhr. Der Regen hat nachgelassen. In der Küche brennt noch Licht. David schläft unter einer Decke auf dem Wohnzimmersofa.' },
        { who: 'Maria', text: '„Du blutest am Ärmel, Franz.“', dur: 2.6, zoom: 1.5, cast: [{ id: 'maria', who: 'Maria', speaker: true, from: ['player', -120, -30], to: ['player', -40, 6], face: 'player', delay: 0.1, dur: 1.9 }] },
        { who: 'Franz', text: '„Bin am Anhänger hängengeblieben. Nichts Schlimmes.“', dur: 2.8, zoom: 1.5 },
        { who: 'Maria', text: '„Seit wann hinterlässt ein Anhänger Einschusslöcher im Kotflügel? Ich habe den Wagen gehört, als du in die Garage gefahren bist.“', dur: 3.4, zoom: 1.5 },
        { who: 'Nadine', text: '„Und die Polizei ist vor zehn Minuten mit Blaulicht unten durch den Ort gerast. War bestimmt auch der Anhänger, oder?“', dur: 3.6, zoom: 1.5 },
        { who: 'Simon', text: '„Dad? Was ist los? Brauchst du Hilfe?“', dur: 2.6, zoom: 1.5 },
        { who: 'Franz', text: '„Es ist gar nichts los. Alle gehen jetzt wieder schlafen. David hat in zwei Stunden Schule. Und das … war nur ein Wildunfall am Pass.“', dur: 3.8, zoom: 1.5, fn: () => T.stat('luegen', 1) },
        { who: 'Maria', text: '„Wenn du uns wieder in so etwas reinziehst wie damals, Franz … dann packe ich die Kinder ein. Das schwöre ich dir.“', dur: 4, zoom: 1.6, hit: 'sting', fn: gg => { gg.addTrust(-4); } },
        { black: true, card: 'SILLIA', cardSub: 'Die Welt ist offen · Sillia und Umgebung', dur: 3.2, text: '', fn: gg => { gg.flags.prolog_done = true; gg.min = 5 * 60 + 50; gg.cur.needs.energy = Math.max(30, gg.cur.needs.energy - 25); } }
      ], null, next); } }
    ], ok => { if (!G.flags.prolog_done) G.flags.prolog_done = true; if (done) done(); });
  };

  /* ====================== WERKSTATT: Tuning ====================== */
  const TUNE = [
    { k: 'bumper', name: 'Verstärkte Stoßstange', sub: 'Mehr Schaden beim Rammen.', price: 350, max: 1 },
    { k: 'tires', name: 'Bessere Reifen', sub: 'Mehr Grip in Kurven und auf nasser Straße (Stufe %L/2).', price: 280, max: 2 },
    { k: 'armor', name: 'Panzerung', sub: 'Karosserie hält mehr aus (Stufe %L/2).', price: 900, max: 2 },
    { k: 'engine', name: 'Motor-Tuning', sub: 'Mehr Leistung (Stufe %L/2) – wirkt in Verfolgungsjagden.', price: 700, max: 2 }
  ];
  G.tuneMenu = function () {
    const c = G.cur, f = G.flags; f.tune = f.tune || {};
    const e = TUNE.map(t => {
      const lv = f.tune[t.k] || 0, full = lv >= t.max, free = f.hannes_parts && !f['free_' + t.k] && (t.k === 'bumper' || t.k === 'tires') && lv === 0;
      const price = Math.round(t.price * (1 + lv * 0.6)); const label = t.sub.replace('%L', lv);
      return { name: t.name + (t.max > 1 ? ' (' + lv + '/' + t.max + ')' : (lv ? ' ✔' : '')), sub: label + (full ? '' : free ? ' · Teile von Hannes: kostenlos' : ' · ' + S.fmt(price)), btn: full ? 'Eingebaut' : 'Einbauen',
        go: () => { if (full) return false; if (!free && !S.pay(c, price)) { UI.toast('Nicht genug Geld.', 'bad'); return false; } if (free) f['free_' + t.k] = true; f.tune[t.k] = lv + 1; G.skip(45); SIL.audio.sfx('pickup'); UI.toast(t.name + ' eingebaut.', 'good'); UI.closeModal(); setTimeout(G.tuneMenu, 0); return false; } };
    });
    UI.menu('Werkstatt: Fahrzeug aufrüsten', e, G);
  };
  /* Reparatur: Fahrzeuge in der Nähe der Werkstatt (eigene, Familien- und gestohlene Autos) */
  G.repairMenu = function () {
    const c = G.cur, P = G.playerPos(), chef = c.id === 'franz';
    const list = Object.values(G.vehicles).filter(v => v.map === G.outMap && Math.hypot(v.x - P.x, v.y - P.y) < 700 && (v.owner === c.id || v.stolen || (G.chars[v.owner] && G.chars[v.owner].unlocked)));
    if (!list.length) { UI.toast('Kein Fahrzeug in der Nähe – parke es vor der Werkstatt.', 'bad'); return; }
    const e = list.map(v => {
      const dmg = Math.round(v.dmg || 0), price = dmg < 1 ? 0 : Math.round((20 + dmg * 6.5) * (chef ? 0.7 : 1));
      return { name: (v.name || 'Fahrzeug') + ' · ' + v.plate, sub: 'Zustand ' + (100 - dmg) + ' %' + (dmg < 1 ? ' – nichts zu tun' : ' · Reparatur ' + S.fmt(price) + (chef ? ' (Chef-Rabatt)' : '')), btn: dmg < 1 ? 'Top Zustand' : 'Reparieren',
        go: () => { if (dmg < 1) return false; if (!S.pay(c, price)) { UI.toast('Nicht genug Geld.', 'bad'); return false; } v.dmg = 0; if (v.fuel < 3) v.fuel = 3; G.skip(30 + Math.round(dmg * 1.2)); SIL.audio.sfx('pickup'); UI.toast((v.name || 'Fahrzeug') + ' ist repariert.', 'good'); UI.closeModal(); setTimeout(G.repairMenu, 0); return false; } };
    });
    UI.menu('Werkstatt: Fahrzeug reparieren', e, G);
  };
  D.job_werkstatt = { start: 'a', nodes: {
    a: say('Toni', G => G.cur.id === 'franz' ? 'Servus, Chef! Der Kombi hat ein paar Löcher im Kotflügel … ich frag nicht, ich spachtel nur.' : 'Servus! Der Chef ist gerade nicht da – aber ich kann dir etwas zeigen.', { choices: [{ t: 'Fahrzeug reparieren', go: null, do: g => setTimeout(() => g.repairMenu(), 0) }, { t: 'Fahrzeug aufrüsten (Tuning)', go: null, do: g => setTimeout(() => g.tuneMenu(), 0) }, { t: 'Reifen & Öl (Einkauf)', go: null, do: g => g.openShopFor('werkstatt') }, { t: 'Später, Toni.', go: null }] })
  } };

  /* ====================== KAPITEL 1 ====================== */
  const FRANZ_FIRST = G2 => G2.cur.id === 'franz';
  /* Hauptmission 1: Schrauben und Schweigen */
  T.mission({
    id: 'k1_1', title: 'Schrauben und Schweigen', who: 'franz', auto: true, cond: G2 => G2.flags.prolog_done,
    onStart: G2 => { G2.addSms('Hannes', 'Servus Franz. Komm in die Werkstatt, ich hab einen Auftrag für dich. Kaffee bring ich mit.'); },
    steps: [
      { text: 'Geh in deine Werkstatt (Egger Kfz): Hannes wartet dort mit einem Auftrag.', at: { interior: 'werkstatt' }, flag: 'k1_1_a', play: [
        { t: 'say', lines: [
          { who: 'Erzähler', text: 'Franz schraubt unter der Hebebühne und verspachtelt die Einschusslöcher im Kotflügel. Hannes (52), Schrotthändler und ehemaliger Grenzschmuggler, tritt mit zwei Bechern Kaffee ein.', dur: 4 },
          { who: 'Hannes', text: '„Hab gehört, Viktor Krolls Leute aus Lienz haben heute Nacht im Sägewerk nach dir gefragt. Schlechte Idee, denen das Geld nicht komplett zu geben.“', dur: 4 },
          { who: 'Franz', text: '„Ich hatte die volle Summe, Hannes. Kroll hat die Regeln geändert.“', dur: 3 },
          { who: 'Hannes', text: '„Kroll ändert immer die Regeln. Wenn du deine Familie hier behalten willst, musst du nach seinen spielen – zumindest bis du genug zusammenhast. Ich hab einen Auftrag für dich: Ein Transporter mit unverzollten Elektronikteilen muss heute Abend vom alten Zollhaus zum Forstdepot. Gute Bezahlung, bar auf die Hand.“', dur: 5.5 },
          { who: 'Franz', text: '„Keine Waffen, keine Toten?“', dur: 2.4 },
          { who: 'Hannes', text: '„Nur fahren, Franz. Das, was du am besten kannst. Die Teile für deinen Wagen – Stoßstange, Reifen – leg ich dir aus meinem Lager hin. Bau sie ein, bevor du losfährst.“', dur: 4.5 }
        ] },
        { t: 'set', flag: 'hannes_parts' }
      ] },
      { text: 'Rüste deinen Wagen in der Werkstatt auf (Toni → „Fahrzeug aufrüsten“): verstärkte Stoßstange und bessere Reifen.', at: { interior: 'werkstatt' }, done: G2 => !!(G2.flags.tune && G2.flags.tune.bumper && G2.flags.tune.tires), target: () => ({ place: 'werkstatt' }) },
      { text: 'Fahre ab 17:00 Uhr zum alten Zollhaus, übernimm den weißen Lieferwagen und bring die Ware zum Forstdepot.', at: { place: 'zollhaus', r: 230 }, when: G2 => G2.min >= 17 * 60 || G2.min < 2 * 60, flag: 'k1_1_c', play: [
        { t: 'say', lines: [{ who: 'Erzähler', text: 'Altes Zollhaus. Hinter dem Tor steht ein weißer Lieferwagen mit abgeklebten Kennzeichen.', dur: 3.2 }, { who: 'Franz', text: '„Nur fahren. Nur fahren …“', dur: 2.2 }] },
        chase({
          scene: 'city', title: 'Schmuggelfahrt durch das Industriegebiet', vehicle: 'van', color: '#f1f1ee', dist: 4600, curve: 0.7, traffic: 0.35, obstacles: 0.5, cargoLimit: 50, finishLabel: 'Forstdepot',
          brief: 'Bring die Ware zum Forstdepot, ohne dass die Ladung mehr als 50 % Schaden nimmt. Zwei rivalisierende Schmuggler wollen dich abdrängen: ramme sie von der Straße oder weiche ihren Sperren aus.',
          pursuers: [], spawns: [{ t: 7, kind: 'ram', type: 'van', color: '#7a3a1a', at: 420, msg: 'Schmuggler: „Das ist unser Revier, Alter! Halt an!“' }, { t: 16, kind: 'block', type: 'van', color: '#35507a', at: 500 }]
        }),
        { t: 'say', lines: [{ who: 'Erzähler', text: 'Forstdepot. Ein Mann, den Franz nie gesehen hat, zählt ihm 2.500 Euro in bar in die Hand. Niemand fragt, niemand antwortet.', dur: 4, fn: () => { T.money('franz', 2500); G.flags.k1_paid = true; } }] },
        { t: 'skip', min: 45 }
      ] }
    ],
    onDone: G2 => { G2.flags.k1_1_done = true; G2.flags.k1_1_day = G2.day; G2.ui.toast('Neu: feste Auftraggeber (Hannes’ Schrottplatz, Gasthaus „Zum Alten Pass“) und Zufallsereignisse in Sillia.', 'good'); G2.addSms('Rico', 'Gute Fahrt gestern. Viktor will dich sprechen. Gasthaus „Zum Alten Pass“, Hinterzimmer.'); }
  });

  /* Hauptmission 2: Zahltag im Hinterhof */
  T.mission({
    id: 'k1_2', title: 'Zahltag im Hinterhof', who: 'franz', after: 'k1_1',
    steps: [
      { text: 'Triff Rico im Hinterzimmer des Gasthauses „Zum Alten Pass“.', at: { interior: 'gasthof' }, flag: 'k1_2_a', play: [
        { t: 'dlg', lines: [
          say('Erzähler', 'Im Hinterzimmer des Gasthauses sitzt Rico, Krolls rechte Hand aus Lienz, an einem Holztisch.'),
          say('Rico', '„Viktor ist enttäuscht, Franz. Zwanzigtausend fehlen noch. Aber weil du ein guter Fahrer bist, gibt er dir eine Chance: Einer unserer Buchhalter – ein gewisser Gruber – hat sich mit wichtigen Unterlagen in ein altes Lagerhaus am Güterbahnhof abgesetzt.“'),
          say('Rico', '„Du holst ihn raus. Lebend, mit den Unterlagen. Bis morgen früh.“', { ask: [{ t: 'Und wenn ich ablehne?', v: 'a', say: [say('Rico', '„Dann besucht Viktor persönlich deine Familie. Er trinkt gern Kaffee, hat man mir gesagt. Ein sehr höflicher Mann.“')] }, { t: 'Lass meine Familie aus dem Spiel.', v: 'b', say: [say('Rico', '„Das liegt ganz bei dir, Franz.“')] }, { t: 'Wie viel Zeit habe ich?', v: 'c' }] }),
          say('Franz', '„Ich mach’s. Aber danach bin ich quitt – das hat Viktor selbst gesagt.“'),
          say('Rico', '„Viktor sagt viel.“ (Er lässt den Autoschlüssel kreisen und geht.)')
        ] }
      ] },
      { text: 'Hol Gruber aus dem alten Lagerhaus am Güterbahnhof.', at: { place: 'lagerhaus', r: 230 }, flag: 'k1_2_b', play: [
        { t: 'dlg', lines: [say('Franz', 'Zwei Wachen vor dem Tor, mindestens drei drinnen. Wie gehe ich vor?', { ask: [{ t: 'Lautlos: Brecheisen, Schalldämpfer, keine Toten.', v: 'stealth', do: g => { g.flags.k12_stealth = true; } }, { t: 'Offenes Feuergefecht: schnell rein, schnell raus.', v: 'loud', do: g => { g.flags.k12_stealth = false; } }] })] },
        g => g.flags.k12_stealth ? fight({
          scene: 'warehouse', mode: 'stealth', goal: 'item', title: 'Lagerhaus am Güterbahnhof', brief: 'Schleich dich an den Wachen vorbei (Shift = leise), schalte Einzelne lautlos aus (nah ran, E) und hol Gruber aus dem Büro hinten. Dann zum Ausgang.',
          start: { x: 60, y: 480 }, item: { x: 820, y: 130 }, itemLabel: 'Gruber', exit: { x: 900, y: 490, r: 32, label: 'Hinterausgang' },
          enemies: [{ x: 300, y: 330, t: 'guard', a: 0, patrol: [[300, 330], [520, 330]] }, { x: 640, y: 200, t: 'guard', a: 3, patrol: [[640, 200], [640, 380]] }, { x: 760, y: 440, t: 'guard', a: 2, patrol: [[760, 440], [560, 440]] }], hides: [[160, 400, 80, 60], [440, 120, 70, 60]], night: true
        }, { who: 'franz', after: r => { T.stat('gewalt', 0); T.stat('kills', r.kills || 0); } }) : fight({
          scene: 'warehouse', mode: 'shoot', goal: 'item', title: 'Lagerhaus am Güterbahnhof', brief: 'Räum die Wachen aus dem Weg, hol Gruber aus dem Büro hinten und zieh dich zum Hinterausgang zurück. Deckung hinter den Kisten!',
          start: { x: 60, y: 480 }, item: { x: 820, y: 130 }, itemLabel: 'Gruber', exit: { x: 900, y: 490, r: 32, label: 'Hinterausgang' },
          enemies: [{ x: 360, y: 300 }, { x: 460, y: 180 }, { x: 640, y: 380 }, { x: 700, y: 220, t: 'brute' }, { x: 820, y: 330 }], covers: [[200, 200, 70, 40], [200, 380, 70, 40], [520, 270, 50, 60], [640, 120, 60, 40]], night: true
        }, { who: 'franz', after: r => { T.stat('gewalt', 1); T.stat('kills', r.kills || 0); } }),
        { t: 'dlg', lines: [
          say('Gruber', '„Sie … Sie schickt Kroll? Bitte, ich hab ihm nichts getan. Ich habe nur gesehen, wie viel Geld durch die Baufirmen läuft. Das hier – alles Beweise. Bringen Sie mich nicht zu ihm!“'),
          say('Franz', 'Der Mann zittert am ganzen Körper. Rico erwartet ihn – und die Unterlagen.', { ask: [{ t: 'Ich bringe dich zu Rico. Es tut mir leid.', v: 'rico', do: g => { g.flags.gruber_fate = 'rico'; T.stat('gier', 1); T.stat('kroll', 1); } }, { t: 'Nimm die Unterlagen nicht – verschwinde mit dem Zug nach Innsbruck. Ich sag, du warst nicht da.', v: 'free', do: g => { g.flags.gruber_fate = 'free'; T.stat('ehrlich', 1); } }, { t: 'Gib mir eine Kopie. Dann bring ich dich weg.', v: 'copy', do: g => { g.flags.gruber_fate = 'copy'; g.flags.k12_copy = true; T.stat('kroll', 1); } }] })
        ] },
        chase({
          scene: 'night', title: 'Flucht über die Holzbrücke', vehicle: 'hatch', color: '#26282a', dist: 4800, curve: 0.9, traffic: 0.15, obstacles: 0.45, checkpoints: [1900, 3300], finishLabel: 'Gleisanlagen',
          brief: 'Krolls Wachen haben dich gesehen! Über die Holzbrücke und die alten Gleisanlagen – hänge sie ab oder rammen sie von der Straße.',
          pursuers: [{ kind: 'ram', type: 'van', color: '#0e0e10', at: 260 }, { kind: 'shoot', type: 'van', color: '#16161a', at: 380 }], assist: 0.15
        }, { who: 'franz' }),
        { t: 'skip', min: 50 }
      ] },
      { text: 'Kaufe David auf dem Heimweg ein kleines Modellauto (Tankstelle, SPAR oder MPREIS).', done: G2 => S.has(G2.chars.franz, 'modellauto') || !!G2.flags.k12_toy, target: () => ({ place: 'omv' }) },
      { text: 'Fahre nach Hause nach Sillia.', at: { home: true }, flag: 'k1_2_d', play: [
        { t: 'say', lines: [
          { who: 'Erzähler', text: 'Franz stellt den Wagen ab. Im Wohnzimmer baut David einen Turm aus Bauklötzen.', dur: 3 },
          { who: 'Franz', text: '„Schau mal, was ich mitgebracht hab.“', dur: 2.2 },
          { who: 'David', text: '„Ein Auto! Das ist ja wie unseres, nur kleiner! Danke, Papa!“', dur: 3, fn: g => { S.take && S.take(g.chars.franz, 'modellauto'); g.flags.k12_toy = true; } },
          { who: 'Erzähler', text: 'Aus der Küche kommt kein Laut. Maria steht vor dem Mülleimer. Zwischen den Teebeuteln liegt ein blutiger Verband.', dur: 4, hit: 'sting' },
          { who: 'Maria', text: '„Erklär mir das, Franz.“', dur: 2.4 }
        ] },
        { t: 'dlg', lines: [say('Franz', 'Maria sieht dich nicht an. Das Schweigen im Raum ist eisig.', { ask: [{ t: 'Ja. Ich stecke wieder drin. Ich erzähl dir alles – aber nicht vor den Kindern.', v: 'truth', do: g => { T.stat('ehrlich', 2); g.addTrust(6); g.flags.maria_knows_k1 = true; } }, { t: 'Das ist nichts. Ich hab mich bei der Arbeit geschnitten.', v: 'lie', do: g => { T.stat('luegen', 1); g.addTrust(-8); } }, { t: '(schweigen)', v: 'mute', do: g => { g.addTrust(-4); } }] }), say('Maria', G => T.last === 'truth' ? '„Gut. Aber ich will jede Zahl wissen. Jede.“' : '„Du lügst schlecht, Franz. Das haben wir hinter uns, dachte ich.“')] },
        { t: 'skip', min: 30 }
      ] }
    ],
    onDone: G2 => { G2.flags.k1_2_done = true; G2.flags.k1_2_day = G2.day; G2.cur.needs.stress += 10; }
  });

  /* Hauptmission 3: Kein Platz für Helden (zufällig beim Fahren durch Sillia) */
  let elig = 0;
  T.mission({
    id: 'k1_3', title: 'Kein Platz für Helden', who: 'franz', auto: true, anyChar: false,
    cond: G2 => {
      if (!G2.flags.k1_2_done || G2.cur.id !== 'franz' || G2.scene.kind !== 'out' || G2.outMap !== 'sillian' || G2.min < 9 * 60 || G2.min > 20 * 60 || G2.day <= (G2.flags.k1_2_day || 0)) return false;
      elig += 0.25; return elig > (SIL.story.fast ? 1 : G2.drivingVeh ? 25 : 90);
    },
    steps: [
      { text: 'Dein Handy klingelt …', flag: 'k1_3_a', play: [
        { t: 'say', lines: [
          { who: 'Erzähler', text: 'Franz’ Handy klingelt. Auf dem Display: Nadine.', dur: 2.6, sfx: 'ring', hit: 'sting' },
          { who: 'Nadine', text: '„Dad! Simon ist am Bahnhof. Da sind Typen aus Lienz, sie schubsen ihn herum. Sie sagen, sie haben eine Warnung für dich!“', dur: 4 },
          { who: 'Franz', text: '„Ich bin schon unterwegs. Bleib, wo du bist.“', dur: 2.4 }
        ] },
        { t: 'fn', fn: (g, n) => { g.flags.k13_start = nowAbs(); n(); } }
      ] },
      { text: 'Fahre so schnell wie möglich zum Bahnhof!', at: { place: 'bahnhof', r: 240 }, flag: 'k1_3_b', play: [
        g => ({ t: 'say', lines: [{ who: 'Erzähler', text: nowAbs() - g.flags.k13_start > 40 ? 'Du kommst spät. Simon blutet aus der Nase, sein Ärmel ist zerrissen.' : 'Du kommst gerade rechtzeitig. Drei Männer stehen um Simon herum.', dur: 3.4 }, { who: 'Schläger', text: '„Eine Warnung an den Vater: Kroll vergisst keine Schulden. Und keine Söhne.“', dur: 3.4 }] }),
        fight({ scene: 'platform', mode: 'melee', goal: 'clear', title: 'Schlägerei am Bahnsteig', brief: 'Drei Schläger aus Lienz. Nahkampf: Klick/F schlagen, Leertaste ausweichen. Simon steht hinter dir – lass keinen durch.', start: { x: 120, y: 270 }, enemies: [{ x: 560, y: 220 }, { x: 620, y: 330 }, { x: 700, y: 270, t: 'brute' }], hp: 100 }, { who: 'franz', after: r => { T.stat('gewalt', 0); } }),
        { t: 'say', lines: [{ who: 'Erzähler', text: 'Der Rest flieht zu einem Wagen und rast über die Talstraße davon.', dur: 3.4, sfx: 'whoosh', vehicles: [{ id: 'fl', type: 'hatch', color: '#26282a', road: { approach: 60, stop: 0, dir: 1, leave: true }, dur: 3.2 }] }] },
        chase({ scene: 'day', title: 'Verfolgung auf der Talstraße', vehicle: 'hatch', color: '#26282a', dist: 4400, curve: 0.8, traffic: 0.3, obstacles: 0.3, ramMode: true, fleeSpeed: 0.72, finishLabel: 'Talstraße',
          brief: 'Hol den flüchtenden Wagen ein und ramme ihn von der Straße, bevor er die Talstraße erreicht!',
          pursuers: [{ kind: 'flee', type: 'van', color: '#0e0e10', at: -380, hp: 70 }] }, { who: 'franz', soft: true }),
        { t: 'dlg', lines: [
          say('Erzähler', 'Auf der Heimfahrt sitzt Simon schweigend auf dem Beifahrersitz. Dann bricht es aus ihm heraus.'),
          say('Simon', '„Du behandelst mich wie ein Kind! Die ganze Familie steckt in Gefahr, und ich erfahre es von Nadine?! Ich bin sechzehn, Dad, nicht sechs!“'),
          say('Franz', 'Er hat nicht ganz unrecht.', { ask: [{ t: 'Du bleibst ab jetzt aus allem raus. Das ist nicht dein Kampf.', v: 'protect', do: g => { T.stat('schutz', 1); g.flags.simon_angry = true; } }, { t: 'Du hast recht. Ich hätte es dir sagen müssen. Von jetzt an keine Geheimnisse.', v: 'honest', do: g => { T.stat('ehrlich', 2); g.flags.simon_knows = true; g.addTrust(4); } }] }),
          say('Simon', G => T.last === 'honest' ? '„Dann lass mich helfen, Dad. Ich kann fahren. Besser als du denkst.“' : '„Ja, klar. Wie immer. Du entscheidest, und wir halten still.“')
        ] },
        { t: 'skip', min: 40 }
      ] }
    ],
    onDone: G2 => { G2.flags.k1_3_done = true; G2.addSms('Rico', 'Viktor weiß von dem Vorfall am Bahnhof. Er nennt es ein Missverständnis. Er hat einen letzten Auftrag. Tankstelle, 22:00.'); }
  });

  /* Hauptmission 4: Nachtschicht auf der Talstraße (Finale Kapitel 1) */
  T.mission({
    id: 'k1_4', title: 'Nachtschicht auf der Talstraße', who: 'franz', after: 'k1_3',
    steps: [
      { text: 'Triff Rico ab 22:00 Uhr an der Tankstelle am Ortsausgang.', at: { place: 'omv', r: 260 }, when: G2 => G2.min >= 22 * 60 || G2.min < 3 * 60, flag: 'k1_4_a', play: [
        { t: 'dlg', lines: [
          say('Rico', '„Ein gesicherter Transporter bringt beschlagnahmte Ware von Sillia nach Lienz. Viktor will sie zurück. Ihr nehmt den Konvoi kurz vor dem großen Taltunnel.“'),
          say('Franz', '„Beschlagnahmte Ware, Polizeibegleitung … das stinkt nach einer Falle.“'),
          say('Rico', '„Das ist dein Problem. Du hast keine Wahl, Franz. Und falls du an deine Familie denkst: Genau das tun wir auch.“', { ask: [{ t: 'Ich mach’s. Aber das ist das letzte Mal.', v: 'ok', do: g => { T.stat('kroll', 1); } }, { t: 'Ich mach’s. Aber ich tu’s für meine Familie, nicht für Kroll.', v: 'fam', do: g => { T.stat('schutz', 1); } }] })
        ] },
        { t: 'set', flag: 'k14_run' }
      ] },
      { text: 'Rammen den Konvoi vor dem Taltunnel und halte durch – am Ende wartet der Waldhang.', at: { place: 'omv', r: 260 }, flag: 'k1_4_b', play: [
        chase({ scene: 'night', title: 'Der Konvoi', vehicle: 'van', color: '#202327', dist: 4600, curve: 0.8, traffic: 0.2, obstacles: 0.3, ramMode: true, fleeSpeed: 0.68, finishLabel: 'Taltunnel',
          brief: 'Hol den Konvoi vor dem Taltunnel ein und ramme den Transporter von der Straße. Die Begleitfahrzeuge schießen!',
          pursuers: [{ kind: 'flee', type: 'truck', color: '#d8d8d4', at: -520, hp: 120 }, { kind: 'flee', type: 'van', color: '#e8e8e8', at: -380, hp: 70 }] }, { who: 'franz' }),
        { t: 'say', lines: [
          { who: 'Erzähler', text: 'Franz hat den Transporter erwischt – aber aus Lienz rücken Streifenwagen an. Zwei Sperren, links ein Abhang, rechts die Felswand. Er ist eingekesselt.', dur: 4.8, hit: 'sting', shake: 10, vehicles: [{ id: 'p1', type: 'police', color: '#e8eaee', road: { approach: 560, stop: -40, dir: 1 }, dur: 3.2 }, { id: 'p2', type: 'police', color: '#dfe2e6', road: { approach: 620, stop: -110, dir: 1, lane: -1 }, dur: 3.6, delay: 0.5 }] },
          { who: 'Erzähler', text: 'Da rast ein Motorrad den Waldhang herab. Rauchkörper explodieren zwischen den Streifenwagen.', dur: 3.4, sfx: 'whoosh' },
          { who: 'Simon', text: '„Hey, Dad! Fahr hinter mir her – ich hab da oben eine Abkürzung!“', dur: 3.2 }
        ] },
        { t: 'card', title: 'WECHSEL: SIMON', sub: 'Cross-Motorrad · lock die Streifenwagen weg', opt: { dur: 2.4 } },
        chase({ scene: 'forest', title: 'Simon: Rauch im Wald', vehicle: 'bike', color: '#3c6e47', dist: 3200, curve: 1.0, traffic: 0, obstacles: 0.5, shakeMode: true, shakeTime: 6, finishLabel: 'Forstweg',
          brief: 'Lock die Streifenwagen mit dem Cross-Motorrad vom Hang weg: wendig durch die Bäume, bleib vor ihnen!',
          pursuers: [{ kind: 'police', type: 'police', at: 300 }, { kind: 'police', type: 'police', at: 520 }], assist: 0.2 }, { who: 'simon', tune: false, soft: true }),
        { t: 'card', title: 'WECHSEL: FRANZ', sub: 'Jetzt raus aus der Falle', opt: { dur: 2.2 } },
        chase({ scene: 'forest', title: 'Franz: Forstwege', vehicle: 'van', color: '#202327', dist: 3800, curve: 1.0, traffic: 0, obstacles: 0.5, shakeMode: true, shakeTime: 6, finishLabel: 'Sillia',
          brief: 'Die Straße ist frei – jetzt über die Forstwege zurück nach Sillia. Die letzten Verfolger abhängen!',
          pursuers: [{ kind: 'ram', type: 'van', color: '#0e0e10', at: 300 }, { kind: 'police', type: 'police', at: 560 }] }, { who: 'franz' }),
        { t: 'say', lines: [
          { who: 'Erzähler', clearVehicles: true, vehicles: [{ id: 'hf', type: 'hatch', color: '#26282a', road: { approach: 520, stop: 0, dir: 1 }, dur: 4 }], text: 'Im Morgengrauen rollen zwei Fahrzeuge auf den Hof der Werkstatt. Das Motorrad ist verdreckt, Simon grinst, aber seine Hände zittern.', dur: 4.2, music: 'sad' },
          { who: 'Simon', text: '„Das war … ziemlich heftig. Aber ich hab’s geschafft.“', dur: 3 },
          { who: 'Franz', text: '„Du bist ein Idiot. Und du hast mir das Leben gerettet.“', dur: 3.4 }
        ] },
        { t: 'unlock', id: 'simon' },
        { t: 'skip', min: 60 }
      ] }
    ],
    onDone: G2 => { G2.flags.k1_done = true; G2.flags.act1_done = true; G2.flags.lienz_open = true; G2.ui.info('Kapitel 1 beendet', 'Simon (16) ist jetzt als zweite Spielfigur freigeschaltet (Tab).\nDie Talstraße nach Lienz ist vollständig offen.\n\nKapitel 2 – „Risse im Fundament“ beginnt mit Simons erster Kurierfahrt.', 'Weiter'); }
  });

  /* Hannes / Rico: Auftritt nach Quest-Stand */
  story.npcs.hannes.override = G2 => (G2.flags.prolog_done && !G2.flags.k1_1_a) ? 'werkstatt' : null;
  story.npcs.rico.override = G2 => {
    const a = G2.q && G2.q.active; if (!a) return null;
    if (a.k1_2 === 0) return 'gasthof';
    if (a.k1_4 === 0 && (G2.min >= 22 * 60 || G2.min < 3 * 60)) return 'omv';
    return null;
  };
})();
