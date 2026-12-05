/* Story: Kapitel 2 „Risse im Fundament“ (Simon, Franz, Maria, Nadine) */
(function () {
  'use strict';
  const SIL = window.SIL, G = SIL.G, UI = SIL.ui, S = SIL.Sim, T = SIL.T;
  const H = SIL.story.helpers, fight = H.fight, chase = H.chase;
  const say = (who, text, extra) => Object.assign({ who, text }, extra || {});
  const later = k => G2 => G2.day > (G2.flags[k] || 0);
  const card = (t, s, d) => ({ t: 'card', title: t, sub: s, opt: { dur: d || 2.4 } });
  const leave = g => { if (g.scene.kind === 'in') SIL.NPCs.exitScene(g, g.scene); };
  const toLienz = pl => (g, n) => { const i = SIL.NPCs.idx[pl]; if (i) { leave(g); g.outRef = { map: 'lienz', b: i.b, placeId: pl }; g.switchMap('lienz', i.b.front.x + 90, i.b.front.y + 8); const p = g.curP(); p.hidden = false; } n(); };
  const toSillian = pl => (g, n) => { const i = SIL.NPCs.idx[pl]; if (i) { leave(g); g.outRef = { map: 'sillian', b: i.b, placeId: pl }; g.switchMap('sillian', i.b.front.x + 40, i.b.front.y + 8); const p = g.curP(); p.hidden = false; } n(); };
  H.toLienz = toLienz; H.toSillian = toSillian; H.later = later; H.card = card;

  /* ---- 1: Lichter von Lienz (Simon) ---- */
  T.mission({
    id: 'k2_1', title: 'Lichter von Lienz', who: 'simon', auto: true, forceSwitch: true, moveTo: { place: 'werkstatt' },
    cond: G2 => G2.flags.k1_4_done && later('k1_4_day')(G2) && !G2.drivingVeh && !G2.cine && G2.min >= 12 * 60 && G2.min < 22 * 60,
    waitHint: G2 => G2.flags.k1_4_done ? 'Simon meldet sich am nächsten Tag zwischen 12 und 22 Uhr – schlaf aus oder vertreib dir die Zeit (Spielen, Einkaufen, Aufträge).' : null,
    steps: [
      { text: 'Sprich vor der Werkstatt mit Franz und starte deine erste Kurierfahrt.', at: { place: 'werkstatt', r: 300 }, flag: 'k2_1_a', play: [
        { t: 'say', lines: [
          { who: 'Erzähler', text: 'Nachmittagssonne auf der Bundesstraße. Simon sitzt auf seinem Cross-Motorrad, das Franz über Nacht mit Straßenzulassung und besserem Fahrwerk ausgestattet hat. Im Rucksack steckt ein versiegeltes Paket für Marco, einen Kurier-Vermittler aus der Lienzer Tuningszene.', dur: 5 },
          { who: 'Simon', text: '„Dreißig Minuten Talstraße. Wenn ich das Paket abliefere, haben wir endlich eigenes Geld – ohne dass Dad wieder Köpfe einschlagen muss.“', dur: 4 },
          { who: 'Franz', text: '„Pass in Lienz auf, Simon. Das ist nicht Sillia. Dort kennt dich niemand – und niemand hält die Hand über dich.“', dur: 4 },
          { who: 'Simon', text: '„Ich bin schnell, Dad. Schneller als die.“', dur: 2.4 }
        ] },
        chase({ scene: 'day', title: 'Talstraße nach Lienz', vehicle: 'bike', color: '#3c6e47', dist: 6200, curve: 0.7, traffic: 0.5, obstacles: 0.25, finishLabel: 'Lienz',
          brief: 'Dreißig Minuten Talstraße als Roadtrip: Verkehr, Kurven, Baustellen. Weiche Hindernissen aus – das Paket muss heil ankommen.', pursuers: [] }, { who: 'simon', tune: false, soft: true }),
        { t: 'fn', fn: toLienz('parkdeck_lienz') }, { t: 'skip', min: 30 }
      ] },
      { text: 'Triff Marco am Parkdeck in der Lienzer Altstadt und übernimm drei Pakete.', at: { place: 'parkdeck_lienz', r: 280 }, flag: 'k2_1_b', play: [
        { t: 'say', lines: [
          { who: 'Marco', text: '„Gut, dass du da bist. Krolls Leute haben heute eine Lieferung im Industriegebiet verloren. Wir müssen drei kleine Pakete an verschiedene Kontakte bringen, bevor die Zivilstreifen wach werden.“', dur: 4.5 },
          { who: 'Simon', text: '„Drei Drops. Kein Problem.“', dur: 2 }
        ] },
        chase({ scene: 'city', title: 'Drei Pakete, ein Zeitlimit', vehicle: 'bike', color: '#3c6e47', dist: 5200, curve: 0.9, traffic: 0.45, obstacles: 0.4, checkpoints: [1400, 2800, 4200], timeLimit: 90, cpBonus: 25, finishLabel: 'Drop 3',
          brief: 'Liefere die drei Pakete innerhalb des Zeitlimits ab: Jeder Kontrollpunkt (Drop) bringt Zeit. Nimm Gassen und Hinterhöfe, wo Autos nicht durchkommen.', pursuers: [] }, { who: 'simon', tune: false, soft: true }),
        { t: 'say', lines: [{ who: 'Erzähler', text: 'Beim dritten Drop schlägt ein unmarkierter Wagen Alarm: Zivilfahnder!', dur: 3, sfx: 'bell' }] },
        chase({ scene: 'city', title: 'Flucht vor den Zivilfahndern', vehicle: 'bike', color: '#3c6e47', dist: 3400, curve: 1.0, traffic: 0.3, obstacles: 0.4, shakeMode: true, shakeTime: 6, finishLabel: 'Versteck',
          brief: 'Entkomme über die Altstadtgassen zurück zum Stadtteil-Versteck!', pursuers: [{ kind: 'police', type: 'hatch', color: '#bfc3c8', at: 300 }, { kind: 'police', type: 'hatch', color: '#8b9096', at: 520 }], assist: 0.15 }, { who: 'simon', tune: false, soft: true }),
        { t: 'pay', who: 'simon', n: 450, msg: '+450 € für Simon' }, { t: 'skip', min: 40 }
      ] }
    ],
    onDone: G2 => { G2.ui.toast('Lienz ist jetzt voll erkundbar – mit Kurier-Jobs für Simon.', 'good'); }
  });

  /* ---- 2: Familienrat unter Beschuss (Franz & Simon) ---- */
  T.mission({
    id: 'k2_2', title: 'Familienrat unter Beschuss', who: 'franz', after: 'k2_1',
    steps: [
      { text: 'Komm am Abend (ab 20:30 Uhr) nach Hause nach Sillia.', at: { home: true }, when: G2 => G2.min >= 20 * 60 + 30 && G2.day >= (G2.flags.k2_1_day || 0), flag: 'k2_2_a', play: [
        { t: 'say', lines: [
          { who: 'Erzähler', text: '20:30 Uhr. Maria hat im Keller einen Koffer mit Bargeld und einer Waffe entdeckt. Am Esstisch sitzen Franz, Maria und Simon. David malt im Wohnzimmer auf dem Boden, Nadine lehnt an der Küchentür.', dur: 5, music: 'tense' },
          { who: 'Maria', text: '„Erklär mir das, Franz. Und sag mir nicht wieder, es sei ein Unfall am Hafen.“', dur: 3.4 }
        ] },
        { t: 'dlg', lines: [say('Franz', 'Alle Augen sind auf dich gerichtet.', { ask: [{ t: 'Ich wollte uns aus den Schulden rauskaufen. Nur noch ein paar Jobs, dann sind wir sauber. Ja, es war nicht ehrlich von mir.', v: 'truth', do: g => { T.stat('ehrlich', 2); g.addTrust(4); } }, { t: 'Ich wollte euch schützen. Ihr müsst nicht alles wissen.', v: 'lie', do: g => { T.stat('luegen', 1); g.addTrust(-6); } }] }),
          say('Maria', 'Du bist wieder drin! Und jetzt ziehst du Simon auch noch mit rein!'), say('Simon', 'Ich hab ihm geholfen, Mom! Weil sonst niemand geholfen hat!'),
          say('Nadine', 'Schreien löst das Problem nicht. Draußen stehen zwei schwarze SUVs mit Lienzer Kennzeichen. Schon seit fünf Minuten.')] }
      ] },
      { text: 'Verteidige das Haus: Franz hält die Haustür, dann deckt Simon den Garten. Danach lockt ihr die Verstärkung weg.', at: { home: true }, flag: 'k2_2_b', play: [
        fight({ scene: 'house', mode: 'shoot', goal: 'hold', holdTime: 40, title: 'Franz: Haustür und Flur', brief: 'Blockiere die Haustür und den Flur, damit kein Angreifer ins Wohnzimmer zu David und Nadine kommt. Halte durch!', guard: { x: 110, y: 270, r: 64, label: 'Wohnzimmer' }, start: { x: 230, y: 270 },
          waves: [{ at: 1, n: 2, side: 'right' }, { at: 9, n: 2, side: 'right' }, { at: 20, n: 3, side: 'right' }, { at: 31, n: 2, side: 'right' }], maxLeaks: 4, night: true, covers: [[330, 160, 40, 80], [330, 330, 40, 80]] }, { who: 'franz', soft: true, after: r => { T.stat('kills', r.kills || 0); } }),
        card('WECHSEL: SIMON', 'Garten und Garage', 2.2),
        fight({ scene: 'home_night', mode: 'shoot', goal: 'clear', title: 'Simon: Garten und Garage', brief: 'Flankiere die Angreifer vom Hof aus und schalte sie in Deckung aus.', start: { x: 100, y: 270 },
          enemies: [{ x: 560, y: 150 }, { x: 640, y: 380 }, { x: 760, y: 250 }], covers: [[260, 180, 60, 40], [260, 340, 60, 40], [480, 260, 50, 50]], night: true }, { who: 'simon', soft: true, after: r => { T.stat('kills', r.kills || 0); } }),
        { t: 'say', lines: [{ who: 'Erzähler', vehicles: [{ id: 'a1', type: 'hatch', color: '#101114', road: { approach: 520, stop: 0, dir: 1 }, dur: 3.4 }, { id: 'a2', type: 'hatch', color: '#16181b', road: { approach: 600, stop: 30, dir: 1 }, dur: 3.8, delay: 0.6 }], text: 'Zwei weitere Fahrzeuge biegen in die Straße ein. Franz springt in den Wagen, Simon aufs Motorrad: Sie müssen die Verfolger weg vom Wohnviertel locken.', dur: 4, hit: 'sting' }] },
        chase({ scene: 'night', title: 'Hinauf zum Almweg', vehicle: 'hatch', color: '#26282a', dist: 4600, curve: 1.0, traffic: 0, obstacles: 0.4, shakeMode: true, shakeTime: 7, finishLabel: 'Almweg',
          brief: 'Zieh die Verfolger über die Bergstraße hoch Richtung Almweg, weg vom Wohnviertel – dann schüttle sie ab.', pursuers: [{ kind: 'ram', type: 'van', color: '#0e0e10', at: 280 }, { kind: 'shoot', type: 'van', color: '#16161a', at: 460 }] }, { who: 'franz' }),
        { t: 'say', lines: [
          { who: 'Erzähler', text: 'Nach der Rückkehr sitzt Maria starr auf der Treppe. Sie sieht Franz nicht mehr als Retter, sondern als Risiko.', dur: 4, music: 'sad', fn: g => { g.cur.needs.stress += 8; } },
          { who: 'Maria', text: '„Wenn du es nicht in Ordnung bringst, Franz … dann tue ich es. Auf meine Art.“', dur: 3.6 }
        ] },
        { t: 'skip', min: 60 }
      ] }
    ],
    onDone: G2 => { G2.addSms('Maria', 'Morgen früh, Café Stadtplatz in Lienz, 9 Uhr. Komm allein.'); }
  });

  /* ---- 3: Schwarze Zahlen (Franz & Maria) ---- */
  T.mission({
    id: 'k2_3', title: 'Schwarze Zahlen', who: 'franz', after: 'k2_2',
    steps: [
      { text: 'Triff Maria im Café Stadtplatz in Lienz.', at: { place: 'cafe_lienz', r: 300 }, flag: 'k2_3_a', play: [
        { t: 'say', lines: [
          { who: 'Erzähler', text: 'Lienz, am nächsten Tag. Krolls Anwalt hat Franz’ Werkstatt und das Haus in Sillia mit gefälschten Schuldscheinen zur Pfändung angemeldet. Maria hat über Nacht ihre alten Buchhaltungs-Kontakte aktiviert.', dur: 5 },
          { who: 'Maria', text: '„Kroll will uns aus dem Haus werfen. Aber er wäscht Millionen über drei Schein-GmbHs hier in Lienz. Wenn diese Zahlen bei der Steuerfahndung und einem bestimmten Investor landen, ist Kroll erledigt.“', dur: 5 },
          { who: 'Franz', text: '„Wie kommen wir an die Original-Buchungsdaten? Der Server liegt im Hochsicherheitstrakt seines Bürokomplexes.“', dur: 3.6 },
          { who: 'Maria', text: '„Du holst die Daten nachts vom Server. Und morgen früh gehe ich direkt in sein Büro – als seine neue ‚Buchhalterin‘.“', dur: 4 }
        ] },
        { t: 'set', flag: 'k23_plan' }
      ] },
      { text: 'Dringe nachts (ab 22:00 Uhr) ins Bürogebäude (Kroll-Büro, Finanzviertel) ein und kopiere die Daten vom Server.', at: { place: 'firma', r: 300 }, when: G2 => G2.min >= 22 * 60 || G2.min < 4 * 60, flag: 'k2_3_b', play: [
        fight({ scene: 'office', mode: 'stealth', goal: 'item', title: 'Franz: Bürogebäude Lienz', brief: 'Schleich dich an Wachen und Kameras vorbei (Shift = leise) zum Serverraum und zum Server. Dann zurück zum Ausgang. Kämpfen ist möglich, aber laut.',
          start: { x: 60, y: 480 }, item: { x: 800, y: 110 }, itemLabel: 'Server', exit: { x: 900, y: 490, r: 32, label: 'Notausgang' },
          enemies: [{ x: 320, y: 330, t: 'guard', a: 0, patrol: [[320, 330], [520, 330]] }, { x: 620, y: 200, t: 'guard', a: 3, patrol: [[620, 200], [620, 400]] }], hides: [[180, 400, 80, 60], [430, 130, 70, 60]], night: true }, { who: 'franz', soft: true, after: r => { T.stat('kills', r.kills || 0); } }),
        { t: 'hack', o: { title: 'Serverraum', brief: 'Schalte die Sicherheit im Archiv aus und kopiere die unverschlüsselten Buchungsdaten, bevor der Alarm auslöst.',
          tiles: [{ id: 'fw', label: 'Firewall', icon: '🛡' }, { id: 'db', label: 'Buchungen', icon: '🗄' }, { id: 'cam', label: 'Archiv-Kamera', icon: '📷' }, { id: 'usb', label: 'Kopie', icon: '💾' }],
          tasks: [{ tile: 'cam', label: 'Archiv-Kamera abschalten', time: 7 }, { tile: 'fw', label: 'Firewall umgehen', time: 7 }, { tile: 'db', label: 'Buchungsdaten markieren', time: 7 }, { tile: 'usb', label: 'Daten kopieren', time: 8 }], alarmMax: 100 }, who: 'franz', soft: true },
        { t: 'set', flag: 'got_ledger' }, { t: 'fn', fn: (g, n) => { g.flags.k2_3_b_t = H.nowAbs(); n(); } }, { t: 'skip', min: 50 }
      ] },
      { text: 'Am nächsten Morgen (8–12 Uhr): Geh als Maria in Krolls Hauptbüro – Franz hält draußen den Fluchtweg frei.', at: { place: 'firma', r: 300 }, when: G2 => G2.flags.k2_3_b && G2.min >= 8 * 60 && G2.min < 12 * 60 && H.nowAbs() - (G2.flags.k2_3_b_t || 0) > 300, flag: 'k2_3_c', play: [
        card('WECHSEL: MARIA', 'Im Foyer von Krolls Hauptbüro', 2.4),
        { t: 'dlg', lines: [
          say('Empfang', '„Guten Morgen. Haben Sie einen Termin bei Herrn Dr. Leitner?“', { ask: [{ t: '„Ich bin die neue Buchhalterin. Man erwartet mich.“ (Selbstbewusst)', v: 'conf', do: g => { g.flags.k23_foyer = 2; } }, { t: '„Sagen Sie ihm, es geht um die drei Schein-GmbHs.“ (Einschüchtern)', v: 'threat', do: g => { g.flags.k23_foyer = 1; } }] }),
          say('Empfang', G => G.flags.k23_foyer === 2 ? '„Ah ja, die neue Kollegin. Dritter Stock, Konferenzraum.“' : '„… Einen Moment. Ich rufe ihn an. Bitte, dritter Stock.“'),
          say('Dr. Leitner', '„Frau Egger. Ich nehme an, Sie wollen verhandeln. Sie sind gut informiert – woher?“'),
          say('Maria', G => 'Ruhig. Eiskalt. Du legst die Aktenmappe auf den Tisch.', { ask: [{ t: '„Entweder Sie unterschreiben sofort die Löschung aller Schulden gegen Franz und die Rücknahme der Pfändung – oder diese Kopie geht in fünf Minuten an drei Redaktionen in Lienz.“', v: 'press', do: g => { g.flags.k23_deal = 'press'; T.stat('schutz', 1); } }, { t: '„Wir können uns einigen: Streichen Sie die Schulden, und ich vergesse die Zahlen – gegen eine kleine Beteiligung.“', v: 'bribe', do: g => { g.flags.k23_deal = 'bribe'; T.stat('gier', 1); T.stat('kroll', 1); } }] }),
          say('Dr. Leitner', G => G.flags.k23_deal === 'press' ? '„Sie bluffen nicht. Gut. Die Pfändung wird zurückgenommen … sofort.“' : '„Das lässt sich einrichten. Herr Kroll schätzt Frauen, die rechnen können.“'),
          { who: 'Erzähler', text: 'Die Pfändung in Sillia ist vom Tisch. Aber Krolls Leibwächter haben die Nachricht bekommen: Sie riechen den Braten.' }
        ] },
        card('WECHSEL: FRANZ', 'Tiefgarage – hol Maria raus', 2.2),
        chase({ scene: 'city', title: 'Flucht aus der Tiefgarage', vehicle: 'hatch', color: '#26282a', dist: 2800, curve: 0.9, traffic: 0.35, obstacles: 0.3, shakeMode: true, shakeTime: 5, finishLabel: 'Hauptausgang',
          brief: 'Durchbrich die Schranke in der Tiefgarage und hol Maria vor dem Haupteingang ab – dann schüttle Krolls Leibwächter ab.', pursuers: [{ kind: 'ram', type: 'van', color: '#111', at: 240 }, { kind: 'ram', type: 'hatch', color: '#222', at: 380 }] }, { who: 'franz' }),
        { t: 'unlock', id: 'maria' }, { t: 'skip', min: 60 }
      ] }
    ],
    onDone: G2 => { G2.flags.maria_unlocked = true; G2.ui.info('Maria ist spielbar', 'Maria (46) ist die dritte Spielfigur (Tab).\nAb sofort: Geldwäsche-, Erpressungs- und VIP-Aufträge in Lienz über das Handy („Aufträge“) und Marias Kontakte.', 'Weiter'); }
  });

  /* ---- 4: Falsche Freunde (zufällig, Maria oder Simon in Lienz) ---- */
  let el4 = 0;
  T.mission({
    id: 'k2_4', title: 'Falsche Freunde', who: 'maria', auto: true, anyChar: true,
    cond: G2 => { if (!G2.flags.k2_3_done || !later('k2_3_day')(G2) || (G2.cur.id !== 'maria' && G2.cur.id !== 'simon') || G2.scene.kind !== 'out' || G2.outMap !== 'lienz' || G2.cine) return false; el4 += 0.25; return el4 > (SIL.story.fast ? 1 : 40); },
    steps: [
      { text: 'Simon sitzt in der Maschinenhalle am Ost-Kai fest – rette ihn!', flag: 'k2_4_a', play: [
        { t: 'say', lines: [
          { who: 'Erzähler', text: 'Simons Handy sendet ein Notfall-Signal: Ein Bekannter aus der Skater- und Tuningszene hat ihn für ein paar Scheine an Krolls Männer verraten.', dur: 4, sfx: 'ring', hit: 'sting' },
          { who: 'Simon', text: '„Maria … Dad … Marco hat mich gelinkt. Ich sitze in der alten Maschinenhalle am Ost-Kai fest. Hier sind mindestens acht Typen mit Eisenstangen und Knarren!“', dur: 4.4 },
          { who: 'Maria', text: '„Halt durch, Simon. Franz ist auf dem Weg. Und ich sorge dafür, dass die Polizei in fünf Minuten genau dort ankommt, wo es wehtut.“', dur: 4 }
        ] },
        card('MARIA', 'Zwei schnelle Anrufe im Stadtzentrum', 2.2),
        { t: 'hack', o: { title: 'Maria: Anrufe & Manipulationen', brief: 'Lenke mit einem fingierten Notruf und gefälschten Meldungen die Streifenwagen genau an die Ausfahrt des Ost-Kais.',
          tiles: [{ id: 'notruf', label: 'Notruf', icon: '📞' }, { id: 'funk', label: 'Funkzentrale', icon: '📻' }, { id: 'ampel', label: 'Ampelsteuerung', icon: '🚦' }],
          tasks: [{ tile: 'notruf', label: 'Notruf „Schüsse am Ost-Kai“ absetzen', time: 7 }, { tile: 'funk', label: 'Streifenwagen zum Ost-Kai leiten', time: 8 }, { tile: 'ampel', label: 'Ampeln auf Grün stellen', time: 7 }], alarmMax: 100 }, who: 'maria', soft: true },
        card('FRANZ', 'Mit schwerem Wagen zum Ost-Kai', 2.2),
        chase({ scene: 'night', title: 'Zum Ost-Kai', vehicle: 'van', color: '#202327', dist: 3000, curve: 0.8, traffic: 0.25, obstacles: 0.3, finishLabel: 'Ost-Kai', brief: 'Rase zum Ost-Kai und durchbrich das Tor.', pursuers: [{ kind: 'ram', type: 'hatch', color: '#222', at: 340 }] }, { who: 'franz' }),
        fight({ scene: 'warehouse', mode: 'shoot', goal: 'item', title: 'Maschinenhalle am Ost-Kai', brief: 'Kämpf dich durch die Halle zu Simon und bring ihn zum Ausgang.', start: { x: 60, y: 480 }, item: { x: 820, y: 120 }, itemLabel: 'Simon', exit: { x: 900, y: 490, r: 32, label: 'Ausgang' },
          enemies: [{ x: 300, y: 330 }, { x: 440, y: 190 }, { x: 560, y: 400 }, { x: 650, y: 250, t: 'brute' }, { x: 760, y: 330 }, { x: 840, y: 200 }], covers: [[180, 230, 70, 40], [180, 400, 70, 40], [470, 280, 50, 60], [640, 110, 70, 40]], night: true, hp: 120 }, { who: 'franz', after: r => { T.stat('kills', r.kills || 0); T.stat('gewalt', (r.kills || 0) >= 5 ? 1 : 0); } }),
        { t: 'dlg', lines: [
          say('Erzähler', 'Auf der Rückfahrt nach Sillia sitzt Simon hinten im Wagen, eingewickelt in eine Decke. Er zittert unkontrolliert.'),
          say('Simon', '„Ich dachte wirklich, ich komme da nicht mehr raus …“'),
          say('Franz', '„Du bist hier, Junge. Das zählt.“'),
          say('Simon', '„Es tut mir leid, Dad. Ich wollte nur stark sein.“'),
          say('Franz', 'Du siehst im Rückspiegel in sein blasses Gesicht.', { ask: [{ t: '„Stark sein heißt nicht, alles allein zu tragen. Nicht mal hier.“ (Er nimmt ihn in den Arm.)', v: 'hug', do: g => { T.stat('schutz', 1); T.stat('ehrlich', 1); g.addTrust(5); } }, { t: '„Dafür hast du jetzt Hausarrest. Und Schluss mit den Kurierfahrten.“', v: 'strict', do: g => { T.stat('schutz', 1); g.flags.simon_angry = true; } }] })
        ] },
        { t: 'skip', min: 90 }
      ] }
    ]
  });

  /* ---- 5: Tote Winkel (Finale Kapitel 2) ---- */
  T.mission({
    id: 'k2_5', title: 'Tote Winkel', who: 'franz', after: 'k2_4',
    steps: [
      { text: 'Fahre ab 19:00 Uhr zur Alten Bergstation (Aussichtspunkt über dem Tal): Nadine hat etwas entdeckt.', at: { place: 'talstation', r: 320 }, when: G2 => (G2.min >= 19 * 60 || G2.min < 3 * 60) && later('k2_4_day')(G2), flag: 'k2_5_a', play: [
        { t: 'say', lines: [
          { who: 'Erzähler', text: 'Nadine hat heimlich Marias Finanzakten und Simons Funkprotokolle abgeglichen und einen Namen gefunden, der in beiden Welten auftaucht: Kommissar Brenner, Leiter des Polizeireviers in Lienz.', dur: 5, music: 'tense' },
          { who: 'Nadine', text: '„Kroll ist nicht der Boss. Brenner ist der Boss. Heute Abend trifft er sich mit Krolls Leuten an der alten Bergstation oberhalb der Talstraße. Wenn ihr hinfahrt, tappt ihr direkt in eine Falle.“', dur: 5 },
          { who: 'Franz', text: '„Dann fahren wir nicht allein. Du bleibst mit dem Laptop im Funkwagen auf der Passstraße und hältst uns den Rücken frei.“', dur: 4 },
          { who: 'Nadine', text: '„Vergiss es. Ich hacke mich in das Kamerasystem vom Tal. Wenn ihr nicht auf mich hört, seid ihr tot.“', dur: 3.6 }
        ] },
        fight({ scene: 'hill', mode: 'shoot', goal: 'hold', holdTime: 25, title: 'Franz und Maria: Der Hinterhalt', brief: 'Wie von Nadine vorhergesagt: bewaffnete Einheiten an der Almhütte. Haltet 25 Sekunden durch, bis Nadine eingreifen kann.',
          guard: { x: 140, y: 270, r: 60, label: 'Maria' }, start: { x: 240, y: 270 }, waves: [{ at: 1, n: 2, side: 'right' }, { at: 8, n: 3, side: 'right' }, { at: 16, n: 3, side: 'right' }], maxLeaks: 5, night: true, hp: 110, covers: [[360, 180, 50, 60], [360, 330, 50, 60]] }, { who: 'franz', soft: true, after: r => { T.stat('kills', r.kills || 0); } }),
        card('WECHSEL: NADINE', 'Im Einsatz-Van auf der Passstraße', 2.6),
        { t: 'hack', o: { title: 'Nadine: Das Kameranetz', brief: 'Hacke vier Überwachungskameras entlang der Talstraße und der Bergstation, schalte die Flutlichter der Gegner ab, öffne die Sperrtore und schick die Verstärkung per gefälschtem Funkspruch in die falsche Richtung.',
          tiles: [{ id: 'cam1', label: 'Kamera Talstraße', icon: '📷' }, { id: 'cam2', label: 'Kamera Tunnel', icon: '📷' }, { id: 'cam3', label: 'Kamera Bergstation', icon: '📷' }, { id: 'cam4', label: 'Kamera Parkplatz', icon: '📷' }, { id: 'licht', label: 'Flutlichter', icon: '💡' }, { id: 'tor', label: 'Sperrtor', icon: '🚧' }, { id: 'funk', label: 'Polizeifunk', icon: '📻' }],
          tasks: [{ tile: 'cam1', label: 'Kamera Talstraße hacken', time: 6 }, { tile: 'cam2', label: 'Kamera Tunnel hacken', time: 6 }, { tile: 'cam3', label: 'Kamera Bergstation hacken', time: 6 }, { tile: 'cam4', label: 'Kamera Parkplatz hacken', time: 6 }, { tile: 'licht', label: 'Flutlichter der Gegner abschalten', time: 6 }, { tile: 'tor', label: 'Elektronische Sperrtore öffnen', time: 6 }, { tile: 'funk', label: 'Gefälschten Funkspruch senden', time: 7 }], alarmMax: 100 }, who: 'nadine', soft: true },
        card('FRANZ & MARIA', 'Durchbruch Richtung Sillia', 2.2),
        chase({ scene: 'forest', title: 'Durchbruch', vehicle: 'hatch', color: '#26282a', dist: 3600, curve: 1.0, traffic: 0, obstacles: 0.4, shakeMode: true, shakeTime: 6, finishLabel: 'Sillia',
          brief: 'Die Kameras sind blind, die Tore offen – jetzt raus aus dem Kessel und zurück nach Sillia.', pursuers: [{ kind: 'ram', type: 'van', color: '#0e0e10', at: 320 }, { kind: 'police', type: 'police', at: 560 }] }, { who: 'franz' }),
        { t: 'unlock', id: 'nadine' }, { t: 'skip', min: 90 }
      ] }
    ],
    onDone: G2 => { G2.flags.act2_done = true; G2.ui.info('Kapitel 2 beendet', 'Nadine (13) ist jetzt spielbar (Tab) – mit Kamera- und Funk-Hacking.\n\nKapitel 3 – „Abrechnung im Tal“ beginnt mit dem Plan für die Akten im Polizeipräsidium.', 'Weiter'); }
  });
})();
