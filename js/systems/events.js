/* Veranstaltungen & Vereinsleben in Sillian (Kalender nach Datum/Wochentag).
   Spieltag 0 = Montag, 23.11.2026. Alle Veranstaltungen sind klein und dörflich.
   Felder: from/to in Minuten (über 1440 = nach Mitternacht), place (drinnen) oder spot (draußen),
   who = Wahrscheinlichkeit je Typ (Routinen), stay = [min,max] Verweildauer bei offenen Festen. */
(function () {
  'use strict';
  const SIL = window.SIL, U = SIL.util;
  const E = SIL.events = {};
  const T = (h, m) => h * 60 + (m || 0);

  const dateOf = day => new Date(2026, 10, 23 + day);
  const inRange = (d, m1, d1, m2, d2) => { const a = d.getMonth() * 100 + d.getDate(); return a >= m1 * 100 + d1 && a <= m2 * 100 + d2; };

  E.forDay = function (day) {
    const wd = (day % 7) + 1, d = dateOf(day), mo = d.getMonth(), dd = d.getDate(), out = [];
    const add = o => out.push(o);
    // ---- Vereinsleben (wöchentlich) ----
    if (wd === 1) add({ id: 'chor', name: 'Kirchenchor-Probe', place: 'kirche', from: T(19, 30), to: T(21, 0), sex: 'f', who: { pension: 0.45, eltern: 0.15, story: 0.1 }, hint: 'Montag ist Chorprobe in der Kirche.' });
    if (wd === 2) add({ id: 'kegel', name: 'Kegelabend', place: 'gasthof', from: T(19, 0), to: T(22, 0), who: { pendler: 0.35, jung: 0.3, landwirt: 0.2, story: 0.2 }, hint: 'Dienstag ist Kegelabend im Gasthof Zur Post.' });
    if (wd === 3) add({ id: 'ff', name: 'Feuerwehrübung', place: 'feuerwehr', from: T(19, 0), to: T(21, 0), sex: 'm', who: { jung: 0.4, pendler: 0.2, landwirt: 0.15 }, hint: 'Mittwochabend übt die Feuerwehr.' });
    if (wd === 4) add({ id: 'stammtisch', name: 'Stammtisch', place: 'gasthof', from: T(19, 30), to: T(23, 0), sex: 'm', who: { pension: 0.55, pendler: 0.35, landwirt: 0.4, story: 0.25 }, hint: 'Donnerstag ist Stammtisch im Gasthof.' });
    if (wd === 5) add({ id: 'kinoabend', name: 'Kinoabend', place: 'kino', from: T(20, 0), to: T(22, 30), who: { jung: 0.0, eltern: 0.0 }, info: true, hint: 'Freitag läuft im Kino die Spätvorstellung.' });
    if (wd === 5 || wd === 6) add({ id: 'disco', name: 'Disco Almrausch', place: 'disco', from: T(22, 0), to: T(26, 0), who: {}, info: true, hint: 'Am Wochenende ist Disco im Almrausch.' });
    if (wd === 7) add({ id: 'fruehschoppen', name: 'Frühschoppen', place: 'gasthof', from: T(11, 30), to: T(13, 30), who: {}, info: true, hint: 'Nach der Kirche gibt’s am Sonntag den Frühschoppen.' });
    // ---- Advent & Weihnachten ----
    const advent = inRange(d, 10, 27, 11, 20) && (wd === 6 || wd === 7);
    if (advent) add({ id: 'advent', name: 'Adventmarkt am Marktplatz', spot: 'spot:plaza', outdoor: true, from: wd === 6 ? T(14, 0) : T(12, 30), to: wd === 6 ? T(20, 0) : T(19, 0), stay: [70, 170], who: { pension: 0.6, eltern: 0.75, jung: 0.55, pendler: 0.45, schueler: 0.6, landwirt: 0.3, story: 0.4 }, market: true, hint: 'Auf dem Marktplatz ist Adventmarkt – Punsch und Kekse!' });
    if (mo === 11 && dd === 5) add({ id: 'krampus', name: 'Krampuslauf', spot: 'spot:plaza', outdoor: true, from: T(18, 20), to: T(20, 10), stay: [40, 90], who: { krampus: 1, jung: 0.5, schueler: 0.7, eltern: 0.35, pension: 0.1, pendler: 0.3, story: 0.1 }, hint: 'Heute Abend ist der Krampuslauf am Marktplatz.' });
    if (mo === 11 && dd === 6) add({ id: 'nikolaus', name: 'Nikolausbesuch', spot: 'spot:plaza', outdoor: true, from: T(16, 0), to: T(17, 15), stay: [30, 60], who: { eltern: 0.55, schueler: 0.2, pension: 0.3 }, hint: 'Heute kommt der Nikolaus auf den Marktplatz.' });
    if (mo === 11 && dd === 24) add({ id: 'christmette', name: 'Christmette', place: 'kirche', from: T(22, 0), to: T(23, 20), who: { pension: 0.7, eltern: 0.6, pendler: 0.5, jung: 0.4, landwirt: 0.6, schueler: 0.4, story: 0.5 }, hint: 'Heute Nacht ist die Christmette.' });
    if (mo === 11 && dd === 31) add({ id: 'silvester', name: 'Silvester am Marktplatz', spot: 'spot:plaza', outdoor: true, from: T(23, 0), to: T(25, 0), stay: [50, 90], who: { jung: 0.7, pendler: 0.4, schueler: 0.3, eltern: 0.2 }, hint: 'Zu Silvester trifft man sich auf dem Marktplatz.' });
    // ---- Sommer (Dorffeste) ----
    if (wd === 6 && mo === 5 && dd >= 24) add({ id: 'dorffest', name: 'Dorffest am Marktplatz', spot: 'spot:plaza', outdoor: true, from: T(15, 0), to: T(24, 0), stay: [90, 240], who: { pension: 0.5, eltern: 0.7, jung: 0.7, pendler: 0.6, schueler: 0.6, landwirt: 0.5, story: 0.4 }, market: false, hint: 'Heute ist Dorffest am Marktplatz.' });
    if (wd === 6 && mo === 6 && dd <= 7) add({ id: 'ffest', name: 'Feuerwehrfest', spot: 'front:feuerwehr', outdoor: true, from: T(14, 0), to: T(26, 0), stay: [90, 240], who: { pension: 0.4, eltern: 0.6, jung: 0.8, pendler: 0.6, schueler: 0.5, landwirt: 0.5, story: 0.4 }, hint: 'Heute ist Feuerwehrfest.' });
    if (mo === 7 && dd === 15) add({ id: 'kirchtag', name: 'Kirchtag (Maria Himmelfahrt)', spot: 'front:kirche', outdoor: true, from: T(10, 0), to: T(18, 0), stay: [60, 200], who: { pension: 0.7, eltern: 0.6, jung: 0.4, pendler: 0.5, schueler: 0.4, landwirt: 0.7, story: 0.5 }, hint: 'Heute ist Kirchtag.' });
    // Stay-Fenster auf die Planer-Felder abbilden
    return out;
  };

  /* ---------- Kino-Programm ---------- */
  const FILMS = [
    { id: 'wildschuetz', t: 'Der Wildschütz vom Villgratental', g: 'Heimatkrimi', len: 105 }, { id: 'sommer', t: 'Zwei Tage Sommer', g: 'Liebeskomödie', len: 98 },
    { id: 'murmel', t: 'Murmel, das große Abenteuer', g: 'Kinderfilm', len: 85 }, { id: 'schneefall', t: 'Schneefall', g: 'Thriller', len: 112 }, { id: 'huettenwirtin', t: 'Die Hüttenwirtin', g: 'Komödie', len: 96 }, { id: 'orbit7', t: 'Orbit 7', g: 'Science-Fiction', len: 101 }
  ];
  E.film = day => FILMS[Math.floor((day + 4) / 7) % FILMS.length];
  // Zweiter Saal: zweites Programm (immer ein anderer Film als im ersten Saal)
  E.film2 = day => FILMS[(Math.floor((day + 4) / 7) + 3) % FILMS.length];
  E.films = day => [E.film(day), E.film2(day)];
  E.allFilms = () => FILMS;
  // Vorstellungszeiten je Wochentag (Kino hat nur Mi–So geöffnet)
  const SHOWS = { 3: [T(18, 0), T(20, 15)], 4: [T(18, 0), T(20, 15)], 5: [T(18, 0), T(20, 30), T(22, 30)], 6: [T(15, 30), T(17, 45), T(20, 0), T(22, 15)], 7: [T(15, 30), T(17, 45), T(19, 45)] };
  E.shows = day => SHOWS[(day % 7) + 1] || [];
  E.nextShow = (day, min) => E.shows(day).find(t => t >= min - 5) ?? null;

  /* ---------- Hinweise / Termine ---------- */
  E.hintFor = function (G) {
    const evs = E.forDay(G.day).filter(e => e.to > G.min && e.hint);
    if (!evs.length) return '';
    return evs[0].hint;
  };
  E.fmt = m => { const h = Math.floor(m / 60) % 24, mm = m % 60; return String(h).padStart(2, '0') + ':' + String(mm).padStart(2, '0'); };
  E.upcoming = function (G, days) {
    const out = [];
    for (let i = 0; i < days; i++) {
      const day = G.day + i, d = dateOf(day), wd = (day % 7) + 1;
      for (const e of E.forDay(day)) { if (i === 0 && e.to <= G.min) continue; out.push({ day, i, label: (i === 0 ? 'Heute' : i === 1 ? 'Morgen' : U.WD[wd - 1] + ' ' + d.getDate() + '.' + (d.getMonth() + 1) + '.'), name: e.name, time: E.fmt(e.from) + '–' + E.fmt(e.to), where: e.place ? SIL.data.places[e.place].short : e.spot === 'spot:plaza' ? 'Marktplatz' : e.spot === 'front:kirche' ? 'Kirche' : 'Feuerwehr' }); }
    }
    return out;
  };
  // Tagesmeldung um 7 Uhr
  E.update = function (G, dt) {
    if (G.mode !== 'play' || G.cine) return;
    if (G._evDay !== G.day && G.min >= 7 * 60 && G.min < 12 * 60) {
      G._evDay = G.day;
      const list = E.forDay(G.day).filter(e => !e.info || e.id === 'disco' && false);
      const main = list.length ? list[0] : null;
      if (main) SIL.ui.toast('📅 Heute: ' + main.name + ' (' + E.fmt(main.from) + ' Uhr, ' + (main.place ? SIL.data.places[main.place].short : 'Marktplatz') + ')', 'info');
    }
  };

  /* ---------- Adventmarkt: Stände auf dem Marktplatz ---------- */
  const STALLS = [[4995, 3395, '#b8312b'], [5105, 3395, '#2f7a46'], [4990, 3536, '#c98a2a'], [5050, 3536, '#b8312b'], [5110, 3536, '#2f6aa0']];
  E.marketOn = G => { const m = G.min; return E.forDay(G.day).some(e => e.market && m >= e.from - 30 && m < e.to + 15); };
  E.entities = function (G) {
    if (!E.marketOn(G) || G.outMap !== 'sillian') return [];
    const night = G.env.night || 0;
    return STALLS.map(([x, y, c]) => ({
      x, y, sy: y + 14, draw(ctx) {
        ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.fillRect(x - 24, y + 12, 52, 8);
        ctx.fillStyle = '#6b4a2e'; ctx.fillRect(x - 24, y - 2, 48, 18); ctx.fillStyle = '#8a643d'; ctx.fillRect(x - 24, y - 4, 48, 5);
        ctx.fillStyle = '#e8d6b0'; for (let i = 0; i < 5; i++) { ctx.fillRect(x - 20 + i * 9, y + 1, 6, 5); }
        ctx.fillStyle = c; ctx.fillRect(x - 28, y - 22, 56, 14); ctx.fillStyle = '#f4efe2'; for (let i = 0; i < 7; i++) if (i % 2) ctx.fillRect(x - 28 + i * 8, y - 22, 8, 14);
        ctx.fillStyle = '#4a3320'; ctx.fillRect(x - 26, y - 8, 3, 22); ctx.fillRect(x + 23, y - 8, 3, 22);
        if (night > 0.2) { ctx.fillStyle = 'rgba(255,200,110,' + (0.5 * night) + ')'; ctx.beginPath(); ctx.arc(x, y - 4, 38, 0, 6.3); ctx.fill(); ctx.fillStyle = '#ffe9a8'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(x - 24 + i * 9.6, y - 8, 2, 0, 6.3); ctx.fill(); } }
      }
    }));
  };
})();
