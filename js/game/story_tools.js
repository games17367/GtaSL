/* Story-Werkzeuge: Dialogfolgen, Filmszenen, Minispiel-Beats, Missions-Baukasten (Quest mit run-Schritten) */
(function () {
  'use strict';
  const SIL = window.SIL, U = SIL.util, G = SIL.G, UI = SIL.ui, S = SIL.Sim;
  const T = SIL.T = { res: null, last: null };

  /* ---------- Zustand ---------- */
  T.f = k => !!G.flags[k];
  T.stat = (k, n) => { const s = G.flags.stat = G.flags.stat || {}; s[k] = (s[k] || 0) + (n === undefined ? 1 : n); return s[k]; };
  T.get = k => (G.flags.stat || {})[k] || 0;
  T.money = (id, n) => { const c = G.chars[id || 'franz']; if (n >= 0) S.earn(c, n); else S.pay(c, -n) || (c.money = Math.max(0, c.money + n)); };
  T.hero = id => { const l = SIL.data.chars[id || G.cur.id].look; return { skin: l.skin, top: l.top }; };
  T.tune = () => {
    const g = G.flags.tune || {};
    return { armor: (g.armor || 0) * 0.5, grip: (g.tires || 0) * 0.6, bumper: g.bumper ? 1 : 0, speed: 1 + (g.engine || 0) * 0.06 };
  };

  /* ---------- Dialog-Folge (Dialogbox, mit Auswahl) ---------- */
  T.dlg = function (arr, done) {
    arr = arr.slice(); let i = 0, val = null;
    const next = () => {
      if (i >= arr.length) { UI.closeDialog(); if (done) done(val); return; }
      let e = arr[i++]; if (typeof e === 'function') { e(G); return next(); }
      const o = Array.isArray(e) ? { who: e[0], text: e[1] } : e;
      if (o.if && !o.if(G)) return next();
      if (o.fn) o.fn(G);
      const ask = (o.ask || []).filter(c => !c.if || c.if(G));
      if (SIL.autoWin) { if (typeof o.text === 'function') o.text(G); let ch = null, idx = -1; if (ask.length) { idx = Math.min(ask.length - 1, typeof SIL.autoPick === 'function' ? SIL.autoPick(o, ask) : (SIL.autoPick || 0)); ch = ask[idx]; } if (ch) { val = ch.v; T.last = ch.v; if (ch.do) ch.do(G); if (ch.say) arr.splice(i, 0, ...ch.say); } return next(); }
      UI.dialog({ who: o.who, text: typeof o.text === 'function' ? o.text(G) : o.text, choices: ask.map(c => ({ t: c.t })) }, (ch, idx) => {
        if (ch) { const c = ask[idx]; val = c.v; T.last = c.v; if (c.do) c.do(G); if (c.say) arr.splice(i, 0, ...c.say); }
        next();
      });
    };
    next();
  };

  /* ---------- Untertitel-Filmszene ---------- */
  T.scene = function (arr, opt, done) {
    opt = opt || {}; const steps = [];
    arr.forEach((e, i) => {
      const o = Array.isArray(e) ? { who: e[0], text: e[1] } : Object.assign({}, e);
      const st = Object.assign({ at: opt.at || 'player', zoom: opt.zoom || 1.3, dur: 2.2 }, o);
      if (i === 0 && opt.first) Object.assign(st, opt.first);
      steps.push(st);
    });
    if (!steps.length) { if (done) done(); return; }
    if (SIL.autoWin) { for (const s of steps) { if (s.fn) s.fn(G); if (s.min != null) G.min = s.min; } if (done) setTimeout(done, 0); return; }
    G.playCine(steps, () => { if (done) done(); });
  };
  T.card = (title, sub, done, opt) => T.scene([Object.assign({ black: true, card: title, cardSub: sub || '', dur: 3.2, hit: 'boom', text: '' }, opt || {})], null, done);

  /* ---------- Schwierigkeit: skaliert die Minispiel-Optionen (Option „diff“: leicht/normal/schwer) ---------- */
  T.diff = () => { try { return SIL.save.getOpt('diff', 'schwer'); } catch (e) { return 'schwer'; } };
  T.harden = function (type, o) {
    const lvl = T.diff(); o = Object.assign({}, o); if (lvl === 'normal') return o;
    if (lvl === 'leicht') { o.assist = (o.assist || 0) + 0.3; return o; }
    o.assist = (o.assist || 0) - 0.45;                         // schwer: Gegner stärker/schneller, Schaden höher, Zeit knapper
    if (type === 'chase') {
      o.traffic = o.traffic != null ? Math.min(1, o.traffic * 1.3 + 0.05) : undefined; o.obstacles = o.obstacles != null ? Math.min(0.8, o.obstacles * 1.25 + 0.04) : undefined;
      if (o.timeLimit) o.timeLimit = Math.round(o.timeLimit * 0.88); if (o.cpBonus) o.cpBonus = Math.round(o.cpBonus * 0.85);
      if (o.fleeSpeed) o.fleeSpeed = Math.min(0.95, o.fleeSpeed * 1.08);
      if (o.pursuers) { const ps = o.pursuers.map(p => Object.assign({}, p, p.hp ? { hp: Math.round(p.hp * 1.3) } : {})); const hunter = ps.find(p => p.kind && p.kind !== 'flee'); if (hunter && ps.length < 4) ps.push(Object.assign({}, hunter, { at: (hunter.at || 300) + 240, color: '#2a2d33' })); o.pursuers = ps; }
      if (o.shakeTime) o.shakeTime = Math.round(o.shakeTime * 1.25);
    } else if (type === 'fight') {
      if (o.enemies && o.enemies.length >= 2 && o.enemies.length < 7) { const e = o.enemies[o.enemies.length - 1]; o.enemies = o.enemies.concat([Object.assign({}, e, { x: e.x + 36, y: e.y + (e.y > 270 ? -60 : 60), t: e.t === 'boss' ? 'thug' : e.t })]); }
      if (o.hp) o.hp = Math.round(o.hp * 0.9); if (o.holdTime) o.holdTime = Math.round(o.holdTime * 1.15);
    } else if (type === 'hack') {
      if (o.alarmMax) o.alarmMax = Math.round(o.alarmMax * 0.85); if (o.mash) o.mash = Object.assign({}, o.mash, { need: Math.round(o.mash.need * 1.25), time: o.mash.time * 0.95 });
      if (o.tasks) o.tasks = o.tasks.map(t => Object.assign({}, t, { time: (t.time || 4) * 0.9 }));
    }
    return o;
  };

  /* ---------- Minispiele ---------- */
  T.mini = function (type, opts, done) {
    if (SIL.recordMini) SIL.recordMini.push({ type, opts: Object.assign({}, opts) });
    if (SIL.autoWin) { setTimeout(() => done(Object.assign({ win: true, kills: 2, silent: true, hp: 100, leaks: 0, dmg: 0, cargo: 100, time: 60, alarm: 0 }, SIL.autoWin === true ? {} : SIL.autoWin)), 0); return; }
    SIL.input.reset(); if (UI.closeModal) UI.closeModal();
    opts = T.harden(type, opts);
    opts = Object.assign({}, opts, { done: r => { SIL.input.reset(); done(r || {}); } });
    const g = SIL.mini.open(type, opts); if (!g) done({ aborted: true, win: false });
  };

  /* ---------- Beats abspielen ---------- */
  /* Beat: {t:'say',lines,opt} {t:'dlg',lines} {t:'card',title,sub} {t:'fn',fn(G,next)} {t:'skip',min} {t:'pay',n,who}
     {t:'fight'|'chase'|'hack', o:opts|fn, who, soft, after(r,G)} {t:'unlock',id} {t:'set',flag,v} */
  T.play = function (beats, done) {
    let i = 0, over = false;
    const fin = ok => { if (over) return; over = true; if (done) done(ok); };
    const nextB = () => {
      if (over) return;
      if (i >= beats.length) return fin(true);
      let b = beats[i++]; if (typeof b === 'function') b = b(G, T.res); if (!b) return nextB();
      if (b.if && !b.if(G)) return nextB();
      const cont = () => nextB();
      switch (b.t) {
        case 'say': T.scene(typeof b.lines === 'function' ? b.lines(G) : b.lines, b.opt, cont); break;
        case 'dlg': T.dlg(typeof b.lines === 'function' ? b.lines(G) : b.lines, cont); break;
        case 'card': T.card(b.title, b.sub, cont, b.opt); break;
        case 'fn': b.fn(G, cont); break;
        case 'skip': G.skip(b.min); cont(); break;
        case 'pay': T.money(b.who, b.n); if (b.msg) UI.toast(b.msg, b.n >= 0 ? 'good' : 'bad'); cont(); break;
        case 'set': if (b.flag) G.flags[b.flag] = b.v === undefined ? true : b.v; if (b.stat) T.stat(b.stat, b.n); cont(); break;
        case 'unlock': if (!G.chars[b.id].unlocked) G.unlockChar(b.id); cont(); break;
        case 'fight': case 'chase': case 'hack': {
          let o = typeof b.o === 'function' ? b.o(G) : Object.assign({}, b.o);
          if (b.t === 'fight' && !o.hero) o.hero = T.hero(b.who);
          if (b.t === 'chase' && b.tune !== false) { const tu = T.tune(); if (o.armor == null) o.armor = tu.armor; if (o.grip == null) o.grip = tu.grip; if (o.bumper == null) o.bumper = tu.bumper; }
          T.mini(b.t, o, r => {
            T.res = r; if (b.after) b.after(r, G);
            if (r.aborted && !r.win) { if (b.soft) cont(); else fin(false); } else cont();
          });
          break; }
        default: cont();
      }
    };
    nextB();
  };

  /* ---------- Missions-Baukasten ---------- */
  /* T.mission({id,title,who,...quest-Felder, steps:[{text, at, when, play:[beats], flag, done}]}) */
  const targetOf = at => !at ? null : (typeof at === 'function' ? null : at.place ? { place: at.place } : at.home ? { home: true } : at.interior ? { place: at.interior } : at.x != null ? { x: at.x, y: at.y, map: at.map || 'sillian' } : null);
  T.mission = function (m) {
    const SQ = SIL.story;
    const steps = m.steps.map((s, k) => {
      const flag = s.flag || ('ms_' + m.id + '_' + k);
      const o = { src: s.play, text: s.text, at: s.at, when: s.when, target: s.target || (G2 => targetOf(typeof s.at === 'function' ? null : s.at)) };
      if (s.play) {
        o.done = G2 => !!G2.flags[flag];
        o.run = (G2, finish) => T.play(typeof s.play === 'function' ? s.play(G2) : s.play, ok => { if (ok === false) { finish(false); return; } G2.flags[flag] = true; if (s.after) s.after(G2); finish(true); });
        o.skip = G2 => { for (const b of (s.play && typeof s.play !== 'function' ? s.play : [])) { if (!b || typeof b === 'function') continue; if (b.t === 'unlock' && !G2.chars[b.id].unlocked) G2.unlockChar(b.id); else if (b.t === 'set') { if (b.flag) G2.flags[b.flag] = b.v === undefined ? true : b.v; } else if (b.t === 'pay') T.money(b.who, b.n); } G2.flags[flag] = true; if (s.after) s.after(G2); G2.ui.toast('Schritt übersprungen.', 'info'); };
      } else o.done = s.done;
      return o;
    });
    const d = Object.assign({}, m, { steps, onDone: G2 => { G2.flags[m.id + '_done'] = true; G2.flags[m.id + '_day'] = G2.day; if (m.onDone) m.onDone(G2); } });
    SQ.quests.push(d); SQ.missions[m.id] = d; return d;
  };
  /* ---------- Figur an Ort setzen (Quest forceSwitch+moveTo) ---------- */
  G.moveCharTo = function (id, to) {
    const c = G.chars[id], p = G.people[id]; if (!c || !p) return;
    let x, y, map = 'sillian';
    if (to.place) { const i = SIL.NPCs.idx[to.place]; if (i) { x = i.b.front.x; y = i.b.front.y + 6; map = i.map; } }
    else { x = to.x; y = to.y; map = to.map || 'sillian'; }
    if (x == null) return;
    c.loc = { s: 'out', map }; c.x = x; c.y = y; p.x = x; p.y = y; p.hidden = false; p.loc = { s: 'out', map };
  };
  const _sw = G.switchChar;
  G.switchChar = function (id) {
    if (id !== G.cur.id && G.scene && G.scene.kind === 'in') { const nc = G.chars[id]; if (nc && nc.loc && nc.loc.s === 'out') { SIL.NPCs.exitScene(G, G.scene); G.scene = G.scenes[nc.loc.map || 'sillian']; G.cam.bounds = null; } }
    return _sw.apply(this, arguments);
  };

  /* ---------- Handy-Helfer ---------- */
  T.sms = (from, text) => G.addSms(from, text);
  T.mail = (from, subject, text) => G.addMail && G.addMail(from, subject, text);
  T.note = (title, text) => G.addNote && G.addNote(title, text);
})();
