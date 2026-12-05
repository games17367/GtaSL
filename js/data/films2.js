/* Kinofilme 4–6 (fiktiv, selbst gezeichnet): Thriller, Komödie, Science-Fiction. Format siehe js/game/film.js */
(function () {
  'use strict';
  const D = SIL.filmData = SIL.filmData || {};
  const a = (k, x, y, s, p, e) => Object.assign({ k, x, y, s, p }, e || {});
  const S = (at, who, text, dur) => [at, who, text, dur || 3.6];

  /* ===== 4. Schneefall ===== */
  D.schneefall = {
    id: 'schneefall', title: 'Schneefall', genre: 'Thriller', tag: 'Diese Nacht vergisst du nicht', music: 'f_thriller', shots: [
      { d: 16, bg: 'road', o: { tod: 1, snow: true }, fx: [['snow', 1.3]], amb: 'wind', light: '150,170,230', cam: [1, 1.1, 0, 0],
        a: [a('plow', 120, 405, 1.5, 'idle', { x2: 520, dur: 15 })],
        sub: [S(1, '–', 'Pass-Straße, kurz nach Mitternacht. Seit Stunden schneit es.', 4), S(6, 'Pfluger', '(Funk) Zentrale, hier Räumdienst Vier. Alles ruhig.', 4), S(11, 'Pfluger', 'Zu ruhig, ehrlich gesagt.', 3)], s: [[1, 'engine'], [5, 'engine'], [10, 'engine']] },
      { d: 16, bg: 'road', o: { tod: 1, snow: true }, fx: [['snow', 1.3], ['fog', 0.5]], amb: 'wind', light: '255,60,60', mood: 0.4,
        a: [a('car', 560, 410, 1.6, 'idle', { o: { col: '#444', lights: true } }), a('plow', -100, 405, 1.5, 'idle', { x2: 260, dur: 9 }), a('p:pfluger', 330, 412, 2, 'look', { t0: 9, o: {} })],
        sub: [S(1, 'Pfluger', 'Ein Auto. Mitten auf der Straße. Tür offen.', 3.8), S(6, 'Pfluger', 'Hallo? Ist da jemand?', 3), S(10.5, '–', 'Keine Antwort. Nur Fußspuren im Schnee.', 3.4)], s: [[2, 'engine'], [10, 'snowcrunch'], [11, 'snowcrunch'], [12, 'snowcrunch']] },
      { d: 18, bg: 'forest', o: { tod: 1, snow: true, scroll: 1 }, fx: [['snow', 1], ['fog', 0.8]], amb: 'wind', cam: [1.1, 1.1, 40, -50], mood: 0.6, light: '120,140,220',
        a: [a('p:pfluger', -60, 410, 2, 'walk', { x2: 700, dur: 17 }), a('lantern', -30, 355, 1.4, 'idle', { x2: 730, dur: 17 })],
        sub: [S(2, 'Pfluger', 'Die Spur führt direkt in den Wald.', 3.4), S(7, '–', 'Irgendwo knackt ein Ast.', 2.6), S(11, 'Pfluger', 'Wer läuft bei dem Wetter freiwillig da hinein?', 4)], s: [[2, 'snowcrunch'], [3, 'snowcrunch'], [4, 'snowcrunch'], [7, 'creak'], [12, 'sting']] },
      { d: 16, bg: 'alm', o: { tod: 1, snow: true, hut: true }, fx: [['snow', 1.3]], amb: 'wind', light: '255,190,110', cam: [1, 1.2, 0, -40],
        a: [a('p:pfluger', 120, 410, 2, 'walk', { x2: 440, dur: 10, t1: 10 }), a('p:pfluger', 440, 410, 2, 'look', { t0: 10 })],
        sub: [S(1, '–', 'Eine verlassene Almhütte. Im Fenster brennt Licht.', 3.6), S(6, 'Pfluger', 'Verlassen? Der Kamin raucht doch.', 3.2), S(11, '–', 'Er klopft. Drinnen wird es still.', 3.2)], s: [[10.5, 'knock'], [13.5, 'heart']] },
      { d: 18, bg: 'hut', o: { tod: 1, snow: true }, amb: 'fire', light: '255,150,70', mood: 0.5, cam: [1, 1.15, 0, 20],
        a: [a('fire', 650, 340, 1.6, 'idle'), a('p:fremder', 300, 396, 2, 'sit', { f: true }), a('suitcase', 400, 400, 1.4), a('p:pfluger', 780, 400, 2, 'walk', { x2: 560, dur: 4, f: true })],
        sub: [S(2, 'Fremder', 'Sie sind früh dran. Oder spät?', 3), S(6, 'Pfluger', 'Das Auto draußen gehört Ihnen.', 3.2), S(10, 'Fremder', 'Das Auto steckt fest. Wie ich.', 3.2), S(14, 'Pfluger', 'Und der Koffer da?', 2.6)], s: [[0, 'door'], [14, 'sting']] },
      { d: 18, bg: 'hut', o: { tod: 1, snow: true }, amb: 'heart', light: '255,150,70', mood: 0.8, shake: 0.4, shakeT: [12, 14], cam: [1.1, 1.4, 0, 60],
        a: [a('fire', 650, 340, 1.6, 'idle'), a('p:fremder', 300, 396, 2, 'scared', { f: true }), a('suitcase', 400, 400, 1.4), a('p:pfluger', 560, 400, 2, 'point', { f: true })],
        sub: [S(1.5, 'Pfluger', 'Das ist das goldene Kreuz aus der Kirche von Sillian.', 4.2), S(6.5, 'Fremder', 'Sie verstehen nicht. Ich muss es verkaufen.', 3.6), S(11, 'Pfluger', 'Nein. Ich verstehe sehr gut.', 3), S(14, '–', 'Dann beginnt der Berg zu grollen.', 3.4)], s: [[0.2, 'sting'], [12, 'boom'], [12.5, 'thunder']] },
      { d: 14, bg: 'hut', o: { tod: 1, snow: true }, amb: 'heart', light: '255,150,70', mood: 0.9, shake: 0.3,
        a: [a('fire', 650, 340, 1.6, 'idle'), a('p:fremder', 340, 396, 2, 'run', { x2: 560, dur: 4, f: false }), a('p:pfluger', 620, 400, 2, 'point', { f: true }), a('suitcase', 400, 400, 1.4)],
        sub: [S(1, 'Fremder', 'Aus dem Weg! Ich muss hier weg!', 2.8), S(4.5, 'Pfluger', 'Bei dem Sturm kommen Sie keine zehn Meter weit.', 3.6), S(9, '–', 'Draußen beginnt der Schnee von den Hängen zu rutschen.', 3.4)], s: [[0.5, 'door'], [4, 'sting'], [9, 'boom']] },
      { d: 16, bg: 'alm', o: { tod: 1, snow: true, hut: true }, fx: [['snow', 2]], amb: 'wind', shake: 1, flash: [2], light: '255,255,255', mood: 0.9,
        a: [a('p:fremder', 520, 410, 2, 'run', { x2: 80, dur: 6, t0: 1, f: true }), a('p:pfluger', 620, 410, 2, 'run', { x2: 200, dur: 6, t0: 1, f: true })],
        sub: [S(2, 'Pfluger', 'LAWINE! Raus hier!', 2.6), S(7, '–', 'Eine weiße Wand rollt das Tal herab.', 3.4), S(12, '–', 'Dann: Stille.', 2.6)], s: [[1.5, 'boom'], [2, 'thunder'], [3, 'whoosh'], [5, 'crash'], [11, 'heart']] },
      { d: 16, bg: 'road', o: { tod: 1, snow: true }, fx: [['snow', 0.8], ['dark', 0.2]], amb: 'wind', light: '255,170,40', mood: 0.5,
        a: [a('plow', -150, 405, 1.6, 'idle', { x2: 380, dur: 12 }), a('p:fremder', 600, 412, 2, 'scared', { f: true })],
        sub: [S(1.5, 'Pfluger', '(ruft) Halten Sie durch! Ich komme mit dem Pflug!', 4), S(7, '–', 'Die Schaufel schiebt den Schnee zur Seite.', 3.6), S(12, 'Fremder', 'Sie ... retten mich? Obwohl ich ...', 3.4)], s: [[0, 'engine'], [4, 'engine'], [8, 'whoosh'], [10, 'engine']] },
      { d: 16, bg: 'road', o: { tod: 0.95, snow: true }, fx: [['snow', 0.4]], amb: 'wind', light: '80,120,255', mood: 0.5,
        a: [a('car', 600, 410, 1.6, 'idle', { o: { col: '#1d3a8a', lights: true } }), a('p:hias', 520, 412, 2, 'idle', { f: true }), a('p:fremder', 420, 412, 2, 'idle'), a('p:pfluger', 280, 412, 2, 'idle')],
        sub: [S(1, 'Hias', 'Gut gemacht, Pfluger. Den Rest übernehme ich.', 3.6), S(5.5, 'Fremder', 'Das Kreuz ist im Koffer. Alles unversehrt.', 3.6), S(10, 'Pfluger', 'Dann wird Sillian Weihnachten doch wieder hell.', 4)], s: [[0.5, 'door'], [10, 'bell']] },
      { d: 14, bg: 'dorf', o: { tod: 0.2, snow: true }, fx: [['snow', 0.3]], amb: 'birds', light: '255,230,200', mood: 0.3,
        a: [a('p:pfluger', 360, 420, 2, 'idle'), a('snowman', 200, 420, 1.8), a('sign', 560, 424, 1.2, 'idle', { o: { text: 'FROHE WEIHNACHT' } })],
        sub: [S(1, '–', 'Am Morgen scheint die Sonne über dem Tal.', 3.4), S(5.5, 'Pfluger', 'Und ich dachte, es wäre eine ruhige Nacht.', 3.8), S(10, '–', 'Der Schnee glitzert. Als wäre nie etwas gewesen.', 3.4)], s: [[1, 'birds'], [10, 'sparkle']] },
      { d: 7, card: { t: 'ENDE', sub: 'Schneefall' }, cut: true }
    ]
  };

  /* ===== 5. Die Hüttenwirtin ===== */
  D.huettenwirtin = {
    id: 'huettenwirtin', title: 'Die Hüttenwirtin', genre: 'Komödie', tag: 'Auf der Alm da gibt\'s Ärger', music: 'f_komoedie', shots: [
      { d: 14, bg: 'alm', o: { tod: 0.1, hut: true }, amb: 'birds', mood: 0.3,
        a: [a('p:resi', 700, 410, 2, 'wave', { f: true }), a('sign', 560, 420, 1.4, 'idle', { o: { text: 'RESIS ALM' } }), a('goat', 240, 400, 1.9, 'eat'), a('cow', 160, 405, 1.8, 'idle')],
        sub: [S(1, '–', 'Resis Alm. Seit dreißig Jahren der beste Strudel der Welt.', 4), S(6, 'Resi', 'Heut kommen die Wanderer! Alles muss perfekt sein!', 4), S(11, 'Ziege', 'Mäh.', 2.2)], s: [[1, 'birds'], [11, 'moo']] },
      { d: 16, bg: 'kitchen', amb: 'fire', mood: 0.3,
        a: [a('pot', 300, 330, 2, 'idle'), a('p:resi', 420, 400, 2.1, 'carry'), a('p:opa', 620, 400, 2, 'idle', { f: true, bob: 3, amp: 2 })],
        sub: [S(1, 'Resi', 'Opa, rühr die Suppe! Nur rühren!', 3.4), S(5, 'Opa', 'Rühren. Jawohl. Rühren, rühren, rühren.', 3.6), S(9.5, '–', 'Die Suppe brodelt über. Opa schläft im Stehen ein.', 3.8), S(13, 'Resi', 'OPAAA!', 2.4)], s: [[9, 'fire'], [10, 'fall'], [13, 'crash']] },
      { d: 16, bg: 'alm', o: { tod: 0.1, hut: true }, amb: 'birds', mood: 0.4,
        a: [a('p:wanderer', 100, 412, 1.9, 'walk', { x2: 380, dur: 8 }), a('p:wandererin', 40, 412, 1.9, 'walk', { x2: 320, dur: 8 }), a('p:kind', 0, 412, 1.5, 'run', { x2: 460, dur: 7 }), a('p:resi', 700, 410, 2, 'wave', { f: true })],
        sub: [S(1, 'Wanderer', 'Vierzehn Kilometer, achthundert Höhenmeter!', 3.6), S(5, 'Wandererin', 'Ich will nur noch Kaiserschmarrn.', 3.2), S(9, 'Resi', 'Setzt euch! Das Essen kommt gleich!', 3.2), S(13, 'Kind', 'Mama, die Ziege frisst deinen Rucksack.', 3.4)], s: [[0.5, 'step'], [13, 'moo'], [14, 'laugh']] },
      { d: 18, bg: 'inn', o: { tod: 0.6 }, amb: 'crowd', mood: 0.5, light: '255,200,130',
        a: [a('p:wanderer', 200, 400, 2, 'sit'), a('p:wandererin', 320, 400, 2, 'sit'), a('p:kind', 440, 400, 1.6, 'sit'), a('p:resi', 640, 400, 2.1, 'carry', { x2: 520, dur: 5 }), a('beer', 600, 316, 1.6)],
        sub: [S(1, 'Resi', 'Zweimal Gulasch, einmal Strudel, ein Radler!', 3.8), S(6, 'Wanderer', 'Ich hab nur Wasser bestellt ...', 3.2), S(10, 'Resi', 'Wasser gibts vom Brunnen, Herr Doktor.', 3.4), S(14, '–', 'Hinter der Tür poltert es verdächtig.', 3)], s: [[1, 'clink'], [14, 'crash']] },
      { d: 16, bg: 'kitchen', amb: 'crowd', shake: 0.5, shakeT: [2, 8], mood: 0.8,
        a: [a('cow', 600, 405, 2.2, 'idle', { f: true, bob: 4, amp: 3 }), a('p:resi', 200, 400, 2, 'scared'), a('goat', 360, 400, 1.7, 'walk', { x2: 460, dur: 6 })],
        sub: [S(1, 'Resi', 'Die Rosi ist in der Küche!', 3), S(5, 'Resi', 'Und die Ziege auf dem Herd!', 3), S(9, '–', 'Ein Teller fällt. Und noch einer.', 3), S(12.5, 'Resi', 'Raus mit euch! Alle beide!', 3)], s: [[1, 'moo'], [3, 'glass'], [5, 'crash'], [9, 'glass'], [10, 'crash'], [13, 'laugh']] },
      { d: 16, bg: 'kitchen', amb: 'fire', mood: 0.5,
        a: [a('pot', 380, 330, 2.2, 'idle'), a('p:opa', 520, 400, 2, 'idle', { f: true }), a('p:resi', 250, 400, 2.1, 'point')],
        sub: [S(1, 'Resi', 'Opa, was kommt da in den Strudelteig?', 3.2), S(5, 'Opa', 'Eine Prise Liebe. Und ein winzig kleiner Schnaps.', 3.6), S(9.5, 'Resi', 'So ein Schnaps ist gar nicht winzig!', 3.2), S(13, 'Opa', 'Gut. Dann ein mittelgroßer.', 2.6)], s: [[1, 'pop'], [5, 'clink'], [9.5, 'laugh'], [13, 'laugh']] },
      { d: 14, bg: 'alm', o: { tod: 0.15, hut: true }, amb: 'crowd', mood: 0.8, shake: 0.3,
        a: [a('beer', 760, 400, 3.2, 'idle', { x2: 60, dur: 12 }), a('p:resi', 940, 412, 2, 'run', { x2: 240, dur: 12 }), a('p:opa', 1040, 412, 2, 'run', { x2: 340, dur: 12 })],
        sub: [S(1, 'Opa', 'Das Fass! Das Freibierfass rollt den Hang runter!', 3.8), S(6, 'Resi', 'Fang es! Ich zahl dir ein Seidel!', 3.2), S(10, '–', 'Das Fass poltert Richtung Tal.', 2.8)], s: [[0, 'wood'], [1.5, 'wood'], [3, 'wood'], [4.5, 'wood'], [6, 'wood'], [8, 'wood'], [11, 'crash']] },
      { d: 14, bg: 'alm', o: { tod: 0.2, hut: true }, amb: 'birds', mood: 0.7,
        a: [a('goat', 598, 268, 1.2, 'eat', { f: true, bob: 4, amp: 2 }), a('p:wanderer', 360, 412, 1.9, 'point'), a('p:kind', 460, 412, 1.5, 'cheer'), a('p:resi', 220, 410, 2, 'scared')],
        sub: [S(1, 'Kind', 'Mama! Die Ziege ist auf dem Dach!', 3), S(5, 'Wanderer', 'Das ist eine sehr zielstrebige Ziege.', 3.2), S(9, 'Resi', 'Roserl, komm runter! Sonst gibts keinen Strudel!', 3.8)], s: [[0.5, 'moo'], [5.5, 'laugh'], [10, 'moo']] },
      { d: 16, bg: 'alm', o: { tod: 0.2, hut: true }, amb: 'birds', mood: 0.7,
        a: [a('p:fremder', 120, 412, 2, 'walk', { x2: 420, dur: 5, t1: 5, o: { top: '#445', hat: 'muetze' } }), a('p:fremder', 420, 412, 2, 'look', { t0: 5, o: { top: '#445', hat: 'muetze' } }), a('p:resi', 700, 410, 2, 'scared', { f: true, t0: 7 })],
        sub: [S(1, 'Kontrolleur', 'Hygiene-Kontrolle des Landes Tirol. Guten Tag.', 4), S(6, 'Resi', 'Heute?! Ausgerechnet heute?!', 3), S(10, 'Kontrolleur', 'Ich sehe da eine Ziege auf dem Dach.', 3.6), S(13.5, 'Resi', 'Das ist ... Dekoration.', 3)], s: [[0.5, 'step'], [11, 'moo'], [14, 'laugh']] },
      { d: 18, bg: 'inn', o: { tod: 0.6 }, amb: 'crowd', mood: 0.8, light: '255,200,130',
        a: [a('p:fremder', 300, 400, 2, 'sit', { o: { top: '#445', hat: 'muetze' } }), a('cake', 440, 296, 2), a('p:resi', 600, 400, 2, 'wave', { f: true }), a('p:opa', 720, 400, 2, 'cheer', { f: true })],
        sub: [S(1, 'Resi', 'Zur Beruhigung: Strudel. Nach Hausrezept.', 3.6), S(5.5, '–', 'Der Kontrolleur nimmt einen Bissen. Stille.', 3.4), S(10, 'Kontrolleur', 'Das ... ist der beste Strudel meines Lebens.', 3.8), S(14.5, 'Opa', 'Hab ich doch gesagt!', 2.6)], s: [[6, 'pop'], [10, 'sparkle'], [14.5, 'cheer']] },
      { d: 16, bg: 'alm', o: { tod: 0.5, hut: true }, fx: [['confetti', 1]], amb: 'crowd', mood: 1,
        a: [a('p:resi', 300, 410, 2, 'cheer'), a('p:opa', 420, 410, 2, 'cheer', { f: true, bob: 6, amp: 6 }), a('p:wanderer', 520, 412, 1.9, 'cheer', { f: true }), a('p:wandererin', 600, 412, 1.9, 'cheer', { f: true }), a('goat', 700, 400, 1.8, 'eat', { f: true }), a('balloon', 160, 300, 1.2, 'idle', { bob: 2, amp: 8 })],
        sub: [S(1, 'Kontrolleur', 'Fünf Sterne! Mit Ziegenbonus!', 3.2), S(5, 'Resi', 'Dann gibts jetzt Freibier für alle!', 3.2), S(9.5, 'Wanderer', 'Ich bleibe noch eine Woche.', 3), S(13, '–', 'Und die Ziege frisst den Rucksack zu Ende.', 3)], s: [[1, 'cheer'], [5.5, 'fanfare'], [13, 'laugh']] },
      { d: 14, bg: 'alm', o: { tod: 0.7, hut: true }, fx: [['fireflies', 0.7]], amb: 'birds', light: '255,170,110', mood: 0.5,
        a: [a('p:resi', 360, 412, 2, 'idle'), a('p:opa', 450, 412, 2, 'sit', { f: true }), a('goat', 560, 402, 1.8, 'eat', { f: true }), a('cow', 170, 405, 1.8, 'idle')],
        sub: [S(1, '–', 'Am Abend wird es still auf Resis Alm.', 3.2), S(5, 'Resi', 'Morgen wird wieder alles schiefgehen, gell?', 3.2), S(9, 'Opa', 'Hoffentlich. Sonst wär\'s ja fad.', 3.4)], s: [[1, 'cowbell'], [9.5, 'laugh']] },
      { d: 7, card: { t: 'ENDE', sub: 'Die Hüttenwirtin' }, cut: true }
    ]
  };

  /* ===== 6. Orbit 7 ===== */
  D.orbit7 = {
    id: 'orbit7', title: 'Orbit 7', genre: 'Science-Fiction', tag: 'Hundert Kilometer über der Erde', music: 'f_scifi', shots: [
      { d: 16, bg: 'space', amb: 'space', cam: [1, 1.1, 0, 0],
        a: [a('module', 400, 230, 1.4, 'idle', { bob: 0.6, amp: 4 }), a('shuttle', -80, 120, 0.9, 'idle', { x2: 500, y2: 190, dur: 14 })],
        sub: [S(1, '–', 'Orbit 7. Die Raumstation über dem Alpenbogen.', 3.8), S(6, 'Kommandantin', 'Orbit 7, hier Fracht-Shuttle. Andockanflug läuft.', 4), S(11, 'Pilot', 'Gelb für Gelb. Alles im grünen Bereich.', 3.6)], s: [[5, 'zap'], [11, 'ding']] },
      { d: 14, bg: 'space', amb: 'engine', cam: [1, 1.25, 0, 0],
        a: [a('module', 520, 260, 1.4, 'idle'), a('shuttle', 120, 190, 1.2, 'thrust', { x2: 330, y2: 250, dur: 12 })],
        sub: [S(1, 'Pilot', 'Andocken in drei, zwei, eins ... sanfter Kontakt.', 3.6), S(6, '–', 'Metall schiebt sich in Metall. Die Haken rasten ein.', 3.6), S(10.5, 'Kommandantin', 'Willkommen auf Orbit 7. Es ist ein bisschen eng.', 3.4)], s: [[0.5, 'engine'], [7, 'clink'], [7.3, 'door'], [10.5, 'ding']] },
      { d: 16, bg: 'station', amb: 'space', light: '120,200,255', mood: 0.2,
        a: [a('p:kommandantin', 260, 380, 2, 'idle'), a('p:ingenieur', 440, 380, 2, 'idle', { f: true }), a('p:pilot', 620, 380, 2, 'idle', { f: true })],
        sub: [S(1, 'Kommandantin', 'Missionsbesprechung. Vier Wochen Wartung, dann Heimflug.', 4.4), S(6, 'Ingenieur', 'Und der Kaffee? Ich brauche den Kaffee.', 3.4), S(10, 'Pilot', 'Der Kaffee ist das Einzige, was schwerelos besser schmeckt.', 4), S(14, '–', 'Dann heult der Alarm.', 2.4)], s: [[1, 'ding'], [10, 'laugh'], [14, 'alarm']] },
      { d: 16, bg: 'station', o: { alarm: true }, amb: 'alarm', mood: 0.7, shake: 0.5, light: '255,60,60',
        a: [a('p:kommandantin', 260, 380, 2, 'point'), a('p:ingenieur', 440, 380, 2, 'scared', { f: true }), a('p:pilot', 620, 380, 2, 'look', { f: true })],
        sub: [S(1, 'Pilot', 'Asteroidenfeld! Hundertzwanzig Sekunden bis zum Einschlag!', 4.2), S(6, 'Kommandantin', 'Schilde hoch! Ingenieur, Reaktor auf Notstrom!', 4), S(11, 'Ingenieur', 'Der Reaktor will aber nicht!', 3.2)], s: [[0, 'alarm'], [4, 'sting'], [11, 'zap']] },
      { d: 16, bg: 'station', amb: 'space', light: '120,200,255', mood: 0.3,
        a: [a('p:ingenieur', 280, 380, 2, 'point'), a('p:kommandantin', 460, 380, 2, 'idle', { f: true }), a('p:pilot', 620, 380, 2, 'look', { f: true })],
        sub: [S(1, 'Ingenieur', 'Der Sensor zeigt etwas Großes. Sieben Kilometer entfernt.', 4), S(6, 'Pilot', 'Ein Satellit? Ein Wrack?', 2.8), S(9.5, 'Kommandantin', 'Es sind Trümmer. Und sie kommen direkt auf uns zu.', 3.8), S(14, '–', 'Das Licht an der Decke beginnt zu flackern.', 2)], s: [[1, 'zap'], [9.5, 'sting'], [14, 'alarm']] },
      { d: 18, bg: 'space', o: { earth: true }, amb: 'space', mood: 0.8, shake: 0.4, shakeT: [10, 16], flash: [11],
        a: [a('asteroid', 900, 90, 2.4, 'idle', { x2: -100, y2: 250, dur: 10 }), a('asteroid', 940, 200, 1.6, 'idle', { x2: -60, y2: 330, dur: 11 }), a('asteroid', 840, 300, 3, 'idle', { x2: 100, y2: 260, dur: 14 }), a('module', 400, 240, 1.4, 'idle', { bob: 0.6, amp: 3 })],
        sub: [S(1, '–', 'Gesteinsbrocken so groß wie Häuser rasen heran.', 3.6), S(6, 'Pilot', 'Kontakt in drei ... zwei ... eins ...', 3.2), S(11, '–', 'Der erste Treffer schlägt Funken.', 3.2), S(14.5, 'Kommandantin', 'Hüllenbruch im Modul vier!', 3)], s: [[6, 'whoosh'], [11, 'boom'], [11.2, 'crash'], [14.5, 'alarm']] },
      { d: 16, bg: 'station', o: { alarm: true }, amb: 'alarm', mood: 0.8, light: '255,60,60',
        a: [a('p:ingenieur', 300, 380, 2, 'point'), a('p:kommandantin', 460, 380, 2, 'point', { f: true })],
        sub: [S(1, 'Ingenieur', 'Die Außenhülle ist aufgerissen. Jemand muss raus und flicken.', 4.4), S(6, 'Kommandantin', 'Ich gehe. Du hältst die Verbindung.', 3.6), S(10.5, 'Ingenieur', 'Und wenn etwas schiefgeht?', 3), S(13.5, 'Kommandantin', 'Dann erzählst du es meinen Enkeln.', 3.4)], s: [[0, 'alarm'], [13.5, 'laugh']] },
      { d: 20, bg: 'space', o: { earth: true }, amb: 'heart', mood: 0.7, cam: [1, 1.15, 0, 0],
        a: [a('module', 400, 330, 1.6, 'idle'), a('p:kommandantin', 330, 190, 1.5, 'walk', { x2: 470, y2: 190, dur: 18, o: { hat: 'helmet' }, bob: 1, amp: 6 })],
        sub: [S(1.5, 'Kommandantin', 'Ich bin draußen. Die Erde ist ... unfassbar schön.', 4.2), S(7, 'Ingenieur', '(Funk) Konzentrier dich, Kommandantin!', 3.4), S(11.5, 'Kommandantin', 'Riss gefunden. Dichtmasse. Zehn Sekunden.', 3.6), S(16, '–', 'Das Metall glüht. Die Naht schließt sich.', 3.4)], s: [[1.5, 'sparkle'], [11.5, 'zap'], [12, 'zap'], [16, 'ding']] },
      { d: 16, bg: 'space', o: { earth: true }, amb: 'space', mood: 0.7, shake: 0.7, shakeT: [4, 10], flash: [4, 9],
        a: [a('module', 400, 330, 1.6, 'idle'), a('p:kommandantin', 470, 190, 1.5, 'scared', { o: { hat: 'helmet' } }), a('asteroid', 900, 40, 1.8, 'idle', { x2: 500, y2: 240, dur: 6 })],
        sub: [S(1, 'Pilot', 'Noch ein Brocken! Kommandantin, schnell zurück!', 3.6), S(6, 'Kommandantin', 'Der Schlauch klemmt! Ich schaffe das nicht!', 3.6), S(11, 'Pilot', 'Ich fliege dich raus. Festhalten!', 3.2)], s: [[1, 'whoosh'], [4, 'boom'], [9, 'boom'], [11, 'zap']] },
      { d: 18, bg: 'space', o: { earth: true }, amb: 'engine', mood: 0.9, cam: [1, 1.2, 0, 40],
        a: [a('shuttle', 100, 220, 1.4, 'thrust', { x2: 520, y2: 190, dur: 12 }), a('p:kommandantin', 520, 190, 1.4, 'cheer', { o: { hat: 'helmet' }, t0: 8 }), a('asteroid', 780, 330, 2, 'idle', { x2: -100, y2: 380, dur: 17 })],
        sub: [S(1, 'Pilot', 'Triebwerke volle Kraft. Ich greife dich ... jetzt!', 3.8), S(7, '–', 'Das Shuttle schrammt knapp am Felsen vorbei.', 3.4), S(12, 'Kommandantin', 'Drin! Ich bin drin! Luke zu!', 3.2), S(15, 'Pilot', 'Ich hab\'s dir gesagt: Kaffee schmeckt besser.', 3)], s: [[0.5, 'engine'], [7, 'whoosh'], [12, 'door'], [15, 'laugh']] },
      { d: 16, bg: 'station', amb: 'space', light: '120,200,255', mood: 0.7,
        a: [a('p:kommandantin', 260, 380, 2, 'cheer'), a('p:ingenieur', 440, 380, 2, 'cheer', { f: true }), a('p:pilot', 620, 380, 2, 'cheer', { f: true })],
        sub: [S(1, 'Ingenieur', 'Reaktor stabil. Hülle dicht. Alle am Leben.', 3.6), S(5.5, 'Kommandantin', 'Und die Fracht?', 2.6), S(8.5, 'Pilot', 'Zwei Tonnen Kaffee. Er hat es überstanden.', 3.6), S(13, '–', 'Auf der Erde geht gerade die Sonne auf.', 3)], s: [[1, 'ding'], [5, 'cheer'], [8.5, 'laugh'], [13, 'fanfare']] },
      { d: 7, card: { t: 'ENDE', sub: 'Orbit 7' }, cut: true }
    ]
  };
})();
