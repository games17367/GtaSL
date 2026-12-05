/* Story-Basis: Figuren (NPCs), Alltagsdialoge. Die Handlung „Sillia – Schatten im Tal“ (Prolog, Kapitel 1–3) steckt in
   js/game/story_k1.js, story_k2.js, story_k3.js, story_side.js (Werkzeuge: story_tools.js). Text: docs/story.md */
(function () {
  'use strict';
  const SIL = window.SIL, S = SIL.Sim;
  const story = SIL.story = { npcs: {}, dialogs: {}, talk: {}, quests: [], missions: {} };

  /* ---------- Benannte Figuren ---------- */
  const L = (skin, hair, style, top, pants, extra) => Object.assign({ skin, hair, style, top, pants, shoes: '#2a2a2a' }, extra || {});
  const FAM = (id, sched, extra) => Object.assign({ id, name: SIL.data.chars[id].name, look: SIL.data.chars[id].look, scale: SIL.data.chars[id].scale, sched, onlyIfNotPlayed: true }, extra || {});
  const HOME = [{ from: '00:00', to: '24:00', place: 'home' }];
  const KID = (pl, a, b) => [{ from: '00:00', to: a, place: 'home' }, { from: a, to: b, place: pl }, { from: b, to: '24:00', place: 'home' }];
  story.npcs = {
    maria:   FAM('maria', HOME, { home: true, pin: G => !G.flags.prolog_done || (G.q && G.q.active.k1_2 === 3) }),
    simon:   FAM('simon', KID('schule', '07:10', '13:40')),
    nadine:  FAM('nadine', KID('schule', '07:20', '13:05')),
    david:   FAM('david', KID('volksschule', '07:25', '12:35')),
    hannes:  { id: 'hannes', name: 'Hannes', look: L('#d9a384', '#8a8a8a', 'short', '#6b5a3a', '#3a3f4a', { cap: '#3a3a3a', beard: 'rgba(140,130,120,.55)' }), sched: [{ from: '07:00', to: '16:00', place: 'schrottplatz' }, { from: '16:00', to: '19:00', place: 'werkstatt' }, { from: '19:00', to: '22:30', place: 'gasthof' }], role: 'Schrotthändler' },
    rico:    { id: 'rico', name: 'Rico', look: L('#d9a384', '#1a1a1a', 'short', '#222a33', '#1c1c1c', { glasses: true }), sched: [], role: 'Krolls rechte Hand' },
    toni:    { id: 'toni', name: 'Toni (Lehrling)', look: L('#e8b896', '#4a3a2a', 'short', '#2a4a8a', '#2a2a30', { cap: '#2a4a8a' }), sched: [{ from: '06:50', to: '17:00', place: 'werkstatt' }], role: 'Lehrling in der Werkstatt' },
    leitner: { id: 'leitner', name: 'Dr. Leitner', look: L('#e0a98a', '#8c8c8c', 'short', '#2f3a4a', '#222', { glasses: true }), sched: [{ from: '07:40', to: '18:00', place: 'firma' }], role: 'Anwalt der Kroll-Gruppe' },
    moser:   { id: 'moser', name: 'Frau Moser', look: L('#e8b896', '#c9c9c9', 'bun', '#6a8f6a', '#4a3a55'), sched: [{ from: '06:00', to: '12:30', place: 'baeckerei' }, { from: '14:30', to: '17:30', place: 'baeckerei' }], role: 'Bäckerei-Verkäuferin' },
    gruber:  { id: 'gruber', name: 'Herr Gruber', look: L('#d9a384', '#4a3a2a', 'short', '#1f3f6f', '#222'), sched: [{ from: '08:00', to: '18:00', place: 'autohaus' }], job: 'autohaus', role: 'Verkäufer im Autohaus' },
    steiner: { id: 'steiner', name: 'Herr Steiner', look: L('#d9a384', '#5a4a3a', 'short', '#1f7a3a', '#333'), sched: [{ from: '07:00', to: '18:30', place: 'spar' }], role: 'SPAR-Filialleiter' },
    huber:   { id: 'huber', name: 'Insp. Huber', look: L('#d9a384', '#3a2a1a', 'short', '#2b4a7a', '#1f2f4a', { cap: '#2b4a7a' }), sched: [{ from: '07:00', to: '19:00', place: 'polizei' }], role: 'Ortspolizei Sillia' },
    bank:    { id: 'bank', name: 'Frau Wallner', look: L('#e8b896', '#7a4a2a', 'long', '#f2c200', '#333'), sched: [{ from: '08:00', to: '16:00', place: 'bank' }], role: 'Bankberaterin' },
    wirt:    { id: 'wirt', name: 'Luca (Casale)', look: L('#d9a384', '#1a1a1a', 'short', '#fff', '#222'), sched: [{ from: '11:00', to: '23:00', place: 'casale' }], role: 'Kellner' },
    apo:     { id: 'apo', name: 'Mag. Pichler', look: L('#e8b896', '#9a9a9a', 'bun', '#ffffff', '#335'), sched: [{ from: '08:00', to: '18:00', place: 'apotheke' }], role: 'Apothekerin' },
    gemeinde: { id: 'gemeinde', name: 'Frau Oberhofer', look: L('#e8b896', '#6a4a2a', 'pony', '#8a6f4a', '#333'), sched: [{ from: '08:00', to: '12:00', place: 'gemeinde' }], role: 'Gemeindeamt' },
    schalter: { id: 'schalter', name: 'Herr Kofler', look: L('#d9a384', '#5a5a5a', 'bald', '#8a3f2b', '#333', { cap: '#8a3f2b' }), sched: [{ from: '06:00', to: '22:00', place: 'bahnhof' }, { from: '06:00', to: '19:00', place: 'lienz_bahnhof' }], role: 'Bahnhof' },
    imbiss:  { id: 'imbiss', name: 'Imbiss-Dani', look: L('#e0a98a', '#2a2a2a', 'short', '#b5532f', '#333'), sched: [{ from: '08:00', to: '18:00', place: 'lienz_imbiss' }], role: 'Imbiss' },
    tank:    { id: 'tank', name: 'Tankwart', look: L('#d9a384', '#4a3a2a', 'short', '#e8b800', '#333', { cap: '#e8b800' }), sched: [{ from: '06:00', to: '21:00', place: 'omv' }], role: 'Tankstelle' }
  };

  /* ---------- Dialog-Helfer ---------- */
  const D = story.dialogs;
  const say = (who, text, extra) => Object.assign({ who, text }, extra || {});
  const f = (G, k) => !!G.flags[k];
  /* Einfache Verkäufer */
  const simple = (who, text, shopId, extra) => ({ start: 'a', nodes: { a: say(who, text, { choices: [{ t: 'Etwas kaufen', go: null, do: G => G.openShopFor(shopId) }, { t: 'Nur schauen.', go: null }] }) } });
  D.steiner = simple('Herr Steiner', 'Servus! Heute sind Äpfel aus Tirol im Angebot.', 'spar');
  D.apo = simple('Mag. Pichler', 'Guten Tag. Brauchen Sie etwas gegen Stress oder Erkältung?', 'apotheke');
  D.imbiss = simple('Dani', 'Leberkässemmel? Frisch!', 'lienz_imbiss');
  D.tank = simple('Tankwart', 'Tanken Sie auch? Der Liter kostet ' + SIL.data.fuelPrice.toFixed(2).replace('.', ',') + ' €.', 'tank');
  D.schalter = simple('Herr Kofler', 'Zug nach Lienz? Stündlich, auch nachts nur wenige.', 'bahnhof');
  D.wirt = { start: 'a', nodes: { a: say('Luca', 'Buonasera! Heute Pizza? Wir haben die Karte.', { choices: [{ t: 'Zur Speisekarte', go: null, do: G => G.openMenu('casale') }, { t: 'Nur ein Wasser, danke.', go: null, do: G => { S.apply(G.cur, { thirst: 20 }); } }, { t: 'Später.', go: null }] }) } };
  D.bank = { start: 'a', nodes: { a: say('Frau Wallner', 'Raiffeisenbank, guten Tag. Möchten Sie Geld einzahlen oder abheben?', { choices: [{ t: 'Bankgeschäfte', go: null, do: G => G.openBank() }, { t: 'Danke, ich schaue nur.', go: null }] }) } };
  D.gemeinde = { start: 'a', nodes: { a: say('Frau Oberhofer', 'Gemeindeamt. Meldezettel, Müll, Hundesteuer – die üblichen Sachen. Sie sind die Familie Egger, nicht wahr?', { choices: [{ t: 'Ja. Wir sind gerade hergezogen.', go: 'b' }, { t: 'Nur eine Frage.', go: null }] }), b: say('Frau Oberhofer', 'Willkommen in Sillian! Der Gemeinderat tagt jeden zweiten Dienstag, falls Sie sich einbringen möchten.', { choices: [{ t: 'Danke.', go: null }] }) } };
  D.generic = { start: 'a', nodes: { a: { who: '', text: '', choices: [{ t: 'Auf Wiedersehen.', go: null }] } } };

  /* Ortspolizei, Bäckerei – Alltag (Story-bewusst) */
  D.huber = { start: 'a', nodes: { a: say('Insp. Huber', G => f(G, 'prolog_done') && !f(G, 'k1_3_done') ? 'Polizeiinspektion Sillia, Huber. Heute Nacht war ja einiges los beim Sägewerk … Wissen Sie zufällig etwas darüber?' : 'Polizeiinspektion Sillia, Huber. Was kann ich für Sie tun?', { choices: [{ t: 'Nein, ich weiß von nichts.', go: 'n1', if: G => f(G, 'prolog_done') && !f(G, 'k1_3_done') }, { t: 'Gibt es Neuigkeiten im Ort?', go: 'news' }, { t: 'Nichts, entschuldigen Sie.', go: null }] }), n1: say('Insp. Huber', 'Hm. Der Wagen, der durch den Ort gerast ist, war schwarz. Dunkle Kombis gibt es hier nicht viele.', { do: G => { G.cur.needs.stress += 4; }, choices: [{ t: '(schweigen und gehen)', go: null }] }), news: say('Insp. Huber', 'Ruhig. Ein paar Radarstrafen auf der B100, ein paar Geländewagen mit Lienzer Kennzeichen, die zu schnell sind. Wir behalten das im Auge.', { choices: [{ t: 'Danke.', go: null }] }) } };
  D.moser = { start: 'a', nodes: { a: say('Frau Moser', G => G.cur.id === 'maria' ? 'Maria! Gut, dass du da bist. Hast du es schon gehört?' : 'Grüß Gott! Was darf’s sein?', { choices: [{ t: 'Nachrichten aus dem Dorf?', go: 'g', if: G => G.cur.id === 'maria' }, { t: 'Ich schau mir die Auslage an.', go: 'shop' }, { t: 'Danke, später.', go: null }] }), g: say('Frau Moser', 'Beim alten Sägewerk soll es heute Nacht geknallt haben. Und der Kroll aus Lienz kauft schon wieder Grundstücke im Tal. Wer so viel Geld hat …', { do: G => { G.flags.moser_gossip = true; G.addTrust(1); }, choices: [{ t: 'Danke, das bleibt unter uns.', go: null }] }), shop: say('Frau Moser', 'Frisch aus dem Ofen!', { do: G => G.openShopFor('baeckerei'), choices: [] }) } };

  story.smalltalk = [
    'Schönes Wetter heute – wenn’s nur nicht wieder schneit.', 'Auf der B100 wird ja wieder gerast wie verrückt.', 'Haben Sie schon gehört? Nachts sind wieder schwarze Geländewagen aus Lienz im Ort.',
    'Der Thurntaler hat schon Schnee. Bald geht die Saison los.', 'Der Bäcker hat die besten Krapfen im ganzen Tal.', 'Servus, Nachbar.', 'Grüß Gott! Alles gut bei Ihnen?', 'Die Preise steigen überall, sogar beim Leberkas.'
  ];

  /* Familie, Werkstatt-Menü, Hannes, Rico usw.: js/game/story_tools.js / story_k*.js */
})();
