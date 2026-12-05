/* Story: Kapitel 3 „Abrechnung im Tal“ + die drei Enden */
(function () {
  'use strict';
  const SIL = window.SIL, G = SIL.G, UI = SIL.ui, S = SIL.Sim, T = SIL.T;
  const H = SIL.story.helpers, fight = H.fight, chase = H.chase, card = H.card, later = H.later;
  const say = (who, text, extra) => Object.assign({ who, text }, extra || {});

  /* ---- Ende bestimmen ---- */
  T.endingId = function () {
    const g = T.get, f = G.flags, trust = G.chars.franz.trust || 50;
    if (f.rache || (g('gewalt') >= 5 && (g('gier') >= 2 || trust < 30))) return 'asche';
    if (g('ehrlich') >= 5 && g('luegen') <= 3 && g('schutz') >= 3 && g('gier') <= 1 && f.publish_nadine && f.publish_maria && !f.kroll_deal) return 'morgen';
    return 'preis';
  };
  const ENDINGS = {
    asche: { title: 'ASCHE IM TAL', sub: 'Das negative Ende', music: 'sad', lines: [
      'Im Showdown am Güterbahnhof lässt Franz Brenner nicht entkommen – er sucht blinde Rache, statt die Flucht zu decken.',
      'Das Feuer greift auf die Lagerhallen über, der Wagen der Familie gerät unter schweren Beschuss. Franz wird schwer verletzt verhaftet.',
      'Das Haus in Sillia brennt nieder. Maria flieht mit David und Nadine ohne Mittel aus dem Tal, während Simon auf eigene Faust untertaucht.',
      'Die Familie ist zerrissen.'] },
    preis: { title: 'ÜBERLEBEN UM JEDEN PREIS', sub: 'Das ambivalente Ende', music: 'sad', lines: [
      'Brenner fällt. Doch Kroll behält die Macht in Lienz und zwingt die Familie, Sillia und das Tal für immer zu verlassen.',
      'Beim letzten Durchbruch an der Grenze wird Simon schwer verwundet und muss lange unter falscher Identität leben.',
      'Alle überleben – doch das Zuhause und die Unbeschwertheit sind verloren.'] },
    morgen: { title: 'EIN NEUER MORGEN ÜBER SILLIA', sub: 'Das hoffnungsvolle Ende', music: 'epic', lines: [
      'Nadines geleakte Akten bringen Brenner und Kroll gleichzeitig zu Fall.',
      'Im Morgengrauen steht die Familie am Aussichtspunkt über Sillia. Die Werkstatt ist zwar zerstört, aber Franz, Maria, Simon, Nadine und David sind zusammen, unverletzt und frei von alten Schulden.',
      'David hält Franz’ Hand, während das erste Licht über das Tal fällt.'] }
  };
  T.ending = function (done) {
    const id = T.endingId(), e = ENDINGS[id]; G.flags.ending = id;
    const steps = e.lines.map((t, i) => Object.assign({ who: 'Erzähler', text: t, dur: 4, zoom: 1.0, at: 'player' }, i === 0 ? { fade: 'out', fadeMs: 1400, music: e.music } : {}));
    steps.push({ black: true, card: e.title, cardSub: e.sub, dur: 7, at: 'player', hit: 'boom', fn: () => { G.flags.game_end = id; } });
    steps.push({ black: true, card: 'SILLIA – SCHATTEN IM TAL', cardSub: 'Danke fürs Spielen · Das Tal bleibt offen: Du kannst weiterspielen.', dur: 6, at: 'player' });
    T.scene(steps, { zoom: 1.0 }, () => { UI.info('Abspann: ' + e.title, e.lines.join('\n\n') + '\n\nDas Tal bleibt offen – erledige Nebenaufträge, besuche Freunde und genieße das Leben in Sillia.', 'Weiter spielen'); if (done) done(); });
  };

  /* ---- 1: Spuren im Regen ---- */
  T.mission({
    id: 'k3_1', title: 'Spuren im Regen', who: 'franz', after: 'k2_5',
    steps: [
      { text: 'Besprich zu Hause (ab 17:00 Uhr) mit Maria, Nadine und Franz den Plan für die Akten im Polizeipräsidium.', at: { home: true }, when: G2 => G2.min >= 17 * 60 && later('k2_5_day')(G2), flag: 'k3_1_a', play: [
        { t: 'say', lines: [
          { who: 'Erzähler', text: 'Um Brenner endgültig zu stürzen, braucht die Familie die unzensierten Originalakten aus dem Tresorraum des Reviers in Lienz.', dur: 4, music: 'tense' },
          { who: 'Maria', text: '„Heute Abend findet im Rathaus von Lienz ein Empfang statt, bei dem Brenner als Ehrengast spricht. Ich lenke ihn ab und besorge seine Zugangskarte.“', dur: 4.4 },
          { who: 'Nadine', text: '„Und ich schleiche mich über die Hinterhöfe und Lüftungsschächte ins Archiv, bevor die Nachtschicht den Server sperrt.“', dur: 4 },
          { who: 'Franz', text: '„Und ich halte den Wagen zwei Straßen weiter warm, falls der Alarm losgeht.“', dur: 3.2 }
        ] },
        { t: 'fn', fn: H.toLienz('rathaus_lienz') },
        card('MARIA', 'Empfang im Rathaus von Lienz', 2.4),
        { t: 'dlg', lines: [
          say('Brenner', '„Frau Egger! Was für eine Überraschung. Man sieht Sie in letzter Zeit häufiger in Lienz.“'),
          say('Maria', 'Charmant lächelnd, die Magnetkarte an seinem Revers im Blick …', { ask: [{ t: 'Ihn in ein Gespräch über die Wohltätigkeit verwickeln (Ablenken)', v: 'talk', do: g => { g.flags.k31_dist = 2; } }, { t: 'Ein Glas „versehentlich“ über sein Revers kippen', v: 'spill', do: g => { g.flags.k31_dist = 1; } }] })
        ] },
        fight({ scene: 'office', mode: 'stealth', goal: 'item', title: 'Maria: Die Zugangskarte', brief: 'Bewege dich unauffällig auf dem Empfang (Shift = leise), bleib aus den Blickfeldern der Sicherheitsleute und stiehl Brenners Magnetkarte.',
          start: { x: 60, y: 480 }, item: { x: 760, y: 150 }, itemLabel: 'Zugangskarte', exit: { x: 900, y: 490, r: 32, label: 'Ausgang' },
          enemies: [{ x: 300, y: 300, t: 'guard', a: 0, patrol: [[300, 300], [500, 300]] }, { x: 650, y: 380, t: 'guard', a: 2, patrol: [[650, 380], [650, 220]] }], hides: [[170, 400, 80, 60], [420, 120, 70, 60]] }, { who: 'maria', soft: true }),
        card('WECHSEL: NADINE', 'Lüftungsschächte, Archiv, Terminal', 2.4),
        fight({ scene: 'office', mode: 'stealth', goal: 'item', title: 'Nadine: Ins Archiv', brief: 'Umgehe Sensoren und Wachen über die Hinterhöfe und Lüftungsschächte und erreiche das Sicherheitsterminal im Archiv.',
          start: { x: 60, y: 90 }, item: { x: 800, y: 450 }, itemLabel: 'Archiv-Terminal', exit: { x: 900, y: 90, r: 32, label: 'Lüftungsschacht' },
          enemies: [{ x: 360, y: 200, t: 'guard', a: 0, patrol: [[360, 200], [560, 200]] }, { x: 620, y: 350, t: 'guard', a: 2, patrol: [[620, 350], [620, 460]] }], hides: [[200, 300, 80, 60], [480, 420, 70, 60]], night: true, hp: 70 }, { who: 'nadine', soft: true }),
        { t: 'hack', o: { title: 'Nadine: Sicherheitsterminal', brief: 'Knacke das Terminal und lade die Originalakten herunter, bevor die Nachtschicht den Server sperrt.',
          tiles: [{ id: 'login', label: 'Login', icon: '🔑' }, { id: 'akten', label: 'Originalakten', icon: '📁' }, { id: 'log', label: 'Zugriffs-Log', icon: '🧾' }],
          tasks: [{ tile: 'login', label: 'Zugangsdaten knacken', time: 7 }, { tile: 'akten', label: 'Originalakten herunterladen', time: 8 }, { tile: 'log', label: 'Zugriffs-Log löschen', time: 7 }], alarmMax: 100 }, who: 'nadine', soft: true },
        { t: 'set', flag: 'got_originals' },
        { t: 'say', lines: [{ who: 'Erzähler', text: 'Ein Wachmann bemerkt den Zugriff. Sirenen heulen auf!', dur: 3, sfx: 'bell', shake: 8 }] },
        card('WECHSEL: FRANZ', 'Der Fluchtwagen', 2),
        chase({ scene: 'rain', title: 'Alarm in Lienz', vehicle: 'hatch', color: '#26282a', dist: 5600, curve: 0.9, traffic: 0.3, obstacles: 0.35, shakeMode: true, shakeTime: 6, finishLabel: 'Sillia',
          brief: 'Steuere den Fluchtwagen durch die Straßen von Lienz und rase über die Talstraße zurück nach Sillia.', pursuers: [{ kind: 'police', type: 'police', at: 300 }, { kind: 'ram', type: 'van', color: '#111', at: 520 }], spawns: [{ t: 18, kind: 'police', type: 'police', at: 700, msg: 'Funk: „Alle Einheiten, Fluchtfahrzeug Richtung Sillia!“' }] }, { who: 'franz' }),
        { t: 'fn', fn: H.toSillian('werkstatt') }, { t: 'skip', min: 120 }
      ] }
    ]
  });

  /* ---- 2: Der kleinste Zeuge ---- */
  T.mission({
    id: 'k3_2', title: 'Der kleinste Zeuge', who: 'franz', after: 'k3_1',
    steps: [
      { text: 'Fahre nachts (ab 22:00 Uhr) nach Hause nach Sillia – etwas stimmt nicht.', at: { home: true }, when: G2 => (G2.min >= 22 * 60 || G2.min < 3 * 60) && later('k3_1_day')(G2), flag: 'k3_2_a', play: [
        { t: 'say', lines: [
          { who: 'Erzähler', text: 'Franz ist noch auf dem Rückweg von Lienz, Maria und Nadine warten in einem sicheren Versteck am Ortsrand. Da stürmen Brenners Männer das Haus in Sillia – auf der Suche nach dem verschlüsselten Backup-Stick, den Nadine im Kinderzimmer versteckt hat. Nur David (7) ist im Haus.', dur: 6, music: 'tense', hit: 'sting' },
          { who: 'Angreifer', text: '„Durchsucht das Obergeschoss! Der Stick muss hier irgendwo sein!“', dur: 3 },
          { who: 'David', text: '(flüstert im Dunkeln unter dem Bett, hält den Stick fest) „Nicht finden … bitte nicht finden …“', dur: 3.6 }
        ] },
        { t: 'unlock', id: 'david' },
        card('DAVID', 'Leise wie eine Maus', 2.4),
        fight({ scene: 'home_night', mode: 'stealth', goal: 'item', title: 'David: Das Haus im Dunkeln', brief: 'Du bist David (7). Bleib leise (Shift = langsam und leise), verstecke dich unter Betten und hinter Vorhängen, wenn der Lichtkegel kommt, nimm Nadines Stick und klettere durch das Kellerfenster in den Garten.',
          start: { x: 60, y: 480 }, item: { x: 820, y: 120 }, itemLabel: 'Nadines Stick', exit: { x: 900, y: 490, r: 32, label: 'Kellerfenster' },
          enemies: [{ x: 320, y: 300, t: 'guard', a: 0, patrol: [[320, 300], [520, 300]] }, { x: 640, y: 200, t: 'guard', a: 3, patrol: [[640, 200], [640, 400]] }], hides: [[170, 380, 70, 60], [440, 110, 60, 60], [700, 440, 70, 50]], hp: 40, night: true, assist: 0.3 }, { who: 'david', soft: true }),
        { t: 'say', lines: [{ who: 'Erzähler', vehicles: [{ id: 'tr', type: 'van', color: '#0e0e10', road: { approach: 560, stop: 0, dir: 1 }, dur: 4 }], text: 'Sobald David im Garten ist, tauchen die Entführer mit einem Transporter auf – im selben Moment trifft Franz am Haus ein, rammt den Transporter und jagt ihm nach.', dur: 4.6, hit: 'sting', shake: 10 }] },
        chase({ scene: 'night', title: 'Franz: Jagd auf den Transporter', vehicle: 'hatch', color: '#26282a', dist: 5000, curve: 0.9, traffic: 0.1, obstacles: 0.3, ramMode: true, fleeSpeed: 0.7, finishLabel: 'Steinbruch',
          brief: 'Ramme den Transporter der Entführer und jage ihn über die nächtliche Talstraße bis zur alten Steinbruch-Ausfahrt – Maria und Nadine sitzen drin!', pursuers: [{ kind: 'flee', type: 'van', color: '#e8e8e8', at: -450, hp: 110 }] }, { who: 'franz', after: r => { T.stat('schutz', 1); } }),
        { t: 'say', lines: [{ who: 'Erzähler', text: 'An der Steinbruch-Ausfahrt kippt der Transporter in den Graben. Maria und Nadine klettern heraus. Wenig später sitzt die Familie wieder zusammen – David hält den Stick fest in der Hand.', dur: 5, music: 'sad' }] },
        { t: 'skip', min: 120 }
      ] }
    ]
  });

  /* ---- 3: Sturm zwischen Sillia und Lienz (Finale) ---- */
  T.mission({
    id: 'k3_3', title: 'Sturm zwischen Sillia und Lienz', who: 'franz', after: 'k3_2',
    steps: [
      { text: 'Sammle alle in der Werkstatt in Sillia: Das große Finale beginnt.', at: { interior: 'werkstatt' }, when: G2 => later('k3_2_day')(G2) && G2.min >= 6 * 60, flag: 'k3_3_a', play: [
        { t: 'say', lines: [
          { who: 'Erzähler', text: 'Brenner lässt die Bundesstraße zwischen Sillia und Lienz abriegeln und setzt ein Kopfgeld auf die gesamte Familie aus. Es gibt keinen Rückzug mehr: Entweder die Familie zerschlägt das Netzwerk von Brenner und Kroll jetzt, oder sie geht unter.', dur: 6, music: 'epic' },
          { who: 'Franz', text: '„Keiner bleibt zurück. Wir ziehen das zusammen durch.“', dur: 3.2 }
        ] },
        card('NADINE', 'Verkehrs- und Funkzentrale', 2.4),
        { t: 'hack', o: { title: 'Nadine: Funk und Tunnel', brief: 'Hacke die Verkehrs- und Funkzentrale, lege den Polizeifunk lahm und öffne die gesperrte Tunnel- und Brückenzufahrt.',
          tiles: [{ id: 'funk', label: 'Polizeifunk', icon: '📻' }, { id: 'tunnel', label: 'Tunnelschranke', icon: '🚧' }, { id: 'bruecke', label: 'Brückenzufahrt', icon: '🌉' }, { id: 'cams', label: 'Kameranetz', icon: '📷' }],
          tasks: [{ tile: 'cams', label: 'Kameranetz übernehmen', time: 6 }, { tile: 'funk', label: 'Polizeifunk lahmlegen', time: 7 }, { tile: 'tunnel', label: 'Tunnelzufahrt öffnen', time: 6 }, { tile: 'bruecke', label: 'Brückenzufahrt öffnen', time: 6 }], alarmMax: 100 }, who: 'nadine', soft: true },
        { t: 'dlg', lines: [say('Nadine', 'Alle Akten liegen auf deinem Laptop – Brenner, Kroll, Grubers Buchungen.', { ask: [{ t: 'Alles veröffentlichen: an Redaktionen, Staatsanwaltschaft und ins Netz.', v: 'publish', do: g => { g.flags.publish_nadine = true; T.stat('ehrlich', 1); } }, { t: 'Die Dateien als Druckmittel zurückhalten – nur für den Notfall.', v: 'hold', do: g => { g.flags.publish_nadine = false; T.stat('gier', 1); } }] })] },
        card('MARIA', 'Letztes Treffen mit Kroll in Lienz', 2.4),
        { t: 'fn', fn: H.toLienz('firma') },
        { t: 'dlg', lines: [
          say('Kroll', '„Frau Egger. Sie sind die erste Frau, die mich in meinem eigenen Büro erpresst. Ich bin beeindruckt.“'),
          say('Maria', 'Eiskalt. Auf dem Tisch liegen die Original-Akten – und Brenners Name steht in jeder Zeile.', { ask: [{ t: '„Brenner kassiert den Löwenanteil und opfert Sie als Erstes. Wenden Sie Ihre Männer gegen ihn – und wir sind quitt.“ (Deal mit Kroll)', v: 'deal', do: g => { g.flags.kroll_deal = true; g.flags.publish_maria = false; T.stat('kroll', 2); } }, { t: '„Sie sind erledigt, Herr Kroll – die Unterlagen gehen an die Presse, mit oder ohne Ihre Männer. Ihre Chance: Stellen Sie sich Brenner nicht in den Weg.“', v: 'press', do: g => { g.flags.kroll_deal = false; g.flags.publish_maria = true; T.stat('schutz', 1); } }] }),
          say('Kroll', G => G.flags.kroll_deal ? '„Abgemacht. Meine Jungs sind in einer Stunde an der Bahnhofsstraße. Danach reden wir nie wieder.“' : '„… Sie haben mich in der Hand. Meine Männer bleiben zu Hause.“')
        ] },
        card('WECHSEL: SIMON', 'Bergpässe und Forstwege', 2.4),
        chase({ scene: 'forest', title: 'Simon: Straßensperren sprengen', vehicle: 'bike', color: '#3c6e47', dist: 4200, curve: 1.0, traffic: 0, obstacles: 0.5, ramMode: true, fleeSpeed: 0.62, finishLabel: 'Bergpass',
          brief: 'Rase mit dem Motorrad über die Bergpässe, sprenge Nachschub- und Sperrfahrzeuge der Spezialeinheit und halte die Fluchtrouten offen.', pursuers: [{ kind: 'flee', type: 'van', color: '#2b4a7a', at: -380, hp: 60 }, { kind: 'flee', type: 'van', color: '#2b4a7a', at: -620, hp: 60 }], assist: 0.15 }, { who: 'simon', tune: false, soft: true }),
        card('WECHSEL: FRANZ', 'Güterbahnhof Sillia – Showdown', 2.6),
        { t: 'say', lines: [{ who: 'Brenner', text: '„Franz Egger. Ein Mechaniker, der glaubt, er könne mit mir spielen. Du hast mir den Abend verdorben.“', dur: 4, hit: 'sting', music: 'tense' }, { who: 'Franz', text: '„Es endet hier, Brenner.“', dur: 2.4 }] },
        fight({ scene: 'platform', mode: 'shoot', goal: 'clear', title: 'Franz: Showdown auf dem Güterbahnhof', brief: 'Stell dich Brenner auf dem großen Güterbahnhof von Sillia. Schalte seine Leibwächter aus und halte Brenner fest – ob du ihn auch am Leben lässt, entscheidest du danach.',
          start: { x: 100, y: 270 }, enemies: [{ x: 600, y: 190 }, { x: 640, y: 350 }, { x: 760, y: 270, t: 'boss', hp: 160 }], covers: [[280, 170, 60, 40], [280, 340, 60, 40], [470, 260, 50, 50]], hp: 140 }, { who: 'franz', soft: true, after: r => { T.stat('kills', r.kills || 0); } }),
        { t: 'dlg', lines: [
          say('Erzähler', 'Brenner liegt am Boden, die Pistole außer Reichweite. Das Feuer der Lagerhalle wirft rotes Licht auf die Gleise. Franz hat die Waffe in der Hand.'),
          say('Franz', 'Hinter dir sind Sirenen: die Staatsanwaltschaft, wenn Nadines Akten ihr Ziel erreicht haben.', { ask: [{ t: 'Brenner festhalten und der Polizei übergeben. Die Familie wartet.', v: 'law', do: g => { g.flags.rache = false; T.stat('schutz', 1); T.stat('ehrlich', 1); } }, { t: 'Schluss mit dem Rest. Er soll bezahlen – ein für alle Mal. (Rache)', v: 'rache', do: g => { g.flags.rache = true; T.stat('gewalt', 3); } }] })
        ] },
        { t: 'fn', fn: (g, n) => T.ending(n) }
      ] }
    ],
    onDone: G2 => { G2.flags.act3_done = true; G2.flags.story_done = true; }
  });
})();
