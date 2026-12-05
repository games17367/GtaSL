/* ADMIN-MENÜ: Passwortgeschützte Befehlskonsole (Pause → Admin oder F9).
   Das Passwort legst du beim ersten Öffnen selbst fest; gespeichert wird nur ein Hash im Browser dieses Geräts.
   Hinweis: Das Spiel läuft komplett im Browser – das ist ein Schloss gegen versehentliches/neugieriges Benutzen, kein Schutz gegen Leute mit Entwicklerwerkzeugen.
   Alle Befehle betreffen nur DEINE Figur auf DEINEM Gerät. */
(function () {
  'use strict';
  const SIL = window.SIL, U = SIL.util, h = U.h, S = SIL.Sim;
  const A = SIL.admin = { unlocked: false, god: false, log: [] };
  const G = SIL.G, g = () => SIL.G, ui = SIL.ui;
  const eur = n => S.fmt(Math.round(n * 100) / 100);
  /* ---------- Passwort ---------- */
  function hash(pw, salt) { // cyrb53 (zweifach, mit Salz) – ohne Async/Krypto-API, läuft überall
    const run = seed => { let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed; const str = salt + '|' + pw; for (let i = 0; i < str.length; i++) { const ch = str.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); } h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909); h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909); return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36); };
    return run(1) + run(7) + run(13);
  }
  const fixed = () => SIL.adminConfig && SIL.adminConfig.h ? SIL.adminConfig : null;   // fest eingebautes Passwort (Veröffentlichung)
  const stored = () => fixed() || SIL.save.getOpt('adminPw', null);
  A.fixed = () => !!fixed();
  A.hasPassword = () => !!stored();
  A.exportLine = () => { const o = SIL.save.getOpt('adminPw', null); return o ? 'SIL.adminConfig = { salt: \'' + o.salt + '\', h: \'' + o.h + '\' };' : null; };
  A.setPassword = function (pw) { if (fixed()) return false; pw = String(pw || ''); if (pw.length < 4) return false; const salt = Math.random().toString(36).slice(2, 10); SIL.save.setOpt('adminPw', { salt, h: hash(pw, salt) }); A.unlocked = true; return true; };
  A.check = function (pw) { const o = stored(); if (!o) return false; const ok = hash(String(pw || ''), o.salt) === o.h; if (ok) A.unlocked = true; return ok; };
  A.lock = () => { A.unlocked = false; };

  /* ---------- Befehle ---------- */
  const num = (v, d) => { const n = parseFloat(String(v === undefined ? '' : v).replace(',', '.')); return Number.isFinite(n) ? n : d; };
  const here = () => { const G2 = g(); return G2.playerPos(); };
  const TYPES = Object.keys(SIL.VSPEC || {});
  const PLACE_ALIAS = { zuhause: 'home', haus: 'home' };
  function freeSpot(v, x, y) {
    const G2 = g(), sc = G2.scene;
    for (const r of [70, 100, 140, 190, 260]) for (let k = 0; k < 12; k++) for (const a of [0, Math.PI / 2]) { const an = k * Math.PI / 6, px = x + Math.cos(an) * r, py = y + Math.sin(an) * r; v.x = px; v.y = py; v.a = a; if (!v.hits(sc, px, py, a)) return true; }
    v.x = x + 90; v.y = y; return false;
  }
  A.cmds = {
    hilfe: { d: 'Liste aller Befehle', f: () => Object.keys(A.cmds).map(k => k + ' – ' + A.cmds[k].d).join('\n') },
    geld: { d: 'geld <Betrag> – Bargeld geben (negativ = abziehen)', f: a => { const n = num(a[0], NaN); if (!isFinite(n)) return 'Betrag fehlt, z. B. geld 50000'; const c = g().cur; c.money = Math.max(0, Math.round((c.money + n) * 100) / 100); return 'Bargeld: ' + eur(c.money); } },
    bank: { d: 'bank <Betrag> – aufs Konto buchen', f: a => { const n = num(a[0], NaN); if (!isFinite(n)) return 'Betrag fehlt'; const G2 = g(); G2.bank[G2.cur.id] = Math.round(((G2.bank[G2.cur.id] || 0) + n) * 100) / 100; return 'Konto: ' + eur(G2.bank[G2.cur.id]); } },
    auto: { d: 'auto [typ] [farbe] – Admin-Auto (unzerstörbar, sehr schnell, Tank voll) neben dir. Typen: ' + TYPES.join(', '), f: a => {
      const G2 = g(); if (G2.scene.kind !== 'out') return 'Geh zuerst nach draußen.'; const type = TYPES.includes(a[0]) ? a[0] : 'sport', col = /^#[0-9a-f]{6}$/i.test(a[1] || '') ? a[1] : '#d4af37', p = here();
      const old = Object.keys(G2.vehicles).filter(k => G2.vehicles[k].admin); for (const k of old) delete G2.vehicles[k];
      const v = new SIL.Vehicle({ type, color: col, owner: G2.cur.id, name: 'Admin-' + SIL.vspec(type).label, plate: 'ADMIN 1', x: p.x, y: p.y, a: 0, fuel: 60, parked: true }); v.map = G2.outMap; v.admin = true; v.tank = 60; freeSpot(v, p.x, p.y); G2.vehicles['admin_' + G2.cur.id] = v; return 'Admin-Auto (' + SIL.vspec(type).label + ') steht neben dir.'; } },
    heilen: { d: 'Gesundheit und alle Bedürfnisse auffüllen', f: () => { const c = g().cur; for (const k in c.needs) c.needs[k] = k === 'stress' ? 0 : 100; c.health = 100; return 'Alles aufgefüllt.'; } },
    unsterblich: { d: 'unsterblich [an|aus] – Bedürfnisse bleiben voll', f: a => { A.god = a[0] === 'aus' || a[0] === 'off' ? false : a[0] === 'an' || a[0] === 'on' ? true : !A.god; return 'Unsterblich: ' + (A.god ? 'an' : 'aus'); } },
    fahndung: { d: 'fahndung <0-5> – Polizeisterne setzen', f: a => { const n = Math.max(0, Math.min(5, Math.round(num(a[0], 0)))), P = SIL.police, STAR = [0, 40, 80, 120, 160]; if (n === 0) { P.clear('Fahndung aufgehoben (Admin).'); return 'Fahndung aufgehoben.'; } P.heat = 0; P.level = 0; P.raise(STAR[n - 1] + 2, here(), false); return 'Fahndungsstufe ' + n + ' gesetzt.'; } },
    zeit: { d: 'zeit <hh:mm> – Uhrzeit setzen (z. B. zeit 22:30)', f: a => { const m = /^(\d{1,2})[:.](\d{2})$/.exec(a[0] || ''); if (!m || +m[1] > 23 || +m[2] > 59) return 'Format: zeit 14:30'; g().min = +m[1] * 60 + +m[2]; return 'Uhrzeit: ' + a[0]; } },
    tag: { d: 'tag <n> – n Tage vorspulen (Miete, Tierbedarf, Wochenwechsel)', f: a => { const n = Math.max(0, Math.min(60, Math.round(num(a[0], 1)))); g().day += n; return n + ' Tag(e) vorgespult. Tag ' + g().day; } },
    wetter: { d: 'wetter <clear|rain|snow|fog>', f: a => { if (!['clear', 'rain', 'snow', 'fog'].includes(a[0])) return 'clear, rain, snow oder fog'; g().weather = Object.assign(g().weather || {}, { type: a[0] }); return 'Wetter: ' + a[0]; } },
    tp: { d: 'tp <ort|zuhause|x y> – teleportieren (Orte: bahnhof, bank, autohaus, polizei, spar …)', f: a => {
      const G2 = g(); let x, y; const id = PLACE_ALIAS[a[0]] || a[0];
      if (a.length >= 2 && isFinite(num(a[0], NaN)) && isFinite(num(a[1], NaN))) { x = num(a[0]); y = num(a[1]); }
      else if (id === 'park') { x = 5900; y = 5080; }
      else if (id === 'home') { const b = G2.scenes.sillian.map.buildings.find(q => G2.home && q.id === G2.home.bid); if (!b || !b.front) return 'Kein Zuhause.'; x = b.front.x; y = b.front.y + 30; }
      else { const i = SIL.NPCs.idx[id]; if (!i || !i.b || !i.b.front) return 'Unbekannter Ort. Beispiele: bahnhof, bank, autohaus, polizei, spar, werkstatt'; x = i.b.front.x; y = i.b.front.y + 30; }
      if (G2.drivingVeh) { const v = G2.drivingVeh; v.x = x; v.y = y; G2.cam.snap(x, y); return 'Teleportiert (im Auto).'; }
      if (G2.scene.kind === 'in') G2.exitInterior(); G2.switchMap('sillian', x, y); return 'Teleportiert.'; } },
    item: { d: 'item <id> [anzahl] – Gegenstand geben (item liste zeigt alle)', f: a => { const items = SIL.data.items; if (a[0] === 'liste' || !a[0]) return Object.keys(items).join(', '); if (!items[a[0]]) return 'Unbekannt. „item liste“ zeigt alle IDs.'; const n = Math.max(1, Math.min(99, Math.round(num(a[1], 1)))); S.give(g().cur, a[0], n); return n + '× ' + items[a[0]].name + ' erhalten.'; } },
    haus: { d: 'haus <nr> – Haus Nr. n geschenkt bekommen (nur Online-Leben; haus liste zeigt alle)', f: a => {
      if (!SIL.life || !SIL.life.on(g())) return 'Nur im Online-Leben.'; const hs = SIL.life.houses(); if (!a[0] || a[0] === 'liste') return hs.map((q, i) => (i + 1) + ': ' + q.name + ' (' + eur(q.price) + ')').join('\n');
      const q = hs[Math.round(num(a[0], 0)) - 1]; if (!q) return 'Nummer 1–' + hs.length; SIL.life.setHome(q, 'kauf'); const st = SIL.life.st(); st.rent = null; st.deposit = 0; return 'Dir gehört jetzt: ' + q.name; } },
    tier: { d: 'tier <hund|katze> – ein Haustier geschenkt bekommen (nur Online-Leben, braucht Zuhause)', f: a => { if (!SIL.life || !SIL.life.on(g())) return 'Nur im Online-Leben.'; if (!SIL.life.st().home) return 'Erst ein Zuhause (haus 1).'; const k = a[0] === 'katze' ? 'cat' : 'dog'; const r = SIL.pets.adminGive(k); return r.name + ' (' + (k === 'dog' ? 'Hund' : 'Katze') + ') ist bei dir eingezogen.'; } },
    park: { d: 'park – Tageskarte für heute geschenkt', f: () => { SIL.park.state().pass = g().day; SIL.park.syncBarrier(); return 'Tageskarte für Tag ' + g().day + ' gültig. (tp park bringt dich zum Eingang)'; } },
    ruf: { d: 'ruf – Fahrzeug-Schaden reparieren und Tank füllen (aktuelles Auto)', f: () => { const v = g().drivingVeh; if (!v) return 'Du sitzt in keinem Auto.'; v.dmg = 0; v.fuel = v.tank || 45; return 'Auto repariert und getankt.'; } },
    tiere: { d: 'tiere – alle Haustiere versorgen', f: () => { if (!SIL.pets) return 'Keine Tiere.'; const rs = SIL.pets.records(); for (const r of rs) { r.hunger = 100; r.mood = 100; r.health = 100; r.sick = false; } return rs.length + ' Tier(e) versorgt.'; } }
  };
  A.cmds.help = A.cmds.hilfe; A.cmds.money = A.cmds.geld; A.cmds.car = A.cmds.auto; A.cmds.heal = A.cmds.heilen; A.cmds.wanted = A.cmds.fahndung; A.cmds.time = A.cmds.zeit; A.cmds.day = A.cmds.tag; A.cmds.weather = A.cmds.wetter; A.cmds.house = A.cmds.haus; A.cmds.pet = A.cmds.tier; A.cmds.god = A.cmds.unsterblich; A.cmds.repair = A.cmds.ruf;
  A.run = function (line) {
    if (!A.unlocked) return 'Gesperrt.'; const parts = String(line || '').trim().replace(/^\//, '').split(/\s+/).filter(Boolean); if (!parts.length) return '';
    const c = A.cmds[parts[0].toLowerCase()]; if (!c) return 'Unbekannter Befehl „' + parts[0] + '“. „hilfe“ zeigt alle.';
    try { return String(c.f(parts.slice(1).map(x => x.toLowerCase())) || 'OK'); } catch (e) { return 'Fehler: ' + e.message; }
  };

  /* ---------- Oberfläche ---------- */
  A.open = function () {
    const G2 = g(); if (!G2 || G2.mode !== 'play') { ui.toast('Das Admin-Menü gibt es nur im laufenden Spiel.', 'info'); return; }
    const body = h('div', { class: 'adminbox' });
    const out = h('pre', { class: 'adminout', style: 'min-height:90px;max-height:170px;overflow:auto;white-space:pre-wrap;background:rgba(0,0,0,.35);padding:8px;border-radius:6px;font-size:12px' }, A.log.slice(-8).join('\n'));
    const say = t => { A.log.push(t); out.textContent = A.log.slice(-8).join('\n'); out.scrollTop = out.scrollHeight; };
    const keyStop = e => { if (e.code !== 'F9') e.stopPropagation(); };
    const draw = () => {
      body.innerHTML = '';
      if (!A.unlocked) {
        const first = !A.hasPassword(), p1 = h('input', { type: 'password', placeholder: first ? 'Neues Passwort (mind. 4 Zeichen)' : 'Passwort', style: 'width:100%;margin:4px 0' }), p2 = h('input', { type: 'password', placeholder: 'Passwort wiederholen', style: 'width:100%;margin:4px 0' });
        for (const i of [p1, p2]) i.addEventListener('keydown', keyStop);
        const go = () => { if (first) { if (p1.value !== p2.value) { ui.toast('Die Passwörter sind nicht gleich.', 'bad'); return; } if (!A.setPassword(p1.value)) { ui.toast('Mindestens 4 Zeichen.', 'bad'); return; } ui.toast('Admin-Passwort gespeichert.', 'good'); draw(); } else if (A.check(p1.value)) draw(); else { ui.toast('Falsches Passwort.', 'bad'); SIL.audio.sfx('error'); p1.value = ''; } };
        p1.addEventListener('keydown', e => { if (e.key === 'Enter' && !first) go(); });
        body.append(h('p', { class: 'muted' }, first ? 'Lege jetzt dein Admin-Passwort fest. Es wird nur als Hash auf diesem Gerät gespeichert.' : 'Admin-Passwort eingeben.'), p1, first ? p2 : '', h('button', { class: 'btn big', onclick: go }, first ? 'Passwort festlegen' : 'Entsperren'));
        setTimeout(() => p1.focus(), 50); return;
      }
      const inp = h('input', { type: 'text', placeholder: 'Befehl, z. B.  geld 50000   oder   hilfe', style: 'width:100%;margin:4px 0', autocapitalize: 'off', autocomplete: 'off' }); inp.addEventListener('keydown', keyStop);
      const exec = t => { say('> ' + t); say(A.run(t)); try { ui.hud(g()); } catch (e) { /* */ } };
      inp.addEventListener('keydown', e => { if (e.key === 'Enter' && inp.value.trim()) { exec(inp.value); inp.value = ''; } });
      const q = (label, cmd) => h('button', { class: 'btn sm', onclick: () => { exec(cmd); SIL.audio.sfx('click'); } }, label);
      body.append(h('div', {}, q('+10.000 €', 'geld 10000'), ' ', q('+100.000 €', 'geld 100000'), ' ', q('+1 Mio €', 'geld 1000000'), ' ', q('Admin-Auto', 'auto sport'), ' ', q('Admin-SUV', 'auto suv'), ' ', q('Heilen', 'heilen'), ' ', q('Unsterblich', 'unsterblich'), ' ', q('Fahndung 0', 'fahndung 0'), ' ', q('Morgens', 'zeit 08:00'), ' ', q('Mittag', 'zeit 12:00'), ' ', q('Nacht', 'zeit 23:30'), ' ', q('Zum Bahnhof', 'tp bahnhof'), ' ', q('Zur Bank', 'tp bank'), ' ', q('Zum Autohaus', 'tp autohaus'), ' ', q('Zum Park', 'tp park'), ' ', q('Parkkarte', 'park')), inp, out,
        h('div', { style: 'margin-top:6px' }, h('button', { class: 'btn sm', onclick: () => { A.lock(); draw(); } }, 'Sperren'), ' ', A.fixed() ? h('span', { class: 'muted' }, 'Passwort fest eingebaut') : h('button', { class: 'btn sm', onclick: () => { const n = prompt('Neues Admin-Passwort (mind. 4 Zeichen):'); if (n && A.setPassword(n)) say('Passwort geändert.'); else if (n) say('Zu kurz.'); } }, 'Passwort ändern'), ' ', A.fixed() ? '' : h('button', { class: 'btn sm', onclick: () => { const l = A.exportLine(); say('In js/admin_config.js statt „SIL.adminConfig = null;“ einfügen – dann gilt dein Passwort für ALLE Geräte und niemand kann ein eigenes festlegen:\n' + l); } }, 'Hash für Veröffentlichung')));
      setTimeout(() => inp.focus(), 50);
    };
    draw(); ui.modal('🔧 Admin', body);
  };
  window.addEventListener('keydown', e => { if (e.code === 'F9' && SIL.G && SIL.G.mode === 'play' && !(ui.modalOpen && !document.querySelector('.adminbox'))) { e.preventDefault(); if (document.querySelector('.adminbox')) ui.closeModal(); else A.open(); } });
  const basePause = ui.pause; ui.pause = function () { basePause.apply(ui, arguments); const el = document.querySelector('.pausebtns'); if (el) el.appendChild(h('button', { class: 'btn', onclick: () => { SIL.audio.sfx('click'); A.open(); } }, '🔧 Admin')); };
  const baseUpdate = G.update; G.update = function (dt) { baseUpdate.apply(G, arguments); if (A.god && G.cur && G.mode === 'play' && !G.dead) { for (const k in G.cur.needs) G.cur.needs[k] = k === 'stress' ? 0 : 100; G.cur.health = 100; } };
})();
