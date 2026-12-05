/* Oberfläche: HUD, Dialoge, Menüs, Läden, Handy, Karte (DOM über dem Canvas) */
(function () {
  'use strict';
  const SIL = window.SIL, U = SIL.util, h = U.h;
  const ui = SIL.ui = { modalOpen: 0, root: null, els: {}, dlgActive: false };

  ui.init = function () {
    const r = ui.root = U.$('ui'); r.innerHTML = '';
    const E = ui.els;
    E.hud = h('div', { id: 'hud', class: 'hidden' }); E.toasts = h('div', { id: 'toasts' }); E.prompt = h('div', { id: 'prompt', class: 'hidden' });
    E.drive = h('div', { id: 'drive', class: 'hidden' }); E.obj = h('div', { id: 'obj', class: 'hidden' }); E.mini = h('canvas', { id: 'mini', class: 'hidden', width: 180, height: 180 });
    E.dlg = h('div', { id: 'dlg', class: 'hidden' }); E.modal = h('div', { id: 'modal', class: 'hidden' }); E.fade = h('div', { id: 'fade' }); E.buttons = h('div', { id: 'topbtns', class: 'hidden' });
    E.gps = h('div', { id: 'gps', class: 'hidden' });
    E.unstick = h('button', { id: 'unstick', class: 'btn hidden', onclick: () => SIL.G.carToRoad() }, '🛣 Auto zur Straße');
    for (const k of ['hud', 'obj', 'mini', 'gps', 'buttons', 'drive', 'unstick', 'prompt', 'toasts', 'dlg', 'modal', 'fade']) r.appendChild(E[k]);
    E.buttons.append(btn(h('span', {}, '📱 Handy', h('span', { class: 'k' }, ' [P]')), () => SIL.G.openPhone()), btn(h('span', {}, '🎒', h('span', { class: 'k' }, ' [I]')), () => SIL.G.openInventory()), btn(h('span', {}, '🗺', h('span', { class: 'k' }, ' [M]')), () => SIL.G.openMap()), btn(h('span', {}, '☰', h('span', { class: 'k' }, ' [Esc]')), () => SIL.G.openPause()));
  };
  const btn = (t, f, cls) => h('button', { class: 'btn ' + (cls || ''), onclick: e => { e.stopPropagation(); SIL.audio.sfx('click'); f(e); } }, t);
  ui.btn = btn;

  ui.toast = function (msg, kind) {
    const t = h('div', { class: 'toast ' + (kind || '') }, msg); ui.els.toasts.appendChild(t);
    setTimeout(() => t.classList.add('out'), 3600); setTimeout(() => t.remove(), 4200);
    while (ui.els.toasts.children.length > 5) ui.els.toasts.firstChild.remove();
  };
  ui.prompt = function (text) { const p = ui.els.prompt; if (!text) { p.classList.add('hidden'); return; } p.textContent = text; p.classList.remove('hidden'); };
  ui.fade = function (on, ms) { const f = ui.els.fade; f.style.transition = 'opacity ' + (ms || 400) + 'ms'; f.style.opacity = on ? 1 : 0; f.style.pointerEvents = on ? 'auto' : 'none'; };

  /* ---------- HUD ---------- */
  ui.setHudVisible = function (v) { for (const k of ['hud', 'obj', 'mini', 'buttons']) ui.els[k].classList.toggle('hidden', !v); };
  const NEEDC = { hunger: '#e8963a', thirst: '#5aa6d6', energy: '#e8d34a', mood: '#5fb37a', hygiene: '#8fd0d0', stress: '#c8372d' };
  ui.hud = function (G) {
    const c = G.cur, S = SIL.Sim, E = ui.els.hud, d = SIL.data.chars[c.id];
    if (!E._built) {
      E._built = true; E.innerHTML = '';
      E._av = h('img', { class: 'av' }); E._nm = h('div', { class: 'nm' }); E._tm = h('div', { class: 'tm' }); E._mo = h('div', { class: 'mo' });
      E.append(E._av, h('div', { class: 'who' }, E._nm, E._mo, E._tm));
      E._bars = {}; const bw = h('div', { class: 'bars' });
      for (const k of S.NEEDS) { const f = h('div', { class: 'fill' }); f.style.background = NEEDC[k]; const b = h('div', { class: 'bar', title: S.LABEL[k] }, h('span', {}, S.LABEL[k]), h('div', { class: 'track' }, f)); E._bars[k] = f; bw.appendChild(b); }
      { const f = h('div', { class: 'fill' }); f.style.background = '#e05050'; const b = h('div', { class: 'bar hp', title: 'Gesundheit' }, h('span', {}, 'Gesundheit'), h('div', { class: 'track' }, f)); E._bars.health = f; bw.appendChild(b); }
      E.appendChild(bw);
    }
    if (E._cid !== c.id) { E._cid = c.id; E._av.src = SIL.draw.avatar(d.look, 56); }
    E._nm.textContent = d.name; E._mo.textContent = S.fmt(c.money);
    E._tm.textContent = S.dayName(G) + ', ' + S.dateText(G) + ' · ' + S.clockText(G) + (G.weather.type === 'snow' ? ' ❄' : G.weather.type === 'rain' ? ' 🌧' : G.weather.type === 'fog' ? ' 🌫' : ' ☀');
    for (const k of S.NEEDS) { const v = c.needs[k]; E._bars[k].style.width = v + '%'; E._bars[k].parentNode.classList.toggle('low', k === 'stress' ? v > 75 : v < 20); }
    { const hp = c.health == null ? 100 : c.health; E._bars.health.style.width = hp + '%'; E._bars.health.parentNode.classList.toggle('low', hp < 45); }
    // Ziel
    const q = SIL.Quest.current(G);
    const po = !q && SIL.Quest.pendingOther && SIL.Quest.pendingOther(G);
    ui.els.obj.innerHTML = q ? '<b>' + q.title + '</b><br>' + q.text : po ? '<b>' + po.title + '</b><br>Wechsle zu ' + SIL.data.chars[po.who].name + ' (Taste Tab / Figuren-Knopf), um weiterzumachen.' : (SIL.Quest.waitHint(G) ? (w => '<b>' + w.title + '</b><br>' + w.text)(SIL.Quest.waitHint(G)) : 'Freies Spiel – erkunde Sillian.');
  };
  ui.driveHud = function (G, v) {
    const E = ui.els.drive; if (!v) { E.classList.add('hidden'); return; }
    E.classList.remove('hidden');
    E.innerHTML = '<div class="kmh">' + Math.round(v.kmh) + '<small> km/h</small></div><div class="fuel">⛽ ' + v.fuel.toFixed(0) + ' l</div><div class="dmg">🔧 ' + Math.round(100 - v.dmg) + ' %</div>';
  };

  /* ---------- Modal ---------- */
  ui.modal = function (title, content, opts) {
    opts = opts || {}; const M = ui.els.modal; M.innerHTML = ''; M.classList.remove('hidden');
    const box = h('div', { class: 'box ' + (opts.cls || '') }, h('h2', {}, title), content);
    if (!opts.noClose) box.insertBefore(btn('✕', () => ui.closeSub(), 'x'), box.firstChild);
    M.appendChild(box); ui.modalOpen = 1; ui.onClose = opts.onClose || null; return box;
  };
  ui.closeModal = function () { ui.els.modal.classList.add('hidden'); ui.els.modal.innerHTML = ''; ui.modalOpen = 0; const f = ui.onClose; ui.onClose = null; if (f) f(); };
  // Untermenü (Optionen, Online, Hilfe …) per ✕ oder Esc vom Titelbild aus geschlossen → Titelmenü wieder anzeigen statt leerem Bildschirm
  ui.closeSub = function () { const wasTitle = ui.els.modal.classList.contains('titlebg'); ui.closeModal(); if (wasTitle && SIL.G && SIL.G.mode === 'title') ui.title(SIL.G); };

  ui.title = function (G) {
    const has = SIL.save.any();
    const c = h('div', { class: 'title' },
      h('div', { class: 'logo' }, 'Sillian'), h('div', { class: 'sub' }, 'Die weiße Linie'),
      h('div', { class: 'tag' }, 'Ein Familienspiel über Vertrauen, Mut und eine Grenze, die man nicht überschreiten sollte.'),
      btn('Neues Spiel', () => G.newGame(), 'big'),
      has ? btn('Weiterspielen', () => G.loadGame(SIL.save.latestSlot()), 'big') : h('span'),
      btn('🌍 Online-Leben', () => SIL.net.panel(), 'big'), btn('Spielstände', () => ui.slots(G, 'load')), btn('Steuerung & Hilfe', () => ui.help()), btn('Optionen', () => ui.options(G)), (SIL.touch && SIL.touch.enabled) ? btn('⛶ Vollbild', () => { SIL.touch.fsTried = false; SIL.touch.fullscreen(); }) : h('span'),
      h('div', { class: 'ft' }, 'Handlung und Figuren sind frei erfunden. Der Ort Sillian (Osttirol) ist stilisiert nachgebaut.'));
    const M = ui.els.modal; M.innerHTML = ''; M.classList.remove('hidden'); M.classList.add('titlebg'); M.appendChild(c); ui.modalOpen = 1;
  };
  ui.closeTitle = function () { ui.els.modal.classList.remove('titlebg'); ui.closeModal(); };

  ui.houseSelect = function (list, cb) {
    const wrap = h('div', { class: 'houses' });
    for (const c of list) {
      wrap.appendChild(h('div', { class: 'card' }, h('h3', {}, c.name), h('p', {}, c.desc),
        h('ul', {}, ...Object.entries(c.stats).map(([k, v]) => h('li', {}, k + ': ' + v))), btn('Hier wohnen', () => { ui.els.modal.classList.remove('titlebg'); ui.closeModal(); cb(c); }, 'big')));
    }
    ui.modal('Wähle euer Haus in Sillian', wrap, { noClose: true, cls: 'wide' });
  };

  ui.help = function () {
    const rows = [['W A S D / Pfeile', 'Gehen / im Auto lenken & Gas'], ['Shift', 'Rennen'], ['E / Leertaste', 'Interagieren (Türen, Personen, Einkaufen, Auto)'], ['R', 'Durchatmen (senkt Stress, Abklingzeit)'], ['Leertaste im Auto', 'Handbremse'], ['U', 'Auto steckt fest: zur Straße bringen'], ['Tab', 'Figur wechseln (wenn freigeschaltet)'],
      ['Controller', 'Stick bewegen · A interagieren · B rennen/Handbremse · X durchatmen · Y Handy · Start Pause · Back Karte · LB/RB Figur · RT/LT Gas/Bremse'], ['Touch', 'Joystick links · E-Taste rechts · Tippe auf den Hinweis zum Interagieren'], ['P', 'Handy'], ['I', 'Inventar'], ['M', 'Karte & GPS'], ['Esc', 'Pause / Speichern'], ['F5 im Spiel', 'Schnellspeichern'], ['Bei Dialogen', 'Leertaste = weiter, 1–4 = Antwort wählen']];
    const table = h('table', {}, ...rows.map(([a, b]) => h('tr', {}, h('td', {}, h('kbd', {}, a)), h('td', {}, b))));
    ui.modal('Steuerung', h('div', { class: 'help' }, table, h('p', {}, 'Tipp: Achte auf Hunger, Durst, Energie und Stress. Franz wird bei hohem Stress nervös – atme durch, iss etwas, schlaf genug.')), {});
  };
  ui.options = function (G) {
    const O = SIL.save, sl = (key, def, fn) => h('input', { type: 'range', min: 0, max: 100, value: O.getOpt(key, def), oninput: e => { O.setOpt(key, +e.target.value); fn(+e.target.value / 100); } });
    const snd = h('input', { type: 'checkbox', checked: O.getOpt('snd', true), onchange: e => { O.setOpt('snd', e.target.checked); SIL.audio.setEnabled(e.target.checked); } });
    const rows = [h('label', {}, 'Ton ', snd), h('label', {}, 'Gesamtlautstärke ', sl('vol', 60, v => SIL.audio.setVolume(v))), h('label', {}, 'Musik ', sl('mus', 60, v => SIL.music.setVolume(v)))];
    const dsel = h('select', { onchange: e => { O.setOpt('diff', e.target.value); } }, ...[['leicht', 'Leicht'], ['normal', 'Normal'], ['schwer', 'Schwer (Standard)']].map(([v, t]) => h('option', { value: v, selected: O.getOpt('diff', 'schwer') === v }, t)));
    rows.push(h('label', {}, 'Schwierigkeit (Kampf, Verfolgung, Hacken) ', dsel));
    const R3 = SIL.r3d, vsel = h('select', { onchange: e => { O.setOpt('r3d', e.target.value === '3d'); if (R3) { R3.toastOff = true; R3.setView(e.target.value); } } }, ...[['3d', '3D (Third-Person)'], ['2d', '2D (Draufsicht)']].map(([v, t]) => h('option', { value: v, selected: (R3 ? R3.enabled : O.getOpt('r3d', true)) === (v === '3d') }, t)));
    const gsel = h('select', { onchange: e => { if (R3) R3.setQuality(e.target.value); } }, ...[['std', 'Standard (flüssig)'], ['high', 'Hoch (rund, Schatten, schärfer)']].map(([v, t]) => h('option', { value: v, selected: O.getOpt('gfx', 'std') === v }, t)));
    const ssel = h('select', { onchange: e => { O.setOpt('sens', +e.target.value); if (R3) R3.sens = +e.target.value; } }, ...[[0.7, 'Niedrig'], [1, 'Normal'], [1.5, 'Hoch'], [2.2, 'Sehr hoch']].map(([v, t]) => h('option', { value: v, selected: +O.getOpt('sens', 1) === v }, t)));
    rows.push(h('label', {}, 'Kamera-Empfindlichkeit (Maus/Wischen) ', ssel));
    rows.push(h('label', {}, 'Ansicht ', vsel), h('label', {}, 'Grafikmodus (nur 3D) ', gsel), h('p', { class: 'muted' }, 'Taste V wechselt zwischen 2D und 3D. Minispiele laufen in der eigenen Ansicht.'));
    rows.push(h('p', { class: 'muted' }, 'Speicherstände liegen im Browser (localStorage).'));
    ui.modal('Optionen', h('div', { class: 'opts' }, ...rows));
  };
  ui.slots = function (G, mode) {
    const list = h('div', { class: 'slots' });
    for (const s of SIL.save.SLOTS) {
      const m = SIL.save.meta(s); const nm = s === 'auto' ? 'Autospeicher' : s === 'life' ? '🌍 Online-Leben' : 'Slot ' + s;
      list.appendChild(h('div', { class: 'slot' }, h('div', {}, h('b', {}, nm), h('div', { class: 'muted' }, m ? m.label + ' – ' + new Date(m.saved).toLocaleString('de-AT') : 'leer')),
        mode === 'load' ? (m ? btn('Laden', () => { ui.els.modal.classList.remove('titlebg'); ui.closeModal(); G.loadGame(s); }) : h('span')) : (s === 'auto' || s === 'life' ? h('span') : btn('Speichern', () => { G.saveGame(s); ui.slots(G, 'save'); }))));
    }
    ui.modal(mode === 'load' ? 'Spielstand laden' : 'Spielstand speichern', list);
  };

  /* ---------- Dialog ---------- */
  ui.dialog = function (node, done) {
    const D = ui.els.dlg; ui.dlgActive = true; D.classList.remove('hidden'); D.innerHTML = '';
    const nm = h('div', { class: 'who' }, node.who || ''), tx = h('div', { class: 'txt' }, node.text);
    const ch = h('div', { class: 'ch' });
    const ch_list = (node.choices || []).filter(c => !c.if || c.if(SIL.G));
    ch_list.forEach((c, i) => ch.appendChild(btn((i + 1) + '  ' + c.t, () => done(c, i))));
    if (!ch_list.length) ch.appendChild(btn('Weiter ▸', () => done(null, -1)));
    D.append(nm, tx, ch); ui._dchoices = ch_list; ui._ddone = done;
  };
  ui.dialogKey = function () {
    const I = SIL.input; if (!ui.dlgActive) return;
    const l = ui._dchoices || [];
    for (let i = 0; i < Math.min(4, l.length); i++) if (I.pressed('Digit' + (i + 1)) || I.pressed('Numpad' + (i + 1))) { ui._ddone(l[i], i); return; }
    if (!l.length && (I.pressed('Space') || I.pressed('Enter') || I.pressed('KeyE'))) ui._ddone(null, -1);
  };
  ui.closeDialog = function () { ui.els.dlg.classList.add('hidden'); ui.dlgActive = false; ui._dchoices = null; };

  /* ---------- Laden / Menüs ---------- */
  ui.shop = function (title, ids, G, opts) {
    opts = opts || {}; const c = G.cur, S = SIL.Sim, items = SIL.data.items;
    const money = h('div', { class: 'money' }), list = h('div', { class: 'goods' });
    const refresh = () => money.textContent = 'Dein Geld: ' + S.fmt(c.money);
    refresh();
    for (const id of ids) {
      const it = items[id]; const price = it.price * (opts.mult || 1);
      list.appendChild(h('div', { class: 'good' }, h('span', { class: 'ic' }, it.icon), h('span', { class: 'nm' }, it.name, it.desc ? h('small', {}, it.desc) : ''), h('span', { class: 'pr' }, S.fmt(price)),
        btn('Kaufen', () => { if (S.pay(c, price)) { S.give(c, id); SIL.audio.sfx('buy'); refresh(); G.onBuy(id); } else { SIL.audio.sfx('error'); ui.toast('Nicht genug Geld.', 'bad'); } })));
    }
    ui.modal(title, h('div', {}, money, list));
  };
  ui.menu = function (title, entries, G, extra) {
    const c = G.cur, S = SIL.Sim; const money = h('div', { class: 'money' }, 'Dein Geld: ' + S.fmt(c.money));
    const list = h('div', { class: 'goods' });
    for (const e of entries) list.appendChild(h('div', { class: 'good' }, h('span', { class: 'nm' }, e.name, e.sub ? h('small', {}, e.sub) : ''), h('span', { class: 'pr' }, e.price != null ? S.fmt(e.price) : ''), btn(e.btn || 'Wählen', () => { const r = e.go(); if (r !== false) { money.textContent = 'Dein Geld: ' + S.fmt(c.money); } })));
    ui.modal(title, h('div', {}, money, extra || '', list));
  };
  ui.inventory = function (G) {
    const c = G.cur, S = SIL.Sim, items = SIL.data.items; const list = h('div', { class: 'goods' }); const ids = Object.keys(c.inv);
    if (!ids.length) list.appendChild(h('p', { class: 'muted' }, 'Deine Taschen sind leer.'));
    for (const id of ids) {
      const it = items[id]; const usable = it.type !== 'key' && it.type !== 'ticket';
      list.appendChild(h('div', { class: 'good' }, h('span', { class: 'ic' }, it.icon), h('span', { class: 'nm' }, it.name + ' ×' + c.inv[id], it.desc ? h('small', {}, it.desc) : ''), usable ? btn('Benutzen', () => { if (S.use(c, id)) { SIL.audio.sfx('eat'); ui.inventory(G); } }) : h('span', {})));
    }
    ui.modal('Inventar – ' + SIL.data.chars[c.id].name, h('div', {}, h('div', { class: 'money' }, S.fmt(c.money)), list));
  };
  ui.pause = function (G) {
    ui.modal('Pause', h('div', { class: 'pausebtns' }, btn('Weiterspielen', () => ui.closeModal(), 'big'), btn('Speichern', () => ui.slots(G, 'save')), btn('Laden', () => ui.slots(G, 'load')), btn('Auto zur Straße bringen', () => { ui.closeModal(); G.carToRoad(); }), btn('Termine & Freizeit', () => G.openEvents()), btn(SIL.net && SIL.net.role !== 'off' ? '🌍 Online (' + SIL.net.count() + ' Spieler)' : '🌍 Online', () => SIL.net.panel()), btn(SIL.r3d && SIL.r3d.enabled ? '3D-Modus: an (V)' : '3D-Modus: aus (V)', () => { ui.closeModal(); SIL.r3d.toggle(); }), btn('Steuerung', () => ui.help()), btn('Optionen', () => ui.options(G)),
      btn('Zum Titel', () => { G.saveGame('auto'); ui.closeModal(); G.toTitle(); })), { noClose: false });
  };
  ui.phone = function (G, tab) {
    tab = tab || 'sms'; const c = G.cur, S = SIL.Sim; const body = h('div', { class: 'pbody' });
    const tabs = h('div', { class: 'ptabs' }, ...[['sms', '💬 Nachrichten'], ['quest', '📋 Aufgaben'], ['gps', '📍 GPS'], ['bank', '€ Konto'], ['fam', '👪 Familie']].map(([k, n]) => btn(n, () => ui.phone(G, k), k === tab ? 'on' : '')));
    if (tab === 'sms') { const m = G.sms.slice(-12).reverse(); if (!m.length) body.appendChild(h('p', { class: 'muted' }, 'Keine Nachrichten.')); for (const s of m) body.appendChild(h('div', { class: 'sms' }, h('b', {}, s.from), h('small', {}, ' ' + s.time), h('div', {}, s.text))); }
    if (tab === 'quest') { const q = SIL.Quest.log(G); for (const e of q) { const bx = h('div', { class: 'sms' }, h('b', {}, (e.done ? '✔ ' : '▸ ') + e.title), h('div', { class: 'muted' }, e.text)); if (!e.done && e.id) { const row = h('div', { style: 'margin-top:6px;display:flex;gap:6px;flex-wrap:wrap' }); row.appendChild(btn('📍 Zum Ziel', () => { if (SIL.Quest.teleport(G, e.id)) ui.closeModal(); else ui.toast('Kein fester Zielort.', 'info'); })); if (e.canSkip) row.appendChild(btn('⏭ Schritt überspringen', () => { SIL.Quest.skipStep(G, e.id); ui.closeModal(); })); bx.appendChild(row); } body.appendChild(bx); } }
    if (tab === 'gps') { body.appendChild(h('p', { class: 'muted' }, 'Ziel wählen – ein Pfeil zeigt dir den Weg.')); const pl = SIL.data.places; for (const id of G.gpsList()) body.appendChild(h('div', { class: 'good' }, h('span', { class: 'nm' }, pl[id].name), btn('Los', () => { G.setGps(id); ui.closeModal(); }))); body.appendChild(btn('GPS aus', () => { G.gps = null; ui.closeModal(); })); }
    if (tab === 'bank') body.appendChild(h('div', {}, h('p', {}, 'Bargeld: ' + S.fmt(c.money)), h('p', {}, 'Konto (Raiffeisenbank): ' + S.fmt(G.bank[c.id] || 0)), h('p', { class: 'muted' }, 'Ein- und Auszahlungen am Bankschalter oder Automaten.')));
    if (tab === 'fam') for (const id of SIL.data.charOrder) { const d = SIL.data.chars[id], cc = G.chars[id]; body.appendChild(h('div', { class: 'good' }, h('img', { class: 'av2', src: SIL.draw.avatar(d.look, 44) }), h('span', { class: 'nm' }, d.name + ' (' + d.age + ')', h('small', {}, cc.unlocked ? 'Stress ' + Math.round(cc.needs.stress) + ' · ' + S.fmt(cc.money) : d.unlock.hint)))); }
    ui.modal('Handy', h('div', { class: 'phone' }, tabs, body));
  };
  ui.map = function (G) {
    const wrap = h('div', { class: 'bigmap' }); const cv = h('canvas', { width: 760, height: 548 }); wrap.appendChild(cv);
    ui.modal('Karte – ' + (G.scene.map ? 'Sillian' : 'Innenraum'), wrap, { cls: 'wide' });
    const sc = G.scenes.sillian; if (!sc.mini) sc.mini = sc.buildMini(0.06);
    const g = cv.getContext('2d'), mi = sc.mini, k = 760 / sc.w * 1.0;
    g.drawImage(mi, 0, 0, mi.width, mi.height, 0, 0, 760, 760 * sc.h / sc.w);
    const pp = G.playerPos(); g.fillStyle = '#c8372d'; g.beginPath(); g.arc(pp.x * k, pp.y * k, 5, 0, 6.3); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke();
    if (G.outMap === 'sillian' && G.scene.kind === 'out') G.drawRoute(g, 0, 0, k, 3);
    const tg = G.targetPos(); if (tg && tg.map === 'sillian') { g.fillStyle = '#e8b64a'; g.beginPath(); g.arc(tg.x * k, tg.y * k, 6, 0, 6.3); g.fill(); g.strokeStyle = '#222'; g.lineWidth = 2; g.stroke(); }
    g.fillStyle = '#c8372d'; g.beginPath(); g.arc(pp.x * k, pp.y * k, 5, 0, 6.3); g.fill(); g.strokeStyle = '#fff'; g.stroke();
    g.font = '11px sans-serif'; g.fillStyle = '#111'; g.textAlign = 'center';
    for (const b of sc.map.buildings) if (b.place) { const p = SIL.data.places[b.place]; if (p && p.short) g.fillText(p.short, (b.x + b.w / 2) * k, (b.y - 6) * k); }
    cv.onclick = e => { const r = cv.getBoundingClientRect(); const px = (e.clientX - r.left) / r.width * 760, py = (e.clientY - r.top) / r.height * 548; G.setGpsXY(px / k, py / k, 'Markierung'); ui.closeModal(); };
  };
  ui.info = function (title, text, btnText, cb) {
    const box = ui.modal(title, h('div', { class: 'info' }, ...String(text).split('\n').map(t => h('p', {}, t)), btn(btnText || 'Weiter', () => { ui.closeModal(); if (cb) cb(); }, 'big')), { noClose: true });
    return box;
  };
})();
