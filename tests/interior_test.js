// Prüft die Innenraum-Vorlagen: gleiche Zeilenlänge, Ausgang vorhanden, alle Interaktionen erreichbar
const load = require('./load_node');
const S = load(['js/core/util.js', 'js/data/interiors.js']); const T = S.SIL.data.interiorTemplates;
let bad = 0;
for (const [id, t] of Object.entries(T)) {
  const w = t.rows[0].length, h = t.rows.length;
  t.rows.forEach((r, i) => { if (r.length !== w) { console.log(id, 'Zeile', i, 'Länge', r.length, '≠', w); bad++; } });
  let ex = null; t.rows.forEach((r, y) => { const x = r.indexOf(t.exitChar); if (x >= 0) ex = [x, y]; });
  if (!ex) { console.log(id, 'kein Ausgang', t.exitChar); bad++; continue; }
  const solid = new Set('#CSTcBFKWLZPAXRaYJ'); const act = new Set('CSBFKWLZARXDYJ');
  const open = (x, y) => y >= 0 && y < h && x >= 0 && x < t.rows[y].length && !solid.has(t.rows[y][x]);
  // Start: Kachel oberhalb (für D) bzw. beliebige freie Nachbarkachel
  const seen = new Set(); const q = [];
  for (const [dx, dy] of [[0, -1], [1, 0], [-1, 0], [0, 1]]) if (open(ex[0] + dx, ex[1] + dy)) { q.push([ex[0] + dx, ex[1] + dy]); break; }
  if (!q.length) { console.log(id, 'Spawn blockiert'); bad++; continue; }
  while (q.length) { const [x, y] = q.pop(); const k = x + ',' + y; if (seen.has(k)) continue; seen.add(k); for (const [dx, dy] of [[0, -1], [1, 0], [-1, 0], [0, 1]]) if (open(x + dx, y + dy)) q.push([x + dx, y + dy]); }
  t.rows.forEach((r, y) => [...r].forEach((c, x) => {
    if (c === 'g' && !seen.has(x + ',' + y)) { console.log(id, 'Gastplatz unerreichbar', x, y); bad++; }
    if (act.has(c) || c === 'N') { const nb = [[0, -1], [1, 0], [-1, 0], [0, 1]].some(([dx, dy]) => seen.has((x + dx) + ',' + (y + dy))); const xOk = (c === 'X' || c === 'Y' || c === 'J') && t.rows.some((rr, yy) => [...rr].some((cc, xx) => cc === 'X' && [[0, -1], [1, 0], [-1, 0], [0, 1]].some(([dx, dy]) => seen.has((xx + dx) + ',' + (yy + dy)))));
    if (c !== 'N' && !nb && !xOk) { console.log(id, 'unerreichbar', c, x, y); bad++; } }
  }));
  console.log(id, w + 'x' + h, 'ok-geprüft');
}
console.log(bad ? 'FEHLER: ' + bad : 'Alle Innenräume gültig');
process.exit(bad ? 1 : 0);
