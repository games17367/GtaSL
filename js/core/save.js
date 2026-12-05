/* Speicherstände (localStorage) – Slots: auto, 1, 2, 3 */
(function () {
  'use strict';
  const SIL = window.SIL;
  const S = SIL.save = {};
  const KEY = 'sillian_die_weisse_linie_v1_';
  S.SLOTS = ['auto', '1', '2', '3', 'life'];

  S.write = function (slot, state, meta) {
    try {
      localStorage.setItem(KEY + slot, JSON.stringify({ v: 1, saved: Date.now(), meta: meta || {}, state }));
      return true;
    } catch (e) { console.warn('Speichern fehlgeschlagen', e); return false; }
  };
  S.read = function (slot) {
    try { const s = localStorage.getItem(KEY + slot); return s ? JSON.parse(s) : null; } catch (e) { return null; }
  };
  S.meta = function (slot) {
    const r = S.read(slot);
    return r ? Object.assign({ saved: r.saved }, r.meta) : null;
  };
  S.remove = function (slot) { try { localStorage.removeItem(KEY + slot); } catch (e) { /* ignorieren */ } };
  S.any = () => S.SLOTS.some(s => S.read(s));
  S.latestSlot = function () {
    let best = null, t = 0;
    for (const s of S.SLOTS) { const r = S.read(s); if (r && r.saved > t) { t = r.saved; best = s; } }
    return best;
  };
  // Online-Welten: benannte, dauerhaft gespeicherte Welten (Slot 'w_<id>', fester Code)
  S.worlds = () => { const w = S.getOpt('worlds', []); return Array.isArray(w) ? w : []; };
  S.saveWorlds = w => S.setOpt('worlds', w);
  S.addWorld = function (name, code, role) {
    const w = S.worlds(); const id = 'w' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
    const rec = { id, name: String(name || 'Welt').trim().slice(0, 24) || 'Welt', code, role, created: Date.now(), last: 0 }; w.push(rec); S.saveWorlds(w); return rec;
  };
  S.worldSlot = id => 'w_' + id;
  S.touchWorld = function (id) { const w = S.worlds(), r = w.find(x => x.id === id); if (r) { r.last = Date.now(); S.saveWorlds(w); } };
  S.delWorld = function (id) { S.remove(S.worldSlot(id)); S.saveWorlds(S.worlds().filter(x => x.id !== id)); };
  S.getOpt = function (k, d) { try { const v = localStorage.getItem(KEY + 'opt_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  S.setOpt = function (k, v) { try { localStorage.setItem(KEY + 'opt_' + k, JSON.stringify(v)); } catch (e) { /* ignorieren */ } };
})();
