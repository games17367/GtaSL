/* Innenräume als ASCII-Tilemaps (40 px pro Kachel).
   # Wand  . Boden  , Teppich  D Tür (Ausgang)  C Theke  S Regal  T Tisch/Bank  c Stuhl  P Pflanze  N NPC-Platz
   B Bett  F Kühlschrank  K Herd/Küche  W Dusche  L WC/Waschbecken  Z Sofa  A Automat/Computer  R Treppe  X Spezialobjekt  a Altar */
(function () {
  'use strict';
  const SIL = window.SIL;
  const T = SIL.data.interiorTemplates = {
    home: {
      title: 'Zuhause', floor: ['#d9c7a5', '#a8806a'], wall: '#8c6f55', exitChar: 'D', xKind: 'family',
      rows: [
        '########################',
        '#KKFFS.#WWL.#,,,,,,,,,,#',
        '#......#....#,B,,,,,B,,#',
        '#.....N......,,,,,,,,,,#',
        '#......#....#,,,,,,,,,,#',
        '#TXXT...#####,,,,,,,,,,#',
        '#cccc.......#####.######',
        '#...........#,,B,,,,B,,#',
        '#....ZZ.....#,,,,,,,,,,#',
        '#............,,,,,,,,,,#',
        '#...........#,,,,,,,,,,#',
        '#PP.......R.#,,,,,,,,,,#',
        '#...........#,,,,,,,,,,#',
        '#####D##################'
      ]
    },
    keller: {
      title: 'Keller', floor: ['#8f8a82', '#8f8a82'], wall: '#5b5750', exitChar: 'R', xKind: 'safe',
      rows: [
        '################',
        '#TT........TT.R#',
        '#..............#',
        '#..TT..XX..TT..#',
        '#..............#',
        '#P............P#',
        '################'
      ]
    },
    shop: {
      title: 'Geschäft', floor: ['#e6e2d6', '#e6e2d6'], wall: '#7b8a8f', exitChar: 'D',
      rows: [
        '################',
        '#SSSSSSSSSSSSSS#',
        '#..............#',
        '#.SS.SS.SS.SS..#',
        '#.SS.SS.SS.SS..#',
        '#..............#',
        '#.SS.SS.SS.SS..#',
        '#..N...........#',
        '#CCCCC.........#',
        '#..............#',
        '########D#######'
      ]
    },
    bakery: {
      title: 'Bäckerei', floor: ['#e8d6b0', '#e8d6b0'], wall: '#a8744a', exitChar: 'D',
      rows: [
        '############',
        '#SSSSSS....#',
        '#..N.......#',
        '#CCCCC.....#',
        '#..........#',
        '#.TT..TT...#',
        '#.cc..cc...#',
        '#..........#',
        '#####D######'
      ]
    },
    restaurant: {
      title: 'Restaurant', floor: ['#c9a67a', '#c9a67a'], wall: '#7a4a35', exitChar: 'D',
      rows: [
        '####################',
        '#CCCCCC............#',
        '#..N...............#',
        '#..................#',
        '#.cc..cc..cc..cc...#',
        '#.TT..TT..TT..TT...#',
        '#.cc..cc..cc..cc...#',
        '#..................#',
        '#.cc..cc..cc..cc...#',
        '#.TT..TT..TT..TT...#',
        '#.cc..cc..cc..cc...#',
        '#..................#',
        '#########D##########'
      ]
    },
    bank: {
      title: 'Bank', floor: ['#d8d6cf', '#d8d6cf'], wall: '#6d7f93', exitChar: 'D', xKind: 'vault',
      rows: [
        '################',
        '#A..A.........X#',
        '#...N..........#',
        '#.CCCCCC.......#',
        '#..............#',
        '#..TT......TT..#',
        '#..cc......cc..#',
        '#..............#',
        '#..............#',
        '#######D########'
      ]
    },
    office: {
      title: 'Amtsraum', floor: ['#d3cdb9', '#a9b4a3'], wall: '#77806f', exitChar: 'D',
      rows: [
        '################',
        '#SS..........SS#',
        '#...N..........#',
        '#.CCCCCC.......#',
        '#..............#',
        '#..TT......TT..#',
        '#..cc......cc..#',
        '#..............#',
        '#P............P#',
        '#######D########'
      ]
    },
    church: {
      title: 'Kirche', floor: ['#bdb5a4', '#9c2f2f'], wall: '#8a8272', exitChar: 'D',
      rows: [
        '##############',
        '#P....aa....P#',
        '#............#',
        '#..TTT..TTT..#',
        '#............#',
        '#..TTT..TTT..#',
        '#............#',
        '#..TTT..TTT..#',
        '#............#',
        '#..TTT..TTT..#',
        '#............#',
        '######D#######'
      ]
    },
    station: {
      title: 'Bahnhof', floor: ['#cfcabb', '#cfcabb'], wall: '#8a3f2b', exitChar: 'D',
      rows: [
        '##############',
        '#..N.....XX..#',
        '#CCCCC.......#',
        '#............#',
        '#.TT....TT...#',
        '#............#',
        '#P..........P#',
        '######D#######'
      ]
    },
    lager: {
      title: 'Lagerhalle', floor: ['#a7a69e', '#a7a69e'], wall: '#6e7378', exitChar: 'D', xKind: 'crate',
      rows: [
        '####################',
        '#SSSSSS....SSSSSS..#',
        '#..................#',
        '#.TTT..TTT..TTX....#',
        '#..................#',
        '#.TTT..TTT..TTT....#',
        '#..................#',
        '#N.................#',
        '#..................#',
        '#########D##########'
      ]
    },
    gasthof: {
      title: 'Gasthof', floor: ['#a98558', '#d8b57a'], wall: '#6a4326', exitChar: 'D', xKind: 'bowl',
      rows: [
        '######################',
        '#CCCCCC.....#XXXXXXXX#',
        '#..N........#,,,,,,,,#',
        '#............,,,,,,,,#',
        '#.cc..cc..cc.#,,,,,,,#',
        '#.TT..TT..TT.#,,,,,,,#',
        '#.cc..cc..cc.#,,,,,,,#',
        '#.g..g..g..g.#,,,,,,,#',
        '#.cc..cc..cc.#,,,,,,,#',
        '#.TT..TT..TT.#,,,,,,,#',
        '#.cc..cc..cc.#,,,,,,,#',
        '#.g........g.#,,,,,,,#',
        '#P.........P.#,,,,,,,#',
        '#########D############'
      ]
    },
    cafe: {
      title: 'Café', floor: ['#e4d3b8', '#e4d3b8'], wall: '#8a4a5e', exitChar: 'D',
      rows: [
        '################',
        '#CCCCCC........#',
        '#..N...........#',
        '#..............#',
        '#.cc..cc..cc...#',
        '#.TT..TT..TT...#',
        '#.cc..cc..cc...#',
        '#.g....g....g..#',
        '#P............P#',
        '#######D########'
      ]
    },
    bar: {
      title: 'Bar', floor: ['#4a3a34', '#4a3a34'], wall: '#2e2a40', exitChar: 'D', xKind: 'darts', xKinds: { Y: 'chess', J: 'jukebox' },
      rows: [
        '##############',
        '#CCCCCCC.J..X#',
        '#..N.........#',
        '#.........Y..#',
        '#.cc..cc.....#',
        '#.TT..TT..g..#',
        '#.cc..cc.....#',
        '#.g......g...#',
        '#P..........P#',
        '######D#######'
      ]
    },
    kino: {
      title: 'Kino', floor: ['#b9a58c', '#7a2a3a'], wall: '#3a2a30', exitChar: 'D', xKind: 'screen', gDraw: 'cinema',
      rows: [
        '################',
        '#XXXXXXXXXXXXXX#',
        '#,,,,,,,,,,,,,,#',
        '#,g,g,g,g,g,g,,#',
        '#,,,,,,,,,,,,,,#',
        '#,g,g,g,g,g,g,,#',
        '#,,,,,,,,,,,,,,#',
        '#,g,g,g,g,g,g,,#',
        '#,,,,,,,,,,,,,,#',
        '#######.########',
        '#CCCCC.........#',
        '#..N...........#',
        '#P............P#',
        '#######D########'
      ]
    },
    disco: {
      title: 'Disco', floor: ['#2a2535', '#3a2f55'], wall: '#201a2e', exitChar: 'D', xKind: 'dance', floorFx: 'disco',
      rows: [
        '##################',
        '#XXXX.......CCCCC#',
        '#..............N.#',
        '#..,,,,,,,,,,,...#',
        '#..,g,,g,,,g,,...#',
        '#..,,,,,,,,,,,...#',
        '#..,g,,,,g,,,g...#',
        '#..,,,,,,,,,,,...#',
        '#.g............g.#',
        '#P..cc....cc...P.#',
        '#...TT....TT.....#',
        '########D#########'
      ]
    },
    bad: {
      title: 'Hallenbad', floor: ['#cfd8dc', '#cfd8dc'], wall: '#2a6a85', exitChar: 'D', xKind: 'pool', gDraw: 'deck',
      rows: [
        '####################',
        '#CCCCC.........WWLL#',
        '#..N...............#',
        '#..................#',
        '#..XXXXXXXXXXXXXX..#',
        '#..XXXXXXXXXXXXXX..#',
        '#g.XXXXXXXXXXXXXX.g#',
        '#..XXXXXXXXXXXXXX..#',
        '#..................#',
        '#P.g............g.P#',
        '########D###########'
      ]
    }
  };

  T.autohaus = {
    title: 'Autohaus Alpental', floor: ['#d8d6d0', '#c4c2bc'], wall: '#2a4a7a', exitChar: 'D', xKind: 'showcar',
    rows: [
      '########################',
      '#CCCC.....P........P...#',
      '#.N....................#',
      '#......................#',
      '#..XX....XX....XX...XX.#',
      '#......................#',
      '#......................#',
      '#..XX....XX....XX...XX.#',
      '#......................#',
      '#P....................P#',
      '###########D############'
    ]
  };

  // Zuordnung Orts-Interior-ID → Vorlage + Texte
  SIL.data.interiors = {
    home: { t: 'home' }, keller: { t: 'keller' },
    shop: { t: 'shop' }, bakery: { t: 'bakery' }, restaurant: { t: 'restaurant' }, bank: { t: 'bank' },
    gemeinde: { t: 'office', look: 'Aktenschränke und Formulare. Hier geht es um Meldezettel, Müllgebühren und Bauansuchen.' },
    polizei: { t: 'office', look: 'Fahndungsaushänge, Funkgerät, eine Kaffeemaschine. Es riecht nach Papier.' },
    feuerwehr: { t: 'office', look: 'Helme, Schläuche, Einsatzpläne der Freiwilligen Feuerwehr Sillian.' },
    rotkreuz: { t: 'office', look: 'Verbandskästen und eine Trage – das Rote Kreuz hält alles bereit.' },
    schule: { t: 'office', look: 'Schulgang der Mittelschule: Spinde, Stundenpläne, Kreidegeruch.' },
    volksschule: { t: 'office', look: 'Bunte Kinderzeichnungen hängen an den Wänden.' },
    autohaus: { t: 'autohaus', look: 'Glänzende Ausstellungsfahrzeuge, Prospekte und ein Duft nach Neuwagen.' }, apotheke: { t: 'shop' }, werkstatt: { t: 'office', look: 'Reifenstapel, Öl und ein Radio mit Schlagern.' },
    hotel: { t: 'office', look: 'Rezeption mit Schlüsselbrett und Prospekten.' }, sporthotel: { t: 'office', look: 'Skiständer und eine Wanderkarte der Region.' },
    talstation: { t: 'office', look: 'Liftkarten, Pistenplan, Skipässe.' }, puschtra: { t: 'office', look: 'Infos zur Region Hochpustertal.' },
    kirche: { t: 'church' }, station: { t: 'station' }, tank: { t: 'bakery' },
    firma: { t: 'office', look: 'Kroll Bau & Logistik – Ordner, Lieferscheine, ein Tisch voller Pläne.' },
    lager: { t: 'lager', look: 'Paletten und Regale. Manches steht erstaunlich ordentlich beschriftet.' },
    imbiss: { t: 'bakery' }, gasthof: { t: 'gasthof', look: 'Holzvertäfelung, Hirschgeweihe und der Duft von Gröstl.' }, cafe: { t: 'cafe' }, bar: { t: 'bar' }, kino: { t: 'kino' }, disco: { t: 'disco' }, bad: { t: 'bad' }, pharmacy: { t: 'shop' }, church: { t: 'church' }, bahnhof: { t: 'station' }, tankshop: { t: 'bakery' }, buero: { t: 'office', look: 'Kroll Bau & Logistik – Ordner, Lieferscheine, ein Tisch voller Pläne.' }
  };
})();
