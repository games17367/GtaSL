/* ONLINE-MODUS (Phase 1): echte Mehrspieler-Verbindung ohne eigenen Server.
   - Verbindung: WebRTC-Datenkanäle (Browser ↔ Browser). Der Host-Spieler ist die „Welt“ (Stern-Topologie, bis 8 Spieler).
   - Einladungscode: 6 Zeichen. Der Verbindungsaufbau (Signalisierung) läuft über den kostenlosen öffentlichen Dienst ntfy.sh
     (kein Konto, kein Schlüssel); danach fließen alle Spieldaten direkt zwischen den Browsern.
   - Synchronisiert: Position/Blickrichtung/Gehanimation, Fahrzeuge, Avatar (Name + Aussehen), Chat, Tageszeit.
   - Prüfung auf dem Host: Namens-/Aussehen-Bereinigung, Chat-Länge + Rate-Limit, Positions-Plausibilität. */
(function () {
  'use strict';
  const SIL = window.SIL, U = SIL.util, h = U.h;
  const N = SIL.net = { role: 'off', status: 'Offline', code: null, me: { pid: 0, name: '' }, players: {}, chat: [], max: 8, sigBase: 'https://ntfy.sh', ice: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' }], iceWait: 3000, msgMax: 3000, chunk: 2800, joinTimeout: 22000, onChange: null };
  try { const q = new URLSearchParams(location.search); if (q.get('sig')) N.sigBase = q.get('sig'); if (q.get('nostun')) N.ice = []; } catch (e) { /* */ }
  const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', STYLES = ['short', 'long', 'pony', 'bald'];
  const clean = (s, n) => String(s == null ? '' : s).replace(/[<>&"'`\u0000-\u001f]/g, '').trim().slice(0, n);
  const colr = (c, d) => (typeof c === 'string' && /^#[0-9a-f]{3,6}$/i.test(c)) ? c : d;
  const cleanLook = l => { l = l || {}; return { skin: colr(l.skin, '#d6a583'), hair: colr(l.hair, '#2a2018'), style: STYLES.includes(l.style) ? l.style : 'short', top: colr(l.top, '#3a5a8a'), pants: colr(l.pants, '#2a2e3a'), shoes: '#2a2a2a', cap: l.cap ? colr(l.cap, '#3a3a3a') : undefined, beard: l.beard ? 'rgba(90,70,50,.6)' : undefined }; };
  const changed = () => { if (N.onChange) try { N.onChange(); } catch (e) { /* */ } };
  const setStatus = s => { N.status = s; changed(); };
  const chans = {};                       // host: pid → {pc, s, e}; client: {pc, s, e}
  let es = null, nextPid = 1, sendT = 0, clockT = 0, hostChan = null, topic = null, joinTimer = null;
  const seenCid = new Set();

  /* ---------- Avatar ---------- */
  N.defaultAvatar = () => ({ name: '', skin: '#d6a583', hair: '#2a2018', style: 'short', top: '#3a5a8a', pants: '#2a2e3a', cap: false, beard: false });
  N.avatar = () => { let a = null; try { a = SIL.save.getOpt('avatar', null); } catch (e) { /* */ } return Object.assign(N.defaultAvatar(), a || {}); };
  N.setAvatar = a => { SIL.save.setOpt('avatar', a); if (N.role !== 'off') { N.me.name = clean(a.name, 14) || N.me.name; N.me.look = cleanLook(a); if (N.role === 'client') send('e', { t: 'avatar', name: N.me.name, look: N.me.look }); else { N.players[0].name = N.me.name; N.players[0].look = N.me.look; bcast('e', { t: 'avatar', pid: 0, name: N.me.name, look: N.me.look }); } changed(); } };
  const myInfo = () => { const a = N.avatar(); const name = clean(a.name, 14) || (SIL.G && SIL.G.cur ? SIL.G.cur.name || SIL.data.chars[SIL.G.cur.id].name : 'Spieler'); return { name, look: cleanLook({ skin: a.skin, hair: a.hair, style: a.style, top: a.top, pants: a.pants, cap: a.cap ? '#2a4a8a' : null, beard: a.beard }) }; };

  /* ---------- Signalisierung (ntfy.sh) ---------- */
  // ntfy begrenzt Nachrichten auf 4096 Byte (größere werden zu Dateianhängen) → lange Nachrichten in Teile zerlegen
  const post = body => fetch(N.sigBase + '/' + topic, { method: 'POST', body }).then(r => { if (!r.ok) setStatus('Vermittlungsdienst lehnt ab (HTTP ' + r.status + ')'); return r.ok; }).catch(() => { setStatus('Vermittlungsdienst nicht erreichbar' + sandboxHint()); return false; });
  const pub = msg => { const s = JSON.stringify(msg); if (s.length <= N.msgMax) return post(s); const id = Math.random().toString(36).slice(2, 8), n = Math.ceil(s.length / N.chunk); const jobs = []; for (let i = 0; i < n; i++) jobs.push(post(JSON.stringify({ t: 'part', id, i, n, d: s.slice(i * N.chunk, (i + 1) * N.chunk) }))); return Promise.all(jobs); };
  const parts = {};
  const sandboxHint = () => { try { return window.self !== window.top ? ' – dieses Fenster blockiert Internetverbindungen (Vorschau). Öffne das Spiel direkt von GitHub Pages oder als Datei.' : ''; } catch (e) { return ' – eingebettete Vorschau blockiert Internet. Spiel direkt öffnen.'; } };
  function sub(handler) {
    if (es) es.close(); es = new EventSource(N.sigBase + '/' + topic + '/sse');
    es.onmessage = ev => { let d; try { d = JSON.parse(ev.data); } catch (e) { return; } if (d.event !== 'message') return; let m; try { m = JSON.parse(d.message); } catch (e) { return; } if (!m || !m.t) return; if (m.t === 'part') { const q = parts[m.id] = parts[m.id] || { n: m.n, p: {} }; q.p[m.i] = m.d; if (Object.keys(q.p).length === q.n) { delete parts[m.id]; let full = ''; for (let i = 0; i < q.n; i++) full += q.p[i]; try { m = JSON.parse(full); } catch (x) { return; } } else return; } handler(m); };
    return new Promise(res => { es.onopen = () => res(true); setTimeout(() => res(false), 4000); });
  }
  const mkPC = () => new RTCPeerConnection({ iceServers: N.ice });
  const iceDone = pc => new Promise(res => { if (pc.iceGatheringState === 'complete') return res(); const f = () => { if (pc.iceGatheringState === 'complete') { pc.removeEventListener('icegatheringstatechange', f); res(); } }; pc.addEventListener('icegatheringstatechange', f); setTimeout(res, N.iceWait); });
  const slim = sdp => sdp.split('\r\n').filter(l => !/^a=(extmap|rtcp-fb|fmtp)/.test(l)).join('\r\n');

  /* ---------- Senden / Empfangen ---------- */
  function send(kind, obj, pid) {
    const c = pid !== undefined ? chans[pid] : (N.role === 'client' ? hostChan : null); if (!c) return false; const ch = c[kind]; if (!ch || ch.readyState !== 'open') return false;
    try { ch.send(JSON.stringify(obj)); return true; } catch (e) { return false; }
  }
  function bcast(kind, obj, except) { for (const pid in chans) if (+pid !== except) send(kind, obj, +pid); }

  /* ---------- Host ---------- */
  N.newCode = () => { let c = ''; for (let i = 0; i < 6; i++) c += ALPHA[Math.floor(Math.random() * ALPHA.length)]; return c; };
  N.host = async function (fixedCode) {
    N.leave(true); N.role = 'host'; const fc = String(fixedCode || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8); const code = fc.length >= 4 ? fc : N.newCode();
    N.code = code; topic = 'sillian-life-' + code.toLowerCase(); nextPid = 1; const me = myInfo(); N.me = { pid: 0, name: me.name, look: me.look };
    N.players = { 0: { pid: 0, name: me.name, look: me.look, self: true } }; N.chat = []; setStatus('Verbinde mit Vermittlungsdienst …');
    const ok = await sub(onSignalHost); if (!ok) { N.role = 'off'; N.code = null; setStatus('Vermittlungsdienst (ntfy.sh) nicht erreichbar' + sandboxHint()); return false; }
    setStatus('Welt offen – Code ' + code + ' (' + 1 + '/' + N.max + ')'); return true;
  };
  async function onSignalHost(m) {
    if (m.t !== 'join' || !m.cid || seenCid.has(m.cid)) return; seenCid.add(m.cid);
    if (Object.keys(chans).length + 1 >= N.max) { pub({ t: 'full', cid: m.cid }); return; }
    const pid = nextPid++, pc = mkPC(), c = chans[pid] = { pc, s: null, e: null, rate: 0, lastChat: 0, last: null, hello: false };
    pc.ondatachannel = ev => { const ch = ev.channel; c[ch.label] = ch; ch.onmessage = e2 => onHostMsg(pid, e2.data); ch.onclose = () => { if (ch.label === 'e') dropPeer(pid); }; };
    pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed' || pc.connectionState === 'closed') dropPeer(pid); };
    try { await pc.setRemoteDescription({ type: 'offer', sdp: m.sdp }); await pc.setLocalDescription(await pc.createAnswer()); await iceDone(pc); pub({ t: 'ans', cid: m.cid, sdp: slim(pc.localDescription.sdp) }); } catch (e) { dropPeer(pid); }
    setTimeout(() => { if (chans[pid] && !chans[pid].hello) dropPeer(pid); }, 25000);
  }
  function dropPeer(pid) {
    const c = chans[pid]; if (!c) return; delete chans[pid]; try { c.pc.close(); } catch (e) { /* */ }
    const p = N.players[pid]; if (p) { delete N.players[pid]; bcast('e', { t: 'leave', pid }); sysMsg(p.name + ' hat das Spiel verlassen.'); changed(); }
  }
  function onHostMsg(pid, raw) {
    let m; try { m = JSON.parse(raw); } catch (e) { return; } const c = chans[pid]; if (!c || !m) return; const now = performance.now(); c.lastRx = now; if (m.t === 'ping') return;
    if (m.t === 'hello') {
      if (c.hello) return; c.hello = true; const name = clean(m.name, 14) || 'Spieler' + pid, look = cleanLook(m.look);
      N.players[pid] = { pid, name, look }; const list = {}; for (const k in N.players) list[k] = { name: N.players[k].name, look: N.players[k].look };
      send('e', { t: 'welcome', pid, players: list, code: N.code, max: N.max, clock: SIL.G ? { min: SIL.G.min, day: SIL.G.day } : null }, pid);
      bcast('e', { t: 'join', pid, name, look }, pid); sysMsg(name + ' ist beigetreten.'); changed();
    } else if (!c.hello) return;
    else if (m.t === 'st') {
      const p = N.players[pid]; if (!p) return; const x = +m.x, y = +m.y, a = +m.a; if (![x, y, a].every(Number.isFinite)) return;
      const dtm = Math.max(0.05, (now - (c.lastT || now - 100)) / 1000); c.lastT = now; const loc = clean(m.loc, 24);
      // grobe Plausibilität: einzelner Ausreißer (Sprung > Maximaltempo) wird verworfen; ein Sprung, der beim nächsten Paket bestätigt wird, gilt als Teleport (Schlaf, Schnellreise, Ortswechsel)
      if (p.st && p.st.loc === loc) { const d = Math.hypot(x - p.st.x, y - p.st.y); if (d > 1400 * dtm + 80) { const cd = p.cand; if (cd && cd.loc === loc && Math.hypot(x - cd.x, y - cd.y) < 160) { p.cand = null; } else { p.cand = { x, y, loc }; return; } } else p.cand = null; }
      p.st = { x: Math.max(-2000, Math.min(60000, x)), y: Math.max(-2000, Math.min(60000, y)), a, loc, d: ['u', 'd', 'l', 'r'].includes(m.d) ? m.d : 'd', mv: m.mv ? 1 : 0, dv: m.dv ? { type: clean(m.dv.type, 12), color: colr(m.dv.color, '#888'), s: Math.max(-900, Math.min(900, +m.dv.s || 0)) } : null, pets: SIL.pets ? SIL.pets.clean(m.pets) : undefined, park: SIL.park ? SIL.park.clean(m.park) : undefined };
    } else if (m.t === 'chat') { if (now - c.lastChat < 450) return; c.lastChat = now; const text = clean(m.text, 140); if (text) chatMsg(pid, text); }
    else if (m.t === 'pp') { if (now - (c.lastPP || 0) < 600) return; c.lastPP = now; const to = +m.to, pi = N.players[pid], msg = { t: 'pp', from: pi ? pi.name : '?', i: m.i | 0 }; if (to === 0) { if (SIL.pets) SIL.pets.onPetted(msg.i, msg.from); } else if (N.players[to]) send('e', msg, to); }
    else if (m.t === 'avatar') { const p = N.players[pid]; if (!p) return; p.name = clean(m.name, 14) || p.name; p.look = cleanLook(m.look); bcast('e', { t: 'avatar', pid, name: p.name, look: p.look }); changed(); }
  }
  function chatMsg(pid, text) { const p = N.players[pid]; const msg = { pid, name: p ? p.name : '?', text, t: Date.now() }; pushChat(msg); bcast('e', { t: 'chat', pid, name: msg.name, text }); }
  function sysMsg(text) { pushChat({ pid: -1, name: '', text, t: Date.now(), sys: true }); if (N.role === 'host') bcast('e', { t: 'sys', text }); }
  function pushChat(msg) {
    N.chat.push(msg); if (N.chat.length > 60) N.chat.shift(); const ent = N.ents[msg.pid]; if (ent && !msg.sys) { ent.say(msg.text, 5); }
    if (!msg.sys && msg.pid === N.me.pid && SIL.G && SIL.G.curP && SIL.G.mode === 'play') { try { SIL.G.curP().say(msg.text, 5); } catch (e) { /* */ } }
    feed(msg); changed();
  }
  N.petPet = function (to, i) { if (N.role === 'client') send('e', { t: 'pp', to: +to, i: i | 0 }); else if (N.role === 'host' && +to !== 0 && N.players[+to]) send('e', { t: 'pp', from: N.me.name, i: i | 0 }, +to); };
  N.say = function (text) {
    text = clean(text, 140); if (!text || N.role === 'off') return false;
    if (N.role === 'host') chatMsg(0, text); else send('e', { t: 'chat', text }); return true;
  };

  /* ---------- Client ---------- */
  N.join = async function (code) {
    N.leave(true); code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (code.length !== 6) { setStatus('Code muss 6 Zeichen haben'); return false; }
    N.role = 'client'; N.code = code; topic = 'sillian-life-' + code.toLowerCase(); setStatus('Verbinde mit Vermittlungsdienst …');
    const cid = Math.random().toString(36).slice(2, 12), pc = mkPC(); hostChan = { pc, s: null, e: null }; let answered = false;
    const fail = msg => { if (N.role !== 'client' || N.me.pid > 0) return; setStatus(msg); const keep = msg; N.leave(true); N.status = keep; changed(); };
    pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed') fail('Verbindung fehlgeschlagen (Netzwerk blockiert?)'); };
    const ok = await sub(async m => {
      if (m.cid !== cid) return;
      if (m.t === 'full') return fail('Die Welt ist voll (' + N.max + ' Spieler).');
      if (m.t === 'ans' && !answered) { answered = true; try { await pc.setRemoteDescription({ type: 'answer', sdp: m.sdp }); setStatus('Verbinde direkt mit Host …'); } catch (e) { fail('Antwort des Hosts ungültig'); } }
    });
    if (!ok) { N.role = 'off'; N.code = null; setStatus('Vermittlungsdienst (ntfy.sh) nicht erreichbar' + sandboxHint()); return false; }
    const chS = pc.createDataChannel('s', { ordered: false, maxRetransmits: 0 }), chE = pc.createDataChannel('e'); hostChan.s = chS; hostChan.e = chE;
    chE.onopen = () => { const me = myInfo(); N.me.name = me.name; N.me.look = me.look; send('e', { t: 'hello', name: me.name, look: me.look }); };
    chE.onmessage = e => onClientMsg(e.data); chE.onclose = () => { if (N.role === 'client') { setStatus('Verbindung zum Host getrennt'); sysMsg('Verbindung zum Host getrennt.'); N.leave(true); N.status = 'Verbindung zum Host getrennt'; changed(); } };
    chS.onmessage = e => onClientMsg(e.data);
    try { await pc.setLocalDescription(await pc.createOffer()); await iceDone(pc); const pr = await pub({ t: 'join', cid, sdp: slim(pc.localDescription.sdp) }); if (pr === false || (Array.isArray(pr) && pr.includes(false))) return fail(N.status); setStatus('Warte auf Host …'); } catch (e) { fail('Verbindungsaufbau fehlgeschlagen'); return false; }
    joinTimer = setTimeout(() => fail('Host nicht erreichbar – Code prüfen oder Host fragen, ob die Welt noch offen ist.'), N.joinTimeout);
    return true;
  };
  function onClientMsg(raw) {
    let m; try { m = JSON.parse(raw); } catch (e) { return; } if (!m) return; if (hostChan) hostChan.lastRx = performance.now();
    if (m.t === 'welcome') {
      clearTimeout(joinTimer); N.me.pid = m.pid; N.max = m.max || N.max; N.players = {}; for (const k in m.players) N.players[k] = { pid: +k, name: m.players[k].name, look: cleanLook(m.players[k].look), self: +k === m.pid };
      N.chat = []; setStatus('Online – Welt ' + N.code); sysMsg('Verbunden. Mit T chatten.'); if (m.clock && SIL.G) { SIL.G.min = m.clock.min; SIL.G.day = m.clock.day; }
    } else if (m.t === 'join') { N.players[m.pid] = { pid: m.pid, name: clean(m.name, 14), look: cleanLook(m.look) }; sysMsg(clean(m.name, 14) + ' ist beigetreten.'); }
    else if (m.t === 'leave') { const p = N.players[m.pid]; delete N.players[m.pid]; dropEnt(m.pid); if (p) sysMsg(p.name + ' hat das Spiel verlassen.'); }
    else if (m.t === 'avatar') { const p = N.players[m.pid]; if (p) { p.name = clean(m.name, 14); p.look = cleanLook(m.look); changed(); } }
    else if (m.t === 'chat') pushChat({ pid: m.pid, name: clean(m.name, 14), text: clean(m.text, 140), t: Date.now() });
    else if (m.t === 'sys') pushChat({ pid: -1, name: '', text: clean(m.text, 120), t: Date.now(), sys: true });
    else if (m.t === 's') { for (const k in m.p) { const pl = N.players[k]; if (pl && +k !== N.me.pid) pl.st = m.p[k]; } }
    else if (m.t === 'pp') { if (SIL.pets) SIL.pets.onPetted(m.i | 0, clean(m.from, 14)); }
    else if (m.t === 'clock' && SIL.G) { const d = (m.day - SIL.G.day) * 1440 + (m.min - SIL.G.min); if (Math.abs(d) > 3) { SIL.G.min = m.min; SIL.G.day = m.day; } }
  }

  N.leave = function (silent) {
    clearTimeout(joinTimer); if (es) { es.close(); es = null; }
    for (const pid in chans) { try { chans[pid].pc.close(); } catch (e) { /* */ } delete chans[pid]; }
    if (hostChan) { try { hostChan.pc.close(); } catch (e) { /* */ } hostChan = null; }
    for (const k in N.ents) dropEnt(k); const was = N.role; N.role = 'off'; N.code = null; N.players = {}; N.me = { pid: 0, name: '' }; seenCid.clear(); topic = null;
    if (!silent) { N.status = 'Offline'; changed(); } if (was !== 'off' && !silent) feed({ sys: true, text: 'Online-Modus beendet.' });
  };

  /* ---------- Spiel-Anbindung: lokale Zustände senden, fremde Spieler darstellen ---------- */
  N.ents = {}; N.vehs = {};
  const dropEnt = k => { delete N.ents[k]; delete N.vehs[k]; };
  const locKey = G => G.scene.kind === 'out' ? 'o:' + G.outMap : 'i:' + G.scene.id;
  function localState(G) {
    const p = G.curP(), pp = G.playerPos(), dv = G.drivingVeh; if (!p || !pp) return null;
    return { x: Math.round(pp.x * 10) / 10, y: Math.round(pp.y * 10) / 10, a: dv ? Math.round(dv.a * 1000) / 1000 : 0, loc: locKey(G), d: p.dir, mv: p.moving ? 1 : 0, dv: dv ? { type: dv.type, color: dv.color, s: Math.round(dv.v || 0) } : null, pets: SIL.pets ? SIL.pets.pack(G) : undefined, park: SIL.park ? SIL.park.pack() : undefined };
  }
  N.update = function (dt) {
    if (N.role === 'off') return; const G = SIL.G, now = performance.now(); if (!G || G.mode !== 'play' || !G.cur) return;
    // hostseitig + clientseitig: Entitäten angleichen
    for (const k in N.players) {
      const pl = N.players[k]; if (+k === N.me.pid || !pl.st) continue;
      let e = N.ents[k]; if (!e) { e = N.ents[k] = new SIL.Person({ id: 'net' + k, name: pl.name, look: pl.look }); e.isRemote = true; e.x = pl.st.x; e.y = pl.st.y; }
      e.name = pl.name; e.look = pl.look; e.tag = pl.name; const st = pl.st, k2 = Math.min(1, dt * 11), ox = e.x, oy = e.y;
      if (Math.hypot(st.x - e.x, st.y - e.y) > 500) { e.x = st.x; e.y = st.y; } else { e.x += (st.x - e.x) * k2; e.y += (st.y - e.y) * k2; }
      e.dir = st.d; e.moving = !!st.mv || Math.hypot(e.x - ox, e.y - oy) > 0.4; e.stepAnim(dt, e.moving, 92); e.update(dt); e.loc = { s: 'net' }; e.hidden = !!st.dv; e.pkey = st.loc; if (SIL.park) SIL.park.remote(e, st);
      if (st.dv) { let v = N.vehs[k]; if (!v || v.type !== st.dv.type) { v = N.vehs[k] = new SIL.Vehicle({ type: st.dv.type || 'hatch', color: st.dv.color, owner: 'net', name: pl.name, plate: 'NET ' + k, x: st.x, y: st.y, a: st.a, parked: false }); v.x = st.x; v.y = st.y; v.a = st.a; v.pkey = st.loc; v.map = st.loc.slice(2); }
        v.color = st.dv.color; v.pkey = st.loc; v.map = st.loc.slice(2); v.x += (st.x - v.x) * k2; v.y += (st.y - v.y) * k2; let da = st.a - v.a; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI; v.a += da * k2; v.v = st.dv.s; v.lights = G.env && G.env.night > 0.3; } else delete N.vehs[k];
    }
    for (const k in N.ents) if (!N.players[k]) dropEnt(k);
    // Senden (10 Hz)
    sendT -= dt; if (sendT <= 0) {
      sendT = 0.1; const st = localState(G);
      if (st) {
        if (N.role === 'client') { if (N.me.pid > 0) send('s', Object.assign({ t: 'st' }, st)); }
        else { const me = N.players[0]; if (me) { me.st = st; } const pk = {}; for (const k in N.players) if (N.players[k].st) pk[k] = N.players[k].st; if (Object.keys(chans).length) bcast('s', { t: 's', p: pk }); }
      }
    }
    // Host: gemeinsame Zustände der Clients werden im 's'-Broadcast verteilt; hier nur Nachrichten-Fade
  };
  function chip() {
    let e = document.getElementById('netChip'); if (!e) { e = document.createElement('div'); e.id = 'netChip'; e.onclick = () => { if (SIL.G && SIL.G.mode === 'play' && !SIL.ui.modalOpen) N.panel(); }; (document.getElementById('ui') || document.body).appendChild(e); }
    if (N.role === 'off') { e.style.display = 'none'; return; } e.style.display = ''; const n = Object.keys(N.players).length, ok = N.role === 'host' || N.me.pid > 0;
    e.textContent = '🌍 ' + (ok ? N.code + ' · ' + n + (n === 1 ? ' Spieler' : ' Spieler') : 'verbinde …');
  }
  // Herzschlag (unabhängig vom Spielzustand): Clients melden sich alle 2 s, Host entfernt stille Clients, Host sendet Uhrzeit
  let tick = 0;
  setInterval(() => {
    chip(); if (N.role === 'off') return; tick++; const now = performance.now();
    if (N.role === 'client') { if (N.me.pid > 0) { if (tick % 2 === 0) send('e', { t: 'ping' }); if (hostChan && hostChan.lastRx && now - hostChan.lastRx > 10000) { sysMsg('Host antwortet nicht mehr.'); N.leave(true); N.status = 'Verbindung zum Host verloren'; changed(); } } }
    else { for (const pid in chans) { const c = chans[pid]; if (c.hello && now - (c.lastRx || now) > 8000) dropPeer(+pid); } if (tick % 3 === 0 && SIL.G && SIL.G.cur) bcast('e', { t: 'clock', min: SIL.G.min, day: SIL.G.day }); }
  }, 1000);
  // Hostseitig: eingehende Client-Zustände (st) landen in players[pid].st → werden oben mitgesendet.
  const here = G => locKey(G);
  N.entities = function (G) {
    if (N.role === 'off') return []; const key = here(G), out = [];
    for (const k in N.ents) { const e = N.ents[k]; if (e.pkey === key && !e.hidden) out.push(e); }
    return out;
  };
  N.vehicles = function (G) {
    if (N.role === 'off') return []; const key = here(G), out = [];
    for (const k in N.vehs) { const v = N.vehs[k]; if (v.pkey === key) out.push(v); }
    return out;
  };
  N.count = () => Object.keys(N.players).length;

  /* ---------- Chat-Anzeige im Spiel ---------- */
  function feedEl() { let e = document.getElementById('netFeed'); if (!e) { e = document.createElement('div'); e.id = 'netFeed'; (document.getElementById('ui') || document.body).appendChild(e); } return e; }
  function feed(msg) {
    const e = feedEl(), d = document.createElement('div'); d.className = msg.sys ? 'sys' : ''; if (msg.sys) d.textContent = msg.text; else { const b = document.createElement('b'); b.textContent = msg.name + ': '; d.appendChild(b); d.appendChild(document.createTextNode(msg.text)); }
    e.appendChild(d); while (e.children.length > 6) e.removeChild(e.firstChild); setTimeout(() => { try { d.remove(); } catch (x) { /* */ } }, 14000);
  }

  /* ---------- Oberfläche ---------- */
  const btn = (t, f, cls) => h('button', { class: 'btn ' + (cls || ''), onclick: e => { e.stopPropagation(); SIL.audio.sfx('click'); f(e); } }, t);
  N.diagnose = async function (out) {
    const L = []; const add = (ok, t) => { L.push((ok ? '✅ ' : '❌ ') + t); out(L.join('\n')); };
    out('Prüfe …'); const has = typeof RTCPeerConnection === 'function'; add(has, has ? 'WebRTC im Browser vorhanden' : 'WebRTC fehlt (anderer Browser nötig)');
    let reach = false; try { const r = await Promise.race([fetch(N.sigBase + '/sillian-life-test', { method: 'POST', body: '{}' }), new Promise((_, rej) => setTimeout(rej, 6000))]); reach = r.ok; add(reach, 'Vermittlungsdienst ' + N.sigBase.replace('https://', '') + (reach ? ' erreichbar' : ' antwortet mit Fehler ' + r.status)); } catch (e) { add(false, 'Vermittlungsdienst nicht erreichbar' + sandboxHint()); }
    if (has) { try { const pc = new RTCPeerConnection({ iceServers: N.ice }); pc.createDataChannel('x'); let srflx = 0, host = 0; pc.onicecandidate = e => { if (e.candidate) { if (/typ srflx/.test(e.candidate.candidate)) srflx++; else if (/typ host/.test(e.candidate.candidate)) host++; } }; await pc.setLocalDescription(await pc.createOffer()); await new Promise(r => setTimeout(r, 4000)); pc.close(); add(srflx > 0, srflx > 0 ? 'Öffentliche Adresse gefunden (Internet-Verbindung möglich)' : 'Keine öffentliche Adresse – Verbindung nur im selben WLAN möglich (' + host + ' lokale Adressen)'); } catch (e) { add(false, 'WebRTC-Test fehlgeschlagen'); } }
    try { add(window.self === window.top, window.self === window.top ? 'Spiel läuft direkt (nicht in Vorschau-Fenster)' : 'Spiel läuft in einem eingebetteten Vorschau-Fenster'); } catch (e) { add(false, 'Spiel läuft in einem eingebetteten Fenster'); }
  };
  N.chatBox = function () {
    if (N.role === 'off') { SIL.ui.toast('Nicht online – Pause → Online.', 'info'); return; }
    const inp = h('input', { type: 'text', maxlength: 140, placeholder: 'Nachricht …', class: 'netchat' }); const go = () => { if (inp.value.trim()) N.say(inp.value); SIL.ui.closeModal(); };
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') go(); e.stopPropagation(); });
    SIL.ui.modal('Chat', h('div', { class: 'netchatbox' }, inp, btn('Senden', go, 'big'))); setTimeout(() => inp.focus(), 50);
  };
  N.panel = function () {
    const G = SIL.G, ui = SIL.ui, body = h('div', { class: 'netpanel' });
    const diag = h('pre', { class: 'netdiag' });
    const curW = () => { const l = G.flags && G.flags.life; return l && l.world ? SIL.save.worlds().find(x => x.id === l.world) : null; };
    const render = () => {
      body.innerHTML = ''; const curW_ = curW();
      if (N.role === 'off' && !(SIL.life && SIL.life.on(G))) {
        const code = h('input', { type: 'text', maxlength: 8, placeholder: 'CODE', class: 'netcode', value: N.pendingCode || '' });
        const wname = h('input', { type: 'text', maxlength: 24, placeholder: 'Name der neuen Welt', class: 'netwname' });
        const begin = fn => { if (G.mode === 'play' && !(SIL.life && SIL.life.on(G))) G.saveGame('auto'); fn(); };
        const ws = SIL.save.worlds().slice().sort((a, b) => b.last - a.last);
        const fmtD = t => t ? new Date(t).toLocaleString('de-AT') : 'noch nie gespielt';
        body.append(h('p', {}, h('b', {}, '🌍 Online-Welten')), h('p', { class: 'muted' }, 'Online spielst du ohne Story: Start am Bahnhof, wenig Geld, kein Zuhause – Haus mieten/kaufen (Handy → Immobilien), Job suchen (Jobbörse). Jede Welt hat einen festen Code und wird automatisch gespeichert. Dein Story-Spielstand bleibt unberührt.'),
          h('div', { class: 'networlds' }, ws.length ? ws.map(w => h('div', { class: 'netw' }, h('div', {}, h('b', {}, (w.role === 'host' ? '👑 ' : '🧍 ') + w.name), h('div', { class: 'muted' }, 'Code ' + w.code + ' · ' + (w.role === 'host' ? 'du bist Host' : 'beigetreten') + ' · ' + fmtD(w.last))),
            h('div', {}, btn(w.role === 'host' ? 'Öffnen & hosten' : 'Öffnen & beitreten', () => begin(() => SIL.life.openWorld(w)), 'sm'), ' ', btn('Löschen', () => { if (confirm('Welt „' + w.name + '“ und ihren Spielstand löschen?')) { SIL.save.delWorld(w.id); render(); } }, 'sm')))) : [h('p', { class: 'muted' }, 'Noch keine Welt. Erstelle eine oder tritt mit einem Code bei.')]),
          h('p', {}, h('b', {}, 'Neue Welt erstellen')), wname, btn('🌍 Welt erstellen (du bist Host)', () => begin(() => SIL.life.createWorld(wname.value)), 'big'),
          h('p', {}, h('b', {}, 'Einer Welt beitreten')), h('div', { class: 'netjoin' }, code, btn('Beitreten', () => begin(() => SIL.life.joinWorld(code.value)), 'big')),
          h('p', { class: 'muted' }, 'Status: ' + N.status), btn('Mein Online-Avatar (Name, Aussehen)', () => N.avatarEditor(), ''), btn('🔧 Verbindung testen', () => N.diagnose(t => { diag.textContent = t; }), ''), diag,
          SIL.save.read('life') ? btn('Altes Online-Leben fortsetzen', () => { SIL.ui.els.modal.classList.remove('titlebg'); SIL.ui.closeModal(); G.loadGame('life'); }, '') : h('span'));
      } else if (N.role === 'off') {
        const code = h('input', { type: 'text', maxlength: 8, placeholder: 'CODE', class: 'netcode', value: N.pendingCode || (curW_ && curW_.role === 'guest' ? curW_.code : '') });
        body.append(h('p', { class: 'muted' }, (curW_ ? 'Welt „' + curW_.name + '“ · ' : '') + 'Spiele mit Freunden in derselben Welt. Einer erstellt die Welt (Host) und teilt den 6-stelligen Code, die anderen treten bei. Bis zu ' + N.max + ' Spieler. Der Host muss das Spiel offen lassen.'),
          h('p', { class: 'muted' }, 'Status: ' + N.status),
          btn('🔧 Verbindung testen', () => N.diagnose(t => { diag.textContent = t; }), ''), diag, btn('Mein Online-Avatar', () => N.avatarEditor(), ''), btn('🌍 Welt öffnen (Host' + (curW_ && curW_.role === 'host' ? ', Code ' + curW_.code : '') + ')', async () => { await N.host(curW_ && curW_.role === 'host' ? curW_.code : undefined); render(); }, 'big'),
          h('div', { class: 'netjoin' }, code, btn('Beitreten', async () => { await N.join(code.value); render(); }, 'big')));
      } else {
        const list = Object.values(N.players).map(p => h('li', {}, (p.pid === 0 ? '👑 ' : '🧍 ') + p.name + (p.pid === N.me.pid ? ' (du)' : '')));
        const link = location.origin !== 'null' && location.protocol !== 'file:' ? location.origin + location.pathname + '?join=' + N.code : null;
        body.append(h('div', { class: 'netbig' }, N.code), h('p', { class: 'muted' }, N.status), h('ul', { class: 'netlist' }, ...list),
          btn('Code kopieren', () => { try { navigator.clipboard.writeText(link || N.code); ui.toast('Kopiert: ' + (link || N.code), 'good'); } catch (e) { ui.toast('Code: ' + N.code, 'info'); } }, ''),
          btn('💬 Chat (T)', () => { ui.closeModal(); setTimeout(N.chatBox, 30); }, ''), btn('🔧 Verbindung testen', () => N.diagnose(t => { diag.textContent = t; }), ''), diag, btn('Mein Online-Avatar', () => N.avatarEditor(), ''), btn('Online beenden', () => { N.leave(); render(); }, ''));
      }
    };
    N.onChange = () => { if (ui.modalOpen && body.isConnected) render(); }; render();
    ui.modal('Online', body);
  };
  N.avatarEditor = function () {
    const ui = SIL.ui, a = N.avatar(), body = h('div', { class: 'netavatar' });
    const SK = ['#f1c9a5', '#d6a583', '#b98863', '#8a5d3f', '#5b3b27'], HC = ['#2a2018', '#6b4a2a', '#b8892f', '#c8c8c8', '#8a2a1a', '#e2d6a0'], TC = ['#3a5a8a', '#a33a3a', '#3a8a5a', '#d6b13a', '#4a4a52', '#e8e8e8', '#7a3a8a', '#d0702a'], PC = ['#2a2e3a', '#3a3a3a', '#4a5a3a', '#6a5a3a', '#7a8aa8'];
    const swatches = (arr, key) => h('div', { class: 'sw' }, ...arr.map(c => { const b = h('span', { class: 'swc' + (a[key] === c ? ' on' : ''), style: 'background:' + c, onclick: () => { a[key] = c; save(); draw(); } }); return b; }));
    const name = h('input', { type: 'text', maxlength: 14, value: a.name, placeholder: 'Dein Name', oninput: e => { a.name = e.target.value; save(); } });
    const style = h('select', { onchange: e => { a.style = e.target.value; save(); } }, ...[['short', 'Kurz'], ['long', 'Lang'], ['pony', 'Zopf'], ['bald', 'Glatze']].map(([v, t]) => h('option', { value: v, selected: a.style === v }, t)));
    const cap = h('input', { type: 'checkbox', checked: !!a.cap, onchange: e => { a.cap = e.target.checked; save(); } }), beard = h('input', { type: 'checkbox', checked: !!a.beard, onchange: e => { a.beard = e.target.checked; save(); } });
    const save = () => { N.setAvatar(Object.assign({}, a)); };
    const draw = () => { body.innerHTML = ''; body.append(h('label', {}, 'Name ', name), h('label', {}, 'Haut'), swatches(SK, 'skin'), h('label', {}, 'Haarfarbe'), swatches(HC, 'hair'), h('label', {}, 'Frisur ', style), h('label', {}, 'Oberteil'), swatches(TC, 'top'), h('label', {}, 'Hose'), swatches(PC, 'pants'), h('label', {}, 'Mütze ', cap), h('label', {}, 'Bart ', beard), h('p', { class: 'muted' }, 'Wird automatisch gespeichert. Andere Spieler sehen dieses Aussehen online.')); };
    draw(); ui.modal('Online-Avatar', body);
  };
  // Taste T = Chat; ?join=CODE → Online-Fenster mit Code
  window.addEventListener('keydown', e => { if (e.code === 'KeyT' && N.role !== 'off' && SIL.G && SIL.G.mode === 'play' && !SIL.ui.modalOpen && e.target.tagName !== 'INPUT') { e.preventDefault(); N.chatBox(); } });
  try { const j = new URLSearchParams(location.search).get('join'); if (j) { N.pendingCode = j.toUpperCase().slice(0, 8); let n = 0; const iv = setInterval(() => { if (++n > 60) clearInterval(iv); if (SIL.G && SIL.G.ready && SIL.ui && SIL.ui.modalOpen && SIL.G.mode === 'title') { clearInterval(iv); N.panel(); } }, 500); } } catch (e) { /* */ }
})();
