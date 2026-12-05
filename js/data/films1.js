/* Kinofilme 1–3 (fiktiv, selbst gezeichnet): Heimatkrimi, Liebeskomödie, Kinderfilm. Format siehe js/game/film.js */
(function () {
  'use strict';
  const D = SIL.filmData = SIL.filmData || {};
  const a = (k, x, y, s, p, e) => Object.assign({ k, x, y, s, p }, e || {});
  const S = (at, who, text, dur) => [at, who, text, dur || 3.6];

  /* ===== 1. Der Wildschütz vom Villgratental ===== */
  D.wildschuetz = {
    id: 'wildschuetz', title: 'Der Wildschütz vom Villgratental', genre: 'Heimatkrimi', tag: 'Ein Fall für Förster Hias', music: 'f_western', shots: [
      { d: 16, bg: 'alm', o: { tod: 0.05 }, fx: [['fog', 0.7]], amb: 'birds', cam: [1, 1.12, 0, -30],
        a: [a('p:hias', 80, 410, 2, 'walk', { x2: 380, dur: 15 }), a('dog', 20, 412, 1.4, 'walk', { x2: 330, dur: 15 })],
        sub: [S(1, '–', 'Villgratental. Ein Morgen im Herbst.', 3.5), S(6, 'Hias', 'Der Nebel liegt heut tief, Waldi.', 3.5), S(10.5, 'Hias', 'Aber irgendwer war vor uns da ...', 4)], s: [[7, 'bark']] },
      { d: 16, bg: 'forest', o: { tod: 0.35, scroll: 0 }, amb: 'forest', cam: [1.05, 1.25, 0, -60],
        a: [a('deer', 600, 395, 1.5, 'idle', { f: true }), a('trap', 330, 410, 2.2, 'idle'), a('p:hias', 80, 410, 2, 'walk', { x2: 250, dur: 7, t1: 7 }), a('p:hias', 250, 410, 2, 'point', { t0: 7 }), a('dog', 190, 412, 1.4, 'idle')],
        sub: [S(7.5, 'Hias', 'Eine Schlinge! Schon die dritte diesen Monat.', 4), S(12, 'Hias', 'Das war kein Hunger. Das war Absicht.', 3.8)], s: [[7, 'creak'], [13, 'wood']] },
      { d: 16, bg: 'dorf', o: { tod: 0.1 }, amb: 'birds', cam: [1.05, 1, -20, 0],
        a: [a('p:hias', 220, 420, 2, 'idle'), a('p:burgi', 430, 420, 2, 'idle', { f: true }), a('dog', 300, 424, 1.3, 'idle')],
        sub: [S(1, 'Burgi', 'Hias, die Leut reden. Nachts hört man Schüsse am Hochkogel.', 4.4), S(6, 'Hias', 'Schüsse? Die Jagd ist doch seit Wochen zu.', 3.6), S(10, 'Burgi', 'Eben. Und der Fremde im Gasthaus stellt zu viele Fragen.', 4.5)], s: [[0.5, 'cowbell']] },
      { d: 18, bg: 'inn', o: { tod: 0.8 }, amb: 'crowd', light: '255,200,120', mood: 0.2,
        a: [a('p:sepp', 640, 395, 2, 'idle', { f: true }), a('beer', 560, 306, 1.6), a('p:fremder', 250, 400, 2, 'sit', { f: false }), a('p:hias', -40, 405, 2, 'walk', { x2: 420, dur: 4, t1: 4 }), a('p:hias', 420, 405, 2, 'idle', { t0: 4 })],
        sub: [S(4.5, 'Sepp', 'Hias! A Bier? Geht aufs Haus.', 3.2), S(8, 'Hias', 'Heut nicht, Sepp. Hast du was gehört vom Hochkogel?', 4), S(12.5, 'Sepp', 'Ich? Ich hör nur die Kasse klingeln.', 3.4), S(15.5, '–', 'Der Fremde hebt langsam den Blick.', 2.4)], s: [[4, 'door'], [13, 'clink']] },
      { d: 14, bg: 'road', o: { tod: 0.95 }, amb: 'night', cam: [1, 1.1, 0, 0], light: '120,150,255',
        a: [a('p:fremder', 60, 400, 2, 'walk', { x2: 700, dur: 13 }), a('lantern', 90, 350, 1.4, 'idle', { x2: 730, dur: 13 })],
        sub: [S(2, '–', 'Mitternacht. Der Fremde geht allein in den Wald.', 4), S(8, '–', 'Irgendwo heult ein Wolf.', 3)], s: [[7.5, 'wolf'], [3, 'step'], [4.5, 'step'], [6, 'step']] },
      { d: 18, bg: 'forest', o: { tod: 1, scroll: 0 }, fx: [['fireflies', 1]], amb: 'night', light: '90,120,230',
        a: [a('hochstand', 400, 330, 1.4, 'idle'), a('owl', 560, 190, 1.8, 'idle'), a('fox', 120, 410, 1.3, 'walk', { x2: 700, dur: 17 })],
        sub: [S(2, 'Hias', '(flüstert) Wer da nachts wildert, den erwisch ich.', 4), S(7, '–', 'Stunden vergehen. Der Mond wandert.', 3.5), S(13, 'Hias', 'Da! Was war das?', 3)], s: [[12.5, 'creak']] },
      { d: 14, bg: 'forest', o: { tod: 1, scroll: 0 }, shake: 1, shakeT: [4.2, 6], flash: [4.2], amb: 'night', light: '255,220,160',
        a: [a('deer', 120, 400, 1.6, 'run', { x2: 900, dur: 12, t0: 4.4 }), a('deer', 80, 400, 1.2, 'run', { x2: 900, dur: 12, t0: 4.8 }), a('hochstand', 300, 330, 1.4, 'idle')],
        sub: [S(4.6, 'Hias', 'EIN SCHUSS!', 2.6), S(8, 'Hias', 'Das kam vom Bach. Waldi, such!', 3.6)], s: [[4.2, 'shot'], [4.5, 'bark'], [9, 'bark']] },
      { d: 18, bg: 'forest', o: { tod: 1, scroll: 1 }, amb: 'heart', mood: 0.7, cam: [1.1, 1.1, 40, -40],
        a: [a('p:sepp', 820, 410, 2, 'run', { x2: -120, dur: 17, o: { top: '#2a2a2a', hat: 'muetze' } }), a('p:hias', 1000, 410, 2, 'run', { x2: -80, dur: 17 }), a('dog', 960, 412, 1.4, 'run', { x2: -100, dur: 17 })],
        sub: [S(2, 'Hias', 'Stehenbleiben! Förster!', 2.6), S(8, '–', 'Äste peitschen ihm ins Gesicht.', 3), S(13, 'Hias', 'Dort vorn ist die Klamm. Da kommt er nicht weiter!', 3.8)], s: [[0, 'step'], [1, 'step'], [2, 'step'], [3.5, 'step'], [5, 'step'], [10, 'bark']] },
      { d: 18, bg: 'cliff', o: { tod: 0.95 }, amb: 'wind', light: '100,130,230', cam: [1, 1.2, 0, -80],
        a: [a('p:sepp', 740, 205, 2, 'scared', { f: true, o: { top: '#2a2a2a', hat: 'muetze' } }), a('p:hias', 60, 250, 2, 'point'), a('lantern', 90, 215, 1.4, 'idle')],
        sub: [S(1.5, 'Hias', 'Schluss, Sepp. Ich erkenn deinen Gang.', 3.6), S(5.5, 'Sepp', 'Hias ... du verstehst das nicht.', 3.2), S(9, 'Sepp', 'Die Gäste wollten Hirschgulasch. Das Geld war so knapp.', 4.4), S(14, 'Hias', 'Dann hättest du die Preise erhöhen sollen.', 3.6)], s: [[0.5, 'wind'], [9, 'sting']] },
      { d: 14, bg: 'cliff', o: { tod: 0.95 }, amb: 'wind', light: '100,130,230',
        a: [a('p:sepp', 740, 205, 2, 'idle', { f: true, o: { top: '#2a2a2a', hat: 'muetze' } }), a('p:hias', 60, 250, 2, 'idle'), a('p:fremder', 130, 252, 2, 'wave', { o: { hat: null, top: '#2d4a2d' } })],
        sub: [S(1, 'Fremder', 'Wildhüter-Inspektion Tirol. Ich beobachte euer Tal seit Wochen.', 4.6), S(6.5, 'Hias', 'Du bist gar kein Tourist?', 3), S(9.5, 'Fremder', 'Nein. Aber das Gasthaus hat ein ausgezeichnetes Frühstück.', 4)], s: [[1, 'ding'], [10, 'laugh']] },
      { d: 16, bg: 'dorf', o: { tod: 0.05 }, amb: 'birds', mood: 0.4,
        a: [a('p:sepp', 300, 420, 2, 'carry', { o: { top: '#7a2a2a' } }), a('p:burgi', 520, 420, 2, 'idle', { f: true }), a('p:hias', 660, 420, 2, 'idle', { f: true }), a('dog', 580, 424, 1.3, 'idle')],
        sub: [S(1, 'Burgi', 'Und was kochst jetzt, Sepp?', 3), S(4.5, 'Sepp', 'Kasnocken. Vegetarisch. Und die Strafe zahl ich in Raten.', 4.4), S(10, 'Hias', 'Und für Waldi gibts einen Knochen. Vom Metzger.', 4)], s: [[1, 'cowbell'], [9, 'laugh']] },
      { d: 14, bg: 'alm', o: { tod: 0.4 }, amb: 'birds', cam: [1.05, 1.0, 0, 0],
        a: [a('p:hias', 330, 410, 2, 'idle'), a('dog', 270, 412, 1.4, 'idle'), a('deer', 620, 398, 1.6, 'idle', { f: true }), a('bird', 420, 120, 1.5, 'walk', { x2: 900, y2: 60, dur: 12 })],
        sub: [S(2, '–', 'Das Tal atmet wieder durch.', 3.4), S(7, 'Hias', 'Ende gut, Wild gut.', 3.5)], s: [[2, 'birds']] },
      { d: 7, card: { t: 'ENDE', sub: 'Der Wildschütz vom Villgratental' }, cut: true }
    ]
  };

  /* ===== 2. Zwei Tage Sommer ===== */
  D.sommer = {
    id: 'sommer', title: 'Zwei Tage Sommer', genre: 'Liebeskomödie', tag: 'Almluft kann gefährlich sein', music: 'f_romanze', shots: [
      { d: 16, bg: 'alm', o: { tod: 0.05 }, amb: 'birds', fx: [], cam: [1, 1.1, 0, 20],
        a: [a('p:lena', 80, 415, 2, 'walk', { x2: 330, dur: 8, t1: 8 }), a('p:lena', 330, 415, 2, 'scared', { t0: 8 }), a('cow', 600, 405, 2, 'idle', { f: true, bob: 2, amp: 2 })],
        sub: [S(1, 'Lena', 'Laut Karte müsste hier irgendwo eine Hütte sein ...', 4), S(6, 'Lena', 'Keine Hütte. Nur ... eine Kuh.', 3.4), S(10, 'Lena', 'Eine sehr große Kuh. Die mich ansieht.', 3.6)], s: [[8, 'moo'], [2, 'step'], [4, 'step']] },
      { d: 16, bg: 'alm', o: { tod: 0.08 }, amb: 'birds', mood: 0.2,
        a: [a('p:lena', 330, 415, 2, 'scared'), a('cow', 560, 405, 2, 'walk', { x2: 380, dur: 10, f: true }), a('p:tobias', 880, 412, 2, 'run', { x2: 520, dur: 5, t1: 5 }), a('p:tobias', 520, 412, 2, 'wave', { t0: 5, f: true })],
        sub: [S(1, 'Tobias', 'Entschuldigung! Die Rosi mag keine Fremden!', 3.6), S(6, 'Tobias', 'Oder sie mag dich zu sehr. Das ist schwer zu sagen.', 4), S(11, 'Lena', 'Ich bin Lena. Und ich suche die Gipfelhütte.', 3.8)], s: [[0.5, 'moo'], [4, 'step'], [11.5, 'laugh']] },
      { d: 16, bg: 'alm', o: { tod: 0.6, snow: false }, fx: [['rain', 1]], amb: 'rain', cam: [1, 1.15, 0, -30], tint: 'rgba(40,50,80,.25)',
        a: [a('p:lena', 80, 415, 2, 'run', { x2: 560, dur: 8 }), a('p:tobias', 20, 412, 2, 'run', { x2: 500, dur: 8 }), a('cow', 120, 405, 1.8, 'walk', { x2: 520, dur: 11 })],
        sub: [S(1, 'Tobias', 'Gewitter! Zu meiner Hütte, schnell!', 3.2), S(6, 'Lena', 'Und die Kuh?', 2.4), S(9, 'Tobias', 'Die ist wasserfest. Seit Geburt.', 3.4)], s: [[2, 'thunder'], [9, 'thunder']], flash: [2.2, 9.2] },
      { d: 18, bg: 'hut', o: { tod: 0.9 }, amb: 'fire', light: '255,170,90', fx: [['dust', 0.5]],
        a: [a('fire', 650, 340, 1.6, 'idle'), a('p:lena', 330, 395, 2, 'sit', { f: true }), a('p:tobias', 470, 395, 2, 'sit'), a('pot', 400, 280, 1.4, 'idle')],
        sub: [S(1, 'Lena', 'Du lebst hier oben ganz allein?', 3.2), S(5, 'Tobias', 'Mit achtzehn Kühen und einer Meinung.', 3.6), S(9.5, 'Lena', 'Welche Meinung?', 2.4), S(12.5, 'Tobias', 'Dass Wien furchtbar weit weg ist.', 3.6)], s: [[0, 'door'], [6, 'laugh'], [13.5, 'kiss']] },
      { d: 16, bg: 'hut', o: { tod: 1 }, amb: 'fire', light: '255,170,90', cam: [1, 1.25, 0, 40], mood: 0.1,
        a: [a('fire', 650, 340, 1.6, 'idle'), a('p:lena', 360, 395, 2, 'sit', { f: true }), a('p:tobias', 450, 395, 2, 'sit'), a('lantern', 520, 330, 1.3, 'idle', { f: true })],
        sub: [S(1.5, 'Lena', 'Ich wollte eigentlich nur ein Wochenende lang nachdenken.', 4), S(6.5, 'Tobias', 'Worüber?', 2), S(9, 'Lena', 'Über alles. Es ist jetzt ziemlich leise im Kopf.', 4), S(13, '–', 'Der Regen trommelt sanft aufs Dach.', 3)], s: [[13, 'sparkle']] },
      { d: 16, bg: 'alm', o: { tod: 0 }, amb: 'birds', fx: [['dust', 0.4]],
        a: [a('p:lena', 280, 415, 2, 'idle'), a('cow', 700, 405, 2, 'run', { f: true, x2: 880, dur: 14, t0: 3 }), a('p:tobias', 140, 412, 2, 'point')],
        sub: [S(1, 'Lena', 'Guten Morgen. Wo ist meine Karte?', 3.2), S(4.5, 'Tobias', 'Rosi! Gib die Karte her! ROSI!', 3.4), S(8.5, '–', 'Rosi galoppiert mit der Karte im Maul davon.', 3.8), S(13, 'Lena', 'Na gut. Dann bleibe ich eben.', 3)], s: [[3, 'moo'], [3.2, 'cowbell'], [4, 'cowbell'], [5, 'cowbell'], [13, 'laugh']] },
      { d: 18, bg: 'dorf', o: { tod: 0.45 }, fx: [['confetti', 0.8]], amb: 'crowd', mood: 0.8,
        a: [a('p:opa', 160, 420, 2, 'cheer'), a('p:resi', 280, 420, 2, 'wave'), a('beer', 420, 350, 2), a('balloon', 640, 300, 1.3, 'idle', { bob: 2, amp: 8 }), a('p:lena', 520, 420, 2, 'idle', { o: { top: '#2f6a4a', skin: '#f1c9a5' } }), a('p:tobias', 600, 420, 2, 'idle', { f: true })],
        sub: [S(1, 'Opa', 'Der Bub ist schüchtern. Das hat er von mir!', 3.6), S(5.5, 'Resi', 'Heut ist Kirchtag! Tanzen müssts ihr!', 3.6), S(10, 'Tobias', 'Ich tanz nicht. Ich trete nur auf Zehen.', 3.6), S(14, 'Lena', 'Das lässt sich üben.', 2.8)], s: [[1, 'laugh'], [6, 'cheer'], [14, 'sparkle']] },
      { d: 18, bg: 'dorf', o: { tod: 0.85 }, fx: [['fireflies', 1], ['confetti', 0.4]], amb: 'crowd', light: '255,200,150', mood: 0.9, cam: [1, 1.25, 0, 0],
        a: [a('p:lena', 360, 420, 2, 'cheer', { o: { top: '#2f6a4a' }, bob: 6, amp: 7, ph: 0 }), a('p:tobias', 460, 420, 2, 'cheer', { f: true, bob: 6, amp: 7, ph: 1 })],
        sub: [S(2, '–', 'Eine Ziehharmonika spielt. Die Zeit bleibt kurz stehen.', 4), S(8, 'Tobias', 'Au. Entschuldigung. Au.', 3), S(12, 'Lena', 'Mein linker Fuß verzeiht dir.', 3.4)], s: [[3, 'sparkle'], [8, 'laugh'], [13, 'cheer']] },
      { d: 14, bg: 'road', o: { tod: 0.1 }, amb: 'engine', cam: [1, 1.1, 0, -20],
        a: [a('truck', 300, 405, 1.5, 'idle', { o: { col: '#d8a020' } }), a('p:lena', 150, 418, 2, 'carry'), a('suitcase', 190, 418, 1.4)],
        sub: [S(1, '–', 'Sonntag. Der Bus fährt um zehn.', 3.2), S(5, 'Lena', 'Ich schreib dir. Versprochen.', 3.2), S(9, '–', 'Die Türen schließen sich.', 3)], s: [[0, 'honk'], [10, 'door'], [11, 'engine']] },
      { d: 14, bg: 'road', o: { tod: 0.1 }, amb: 'engine', cam: [1.05, 1, 0, 0], mood: 0.3,
        a: [a('truck', 380, 405, 1.5, 'idle', { x2: 900, dur: 13, f: false }), a('p:tobias', 40, 418, 2, 'run', { x2: 640, dur: 9 })],
        sub: [S(1.5, 'Tobias', 'WARTE! Lena!', 2.6), S(6, 'Tobias', 'Die Kuhglocke! Du hast die Kuhglocke vergessen!', 4), S(10.5, '–', 'Der Bus wird kleiner. Und kleiner.', 3)], s: [[1.5, 'honk'], [2, 'step'], [3, 'step'], [4, 'step'], [5, 'step']] },
      { d: 8, card: { t: 'Drei Wochen später ...', col: '#f2e8c8', size: 38 }, cut: true },
      { d: 20, bg: 'alm', o: { tod: 0.45 }, amb: 'birds', fx: [['fireflies', 0.3]], light: '255,210,160', mood: 0.9,
        a: [a('cow', 620, 405, 2, 'idle', { f: true }), a('p:tobias', 460, 412, 2, 'idle'), a('p:lena', 40, 418, 2, 'walk', { x2: 380, dur: 8 }), a('suitcase', 90, 418, 1.4, 'idle', { x2: 430, dur: 8 })],
        sub: [S(1, 'Lena', 'Ich hab gekündigt. Und gepackt. Und die Karte neu gedruckt.', 4.2), S(6.5, 'Tobias', 'Und Rosi hat dich vermisst.', 3.2), S(10.5, 'Lena', 'Nur Rosi?', 2.2), S(13, 'Tobias', 'Na gut. Auch ich ein klitzekleines bisschen.', 3.6), S(17, '–', 'Die Sonne geht hinter dem Hochkogel unter.', 3)], s: [[0.5, 'cowbell'], [11, 'moo'], [13.5, 'sparkle'], [17, 'fanfare']] },
      { d: 7, card: { t: 'ENDE', sub: 'Zwei Tage Sommer' }, cut: true }
    ]
  };

  /* ===== 3. Murmel, das große Abenteuer ===== */
  D.murmel = {
    id: 'murmel', title: 'Murmel, das große Abenteuer', genre: 'Kinderfilm', tag: 'Ein Murmeltier rettet den Winter', music: 'f_abenteuer', shots: [
      { d: 15, bg: 'alm', o: { tod: 0.05 }, amb: 'birds', fx: [['dust', 0.3]],
        a: [a('murmel', 380, 410, 2.4, 'sleep'), a('sign', 620, 420, 1.3, 'idle', { o: { text: 'MURMEL-BAU' } }), a('bird', 120, 120, 1.6, 'walk', { x2: 500, y2: 200, dur: 10 })],
        sub: [S(1, '–', 'Murmel schläft. Obwohl die Sonne längst scheint.', 3.8), S(5.5, 'Vogel', 'Murmel! Der Winter kommt! Aufwachen!', 3.6), S(10, 'Murmel', 'Noch fünf Minuten ... Zzz.', 3.2)], s: [[5.5, 'birds'], [11, 'bell']] },
      { d: 16, bg: 'alm', o: { tod: 0.1 }, amb: 'birds', mood: 0.2,
        a: [a('murmel', 300, 410, 2.4, 'hop', { x2: 380, dur: 12 }), a('p:kind', 640, 415, 1.8, 'wave', { f: true })],
        sub: [S(1, 'Murmel', 'Mein goldener Pfiff! Er ist weg!', 3.4), S(5, 'Kind', 'Ich helfe dir suchen, Murmel!', 3.2), S(9, 'Murmel', 'Ohne den Pfiff kann ich die anderen nicht vor dem Sturm warnen.', 4.4)], s: [[1, 'pop'], [5.5, 'good']] },
      { d: 16, bg: 'forest', o: { tod: 0.3, scroll: 0 }, amb: 'forest',
        a: [a('fox', 580, 410, 1.6, 'idle', { f: true }), a('murmel', 140, 410, 2.2, 'walk', { x2: 340, dur: 7, t1: 7 }), a('murmel', 340, 410, 2.2, 'idle', { t0: 7 }), a('p:kind', 60, 415, 1.8, 'walk', { x2: 250, dur: 7, t1: 7 }), a('p:kind', 250, 415, 1.8, 'idle', { t0: 7 })],
        sub: [S(1, 'Fuchs', 'Einen goldenen Pfiff? Den hab ich gesehen. Ganz bestimmt.', 4.2), S(6, 'Murmel', 'Wo denn?', 2), S(8.5, 'Fuchs', 'Oben auf dem Gipfel. Folgt mir ...', 3.2), S(12, 'Kind', 'Der Fuchs grinst komisch. Pass auf, Murmel.', 3.6)], s: [[8.5, 'sting']] },
      { d: 18, bg: 'alm', o: { tod: 0.2 }, amb: 'wind', fx: [], cam: [1, 1.18, 0, 0],
        a: [a('goat', 560, 400, 1.9, 'eat', { f: true }), a('murmel', 140, 410, 2.2, 'hop', { x2: 380, dur: 12 }), a('p:kind', 60, 415, 1.8, 'walk', { x2: 300, dur: 12 }), a('fox', 20, 410, 1.5, 'run', { x2: 420, dur: 7 })],
        sub: [S(1, 'Ziege', 'Bäh! Wer stört mein Frühstück?', 3.2), S(5, 'Murmel', 'Hast du einen goldenen Pfiff gesehen?', 3.4), S(9.5, 'Ziege', 'Nein. Aber der Fuchs hat einen Sack voll glänzender Sachen.', 4.4), S(14, 'Kind', 'Der Sack! Hinterher!', 2.6)], s: [[1, 'moo'], [9.5, 'ding'], [14, 'bark']] },
      { d: 18, bg: 'alm', o: { tod: 0.15 }, amb: 'wind', mood: 0.5, cam: [1, 1.1, 20, -30],
        a: [a('fox', 40, 410, 1.6, 'run', { x2: 940, dur: 17 }), a('murmel', -80, 410, 2.2, 'hop', { x2: 840, dur: 17 }), a('p:kind', -170, 415, 1.8, 'run', { x2: 760, dur: 17 }), a('goat', -250, 400, 1.7, 'walk', { x2: 690, dur: 17 })],
        sub: [S(2, 'Fuchs', 'Ihr kriegt mich nie!', 2.4), S(6, 'Murmel', 'Wir haben vier Beine – und ein halbes!', 3.6), S(11, 'Ziege', 'Ich zähle nur drei.', 2.8), S(14.5, '–', 'Die Verfolgungsjagd führt hinauf ins Gebirge.', 3)], s: [[0, 'step'], [1, 'step'], [2, 'step'], [3, 'step'], [4, 'step'], [5, 'step'], [10, 'laugh']] },
      { d: 16, bg: 'forest', o: { tod: 0.75, scroll: 0 }, amb: 'forest', fx: [['fireflies', 0.8]], light: '140,160,230',
        a: [a('owl', 560, 215, 2.2, 'idle'), a('murmel', 300, 410, 2.2, 'idle'), a('p:kind', 190, 415, 1.8, 'idle'), a('goat', 420, 400, 1.7, 'idle')],
        sub: [S(1, 'Eule', 'Uhu. Ihr jagt dem Fuchs hinterher?', 3.2), S(5, 'Murmel', 'Er hat meinen goldenen Pfiff gestohlen!', 3.2), S(9, 'Eule', 'Gestohlen? Oder ausgeliehen, weil ihn niemand besuchen kommt?', 4.4), S(14, 'Kind', 'Hm ... daran hab ich nicht gedacht.', 2.8)], s: [[1, 'birds'], [9, 'sparkle']] },
      { d: 18, bg: 'forest', o: { tod: 0.5, scroll: 0 }, fx: [['rain', 0.8]], amb: 'rain', tint: 'rgba(40,60,90,.2)', mood: 0.5,
        a: [a('cow', 420, 408, 2.3, 'walk', { f: true, x2: 520, dur: 15 }), a('murmel', 180, 410, 2.2, 'hop', { x2: 400, dur: 6 }), a('p:kind', 100, 415, 1.8, 'walk', { x2: 340, dur: 7 })],
        sub: [S(1, 'Kind', 'Der Bach ist über die Ufer getreten! Wie kommen wir rüber?', 4.2), S(6, 'Kuh', 'Muh. Aufsteigen. Ich bring euch trockenen Fußes hinüber.', 4.2), S(11, 'Murmel', 'Danke, Rosi! Du bist die beste Brücke der Welt!', 3.6), S(15, '–', 'Das Wasser rauscht, aber alle kommen heil ans andere Ufer.', 2.6)], s: [[0, 'rain'], [6, 'moo'], [8, 'splash'], [11, 'good'], [14, 'cowbell']] },
      { d: 18, bg: 'cliff', o: { tod: 0.15 }, amb: 'wind', cam: [1, 1.15, 0, -60],
        a: [a('fox', 740, 205, 1.6, 'idle', { f: true }), a('p:kind', 60, 250, 1.8, 'idle'), a('murmel', 140, 252, 2, 'idle'), a('goat', 200, 262, 1.7, 'idle')],
        sub: [S(1, 'Fuchs', 'Gut, gut. Hier ist der Pfiff.', 3), S(4.5, 'Murmel', 'Gib ihn zurück, Fuchs.', 2.8), S(8, 'Fuchs', 'Ich wollte nur, dass mich einmal jemand besucht.', 4.2), S(13, 'Kind', 'Dann hättest du doch fragen können!', 3.4)], s: [[1, 'ding'], [8, 'sparkle']] },
      { d: 18, bg: 'alm', o: { tod: 0.55, snow: true }, fx: [['snow', 1.4]], amb: 'wind', mood: 0.6, tint: 'rgba(180,200,230,.18)', cam: [1, 1.1, 0, 0],
        a: [a('murmel', 400, 410, 2.4, 'pfiff'), a('p:kind', 260, 415, 1.8, 'scared'), a('fox', 560, 410, 1.6, 'idle', { f: true }), a('goat', 700, 400, 1.7, 'idle', { f: true })],
        sub: [S(1, 'Kind', 'Der Schneesturm kommt! Schneller!', 3), S(5, 'Murmel', 'Ich pfeife jetzt, so laut ich kann!', 3.4), S(9.5, '–', 'Ein heller Pfiff hallt durch die Berge.', 3.4), S(14, '–', 'Überall im Tal hört man: Der Winter ist da.', 3.4)], s: [[0, 'wind'], [9.5, 'whoosh'], [10, 'sparkle'], [10.4, 'sparkle'], [10.8, 'sparkle']] },
      { d: 18, bg: 'alm', o: { tod: 0.3, snow: true }, fx: [['snow', 0.6]], amb: 'wind', mood: 0.5,
        a: [a('murmel', 200, 408, 1.5, 'walk', { x2: 120, dur: 12, o: { col: '#8a6a44' } }), a('murmel', 300, 408, 1.7, 'hop', { x2: 200, dur: 12 }), a('murmel', 420, 408, 1.6, 'walk', { x2: 340, dur: 12, o: { col: '#b08a60' } }), a('p:kind', 640, 415, 1.8, 'wave', { f: true })],
        sub: [S(1, 'Murmelkind', 'Wir haben den Pfiff gehört! Alle sind im Bau!', 3.6), S(6, 'Kind', 'Du hast es geschafft, Murmel.', 3), S(10, 'Murmel', 'Nein. WIR haben es geschafft.', 3.2), S(14, 'Fuchs', 'Darf ich ... auch rein?', 2.8)], s: [[6, 'good'], [14, 'laugh']] },
      { d: 16, bg: 'hut', o: { tod: 1, snow: true }, amb: 'fire', light: '255,170,90', mood: 0.6,
        a: [a('fire', 650, 340, 1.6, 'idle'), a('murmel', 380, 395, 2.4, 'sleep'), a('fox', 480, 398, 1.5, 'idle', { f: true }), a('p:kind', 220, 395, 1.8, 'sit'), a('cake', 330, 288, 1.6)],
        sub: [S(1, '–', 'Im warmen Bau gibt es Kuchen für alle.', 3.4), S(5.5, 'Fuchs', 'Entschuldige wegen dem Pfiff, Murmel.', 3.4), S(10, 'Murmel', 'Schon gut. Gute Nacht ... Zzz.', 3.4), S(13.5, '–', 'Draußen schneit es leise. Der Winter kann kommen.', 3)], s: [[5.5, 'sparkle'], [13.5, 'bell']] },
      { d: 7, card: { t: 'ENDE', sub: 'Murmel, das große Abenteuer' }, cut: true }
    ]
  };
})();
