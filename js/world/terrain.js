/* Geländetextur: Höhenmodell, Wald, Fels, Schnee, Hillshade – komplett prozedural */
(function () {
  'use strict';
  const SIL = window.SIL, U = SIL.util;
  const T = SIL.terrain = {};

  // Höhenmodell Sillian: Talboden (y≈3150..4950), im Norden Thurntaler-Massiv, im Süden Karnischer Kamm.
  T.sillianElev = function (x, y, seed) {
    const dn = U.clamp((3150 - y) / 2650, 0, 1), ds = U.clamp((y - 4950) / 1800, 0, 1);
    let e = Math.max(Math.pow(dn, 1.5), Math.pow(ds, 1.3));
    e += (U.fbm(x / 900, y / 900, seed + 2, 4) - 0.5) * 0.34 * Math.min(1, (dn + ds) * 3.2);
    return U.clamp(e, 0, 1.15);
  };

  T.forestDensity = function (e, x, y, seed) {
    const f = U.step(0.07, 0.2, e) * (1 - U.step(0.5, 0.64, e));
    const n = U.fbm(x / 300, y / 300, seed + 5, 3);
    const glade = U.step(0.6, 0.72, U.fbm(x / 520, y / 520, seed + 20, 3));
    return f * (0.3 + 0.95 * n) * (1 - glade * 0.9);
  };

  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const MEADOW_A = [172, 178, 116], MEADOW_B = [148, 164, 98], MEADOW_C = [188, 186, 132];
  const FOREST_A = [58, 88, 56], FOREST_B = [42, 68, 44];
  const ROCK_A = [118, 116, 110], ROCK_B = [152, 148, 140], SNOW = [244, 247, 250];

  T.make = function (o) {
    const s = o.scale || 8, tw = Math.ceil(o.w / s), th = Math.ceil(o.h / s), seed = o.seed || 1;
    const cv = document.createElement('canvas'); cv.width = tw; cv.height = th;
    const c = cv.getContext('2d'); const img = c.createImageData(tw, th); const d = img.data;
    const E = new Float32Array(tw * th), H = new Float32Array(tw * th);
    for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) {
      const wx = x * s + s / 2, wy = y * s + s / 2, i = y * tw + x;
      const e = o.elev(wx, wy); E[i] = e;
      H[i] = e * 1500 + (U.fbm(wx / 170, wy / 170, seed + 9, 3) - 0.5) * 70 * U.step(0.3, 0.7, e) + (U.fbm(wx / 700, wy / 700, seed + 3, 3) - 0.5) * 40;
    }
    for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) {
      const wx = x * s + s / 2, wy = y * s + s / 2, i = y * tw + x, e = E[i];
      const n1 = U.fbm(wx / 380, wy / 380, seed + 1, 3), n2 = U.fbm(wx / 140, wy / 140, seed + 4, 2);
      let col = mix(MEADOW_B, MEADOW_A, n1);
      col = mix(col, MEADOW_C, U.step(0.58, 0.72, n2) * 0.4);
      const glade = U.step(0.6, 0.72, U.fbm(wx / 520, wy / 520, seed + 20, 3));
      const n3 = U.fbm(wx / 90, wy / 90, seed + 6, 2);
      const fo = U.step(0.08, 0.24, e) * (1 - glade * 0.85);
      col = mix(col, mix(FOREST_A, FOREST_B, n3), fo * 0.9);
      const rk = U.step(0.48, 0.68, e + (n3 - 0.5) * 0.12);
      col = mix(col, mix(ROCK_A, ROCK_B, U.fbm(wx / 60, wy / 60, seed + 8, 2)), rk);
      const sn = U.step(0.72, 0.86, e + (U.fbm(wx / 200, wy / 200, seed + 11, 3) - 0.5) * 0.18);
      col = mix(col, SNOW, sn);
      // Hillshade (Licht von Nordwest)
      const xl = x > 0 ? i - 1 : i, xr = x < tw - 1 ? i + 1 : i, yu = y > 0 ? i - tw : i, yd = y < th - 1 ? i + tw : i;
      const dx = (H[xr] - H[xl]) / (2 * s), dy = (H[yd] - H[yu]) / (2 * s);
      const nl = Math.hypot(dx, dy, 1);
      const sh = Math.max(0, (-dx * -0.6 + -dy * -0.6 + 0.52) / nl);
      const k = U.clamp(0.62 + (sh - 0.52) * 1.5, 0.45, 1.3);
      const j = i * 4;
      d[j] = Math.min(255, col[0] * k); d[j + 1] = Math.min(255, col[1] * k); d[j + 2] = Math.min(255, col[2] * k); d[j + 3] = 255;
    }
    c.putImageData(img, 0, 0);
    return { canvas: cv, scale: s, w: tw, h: th, elevAt: o.elev };
  };

  // kleines Gräser-Muster für scharfe Details über der weichen Textur
  T.detailPattern = function (ctx, seed) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 256;
    const c = cv.getContext('2d'); const r = U.rng(seed || 7);
    for (let i = 0; i < 900; i++) {
      const x = r() * 256, y = r() * 256, a = 0.05 + r() * 0.1;
      c.strokeStyle = r() < 0.5 ? 'rgba(30,50,20,' + a + ')' : 'rgba(255,255,220,' + a * 0.8 + ')';
      c.lineWidth = 1 + r();
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - 0.5) * 4, y - 2 - r() * 4); c.stroke();
    }
    return ctx.createPattern(cv, 'repeat');
  };
})();
