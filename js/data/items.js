/* Gegenstände und Läden (österreichische Preise, ca. 2026) */
(function () {
  'use strict';
  const SIL = window.SIL;
  // fx: Änderung der Bedürfnisse (hunger/thirst/energy/mood/hygiene: + ist gut, stress: - ist gut)
  const I = SIL.data.items = {
    semmel:   { name: 'Semmel', icon: '🥖', type: 'food', price: 0.6, fx: { hunger: 12 } },
    brezel:   { name: 'Laugenbrezel', icon: '🥨', type: 'food', price: 1.3, fx: { hunger: 16, mood: 2 } },
    leberkas: { name: 'Leberkässemmel', icon: '🥪', type: 'food', price: 3.9, fx: { hunger: 38, mood: 4 } },
    brot:     { name: 'Bauernbrot (ganz)', icon: '🍞', type: 'food', price: 3.4, fx: { hunger: 45 }, hh: true },
    apfel:    { name: 'Apfel', icon: '🍎', type: 'food', price: 0.7, fx: { hunger: 9, thirst: 4, mood: 1 } },
    kasesemmel: { name: 'Käsesemmel', icon: '🧀', type: 'food', price: 2.2, fx: { hunger: 24 } },
    schoko:   { name: 'Schokolade', icon: '🍫', type: 'food', price: 1.7, fx: { hunger: 8, mood: 9, stress: -4 } },
    kuchen:   { name: 'Topfenstrudel', icon: '🥧', type: 'food', price: 2.9, fx: { hunger: 20, mood: 8 } },
    jause:    { name: 'Jausenpackung', icon: '🧈', type: 'food', price: 5.9, fx: { hunger: 55 }, hh: true },
    nudeln:   { name: 'Nudeln & Sugo', icon: '🍝', type: 'food', price: 4.4, fx: { hunger: 70, mood: 3 }, hh: true, cook: true },
    eier:     { name: 'Eier (6 Stk.)', icon: '🥚', type: 'food', price: 2.6, fx: { hunger: 50 }, hh: true, cook: true },
    wasser:   { name: 'Mineralwasser', icon: '💧', type: 'drink', price: 1.0, fx: { thirst: 40 } },
    saft:     { name: 'Apfelsaft', icon: '🧃', type: 'drink', price: 1.9, fx: { thirst: 45, mood: 2 } },
    milch:    { name: 'Milch (1 l)', icon: '🥛', type: 'drink', price: 1.6, fx: { thirst: 30, hunger: 8 }, hh: true },
    cola:     { name: 'Cola', icon: '🥤', type: 'drink', price: 2.3, fx: { thirst: 30, energy: 8, mood: 4 } },
    kaffee:   { name: 'Kaffee to go', icon: '☕', type: 'drink', price: 3.2, fx: { thirst: 12, energy: 22, stress: 2 } },
    tee:      { name: 'Kräutertee', icon: '🍵', type: 'drink', price: 2.4, fx: { thirst: 30, stress: -8, mood: 3 } },
    zahnpasta: { name: 'Zahnpasta', icon: '🪥', type: 'care', price: 2.9, fx: { hygiene: 12 } },
    duschgel: { name: 'Duschgel', icon: '🧴', type: 'care', price: 3.3, fx: { hygiene: 25 } },
    baldrian: { name: 'Baldrian-Dragees', icon: '💊', type: 'care', price: 8.9, fx: { stress: -30, energy: -6 }, desc: 'Beruhigend, macht etwas müde.' },
    pflaster: { name: 'Pflaster', icon: '🩹', type: 'care', price: 3.5, fx: { mood: 2 } },
    zeitung:  { name: 'Tiroler Tageszeitung', icon: '📰', type: 'misc', price: 2.3, fx: { mood: 1 }, desc: 'Lokalnachrichten.' },
    batterie: { name: 'Batterien', icon: '🔋', type: 'misc', price: 4.9, fx: {} },
    ticket:   { name: 'Zugticket Lienz', icon: '🎫', type: 'ticket', price: 4.4, fx: {}, desc: 'Einzelfahrt nach Lienz.' },
    buch:     { name: 'Krimi-Roman', icon: '📖', type: 'misc', price: 12.9, fx: { mood: 12, stress: -8 }, desc: 'Spannend und beruhigend.' },
    vitamine: { name: 'Vitamintabletten', icon: '🍊', type: 'care', price: 7.5, fx: { energy: 14, mood: 3 } },
    taschenlampe: { name: 'Taschenlampe', icon: '🔦', type: 'key', price: 14.9, fx: {}, desc: 'Praktisch bei Nacht.' },
    modellauto: { name: 'Modellauto', icon: '🚗', type: 'misc', price: 7.9, fx: { mood: 2 }, desc: 'Ein kleines Auto für David.' },
    powerbank: { name: 'Powerbank', icon: '🔌', type: 'key', price: 19.9, fx: {}, desc: 'Lädt das Handy unterwegs.' },
    usb:      { name: 'USB-Stick (rot)', icon: '💾', type: 'key', price: 0, fx: {}, desc: 'Wirkt unscheinbar. Enthält Transportlisten.' },
    schluessel: { name: 'Lagerschlüssel', icon: '🗝️', type: 'key', price: 0, fx: {} },
    zettel:   { name: 'Notizzettel', icon: '🗒️', type: 'key', price: 0, fx: {} }
  };

  // Läden: Sortiment (Item-IDs)
  SIL.data.shops = {
    spar: ['semmel', 'brot', 'milch', 'eier', 'nudeln', 'jause', 'apfel', 'wasser', 'saft', 'schoko', 'zeitung', 'duschgel', 'zahnpasta', 'ticket'].filter(x => x !== 'ticket'),
    billa: ['semmel', 'brot', 'milch', 'eier', 'nudeln', 'jause', 'apfel', 'wasser', 'saft', 'cola', 'schoko', 'duschgel', 'zahnpasta', 'zeitung'],
    hofer: ['brot', 'milch', 'eier', 'nudeln', 'apfel', 'wasser', 'saft', 'schoko', 'duschgel', 'zahnpasta', 'batterie'],
    mpreis: ['semmel', 'brot', 'milch', 'eier', 'nudeln', 'jause', 'apfel', 'wasser', 'saft', 'tee', 'schoko', 'kuchen', 'duschgel', 'zahnpasta', 'zeitung', 'batterie'],
    baeckerei: ['semmel', 'brezel', 'kasesemmel', 'leberkas', 'brot', 'kuchen', 'kaffee', 'tee'],
    apotheke: ['baldrian', 'pflaster', 'tee', 'zahnpasta', 'duschgel'],
    tank: ['kaffee', 'cola', 'wasser', 'leberkas', 'schoko', 'zeitung', 'saft'],
    bahnhof: ['ticket', 'kaffee', 'zeitung', 'brezel', 'wasser'],
    lienz_imbiss: ['leberkas', 'kaffee', 'cola', 'wasser', 'brezel']
  };
  SIL.data.shops.tank.push('modellauto'); SIL.data.shops.spar.push('modellauto'); SIL.data.shops.mpreis.push('modellauto'); SIL.data.shops.werkstatt = ['batterie', 'kaffee', 'taschenlampe', 'powerbank', 'wasser'];
  SIL.data.shops.imbiss = SIL.data.shops.lienz_imbiss; SIL.data.shops.tankstelle = SIL.data.shops.tank;

  // Restaurant (wird sofort gegessen): Speisekarte Casale
  SIL.data.menu = {
    casale: [
      { id: 'pizza', name: 'Pizza Margherita', price: 9.8, fx: { hunger: 80, mood: 8, thirst: -5 } },
      { id: 'spaghetti', name: 'Spaghetti Carbonara', price: 12.4, fx: { hunger: 85, mood: 9 } },
      { id: 'schnitzel', name: 'Wiener Schnitzel mit Pommes', price: 15.9, fx: { hunger: 95, mood: 10 } },
      { id: 'salat', name: 'Gemischter Salat', price: 7.5, fx: { hunger: 35, mood: 3 } },
      { id: 'spezi', name: 'Spezi 0,5 l', price: 3.9, fx: { thirst: 45, mood: 2 } },
      { id: 'tiramisu', name: 'Tiramisu', price: 6.2, fx: { hunger: 18, mood: 10, stress: -4 } }
    ],
    gasthof: [
      { id: 'gulasch', name: 'Tiroler Gröstl', price: 13.5, fx: { hunger: 90, mood: 8 } },
      { id: 'knoedel', name: 'Kasnocken / Knödel', price: 12.8, fx: { hunger: 85, mood: 9 } },
      { id: 'suppe', name: 'Frittatensuppe', price: 5.2, fx: { hunger: 30, mood: 4, stress: -3 } },
      { id: 'bier', name: 'Seidel Bier (0,5 l)', price: 4.4, fx: { thirst: 25, mood: 6, stress: -8 } },
      { id: 'radler', name: 'Radler', price: 4.2, fx: { thirst: 40, mood: 4, stress: -4 } },
      { id: 'strudel', name: 'Apfelstrudel', price: 5.9, fx: { hunger: 20, mood: 9 } }
    ],
    cafe: [
      { id: 'melange', name: 'Melange', price: 4.1, fx: { thirst: 15, energy: 6, mood: 4 } },
      { id: 'kakao', name: 'Heiße Schokolade', price: 4.3, fx: { thirst: 15, mood: 8, stress: -3 } },
      { id: 'torte', name: 'Sachertorte', price: 5.6, fx: { hunger: 22, mood: 10 } },
      { id: 'toast', name: 'Schinken-Käse-Toast', price: 6.4, fx: { hunger: 45, mood: 3 } },
      { id: 'apfelsaft', name: 'Apfelsaft gespritzt', price: 3.2, fx: { thirst: 45, mood: 2 } }
    ],
    bar: [
      { id: 'bierb', name: 'Seidel Bier', price: 4.6, fx: { thirst: 25, mood: 6, stress: -9 } },
      { id: 'weinschorle', name: 'Weißer Spritzer', price: 4.2, fx: { thirst: 30, mood: 5, stress: -6 } },
      { id: 'jaeger', name: 'Obstler (2 cl)', price: 3.8, fx: { mood: 4, stress: -7, energy: -2 } },
      { id: 'cola2', name: 'Cola', price: 3.6, fx: { thirst: 40, mood: 2 } },
      { id: 'nuesse', name: 'Salzstangerl & Nüsse', price: 3.0, fx: { hunger: 12 } }
    ],
    kino: [
      { id: 'popcorn', name: 'Popcorn', price: 4.5, fx: { hunger: 15, mood: 3 } },
      { id: 'cola3', name: 'Cola 0,4 l', price: 3.8, fx: { thirst: 40, mood: 2 } }
    ]
  };
  SIL.data.fuelPrice = 1.69; // €/l
})();
