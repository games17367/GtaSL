/* Orte / Einrichtungen in Sillian und Lienz: Name, Typ, Innenraum, Öffnungszeiten.
   Die Positionen stehen in js/maps/map_sillian.js bzw. map_lienz.js.
   Öffnungszeiten: Schlüssel = Wochentage (1=Mo … 7=So), Wert = Liste [von, bis]. hours:null = immer offen. */
(function () {
  'use strict';
  const SIL = window.SIL, U = SIL.util;
  const WEEK = (a, b) => { const o = {}; for (let d = 1; d <= 5; d++) o[d] = [a, b]; return o; };
  const mk = (...pairs) => pairs;
  const MF = (...r) => { const o = {}; for (let d = 1; d <= 5; d++) o[d] = r; return o; };

  const P = SIL.data.places = {
    bank: { name: 'Raiffeisenbank Sillian', short: 'Bank', kind: 'bank', icon: '€', interior: 'bank', color: '#f2c200', sign: 'Raiffeisenbank', hours: Object.assign(MF(['08:00', '12:30'], ['14:00', '16:00'])), addr: 'Marktplatz 10' },
    sparkasse: { name: 'Sparkasse Sillian', short: 'Sparkasse', kind: 'bank', icon: '€', interior: 'bank', color: '#d6232a', sign: 'Sparkasse', hours: MF(['08:00', '12:30'], ['14:00', '16:00']) },
    gemeinde: { name: 'Gemeindehaus Sillian', short: 'Gemeinde', kind: 'gov', icon: 'G', interior: 'gemeinde', color: '#8a6f4a', sign: 'Gemeindeamt', hours: MF(['08:00', '12:00']), addr: 'Sillian 86' },
    casale: { name: 'Restaurant & Pizzeria Casale', short: 'Casale', kind: 'food', icon: 'R', interior: 'restaurant', color: '#b5532f', sign: 'Pizzeria Casale', hours: { 1: [['11:30', '14:00'], ['17:30', '22:00']], 3: [['11:30', '14:00'], ['17:30', '22:00']], 4: [['11:30', '14:00'], ['17:30', '22:00']], 5: [['11:30', '14:00'], ['17:30', '23:00']], 6: [['11:30', '14:00'], ['17:30', '23:00']], 7: [['11:30', '14:00'], ['17:30', '22:00']] }, shop: 'casale' },
    spar: { name: 'SPAR Sillian', short: 'SPAR', kind: 'shop', icon: 'S', interior: 'shop', color: '#1f7a3a', sign: 'SPAR', shop: 'spar', hours: Object.assign(MF(['07:30', '18:30']), { 6: [['07:30', '17:00']] }), addr: 'Sillian 11' },
    billa: { name: 'BILLA Sillian', short: 'BILLA', kind: 'shop', icon: 'B', interior: 'shop', color: '#f2c200', sign: 'BILLA', shop: 'billa', hours: Object.assign(MF(['07:30', '19:15']), { 6: [['07:30', '18:00']] }), addr: 'Sillian 42b' },
    hofer: { name: 'HOFER Sillian', short: 'HOFER', kind: 'shop', icon: 'H', interior: 'shop', color: '#1b4fa0', sign: 'HOFER', shop: 'hofer', hours: Object.assign(MF(['08:00', '19:00']), { 6: [['08:00', '18:00']] }) },
    mpreis: { name: 'MPREIS Sillian', short: 'MPREIS', kind: 'shop', icon: 'M', interior: 'shop', color: '#d6232a', sign: 'MPREIS', shop: 'mpreis', hours: Object.assign(MF(['07:30', '19:30']), { 6: [['07:30', '18:00']] }), addr: 'Sillian 203d' },
    baeckerei: { name: 'Bäckerei Sillian', short: 'Bäckerei', kind: 'shop', icon: 'b', interior: 'bakery', color: '#c98a2a', sign: 'Bäckerei', shop: 'baeckerei', hours: Object.assign(MF(['06:00', '12:30'], ['14:30', '17:30']), { 6: [['06:00', '12:00']], 7: [['07:00', '10:00']] }) },
    apotheke: { name: 'Marien Apotheke', short: 'Apotheke', kind: 'shop', icon: '+', interior: 'pharmacy', color: '#2e9e5a', sign: 'Apotheke', shop: 'apotheke', hours: Object.assign(MF(['08:00', '12:30'], ['14:30', '18:00']), { 6: [['08:00', '12:00']] }) },
    kirche: { name: 'Pfarrkirche Maria Himmelfahrt', short: 'Kirche', kind: 'church', icon: '✝', interior: 'church', color: '#8f8a82', hours: null },
    arnbach_kirche: { name: 'Filialkirche Arnbach', short: 'Kirche Arnbach', kind: 'church', icon: '✝', interior: 'church', color: '#8f8a82', hours: null },
    feuerwehr: { name: 'Freiwillige Feuerwehr Sillian', short: 'Feuerwehr', kind: 'civic', icon: 'F', interior: 'feuerwehr', color: '#d92626', sign: 'Feuerwehr', hours: { 1: [['18:00', '21:00']], 2: [['18:00', '21:00']], 3: [['18:00', '21:00']], 4: [['18:00', '21:00']], 5: [['18:00', '21:00']], 6: [['08:00', '12:00']], 7: [['08:00', '12:00']] } },
    rotkreuz: { name: 'Rotes Kreuz & Bergrettung', short: 'Rettung', kind: 'civic', icon: '✚', interior: 'rotkreuz', color: '#d92626', sign: 'Rotes Kreuz', hours: null },
    polizei: { name: 'Polizeiinspektion Sillian', short: 'Polizei', kind: 'civic', icon: 'P', interior: 'polizei', color: '#1c4fb8', sign: 'Polizei', hours: null, addr: 'Am Gerberbach 203b' },
    schule: { name: 'Mittelschule Sillian', short: 'Schule', kind: 'school', icon: 'S', interior: 'schule', color: '#b88a3a', sign: 'Mittelschule', hours: MF(['07:00', '16:00']) },
    volksschule: { name: 'Volksschule Sillian', short: 'Volksschule', kind: 'school', icon: 'V', interior: 'schule', color: '#b88a3a', sign: 'Volksschule', hours: MF(['07:00', '15:00']) },
    bahnhof: { name: 'Bahnhof Sillian', short: 'Bahnhof', kind: 'transport', icon: 'Z', interior: 'bahnhof', color: '#8a3f2b', sign: 'Bahnhof Sillian', hours: null },
    omv: { name: 'OMV Tankstelle Arnbach', short: 'Tankstelle', kind: 'fuel', icon: 'T', interior: 'tankshop', color: '#1b4fa0', sign: 'OMV', shop: 'tankstelle', fuel: true, hours: { 1: [['06:00', '22:00']], 2: [['06:00', '22:00']], 3: [['06:00', '22:00']], 4: [['06:00', '22:00']], 5: [['06:00', '22:00']], 6: [['06:00', '22:00']], 7: [['07:00', '21:00']] }, addr: 'Arnbach 75' },
    tankstelle_ost: { name: 'Tankstelle Sillian-Ost', short: 'Tankstelle', kind: 'fuel', icon: 'T', interior: 'tankshop', color: '#d6232a', sign: 'Tankstelle', shop: 'tankstelle', fuel: true, hours: { 1: [['06:00', '21:00']], 2: [['06:00', '21:00']], 3: [['06:00', '21:00']], 4: [['06:00', '21:00']], 5: [['06:00', '21:00']], 6: [['06:00', '21:00']], 7: [['08:00', '20:00']] } },
    autohaus: { name: 'Autohaus Alpental', short: 'Autohaus', kind: 'garage', icon: 'A', interior: 'autohaus', color: '#1f5fb0', sign: 'Autohaus Alpental', hours: Object.assign(MF(['08:00', '18:00']), { 6: [['08:00', '13:00']] }), addr: 'Gewerbestraße 4' },
    werkstatt: { name: 'Egger Kfz-Werkstatt', short: 'Werkstatt', kind: 'garage', icon: 'W', interior: 'werkstatt', color: '#555', sign: 'Egger Kfz', shop: 'werkstatt', hours: { 1: [['06:00', '24:00']], 2: [['06:00', '24:00']], 3: [['06:00', '24:00']], 4: [['06:00', '24:00']], 5: [['06:00', '24:00']], 6: [['06:00', '24:00']], 7: [['06:00', '24:00']] } },
    alpenhotel: { name: 'Alpenhotel Weitlanbrunn', short: 'Alpenhotel', kind: 'hotel', icon: 'H', interior: 'hotel', color: '#7a5a3a', sign: 'Alpenhotel', hours: null },
    sporthotel: { name: 'Dolomitenresidenz Sporthotel', short: 'Sporthotel', kind: 'hotel', icon: 'H', interior: 'hotel', color: '#7a5a3a', sign: 'Sporthotel', hours: null },
    // Story-Orte (nicht betretbar, nur Schauplätze der Missionen)
    saegewerk: { name: 'Altes Sägewerk', short: 'Sägewerk', kind: 'story', icon: 'S', interior: null, color: '#6b4a2b', sign: 'Sägewerk', hours: null, closedMsg: 'Das alte Sägewerk liegt im Regen verlassen da. Hier gibt es gerade nichts zu tun.' },
    schrottplatz: { name: 'Hannes’ Schrottplatz', short: 'Schrottplatz', kind: 'story', icon: 'H', interior: null, color: '#7a5a3a', sign: 'Schrott Hannes', hours: null, closedMsg: 'Hannes ist nicht da – schau später wieder vorbei.' },
    zollhaus: { name: 'Altes Zollhaus', short: 'Zollhaus', kind: 'story', icon: 'Z', interior: null, color: '#5a6a5a', sign: 'Altes Zollhaus', hours: null, closedMsg: 'Das alte Zollhaus ist verriegelt.' },
    lagerhaus: { name: 'Altes Lagerhaus am Güterbahnhof', short: 'Lagerhaus', kind: 'story', icon: 'L', interior: null, color: '#555a60', sign: 'Lagerhaus', hours: null, closedMsg: 'Das Tor ist abgesperrt.' },
    parkdeck_lienz: { name: 'Parkdeck Altstadt Lienz', short: 'Parkdeck', kind: 'story', icon: 'P', interior: null, color: '#8a9096', sign: 'Parkdeck', hours: null, closedMsg: 'Das Parkdeck ist nur für Fahrzeuge – hier gibt es nichts zu erledigen.' },
    cafe_lienz: { name: 'Café Stadtplatz Lienz', short: 'Café Lienz', kind: 'story', icon: 'C', interior: null, color: '#b88a5a', sign: 'Café Stadtplatz', hours: null, closedMsg: 'Das Café ist heute reserviert.' },
    rathaus_lienz: { name: 'Rathaus Lienz', short: 'Rathaus', kind: 'story', icon: 'R', interior: null, color: '#6f4e37', sign: 'Rathaus Lienz', hours: null, closedMsg: 'Das Rathaus ist außerhalb von Veranstaltungen geschlossen.' },
    revier_lienz: { name: 'Polizeipräsidium Lienz', short: 'Präsidium', kind: 'story', icon: 'P', interior: null, color: '#2b4a7a', sign: 'Polizeipräsidium', hours: null, closedMsg: 'Der Eingang ist bewacht. Hier kommst du nicht einfach hinein.' },
    forstdepot: { name: 'Forstdepot', short: 'Forstdepot', kind: 'story', icon: 'F', interior: null, color: '#3f5a3f', sign: 'Forstdepot', hours: null, closedMsg: 'Das Forstdepot ist geschlossen.' },
    talstation: { name: 'Alte Bergstation / Aussichtspunkt', short: 'Bergstation', kind: 'lift', icon: '▲', interior: null, color: '#555', sign: 'Thurntaler', closedMsg: 'Die Gondelbahn ist im November wegen Revision geschlossen.' },
    puschtra: { name: 'Puschtra Alm', short: 'Alm', kind: 'food', icon: 'A', interior: null, color: '#7a5a3a', sign: 'Puschtra Alm', closedMsg: 'Saisonpause – die Alm hat zu.' },
    // Freizeit & Gastronomie (klein, dörflich)
    gasthof: { name: 'Gasthaus „Zum Alten Pass“', short: 'Gasthaus', kind: 'food', icon: 'G', interior: 'gasthof', color: '#8a5a2b', sign: 'Zum Alten Pass', hours: { 1: [['09:00', '23:30']], 2: [['09:00', '23:30']], 3: [['09:00', '23:30']], 4: [['09:00', '23:30']], 5: [['09:00', '25:00']], 6: [['09:00', '25:00']], 7: [['09:00', '21:00']] }, addr: 'Sillian 31', leisure: true },
    cafe: { name: 'Café Alpenrose', short: 'Café', kind: 'food', icon: 'C', interior: 'cafe', color: '#b04a6a', sign: 'Café Alpenrose', hours: { 1: [['07:30', '18:00']], 2: [['07:30', '18:00']], 3: [['07:30', '18:00']], 4: [['07:30', '18:00']], 5: [['07:30', '19:00']], 6: [['08:00', '19:00']], 7: [['09:00', '18:00']] }, leisure: true },
    bar: { name: 'Bar „Zum Stern“', short: 'Bar', kind: 'food', icon: 'B', interior: 'bar', color: '#3a3f6a', sign: 'Bar Zum Stern', hours: { 2: [['18:00', '24:00']], 3: [['18:00', '24:00']], 4: [['18:00', '25:00']], 5: [['18:00', '26:00']], 6: [['18:00', '26:00']], 7: [['17:00', '23:00']] }, leisure: true },
    kino: { name: 'Kino Sillian', short: 'Kino', kind: 'culture', icon: 'K', interior: 'kino', color: '#7a2a3a', sign: 'Kino', hours: { 3: [['16:30', '22:30']], 4: [['16:30', '22:30']], 5: [['16:30', '24:00']], 6: [['15:00', '24:00']], 7: [['15:00', '21:30']] }, leisure: true },
    disco: { name: 'Stadl-Disco Almrausch', short: 'Disco', kind: 'culture', icon: 'D', interior: 'disco', color: '#6a2a8a', sign: 'Almrausch', hours: { 5: [['22:00', '28:00']], 6: [['22:00', '28:00']] }, leisure: true, fee: 8 },
    bad: { name: 'Hallenbad Sillian', short: 'Hallenbad', kind: 'sport', icon: '~', interior: 'bad', color: '#2a8ab5', sign: 'Hallenbad', hours: { 2: [['14:00', '21:00']], 3: [['14:00', '21:00']], 4: [['14:00', '21:00']], 5: [['14:00', '21:00']], 6: [['10:00', '19:00']], 7: [['10:00', '18:00']] }, leisure: true, fee: 5 },
    home: { name: 'Zuhause', short: 'Zuhause', kind: 'home', icon: '⌂', interior: 'home', color: '#c8372d', hours: null },
    // Lienz
    firma: { name: 'Kroll Bau & Logistik – Büro', short: 'Kroll Büro', kind: 'work', icon: 'K', interior: 'buero', color: '#2d6cb5', sign: 'Kroll Bau & Logistik', hours: null },
    lager: { name: 'Kroll Lagerhalle', short: 'Lager', kind: 'work', icon: 'L', interior: 'lager', color: '#555', sign: 'Kroll Lager', hours: null },
    lienz_bahnhof: { name: 'Bahnhof Lienz', short: 'Bahnhof Lienz', kind: 'transport', icon: 'Z', interior: 'bahnhof', color: '#8a3f2b', sign: 'Bahnhof Lienz', hours: null },
    lienz_imbiss: { name: 'Imbiss „Zum Dolomitenblick“', short: 'Imbiss', kind: 'food', icon: 'I', interior: 'imbiss', color: '#c98a2a', sign: 'Imbiss', shop: 'imbiss', hours: MF(['06:30', '17:00']) }
  };

  // Wochentag 1..7, minute 0..1439. Zeiten über 24:00 gelten bis in die Nacht des Folgetags (z. B. '26:00' = 02:00).
  SIL.isOpen = function (placeId, wd, min) {
    const p = P[placeId];
    if (!p) return true;
    if (p.hours === undefined || p.hours === null) return true;
    const slots = p.hours[wd] || [];
    for (const [a, b] of slots) if (min >= U.parseHM(a) && min < U.parseHM(b)) return true;
    const prev = p.hours[wd === 1 ? 7 : wd - 1] || [];
    for (const [a, b] of prev) if (U.parseHM(b) > 1440 && min + 1440 < U.parseHM(b)) return true;
    return false;
  };
  const hh = t => { const m = U.parseHM(t); return String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
  SIL.hoursText = function (placeId) {
    const p = P[placeId];
    if (!p || p.hours == null) return 'durchgehend';
    const parts = [];
    for (let d = 1; d <= 7; d++) { const s = p.hours[d]; parts.push(U.WD[d - 1] + ' ' + (s && s.length ? s.map(x => hh(x[0]) + '–' + hh(x[1])).join(', ') : 'geschlossen')); }
    return parts.join(' · ');
  };
})();
