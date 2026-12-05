/* 3D-Modus (Etappe 1): eigener WebGL-Renderer. Spiellogik bleibt 2D (x,y); gezeichnet wird in 3D: X = x, Z = y, Y = Höhe.
   - Boden: die vorhandene 2D-Karte wird in 512er-Kacheln als Textur gebacken (scene.groundOnly)
   - Gebäude, Bäume, Laternen, Berge: Low-Poly-Meshes (statisch, in Chunks)
   - Figuren (Laufanimation) und Fahrzeuge: pro Frame aus Boxen erzeugt
   - Kamera: Third-Person hinter der Figur/dem Auto; Maus (Pointer-Lock/Ziehen), rechter Stick, Touch-Ziehen, Mausrad
   Nur Außenwelt; Innenräume nutzen weiter die 2D-Darstellung. Umschalten: Taste V oder Pause-Menü. */
(function () {
  'use strict';
  const SIL = window.SIL, G = SIL.G, U = SIL.util, E = SIL.engine;
  const R = SIL.r3d = { enabled: false, ok: null, yaw: -Math.PI / 2, pitch: 0.42, dist: 235, lastLook: -99, hint: false, stats: { verts: 0, chunks: 0, tiles: 0 } };
  const TILE = 512, TEX = 1024, CHUNK = 512, DRAW_R = 1700, MAXTILES = 90;
  let gl = null, cv = null, ov = null, octx = null, prog = null, gprog = null, sprog = null, shFB = null, shTex = null, shRB = null, shSize = 0, dummyTex = null, loc = {}, gloc = {};
  let tiles = new Map(), fallbackTex = null, quadBuf = null, dynBuf = null, blendBuf = null, world = null, tileCam = null, tileCv = null, tileCtx = null;
  let dyn = new Float32Array(1 << 16), dn = 0, bl = new Float32Array(1 << 14), bn = 0;
  const heading = new WeakMap(), prevPos = new WeakMap();

  /* ---------------- Mathe ---------------- */
  const M4 = {
    ident: () => { const m = new Float32Array(16); m[0] = m[5] = m[10] = m[15] = 1; return m; },
    mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; },
    persp(fov, asp, n, f) { const t = 1 / Math.tan(fov / 2), m = new Float32Array(16); m[0] = t / asp; m[5] = t; m[10] = (f + n) / (n - f); m[11] = -1; m[14] = 2 * f * n / (n - f); return m; },
    look(ex, ey, ez, tx, ty, tz) {
      let zx = ex - tx, zy = ey - ty, zz = ez - tz; let l = Math.hypot(zx, zy, zz) || 1; zx /= l; zy /= l; zz /= l;
      let xx = 1 * zz - 0 * zy, xy = 0 * zx - 0 * zz, xz = 0 * zy - 1 * zx; // up=(0,1,0) × z
      xx = zz; xy = 0; xz = -zx; l = Math.hypot(xx, xy, xz) || 1; xx /= l; xy /= l; xz /= l;
      const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
      const m = new Float32Array(16); m[0] = xx; m[1] = yx; m[2] = zx; m[4] = xy; m[5] = yy; m[6] = zy; m[8] = xz; m[9] = yz; m[10] = zz;
      m[12] = -(xx * ex + xy * ey + xz * ez); m[13] = -(yx * ex + yy * ey + yz * ez); m[14] = -(zx * ex + zy * ey + zz * ez); m[15] = 1; return m;
    },
    trans(x, y, z) { const m = M4.ident(); m[12] = x; m[13] = y; m[14] = z; return m; },
    rotY(a) { const m = M4.ident(), c = Math.cos(a), s = Math.sin(a); m[0] = c; m[2] = -s; m[8] = s; m[10] = c; return m; },
    rotX(a) { const m = M4.ident(), c = Math.cos(a), s = Math.sin(a); m[5] = c; m[6] = s; m[9] = -s; m[10] = c; return m; },
    ortho(l, r, b, t, n, f) { const m = new Float32Array(16); m[0] = 2 / (r - l); m[5] = 2 / (t - b); m[10] = -2 / (f - n); m[12] = -(r + l) / (r - l); m[13] = -(t + b) / (t - b); m[14] = -(f + n) / (f - n); m[15] = 1; return m; },
    rotZ(a) { const m = M4.ident(), c = Math.cos(a), s = Math.sin(a); m[0] = c; m[1] = s; m[4] = -s; m[5] = c; return m; }
  };
  const colCache = {};
  function col(s, dflt) {
    if (!s) return dflt || [0.6, 0.6, 0.6]; if (Array.isArray(s)) return s; let c = colCache[s]; if (c) return c;
    let m = /^#([0-9a-f]{3})$/i.exec(s); if (m) c = [...m[1]].map(h => parseInt(h + h, 16) / 255);
    else if ((m = /^#([0-9a-f]{6})/i.exec(s))) c = [parseInt(m[1].slice(0, 2), 16) / 255, parseInt(m[1].slice(2, 4), 16) / 255, parseInt(m[1].slice(4, 6), 16) / 255];
    else if ((m = /rgba?\(\s*(\d+)[ ,]+(\d+)[ ,]+(\d+)/.exec(s))) c = [+m[1] / 255, +m[2] / 255, +m[3] / 255]; else c = dflt || [0.6, 0.6, 0.6];
    return (colCache[s] = c);
  }
  const shade = (c, k) => [Math.max(0, Math.min(1, c[0] * k)), Math.max(0, Math.min(1, c[1] * k)), Math.max(0, Math.min(1, c[2] * k))];

  /* ---------------- Mesh-Sammler ---------------- */
  class Buf {
    constructor(n) { this.a = new Float32Array(n || 4096); this.n = 0; }
    push(x, y, z, nx, ny, nz, c, a, em) {
      if (this.n + 11 > this.a.length) { const b = new Float32Array(this.a.length * 2); b.set(this.a); this.a = b; }
      const o = this.n, A = this.a; A[o] = x; A[o + 1] = y; A[o + 2] = z; A[o + 3] = nx; A[o + 4] = ny; A[o + 5] = nz; A[o + 6] = c[0]; A[o + 7] = c[1]; A[o + 8] = c[2]; A[o + 9] = a; A[o + 10] = em; this.n += 11;
    }
    tri(p, q, r, nrm, c, a, em) { this.push(p[0], p[1], p[2], nrm[0], nrm[1], nrm[2], c, a, em); this.push(q[0], q[1], q[2], nrm[0], nrm[1], nrm[2], c, a, em); this.push(r[0], r[1], r[2], nrm[0], nrm[1], nrm[2], c, a, em); }
    quad(p, q, r, s, nrm, c, a, em) { this.tri(p, q, r, nrm, c, a, em); this.tri(p, r, s, nrm, c, a, em); }
  }
  const FACES = [[[1, 0, 0], [[1, -1, -1], [1, 1, -1], [1, 1, 1], [1, -1, 1]]], [[-1, 0, 0], [[-1, -1, 1], [-1, 1, 1], [-1, 1, -1], [-1, -1, -1]]], [[0, 1, 0], [[-1, 1, -1], [-1, 1, 1], [1, 1, 1], [1, 1, -1]]],
    [[0, -1, 0], [[-1, -1, 1], [-1, -1, -1], [1, -1, -1], [1, -1, 1]]], [[0, 0, 1], [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]], [[0, 0, -1], [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]]]];
  // Box mit lokaler Transformation M (nur Rotation+Translation); Größe sx,sy,sz um den Ursprung zentriert
  function box(b, M, sx, sy, sz, c, em, a) {
    em = em || 0; a = a === undefined ? 1 : a;
    const tp = (x, y, z) => [M[0] * x + M[4] * y + M[8] * z + M[12], M[1] * x + M[5] * y + M[9] * z + M[13], M[2] * x + M[6] * y + M[10] * z + M[14]];
    for (let f = 0; f < 6; f++) {
      const n = FACES[f][0], vs = FACES[f][1];
      const nn = [M[0] * n[0] + M[4] * n[1] + M[8] * n[2], M[1] * n[0] + M[5] * n[1] + M[9] * n[2], M[2] * n[0] + M[6] * n[1] + M[10] * n[2]];
      const k = f === 2 ? 1 : f === 3 ? 0.5 : 0.8 + (f % 2) * 0.06; // einfache Seiten-Tönung
      const cc = k === 1 ? c : shade(c, 0.92 + (f === 4 ? 0.06 : 0));
      const P = vs.map(v => tp(v[0] * sx / 2, v[1] * sy / 2, v[2] * sz / 2));
      b.quad(P[0], P[1], P[2], P[3], nn, cc, a, em);
    }
  }
  const axisBox = (b, x0, y0, z0, x1, y1, z1, c, em, a) => box(b, M4.trans((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), x1 - x0, y1 - y0, z1 - z0, c, em, a);
  function cone(b, cx, cy, cz, rad, h, seg, c, em) {
    const top = [cx, cy + h, cz];
    for (let i = 0; i < seg; i++) {
      const a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2, p = [cx + Math.cos(a0) * rad, cy, cz + Math.sin(a0) * rad], q = [cx + Math.cos(a1) * rad, cy, cz + Math.sin(a1) * rad];
      const am = (a0 + a1) / 2, nn = [Math.cos(am) * 0.8, 0.6, Math.sin(am) * 0.8];
      b.tri(q, p, top, nn, shade(c, 0.88 + 0.12 * Math.cos(am - 0.8)), 1, em || 0);
    }
  }
  function ball(b, cx, cy, cz, rad, c) { // doppelte Pyramide
    const seg = 7, top = [cx, cy + rad, cz], bot = [cx, cy - rad * 0.8, cz];
    for (let i = 0; i < seg; i++) {
      const a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2, p = [cx + Math.cos(a0) * rad, cy, cz + Math.sin(a0) * rad], q = [cx + Math.cos(a1) * rad, cy, cz + Math.sin(a1) * rad], am = (a0 + a1) / 2;
      const k = 0.85 + 0.15 * Math.cos(am - 0.8); b.tri(q, p, top, [Math.cos(am) * 0.7, 0.7, Math.sin(am) * 0.7], shade(c, k), 1, 0); b.tri(p, q, bot, [Math.cos(am) * 0.7, -0.7, Math.sin(am) * 0.7], shade(c, k * 0.7), 1, 0);
    }
  }
  function disc(b, cx, cy, cz, rad, c, a, seg) { seg = seg || 14; for (let i = 0; i < seg; i++) { const a0 = i / seg * 6.2832, a1 = (i + 1) / seg * 6.2832; b.tri([cx, cy, cz], [cx + Math.cos(a1) * rad, cy, cz + Math.sin(a1) * rad], [cx + Math.cos(a0) * rad, cy, cz + Math.sin(a0) * rad], [0, 1, 0], c, a, 1); } }


  /* ---------------- Rundere Formen (Grafikmodus „Hoch“) ---------------- */
  const sg = v => v < 0 ? -1 : 1;
  function sbox(b, M, sx, sy, sz, c, n, em, a, lat, lon) {
    n = n || 4; lat = lat || 6; lon = lon || 10; em = em || 0; a = a === undefined ? 1 : a; const e = 2 / n, rx = sx / 2, ry = sy / 2, rz = sz / 2, V = [];
    for (let i = 0; i <= lat; i++) {
      const th = -Math.PI / 2 + i / lat * Math.PI, ct = Math.cos(th), st = Math.sin(th), gx = sg(ct) * Math.pow(Math.abs(ct), e), gy = sg(st) * Math.pow(Math.abs(st), e);
      for (let j = 0; j <= lon; j++) {
        const ph = j / lon * 2 * Math.PI, cp = Math.cos(ph), sp = Math.sin(ph), fx = sg(cp) * Math.pow(Math.abs(cp), e), fz = sg(sp) * Math.pow(Math.abs(sp), e);
        const px = rx * gx * fx, py = ry * gy, pz = rz * gx * fz;
        let nx = sg(px) * Math.pow(Math.abs(px / rx), n - 1) / rx, ny = sg(py) * Math.pow(Math.abs(py / ry), n - 1) / ry, nz = sg(pz) * Math.pow(Math.abs(pz / rz), n - 1) / rz; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
        V.push([M[0] * px + M[4] * py + M[8] * pz + M[12], M[1] * px + M[5] * py + M[9] * pz + M[13], M[2] * px + M[6] * py + M[10] * pz + M[14], M[0] * nx + M[4] * ny + M[8] * nz, M[1] * nx + M[5] * ny + M[9] * nz, M[2] * nx + M[6] * ny + M[10] * nz]);
      }
    }
    const P = v => b.push(v[0], v[1], v[2], v[3], v[4], v[5], c, a, em), W = lon + 1;
    for (let i = 0; i < lat; i++) for (let j = 0; j < lon; j++) { const v0 = V[i * W + j], v1 = V[i * W + j + 1], v2 = V[(i + 1) * W + j + 1], v3 = V[(i + 1) * W + j]; P(v0); P(v1); P(v2); P(v0); P(v2); P(v3); }
  }
  // Zylinder entlang lokaler Y-Achse (zentriert), glatte Seitennormalen
  function cyl(b, M, rad, len, seg, c, em) {
    em = em || 0; const T = (x, y, z) => [M[0] * x + M[4] * y + M[8] * z + M[12], M[1] * x + M[5] * y + M[9] * z + M[13], M[2] * x + M[6] * y + M[10] * z + M[14]], N = (x, y, z) => [M[0] * x + M[4] * y + M[8] * z, M[1] * x + M[5] * y + M[9] * z, M[2] * x + M[6] * y + M[10] * z], h = len / 2;
    for (let i = 0; i < seg; i++) {
      const a0 = i / seg * 6.2832, a1 = (i + 1) / seg * 6.2832, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      const p0 = T(c0 * rad, -h, s0 * rad), p1 = T(c1 * rad, -h, s1 * rad), p2 = T(c1 * rad, h, s1 * rad), p3 = T(c0 * rad, h, s0 * rad), n0 = N(c0, 0, s0), n1 = N(c1, 0, s1);
      b.push(...p0, ...n0, c, 1, em); b.push(...p1, ...n1, c, 1, em); b.push(...p2, ...n1, c, 1, em); b.push(...p0, ...n0, c, 1, em); b.push(...p2, ...n1, c, 1, em); b.push(...p3, ...n0, c, 1, em);
      const up = N(0, 1, 0), dn = N(0, -1, 0), tc = T(0, h, 0), bc = T(0, -h, 0), cc = shade(c, 0.85);
      b.push(...tc, ...up, cc, 1, em); b.push(...p3, ...up, cc, 1, em); b.push(...p2, ...up, cc, 1, em); b.push(...bc, ...dn, cc, 1, em); b.push(...p1, ...dn, cc, 1, em); b.push(...p0, ...dn, cc, 1, em);
    }
  }
  function scone(b, cx, cy, cz, rad, h, seg, c) {
    const k = rad / h, l = Math.hypot(1, k);
    for (let i = 0; i < seg; i++) {
      const a0 = i / seg * 6.2832, a1 = (i + 1) / seg * 6.2832, am = (a0 + a1) / 2, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1), sh = 0.86 + 0.14 * Math.cos(a0 - 0.8), sh1 = 0.86 + 0.14 * Math.cos(a1 - 0.8);
      b.push(cx + c0 * rad, cy, cz + s0 * rad, c0 / l, k / l, s0 / l, shade(c, sh), 1, 0); b.push(cx + c1 * rad, cy, cz + s1 * rad, c1 / l, k / l, s1 / l, shade(c, sh1), 1, 0); b.push(cx, cy + h, cz, Math.cos(am) / l, k / l, Math.sin(am) / l, shade(c, 1.05), 1, 0);
    }
  }
  // einheitlicher Aufruf: Standard = Box, Hoch = abgerundete Superellipsoid-Box
  const bx = (b, M, sx, sy, sz, c, em, a, n) => R.high ? sbox(b, M, sx, sy, sz, c, n || 4, em, a) : box(b, M, sx, sy, sz, c, em, a);

  /* ---------------- Shader ---------------- */
  const PREC = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n';
  const SHADOW_FN = 'uniform sampler2D uSh;uniform float uShOn;uniform float uTexel;varying vec4 vS;float unp(vec4 c){return dot(c,vec4(1.0,1.0/255.0,1.0/65025.0,1.0/16581375.0));}float shadowAt(float d){if(uShOn<0.5)return 1.0;vec3 p=vS.xyz/vS.w*0.5+0.5;if(p.x<0.0||p.x>1.0||p.y<0.0||p.y>1.0||p.z>1.0)return 1.0;float b=0.0016+(1.0-d)*0.004;float s=0.0;for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){s+=step(p.z-b,unp(texture2D(uSh,p.xy+vec2(float(i),float(j))*uTexel)));}return mix(0.42,1.0,s/9.0);}';
  const VS = 'attribute vec3 aP;attribute vec3 aN;attribute vec4 aC;attribute float aE;uniform mat4 uVP;uniform mat4 uLVP;varying vec3 vN;varying vec4 vC;varying float vE;varying vec3 vW;varying vec4 vS;void main(){vW=aP;vN=aN;vC=aC;vE=aE;vS=uLVP*vec4(aP,1.0);gl_Position=uVP*vec4(aP,1.0);}';
  const FS = PREC + 'varying vec3 vN;varying vec4 vC;varying float vE;varying vec3 vW;uniform vec3 uSunDir;uniform vec3 uSun;uniform vec3 uAmb;uniform vec3 uFog;uniform float uFogD;uniform vec3 uCam;uniform float uGlow;uniform float uHemi;' + SHADOW_FN + 'void main(){vec3 n=normalize(vN);float d=max(dot(n,uSunDir),0.0);vec3 hemi=uHemi>0.5?mix(vec3(0.62,0.58,0.52),vec3(1.0,1.03,1.08),n.y*0.5+0.5):vec3(1.0);float sh=d>0.0?shadowAt(d):1.0;vec3 c=vC.rgb*(uAmb*hemi+uSun*d*sh);if(uHemi>0.5){vec3 V=normalize(uCam-vW);vec3 H=normalize(uSunDir+V);c+=uSun*pow(max(dot(n,H),0.0),28.0)*0.16*sh;}c+=vC.rgb*vE*uGlow*vec3(1.0,0.82,0.45)*1.3;if(vC.a<0.999){c=mix(vC.rgb*(0.5+uGlow*0.6),c,0.0);} float dist=length(vW-uCam);float f=1.0-exp(-pow(dist*uFogD,1.6));gl_FragColor=vec4(mix(c,uFog,clamp(f,0.0,1.0)),vC.a);}';
  const GVS = 'attribute vec3 aP;attribute vec2 aT;uniform mat4 uVP;uniform mat4 uLVP;varying vec2 vT;varying vec3 vW;varying vec4 vS;void main(){vT=aT;vW=aP;vS=uLVP*vec4(aP,1.0);gl_Position=uVP*vec4(aP,1.0);}';
  const GFS = PREC + 'varying vec2 vT;varying vec3 vW;uniform sampler2D uTex;uniform vec3 uAmb;uniform vec3 uSun;uniform vec3 uFog;uniform float uFogD;uniform vec3 uCam;uniform vec3 uSunDir;' + SHADOW_FN + 'void main(){float d=uSunDir.y*0.9;float sh=shadowAt(max(uSunDir.y,0.2));vec3 c=texture2D(uTex,vT).rgb*(uAmb+uSun*d*sh);float dist=length(vW-uCam);float f=1.0-exp(-pow(dist*uFogD,1.6));gl_FragColor=vec4(mix(c,uFog,clamp(f,0.0,1.0)),1.0);}';
  const SVS = 'attribute vec3 aP;uniform mat4 uLVP;void main(){gl_Position=uLVP*vec4(aP,1.0);}';
  const SFS = PREC + 'void main(){float z=gl_FragCoord.z;vec4 e=fract(z*vec4(1.0,255.0,65025.0,16581375.0));e-=e.yzww*vec4(1.0/255.0,1.0/255.0,1.0/255.0,0.0);gl_FragColor=e;}';
  function compile(vs, fs) {
    const mk = (t, s) => { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh)); return sh; };
    const p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p;
  }
  R.init = function () {
    if (R.ok !== null) return R.ok;
    try {
      cv = document.createElement('canvas'); cv.id = 'gl3d'; cv.style.cssText = 'position:fixed;inset:0;display:none;width:100%;height:100%;touch-action:none';
      ov = document.createElement('canvas'); ov.id = 'ov3d'; ov.style.cssText = 'position:fixed;inset:0;display:none;width:100%;height:100%;pointer-events:none';
      E.canvas.parentNode.insertBefore(cv, E.canvas.nextSibling); E.canvas.parentNode.insertBefore(ov, cv.nextSibling); octx = ov.getContext('2d');
      gl = cv.getContext('webgl', { antialias: true, alpha: false, powerPreference: 'high-performance' }) || cv.getContext('experimental-webgl');
      if (!gl) throw new Error('kein WebGL');
      prog = compile(VS, FS); gprog = compile(GVS, GFS); sprog = compile(SVS, SFS);
      const hp = gl.getShaderPrecisionFormat && gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT); R.shadowOK = !!(hp && hp.precision > 0);
      for (const k of ['uVP', 'uLVP', 'uSunDir', 'uSun', 'uAmb', 'uFog', 'uFogD', 'uCam', 'uGlow', 'uHemi', 'uSh', 'uShOn', 'uTexel']) loc[k] = gl.getUniformLocation(prog, k);
      for (const k of ['uVP', 'uLVP', 'uTex', 'uAmb', 'uSun', 'uFog', 'uFogD', 'uCam', 'uSunDir', 'uSh', 'uShOn', 'uTexel']) gloc[k] = gl.getUniformLocation(gprog, k);
      dynBuf = gl.createBuffer(); blendBuf = gl.createBuffer(); quadBuf = gl.createBuffer();
      tileCv = document.createElement('canvas'); tileCv.width = tileCv.height = TEX; tileCtx = tileCv.getContext('2d', { alpha: false });
      dummyTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, dummyTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
      fallbackTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, fallbackTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([140, 160, 104, 255]));
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      initInput(); R.ok = true;
    } catch (e) { R.ok = false; R.error = String(e && e.message || e); if (cv && cv.parentNode) cv.parentNode.removeChild(cv); if (ov && ov.parentNode) ov.parentNode.removeChild(ov); }
    return R.ok;
  };

  /* ---------------- Eingabe: Kamera ---------------- */
  R.sens = 1;
  function look(dx, dy) { const k = R.sens || 1; R.yaw += dx * 0.0042 * k; R.pitch = Math.max(0.06, Math.min(1.15, R.pitch + dy * 0.0034 * k)); R.lastLook = G.t || 0; }
  R.lookTouch = (dx, dy) => look(dx * 2.8, dy * 2.2);   // Wischen: deutlich schnellere Kamera
  function initInput() {
    window.addEventListener('pointermove', e => { R.px = e.clientX; R.py = e.clientY; }, true);
    document.addEventListener('mousemove', e => { if (document.pointerLockElement === cv) look(e.movementX, e.movementY); else if (R.drag && e.buttons) look(e.movementX || 0, e.movementY || 0); });
    cv.addEventListener('mousedown', e => { if (e.pointerType === 'touch') return; R.drag = true; });
    window.addEventListener('mouseup', () => { R.drag = false; });
    cv.addEventListener('click', () => { if (!SIL.ui.modalOpen && !SIL.ui.dlgActive && (!SIL.input.device || SIL.input.device === 'key')) { try { if (document.pointerLockElement !== cv && !(G.cine) && cv.requestPointerLock) cv.requestPointerLock(); } catch (e) { /* */ } } });
    cv.addEventListener('wheel', e => { R.dist = Math.max(80, Math.min(360, R.dist + e.deltaY * 0.25)); e.preventDefault(); }, { passive: false });
    const tp = {};
    cv.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') { tp[e.pointerId] = { x: e.clientX, y: e.clientY }; try { cv.setPointerCapture(e.pointerId); } catch (x) { /* */ } } });
    cv.addEventListener('pointermove', e => { const t = tp[e.pointerId]; if (!t) return; look((e.clientX - t.x) * 2.8, (e.clientY - t.y) * 2.2); t.x = e.clientX; t.y = e.clientY; });
    const up = e => { delete tp[e.pointerId]; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  }
  R.rotateAxis = function (ax) {
    if (!R.on3d || !R.on3d()) return ax; const c = Math.cos(R.yaw), s = Math.sin(R.yaw);
    return { x: c * (-ax.y) + (-s) * ax.x, y: s * (-ax.y) + c * ax.x };
  };
  R.on3d = () => R.enabled && (R.ok === null ? R.init() : R.ok) && G.scene && (G.scene.kind === 'out' || (G.scene.kind === 'in' && !G.scene.pool && !(G.swim && G.swim.on))) && (G.mode === 'play' || (G.mode === 'title' && G.scene.kind === 'out')) && !R.forced2d;

  R.toggle = function (on) {
    if (on === undefined) on = !R.enabled;
    if (on && !R.init()) { SIL.ui.toast('3D-Modus nicht verfügbar (kein WebGL).', 'bad'); return false; }
    R.enabled = !!on; try { SIL.save.setOpt('r3d', R.enabled); } catch (e) { /* */ }
    if (R.toastOff) { R.toastOff = false; } else SIL.ui.toast(R.enabled ? '3D-Modus an – Maus: Kamera, Mausrad: Abstand, V: zurück zu 2D' : '2D-Modus', 'info');
    if (!R.enabled && document.pointerLockElement) document.exitPointerLock(); return R.enabled;
  };

  /* ---------------- Statische Welt ---------------- */
  const hash = s => { let h = 7; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
  function buildWorld(sc) {
    const chunks = new Map(), get = (x, z) => { const k = Math.floor(x / CHUNK) + ',' + Math.floor(z / CHUNK); let c = chunks.get(k); if (!c) { c = { b: new Buf(8192), cx: (Math.floor(x / CHUNK) + 0.5) * CHUNK, cz: (Math.floor(z / CHUNK) + 0.5) * CHUNK }; chunks.set(k, c); } return c.b; };
    const map = sc.map;
    // Gebäude
    for (const bd of sc.buildings) houseModel(get(bd.x + bd.w / 2, bd.y + bd.h / 2), bd, sc);
    // Bäume
    for (const t of sc.trees) {
      const b = get(t.x, t.y), s = t.s || 1, hs = (hash(t.x + ',' + t.y) % 100) / 100, hi = R.high;
      if (hi) cyl(b, M4.trans(t.x, 8 * s, t.y), 2.6 * s, 16 * s, 8, [0.35, 0.24, 0.15]); else axisBox(b, t.x - 2.5 * s, 0, t.y - 2.5 * s, t.x + 2.5 * s, 16 * s, t.y + 2.5 * s, [0.35, 0.24, 0.15], 0);
      if (t.k === 'spruce') { const c = [0.13 + hs * 0.05, 0.31 + hs * 0.06, 0.2]; if (hi) { scone(b, t.x, 9 * s, t.y, 19 * s, 34 * s, 11, c); scone(b, t.x, 30 * s, t.y, 14 * s, 32 * s, 11, shade(c, 1.08)); scone(b, t.x, 50 * s, t.y, 9 * s, 30 * s, 11, shade(c, 1.15)); } else { cone(b, t.x, 9 * s, t.y, 19 * s, 34 * s, 7, c); cone(b, t.x, 30 * s, t.y, 14 * s, 32 * s, 7, shade(c, 1.08)); cone(b, t.x, 50 * s, t.y, 9 * s, 30 * s, 7, shade(c, 1.15)); } }
      else if (t.k === 'larch') { const c = [0.31 + hs * 0.08, 0.45, 0.22]; if (hi) { scone(b, t.x, 10 * s, t.y, 15 * s, 40 * s, 10, c); scone(b, t.x, 34 * s, t.y, 10 * s, 30 * s, 10, shade(c, 1.1)); } else { cone(b, t.x, 10 * s, t.y, 15 * s, 40 * s, 6, c); cone(b, t.x, 34 * s, t.y, 10 * s, 30 * s, 6, shade(c, 1.1)); } }
      else { const c = [0.26 + hs * 0.12, 0.46 + hs * 0.08, 0.2]; if (hi) { sbox(b, M4.trans(t.x, 34 * s, t.y), 44 * s, 38 * s, 44 * s, c, 2, 0, 1, 5, 9); sbox(b, M4.trans(t.x + 9 * s, 25 * s, t.y - 6 * s), 28 * s, 24 * s, 28 * s, shade(c, 0.93), 2, 0, 1, 4, 8); sbox(b, M4.trans(t.x - 9 * s, 41 * s, t.y + 6 * s), 24 * s, 22 * s, 24 * s, shade(c, 1.07), 2, 0, 1, 4, 8); } else { ball(b, t.x, 34 * s, t.y, 21 * s, c); ball(b, t.x + 8 * s, 24 * s, t.y - 5 * s, 13 * s, shade(c, 0.93)); } }
    }
    // Requisiten
    for (const p of sc.props) {
      const b = get(p.x, p.y);
      if (p.t === 'lamp') { if (R.high) { cyl(b, M4.trans(p.x, 20, p.y), 1.6, 40, 8, [0.17, 0.19, 0.22]); sbox(b, M4.trans(p.x, 41, p.y), 11, 8, 11, [1, 0.93, 0.7], 2.4, 1); } else { axisBox(b, p.x - 1.6, 0, p.y - 1.6, p.x + 1.6, 40, p.y + 1.6, [0.17, 0.19, 0.22], 0); axisBox(b, p.x - 5, 38, p.y - 5, p.x + 5, 43, p.y + 5, [1, 0.93, 0.7], 1); } }
      else if (p.t === 'bench') { axisBox(b, p.x - 15, 7, p.y - 4, p.x + 15, 10, p.y + 4, [0.48, 0.35, 0.22], 0); axisBox(b, p.x - 15, 10, p.y - 5, p.x + 15, 20, p.y - 3, [0.5, 0.37, 0.24], 0); axisBox(b, p.x - 14, 0, p.y - 3, p.x - 11, 7, p.y + 3, [0.2, 0.2, 0.22], 0); axisBox(b, p.x + 11, 0, p.y - 3, p.x + 14, 7, p.y + 3, [0.2, 0.2, 0.22], 0); }
      else if (p.t === 'pump') { axisBox(b, p.x - 8, 0, p.y - 6, p.x + 8, 28, p.y + 6, [0.78, 0.22, 0.18], 0); }
      else if (p.t === 'mailbox') { axisBox(b, p.x - 1.5, 0, p.y - 1.5, p.x + 1.5, 14, p.y + 1.5, [0.17, 0.19, 0.22], 0); axisBox(b, p.x - 7, 14, p.y - 4, p.x + 7, 24, p.y + 4, [0.91, 0.72, 0.0], 0); }
      else if (p.t === 'busstop') { axisBox(b, p.x - 20, 0, p.y - 6, p.x + 20, 3, p.y + 6, [0.5, 0.5, 0.52], 0); axisBox(b, p.x - 22, 40, p.y - 8, p.x + 22, 44, p.y + 8, [0.2, 0.45, 0.7], 0); axisBox(b, p.x - 20, 0, p.y - 7, p.x - 18, 40, p.y - 5, [0.3, 0.3, 0.33], 0); axisBox(b, p.x + 18, 0, p.y - 7, p.x + 20, 40, p.y - 5, [0.3, 0.3, 0.33], 0); }
      else if (p.t === 'fountain') { disc(b, p.x, 10, p.y, 30, [0.45, 0.7, 0.8], 1, 12); axisBox(b, p.x - 30, 0, p.y - 30, p.x + 30, 8, p.y + 30, [0.62, 0.6, 0.57], 0); axisBox(b, p.x - 4, 8, p.y - 4, p.x + 4, 26, p.y + 4, [0.62, 0.6, 0.57], 0); }
      else if (p.t === 'sign') { axisBox(b, p.x - 1, 0, p.y - 1, p.x + 1, 28, p.y + 1, [0.3, 0.3, 0.33], 0); axisBox(b, p.x - 9, 22, p.y - 1.5, p.x + 9, 34, p.y + 1.5, [0.2, 0.45, 0.7], 0); }
      else if (p.t === 'goal') { axisBox(b, p.x - 2, 0, p.y - 22, p.x + 2, 24, p.y - 20, [0.95, 0.95, 0.95], 0); axisBox(b, p.x - 2, 0, p.y + 20, p.x + 2, 24, p.y + 22, [0.95, 0.95, 0.95], 0); axisBox(b, p.x - 2, 22, p.y - 22, p.x + 2, 24, p.y + 22, [0.95, 0.95, 0.95], 0); }
      else if (p.solid) { axisBox(b, p.x - (p.r || 8), 0, p.y - (p.r || 8), p.x + (p.r || 8), 18, p.y + (p.r || 8), [0.55, 0.55, 0.5], 0); }
    }
    // Berge (Kulisse) nördlich und südlich der spielbaren Zone
    const rng = U.rng(map.seed || 7);
    for (const side of [-1, 1]) {
      const zEdge = side < 0 ? 300 : map.h - 300, zFar = side < 0 ? -700 : map.h + 700, step = 150, hs = [];
      for (let x = -800; x <= map.w + 800; x += step) hs.push(380 + Math.abs(Math.sin(x * 0.0021 + side) * 340) + rng() * 260 + Math.abs(Math.sin(x * 0.0007)) * 420);
      for (let i = 0; i < hs.length - 1; i++) {
        const x0 = -800 + i * step, x1 = x0 + step, ck = get(Math.max(0, Math.min(map.w, x0)), side < 0 ? 100 : map.h - 100);
        const mc = h => h > 760 ? [0.93, 0.95, 0.98] : h > 560 ? [0.5, 0.5, 0.52] : [0.22, 0.38, 0.22];
        const A = [x0, 0, zEdge], B = [x1, 0, zEdge], C = [x0 + step / 2, hs[i], (zEdge + zFar) / 2], D2 = [x1 + step / 2, hs[i + 1], (zEdge + zFar) / 2], Ff = [x0 + step, hs[i] * 0.6, zFar], nn = [0, 0.7, side * 0.7];
        ck.tri(A, B, C, nn, mc(hs[i] * 0.8), 1, 0); ck.tri(B, D2, C, nn, mc(hs[i]), 1, 0); ck.tri(C, D2, Ff, nn, mc(hs[i]), 1, 0); ck.tri(C, Ff, [x0 - step / 2, hs[i] * 0.5, zFar], nn, shade(mc(hs[i]), 0.9), 1, 0);
      }
    }
    const out = [];
    for (const c of chunks.values()) { const bf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bf); gl.bufferData(gl.ARRAY_BUFFER, c.b.a.subarray(0, c.b.n), gl.STATIC_DRAW); out.push({ buf: bf, n: c.b.n / 11, cx: c.cx, cz: c.cz }); }
    return { chunks: out, sc };
  }
  /* ---------------- Häuser: Fassaden, Fenster, Türen, Dächer, Balkone, Vorgärten ---------------- */
  const WOOD = [0.5, 0.34, 0.2], GLASS = [0.28, 0.4, 0.5], STONE = [0.6, 0.58, 0.54], BRASS = [0.78, 0.62, 0.25];
  const SHUT = [[0.2, 0.36, 0.24], [0.45, 0.2, 0.16], [0.32, 0.23, 0.15], [0.22, 0.32, 0.5], [0.86, 0.86, 0.82]];
  const FLOW = [[0.9, 0.2, 0.25], [0.95, 0.55, 0.7], [0.95, 0.8, 0.2], [0.85, 0.3, 0.6]];
  /* Kasten an einer Wand: ax 'z' (Vorder-/Rückseite) oder 'x' (Seiten), s = Außenrichtung (+1/-1), f = Wandebene,
     a0..a1 = Strecke entlang der Wand, y0..y1 = Höhe, d0..d1 = Tiefe nach außen */
  function fbox(b, ax, s, f, a0, y0, a1, y1, d0, d1, c, em) {
    const p0 = f + s * d0, p1 = f + s * d1, lo = Math.min(p0, p1), hi = Math.max(p0, p1);
    if (ax === 'z') axisBox(b, a0, y0, lo, a1, y1, hi, c, em || 0); else axisBox(b, lo, y0, a0, hi, y1, a1, c, em || 0);
  }
  /* Fenster mit Rahmen, Sprossen, Sims, optional Läden und Blumenkasten; o = {trim, shut, lit, flower} */
  function fwindow(b, ax, s, f, ac, y0, w, h, o) {
    const a0 = ac - w / 2, a1 = ac + w / 2, t = 1.7, tr = o.trim;
    fbox(b, ax, s, f, a0 - t, y0 - t, a1 + t, y0 + h + t, 0, 1.5, tr);
    fbox(b, ax, s, f, a0, y0, a1, y0 + h, 1.3, 2, GLASS, o.lit ? 1 : 0);
    fbox(b, ax, s, f, ac - 0.6, y0, ac + 0.6, y0 + h, 2, 2.5, tr); fbox(b, ax, s, f, a0, y0 + h * 0.5 - 0.6, a1, y0 + h * 0.5 + 0.6, 2, 2.5, tr);
    fbox(b, ax, s, f, a0 - 3, y0 - t - 1.6, a1 + 3, y0 - t, 0, 4, shade(tr, 0.9));
    if (o.shut) { const sw = w * 0.5; for (const k of [-1, 1]) { const q0 = k < 0 ? a0 - t - sw - 0.4 : a1 + t + 0.4;
      fbox(b, ax, s, f, q0, y0 - t, q0 + sw, y0 + h + t, 0, 2.2, o.shut); for (let i = 1; i < 5; i++) fbox(b, ax, s, f, q0 + 0.5, y0 - t + i * (h + 2 * t) / 5, q0 + sw - 0.5, y0 - t + i * (h + 2 * t) / 5 + 0.8, 2.2, 2.7, shade(o.shut, 0.7)); } }
    if (o.flower) { fbox(b, ax, s, f, a0 - 1, y0 - 9.6, a1 + 1, y0 - 4.4, 0, 5.6, [0.42, 0.28, 0.17]); for (let i = 0; i < 5; i++) fbox(b, ax, s, f, a0 + i * (w - 3) / 4, y0 - 4.4, a0 + i * (w - 3) / 4 + 3.4, y0 - 0.6, 0.6, 4.6, o.flower[i % o.flower.length]); }
  }
  /* Satteldach mit Überstand, Stirnbrettern, Firstkappe, Ziegelreihen; Giebelfläche in Wandfarbe */
  function roofGable(b, x0, z0, x1, z1, wh, h, roof, fill, alongX, ov, trim) {
    const ex0 = x0 - (alongX ? 7 : ov), ex1 = x1 + (alongX ? 7 : ov), ez0 = z0 - (alongX ? ov : 7), ez1 = z1 + (alongX ? ov : 7), tile = shade(roof, 0.8), N = 6;
    gable(b, ex0, ez0, ex1, ez1, wh, h, roof, alongX, true);
    if (alongX) { const zm = (z0 + z1) / 2;
      b.tri([x1, wh, z0], [x1, wh, z1], [x1, wh + h * 0.99, zm], [1, 0, 0], fill, 1, 0); b.tri([x0, wh, z1], [x0, wh, z0], [x0, wh + h * 0.99, zm], [-1, 0, 0], fill, 1, 0);
      axisBox(b, ex0, wh + h - 1.4, zm - 2.4, ex1, wh + h + 1.8, zm + 2.4, shade(roof, 0.7), 0);
      for (let k = 1; k <= N; k++) { const t = k / (N + 1); for (const z of [ez0 + (zm - ez0) * t, ez1 + (zm - ez1) * t]) axisBox(b, ex0 + 0.3, wh + h * t - 0.3, z - 0.7, ex1 - 0.3, wh + h * t + 0.8, z + 0.7, tile, 0); }
      axisBox(b, ex0, wh - 1.4, ez0 - 0.4, ex1, wh + 2.4, ez0 + 1.2, trim, 0); axisBox(b, ex0, wh - 1.4, ez1 - 1.2, ex1, wh + 2.4, ez1 + 0.4, trim, 0);
      axisBox(b, x0 - 0.5, wh - 0.8, ez0, x1 + 0.5, wh, ez1, shade(trim, 0.55), 0);
    } else { const xm = (x0 + x1) / 2;
      b.tri([x0, wh, z0], [x1, wh, z0], [xm, wh + h * 0.99, z0], [0, 0, -1], fill, 1, 0); b.tri([x1, wh, z1], [x0, wh, z1], [xm, wh + h * 0.99, z1], [0, 0, 1], fill, 1, 0);
      axisBox(b, xm - 2.4, wh + h - 1.4, ez0, xm + 2.4, wh + h + 1.8, ez1, shade(roof, 0.7), 0);
      for (let k = 1; k <= N; k++) { const t = k / (N + 1); for (const x of [ex0 + (xm - ex0) * t, ex1 + (xm - ex1) * t]) axisBox(b, x - 0.7, wh + h * t - 0.3, ez0 + 0.3, x + 0.7, wh + h * t + 0.8, ez1 - 0.3, tile, 0); }
      axisBox(b, ex0 - 0.4, wh - 1.4, ez0, ex0 + 1.2, wh + 2.4, ez1, trim, 0); axisBox(b, ex1 - 1.2, wh - 1.4, ez0, ex1 + 0.4, wh + 2.4, ez1, trim, 0);
      axisBox(b, ex0, wh - 0.8, z0, ex1, wh, z1, shade(trim, 0.55), 0);
    }
  }
  function houseModel(b, bd, sc) {
    const L = bd.look || {}, wall = col(L.wall, [0.9, 0.88, 0.8]), roof = col(L.roof, [0.5, 0.3, 0.25]), trim = col(L.trim, [1, 1, 1]);
    const hh = hash(bd.id || bd.place || (bd.x + ',' + bd.y)), flat = L.type === 'flat', church = L.type === 'church', house = bd.kind === 'house', shopish = flat || ['shop', 'food', 'bank', 'hotel', 'civic', 'gov', 'school'].includes(bd.kind);
    let wh = flat ? 62 : church ? 84 : bd.kind === 'hall' ? 50 : 72; wh += (hh % 13) - 4;
    const x0 = bd.x, x1 = bd.x + bd.w, z0 = bd.y, z1 = bd.y + bd.h, fl = wh > 66 ? 2 : 1, alongX = bd.w >= bd.h, woodUp = house && !flat && hh % 3 === 0 && fl === 2;
    const trimC = trim[0] + trim[1] + trim[2] > 2.4 ? [0.97, 0.96, 0.93] : trim, shut = house && hh % 4 !== 0 ? SHUT[(hh >> 3) % SHUT.length] : null, flower = FLOW[(hh >> 5) % FLOW.length];
    const dx = bd.door ? x0 + bd.door.x : (x0 + x1) / 2, bal = house && !flat && fl === 2 && bd.w >= 84 && hh % 3 !== 1 && !!bd.door;
    // Mauerwerk
    axisBox(b, x0, 0, z0, x1, wh, z1, wall, 0);
    axisBox(b, x0 - 1.2, 0, z0 - 1.2, x1 + 1.2, 5, z1 + 1.2, STONE, 0);                                           // Sockel
    if (woodUp) axisBox(b, x0 - 0.8, 38.5, z0 - 0.8, x1 + 0.8, wh, z1 + 0.8, WOOD, 0); else if (fl === 2 && !flat) axisBox(b, x0 - 0.7, 36.5, z0 - 0.7, x1 + 0.7, 39, z1 + 0.7, shade(wall, 0.9), 0);   // Holz-Obergeschoss oder Geschossband
    if (woodUp) { const pl = [0.36, 0.24, 0.14]; for (let x = x0 + 5; x < x1 - 2; x += 7) { axisBox(b, x, 39, z1 + 0.8, x + 0.7, wh, z1 + 1.3, pl, 0); axisBox(b, x, 39, z0 - 1.3, x + 0.7, wh, z0 - 0.8, pl, 0); } for (let z = z0 + 5; z < z1 - 2; z += 7) { axisBox(b, x0 - 1.3, 39, z, x0 - 0.8, wh, z + 0.7, pl, 0); axisBox(b, x1 + 0.8, 39, z, x1 + 1.3, wh, z + 0.7, pl, 0); } }
    for (const [cx, cz] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) axisBox(b, cx - 1.6, 5, cz - 1.6, cx + 1.6, wh, cz + 1.6, shade(wall, 0.86), 0);   // Eckquader
    // Dach
    if (flat) {
      axisBox(b, x0 - 3, wh, z0 - 3, x1 + 3, wh + 6, z0, shade(roof, 1.08), 0); axisBox(b, x0 - 3, wh, z1, x1 + 3, wh + 6, z1 + 3, shade(roof, 1.08), 0); axisBox(b, x0 - 3, wh, z0, x0, wh + 6, z1, shade(roof, 1.08), 0); axisBox(b, x1, wh, z0, x1 + 3, wh + 6, z1, shade(roof, 1.08), 0);
      axisBox(b, x0, wh, z0, x1, wh + 2, z1, shade(roof, 0.85), 0); axisBox(b, x0 - 3.5, wh - 3, z0 - 3.5, x1 + 3.5, wh, z1 + 3.5, trimC, 0);
      if (hh % 2) axisBox(b, x0 + bd.w * 0.55, wh + 2, z0 + bd.h * 0.3, x0 + bd.w * 0.55 + 22, wh + 12, z0 + bd.h * 0.3 + 16, [0.7, 0.72, 0.75], 0);   // Lüftungsgerät
    } else {
      const hr = Math.min(38, bd.h * 0.4 + 14) * (alongX ? 1 : Math.min(1.1, bd.w / bd.h + 0.5)), fill = woodUp || (house && hh % 5 === 0) ? WOOD : wall;
      if (church) { roofGable(b, x0 - 4, z0 + 60, x1 + 4, z1 + 4, wh, 36, roof, wall, false, 5, trimC); const tx = bd.x + bd.w / 2; axisBox(b, tx - 26, 0, z0 - 2, tx + 26, 150, z0 + 52, [0.56, 0.54, 0.51], 0); cone4(b, tx, 150, z0 + 25, 32, 92, [0.29, 0.42, 0.34]); axisBox(b, tx - 5, 108, z0 + 50, tx + 5, 128, z0 + 50.8, [0.2, 0.22, 0.26], 0); }
      else roofGable(b, x0, z0, x1, z1, wh, hr, roof, fill, alongX, 9, trimC);
      if (bd.chimney !== false && !church) { const cx = alongX ? x0 + bd.w * (0.25 + (hh % 5) * 0.1) : (x0 + x1) / 2 - 4.5, cz = alongX ? (z0 + z1) / 2 - 4.5 : z0 + bd.h * (0.3 + (hh % 4) * 0.1), top = wh + hr + 14;
        axisBox(b, cx, wh + 2, cz, cx + 9, top, cz + 9, [0.5, 0.43, 0.4], 0); axisBox(b, cx - 1.2, top, cz - 1.2, cx + 10.2, top + 2.6, cz + 10.2, [0.36, 0.34, 0.33], 0); axisBox(b, cx + 2.5, top + 2.6, cz + 2.5, cx + 6.5, top + 4.2, cz + 6.5, [0.1, 0.1, 0.11], 0); }
      if (!alongX && bd.w >= 56 && !church) fwindow(b, 'z', 1, z1, (x0 + x1) / 2, wh + 6, 12, 12, { trim: trimC, lit: hh % 2 === 0 });   // Giebelfenster
    }
    // Fenster
    const nightLit = i => bd.lit || (hash((bd.id || '') + ':' + i) % 100) < 38, yy = fl === 2 ? [14, 44] : [18], big = shopish && fl === 1 || (shopish && flat), wW = big ? 28 : 18, wH = big ? 26 : 20, nf = Math.max(2, Math.floor((bd.w - 24) / (big ? 52 : 40))), balA0 = bal ? dx - Math.min(58, bd.w - 36) / 2 - 8 : 0, balA1 = bal ? dx + Math.min(58, bd.w - 36) / 2 + 8 : 0;
    for (const face of [{ ax: 'z', s: 1, f: z1, a0: x0, a1: x1 }, { ax: 'z', s: -1, f: z0, a0: x0, a1: x1 }]) {
      for (let r = 0; r < yy.length; r++) for (let i = 0; i < nf; i++) {
        const ac = face.a0 + 12 + (i + 0.5) * ((bd.w - 24) / nf), y0 = big ? 8 : yy[r]; if (face.s > 0 && bd.door && r === 0 && Math.abs(ac - dx) < (big ? 34 : 26)) continue; if (face.s > 0 && bal && r === 1 && ac > balA0 && ac < balA1) continue;
        fwindow(b, 'z', face.s, face.f + (woodUp && r === 1 ? 0.8 : 0), ac, y0, wW, wH, { trim: trimC, shut: !big && face.s > 0 ? shut : null, lit: nightLit(face.s + ':' + r + ':' + i), flower: house && r === 0 && face.s > 0 && (hh + i) % 3 === 0 ? [flower, FLOW[(hh >> 7) % FLOW.length]] : null });
      }
    }
    for (const sd of [{ s: -1, f: x0 }, { s: 1, f: x1 }]) { const nz = Math.max(1, Math.floor(bd.h / 56)); for (let r = 0; r < yy.length; r++) for (let i = 0; i < nz; i++) { if (church) break;
      const ac = z0 + (i + 0.5) * (bd.h / nz); fwindow(b, 'x', sd.s, sd.f + (woodUp && r === 1 ? 0.8 : 0), ac, big ? 8 : yy[r], 16, big ? 22 : 18, { trim: trimC, shut: shut && !big ? shut : null, lit: nightLit(sd.s + ':' + r + ':' + i) }); } }
    // Tür, Stufen, Vordach
    if (bd.door) {
      fbox(b, 'z', 1, z1, dx - 17.5, 0, dx + 17.5, 46, 0, 1.6, trimC); fbox(b, 'z', 1, z1, dx - 14, 0, dx + 14, 42, 1, 2.3, col(L.door, [0.36, 0.23, 0.14]));
      fbox(b, 'z', 1, z1, dx - 8, 22, dx + 8, 37, 2.3, 2.9, GLASS, bd.lit ? 1 : 0); fbox(b, 'z', 1, z1, dx - 0.5, 22, dx + 0.5, 37, 2.9, 3.3, trimC); fbox(b, 'z', 1, z1, dx + 8, 19, dx + 11.5, 22, 2.3, 4.6, BRASS);
      fbox(b, 'z', 1, z1, dx - 21, 0, dx + 21, 2.6, 0, 8, STONE); fbox(b, 'z', 1, z1, dx - 17, 2.6, dx + 17, 5, 0, 4.5, shade(STONE, 0.92));
      fbox(b, 'z', 1, z1, dx + 20, 30, dx + 24, 36, 0, 3.2, [1, 0.9, 0.6], 1); fbox(b, 'z', 1, z1, dx + 19, 37.5, dx + 25, 38.5, 0, 3.6, [0.2, 0.2, 0.22]);   // Wandlampe
      if (bd.awning) axisBox(b, dx - 21, 44, z1, dx + 21, 49, z1 + 14, col(bd.awning), 0);
      else if (bal) { const bw = Math.min(58, bd.w - 36), a0 = dx - bw / 2, a1 = dx + bw / 2, dep = 16, by = 40;
        fbox(b, 'z', 1, z1, a0, by - 1.4, a1, by + 2, 0, dep, WOOD); fbox(b, 'z', 1, z1, a0, by - 1.4, a1, by - 0.2, 0, dep, shade(WOOD, 0.78));
        for (const x of [a0 + 1.4, a1 - 1.4]) fbox(b, 'z', 1, z1, x - 1.4, 0, x + 1.4, by - 1.4, dep - 3, dep, shade(WOOD, 0.85));
        fbox(b, 'z', 1, z1, a0, by + 12, a1, by + 13.8, dep - 1.8, dep, shade(WOOD, 1.12)); fbox(b, 'z', 1, z1, a0, by + 2, a1, by + 3.2, dep - 1.2, dep, shade(WOOD, 1.05));
        for (let x = a0; x <= a1 - 0.6; x += (bw - 1.6) / 12) fbox(b, 'z', 1, z1, x, by + 2, x + 1.6, by + 12, dep - 1.6, dep, WOOD);
        for (const x of [a0, a1 - 1.8]) { axisBox(b, x, by + 12, z1, x + 1.8, by + 13.8, z1 + dep, shade(WOOD, 1.12), 0); for (let k = 1; k < 4; k++) axisBox(b, x, by + 2, z1 + k * dep / 4, x + 1.6, by + 12, z1 + k * dep / 4 + 1.6, WOOD, 0); }
        fbox(b, 'z', 1, z1, dx - 11, by + 2, dx + 11, by + 27, 0, 1.5, trimC); fbox(b, 'z', 1, z1, dx - 9, by + 2, dx + 9, by + 25, 1.3, 2, GLASS, nightLit('bal') ? 1 : 0); fbox(b, 'z', 1, z1, dx - 0.6, by + 2, dx + 0.6, by + 25, 2, 2.5, trimC);
        for (const k of [-1, 1]) fbox(b, 'z', 1, z1, k < 0 ? dx - 21 : dx + 11, by + 2, k < 0 ? dx - 11 : dx + 21, by + 27, 0, 0.1, wall);
        for (const x of [a0 + 6, a1 - 6, (a0 + a1) / 2]) { axisBox(b, x - 2, by + 14, z1 + dep - 1.4, x + 2, by + 17.4, z1 + dep, [0.42, 0.28, 0.17], 0); for (let i = 0; i < 3; i++) axisBox(b, x - 2 + i * 1.4, by + 17.4, z1 + dep - 1.4, x - 0.6 + i * 1.4, by + 20, z1 + dep, flower[i % flower.length], 0); } }
      else if (house && hh % 3 !== 2) { fbox(b, 'z', 1, z1, dx - 25, 46, dx + 25, 48.6, 0, 17, shade(roof, 1.1)); fbox(b, 'z', 1, z1, dx - 25, 45, dx + 25, 46, 0, 17, shade(WOOD, 0.8)); for (const k of [-1, 1]) fbox(b, 'z', 1, z1, dx + k * 23 - 1.2, 0, dx + k * 23 + 1.2, 46, 15, 17, WOOD); }
    }
    // Vorgarten: Beet, Weg, Zaun, Hecke (nur wo Platz ist)
    if (house) {
      const free = d => { for (let x = x0 - 4; x <= x1 + 4; x += 16) if (sc.surfaceAt(x, z1 + d) !== 0 || sc.blocked(x, z1 + d, 3, null)) return false; return true; };
      if (bd.door) { fbox(b, 'z', 1, z1, dx - 7, 0, dx + 7, 0.5, 8, free(22) ? 20 : 11, [0.66, 0.64, 0.6]); for (let k = 0; k < 3; k++) fbox(b, 'z', 1, z1, dx - 5 + k * 3, 0.5, dx - 2.5 + k * 3, 0.6, 9, 10, [0.55, 0.53, 0.5]); }
      for (const bx of [x0 + 10, x1 - 34]) if (Math.abs(bx + 12 - dx) > 30) { fbox(b, 'z', 1, z1, bx, 0, bx + 24, 3.4, 4, 9, [0.3, 0.2, 0.12]); for (let i = 0; i < 6; i++) fbox(b, 'z', 1, z1, bx + 1 + i * 3.7, 3.4, bx + 3.4 + i * 3.7, 7 + (i % 2) * 2, 5.2, 7.6, FLOW[(hh + i) % FLOW.length]); }
      if (free(24)) { const fz = z1 + 22, gate = bd.door ? 13 : 0;
        for (let x = x0 - 6; x <= x1 + 6; x += 8) { if (Math.abs(x - dx) < gate) continue; axisBox(b, x - 1, 0, fz - 1, x + 1, 12, fz + 1, WOOD, 0); }
        for (const [a, bb] of [[x0 - 6, dx - gate], [dx + gate, x1 + 6]]) if (bb > a) for (const yy2 of [3.5, 8]) axisBox(b, a, yy2, fz - 0.6, bb, yy2 + 1.5, fz + 0.6, shade(WOOD, 1.1), 0);
        for (const x of [dx - gate - 1.5, dx + gate + 1.5]) axisBox(b, x - 1.8, 0, fz - 1.8, x + 1.8, 15, fz + 1.8, shade(WOOD, 0.8), 0);
        for (const sx of [x0 - 6, x1 + 6]) { axisBox(b, sx - 0.6, 3.5, z1 + 2, sx + 0.6, 5, fz, shade(WOOD, 1.1), 0); }
        if (hh % 2) for (const hx of [x0 - 2, x1 - 18]) axisBox(b, hx, 0, z1 + 12, hx + 20, 10, z1 + 18, [0.2 + (hh % 3) * 0.03, 0.4, 0.2], 0); }
    }
  }
  function gable(b, x0, z0, x1, z1, y0, h, c, alongX, noEnds) {
    const dark = shade(c, 0.78);
    if (alongX) { const zm = (z0 + z1) / 2; b.quad([x0, y0, z0], [x1, y0, z0], [x1, y0 + h, zm], [x0, y0 + h, zm], [0, 0.6, -0.8], c, 1, 0); b.quad([x1, y0, z1], [x0, y0, z1], [x0, y0 + h, zm], [x1, y0 + h, zm], [0, 0.6, 0.8], dark, 1, 0); if (!noEnds) { b.tri([x0, y0, z1], [x0, y0, z0], [x0, y0 + h, zm], [-1, 0, 0], shade(c, 0.6), 1, 0); b.tri([x1, y0, z0], [x1, y0, z1], [x1, y0 + h, zm], [1, 0, 0], shade(c, 0.6), 1, 0); } }
    else { const xm = (x0 + x1) / 2; b.quad([x0, y0, z1], [x0, y0, z0], [xm, y0 + h, z0], [xm, y0 + h, z1], [-0.8, 0.6, 0], c, 1, 0); b.quad([x1, y0, z0], [x1, y0, z1], [xm, y0 + h, z1], [xm, y0 + h, z0], [0.8, 0.6, 0], dark, 1, 0); if (!noEnds) { b.tri([x0, y0, z0], [x1, y0, z0], [xm, y0 + h, z0], [0, 0, -1], shade(c, 0.6), 1, 0); b.tri([x1, y0, z1], [x0, y0, z1], [xm, y0 + h, z1], [0, 0, 1], shade(c, 0.6), 1, 0); } }
  }
  function cone4(b, cx, y0, cz, rad, h, c) { const top = [cx, y0 + h, cz], P = [[cx - rad, y0, cz - rad], [cx + rad, y0, cz - rad], [cx + rad, y0, cz + rad], [cx - rad, y0, cz + rad]]; const N = [[0, 0.5, -0.8], [0.8, 0.5, 0], [0, 0.5, 0.8], [-0.8, 0.5, 0]]; for (let i = 0; i < 4; i++) b.tri(P[i], P[(i + 1) % 4], top, N[i], shade(c, 0.85 + i * 0.07), 1, 0); }



  /* ---------------- Schatten (Sonnen-Schattenkarte, Grafikmodus „Hoch“) ---------------- */
  function initShadow() {
    shSize = (SIL.input && SIL.input.device === 'touch') ? 1024 : 2048;
    shTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, shTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, shSize, shSize, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    shRB = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, shRB); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, shSize, shSize);
    shFB = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, shFB); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, shTex, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, shRB);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { R.shadowOK = false; R.shadowOn = false; }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  function shadowPass(IW, B, sc, sd, sl, inside, c) {
    if (!shFB) initShadow(); if (!R.shadowOK) return M4.ident();
    let cx = inside ? sc.w / 2 : R.cx, cz = inside ? sc.h / 2 : R.cz; const E = inside ? Math.hypot(sc.w, sc.h) / 2 + 24 : 470; cx = Math.round(cx / 3) * 3; cz = Math.round(cz / 3) * 3;
    const L = [sd[0] / sl, sd[1] / sl, sd[2] / sl], lvp = M4.mul(M4.ortho(-E, E, -E, E, 10, 3000), M4.look(cx + L[0] * 1300, L[1] * 1300, cz + L[2] * 1300, cx, 0, cz));
    gl.bindFramebuffer(gl.FRAMEBUFFER, shFB); gl.viewport(0, 0, shSize, shSize); gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    gl.useProgram(sprog); gl.uniformMatrix4fv(gl.getUniformLocation(sprog, 'uLVP'), false, lvp);
    const draw = (buf, n) => { gl.bindBuffer(gl.ARRAY_BUFFER, buf); setAttr(sprog, 44, [['aP', 3, 0]]); gl.drawArrays(gl.TRIANGLES, 0, n); };
    if (inside) draw(IW.buf, IW.n); else for (const ch of world.chunks) { if (Math.abs(ch.cx - cx) > E + 300 || Math.abs(ch.cz - cz) > E + 300) continue; draw(ch.buf, ch.n); }
    gl.bindBuffer(gl.ARRAY_BUFFER, dynBuf); gl.bufferData(gl.ARRAY_BUFFER, B.a.subarray(0, B.n), gl.DYNAMIC_DRAW); setAttr(sprog, 44, [['aP', 3, 0]]); gl.drawArrays(gl.TRIANGLES, 0, B.n / 11);
    return lvp;
  }

  /* ---------------- Innenräume ---------------- */
  let iw = null;
  function disposeIW() { if (!iw) return; try { gl.deleteTexture(iw.tex); gl.deleteBuffer(iw.buf); } catch (e) { /* */ } iw = null; }
  function interiorWorld(sc) {
    if (iw && iw.sc === sc) return iw; disposeIW(); const TS = 40, b = new Buf(8192), tpl = sc.tpl;
    const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sc.cache);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    for (const f of sc.furn) furn3(b, f, tpl, TS);
    decor3(b, sc, tpl, TS);
    const walls = []; for (let ty = 0; ty < sc.rowsN; ty++) for (let tx = 0; tx < sc.cols; tx++) { if (sc.rows[ty][tx] !== '#') continue; let open = false; for (let dy = -1; dy <= 1 && !open; dy++) for (let dx = -1; dx <= 1; dx++) { if (sc.tileAt(tx + dx, ty + dy) !== '#') { open = true; break; } } if (open) walls.push({ x: tx * TS, z: ty * TS, south: sc.tileAt(tx, ty + 1) !== '#' }); }
    const bf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bf); gl.bufferData(gl.ARRAY_BUFFER, b.a.subarray(0, b.n), gl.STATIC_DRAW);
    iw = { sc, tex, buf: bf, n: b.n / 11, walls, wallC: col(tpl.wall, [0.6, 0.5, 0.4]) }; return iw;
  }
  /* Zimmertüren (schwingen auf, wenn jemand nahe ist) und Lampen (Licht an/aus) */
  function interiorDynamic(IW, sc, B, BL) {
    const TS = 40, wc = IW.wallC, on = G.roomLight !== false, wood = [0.55, 0.4, 0.26];
    for (const d of sc.doors || []) {
      const x = d.tx * TS, z = d.ty * TS, a = d.ang || 0;
      if (!d.v) { axisBox(B, x, 84, z, x + TS, 100, z + TS, shade(wc, 0.95), 0); axisBox(B, x, 0, z + TS / 2 - 3, x + 2, 84, z + TS / 2 + 3, [0.92, 0.9, 0.84], 0); axisBox(B, x + TS - 2, 0, z + TS / 2 - 3, x + TS, 84, z + TS / 2 + 3, [0.92, 0.9, 0.84], 0); axisBox(B, x, 82, z + TS / 2 - 3, x + TS, 84, z + TS / 2 + 3, [0.92, 0.9, 0.84], 0);
        const M = M4.mul(M4.trans(x + 2, 0, z + TS / 2), M4.rotY(-(-Math.PI / 2 * a))); box(B, M4.mul(M, M4.trans(17, 41, 0)), 34, 82, 3, wood, 0); box(B, M4.mul(M, M4.trans(30, 40, 2.2)), 3, 3, 3, [0.8, 0.66, 0.3], 0); }
      else { axisBox(B, x, 84, z, x + TS, 100, z + TS, shade(wc, 0.95), 0); axisBox(B, x + TS / 2 - 3, 0, z, x + TS / 2 + 3, 84, z + 2, [0.92, 0.9, 0.84], 0); axisBox(B, x + TS / 2 - 3, 0, z + TS - 2, x + TS / 2 + 3, 84, z + TS, [0.92, 0.9, 0.84], 0); axisBox(B, x + TS / 2 - 3, 82, z, x + TS / 2 + 3, 84, z + TS, [0.92, 0.9, 0.84], 0);
        const M = M4.mul(M4.trans(x + TS / 2, 0, z + 2), M4.rotY(-(Math.PI / 2 + Math.PI / 2 * a))); box(B, M4.mul(M, M4.trans(17, 41, 0)), 34, 82, 3, wood, 0); box(B, M4.mul(M, M4.trans(30, 40, 2.2)), 3, 3, 3, [0.8, 0.66, 0.3], 0); }
    }
    for (const l of sc.lamps || []) {
      const warm = on ? [1, 0.9, 0.62] : [0.82, 0.78, 0.66];
      if (l.kind === 'bed') { axisBox(B, l.x - 9, 0, l.y - 9, l.x + 9, 15, l.y + 9, [0.4, 0.28, 0.17], 0); axisBox(B, l.x - 7, 15, l.y - 7, l.x + 7, 16, l.y + 7, [0.5, 0.36, 0.22], 0); axisBox(B, l.x - 1, 16, l.y - 1, l.x + 1, 23, l.y + 1, [0.2, 0.2, 0.22], 0); axisBox(B, l.x - 5, 23, l.y - 5, l.x + 5, 31, l.y + 5, warm, on ? 1 : 0); if (on) disc(BL, l.x, 0.7, l.y, 34, [1, 0.88, 0.55], 0.2, 14); }
      else { cyl(B, M4.trans(l.x, 1.5, l.y), 7, 3, 12, [0.18, 0.18, 0.2]); cyl(B, M4.trans(l.x, 31, l.y), 1.1, 60, 8, [0.2, 0.2, 0.22]); axisBox(B, l.x - 7, 56, l.y - 7, l.x + 7, 70, l.y + 7, warm, on ? 1 : 0); axisBox(B, l.x - 8, 69.5, l.y - 8, l.x + 8, 71, l.y + 8, shade(warm, 0.8), on ? 0.6 : 0); if (on) disc(BL, l.x, 0.7, l.y, 46, [1, 0.88, 0.55], 0.2, 16); }
    }
  }
  function interiorWalls(IW, sc, B, c) {
    const TS = 40, dx = c.tx - c.ex, dz = c.tz - c.ez, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L, wc = IW.wallC;
    for (const w of IW.walls) {
      const cx = w.x + TS / 2, cz = w.z + TS / 2, s = (cx - c.tx) * -ux + (cz - c.tz) * -uz; // >0: zwischen Kamera und Figur
      const h = 100, k = 0.9 + ((w.x / TS * 7 + w.z / TS * 3) % 5) * 0.02;
      axisBox(B, w.x, 0, w.z, w.x + TS, h, w.z + TS, shade(wc, k), 0); axisBox(B, w.x - 0.5, h, w.z - 0.5, w.x + TS + 0.5, h + 3, w.z + TS + 0.5, shade(wc, 0.8), 0);
    }
  }
  /* Innen: Fußleisten, Fenster mit Vorhängen, Bilder, Uhren, Teppiche */
  function decor3(b, sc, tpl, TS) {
    const key = Object.keys(SIL.data.interiorTemplates).find(k => SIL.data.interiorTemplates[k] === tpl) || '', rich = { home: 1, gasthof: 1, restaurant: 1, cafe: 1, bakery: 1 }[key] === 1, some = { shop: 1, bank: 1, office: 1, station: 1 }[key] === 1;
    const wallC = col(tpl.wall, [0.6, 0.5, 0.4]), base = shade(wallC, 0.55), trim = [0.96, 0.94, 0.9], CUR = [[0.78, 0.25, 0.25], [0.3, 0.45, 0.7], [0.85, 0.7, 0.3], [0.35, 0.6, 0.4]], ART = [[0.3, 0.55, 0.75], [0.8, 0.5, 0.25], [0.35, 0.6, 0.4], [0.75, 0.3, 0.4]];
    for (let ty = 0; ty < sc.rowsN; ty++) for (let tx = 0; tx < sc.cols; tx++) {
      if (sc.rows[ty][tx] !== '#') continue;
      for (const [ax, s, f, a0, nx, ny] of [['z', 1, (ty + 1) * TS, tx * TS, tx, ty + 1], ['z', -1, ty * TS, tx * TS, tx, ty - 1], ['x', 1, (tx + 1) * TS, ty * TS, tx + 1, ty], ['x', -1, tx * TS, ty * TS, tx - 1, ty]]) {
        const nc = sc.tileAt(nx, ny); if (nc === '#') continue;
        fbox(b, ax, s, f, a0, 0, a0 + TS, 7, 0, 1.2, base); fbox(b, ax, s, f, a0, 7, a0 + TS, 8.2, 0, 1.6, shade(wallC, 0.78));
        if (!rich && !some) continue; if (nc === 'D' || nc === 'R' || nc === 'X' || nc === 'Y' || nc === 'J') continue;
        const h = hash(key + ':' + tx + ',' + ty + ax + s) % 100, tall = 'SFKACa'.includes(nc), cc = CUR[h % 4];
        if (h < (rich ? 30 : 14) && !tall) {            // Fenster mit Vorhängen
          fbox(b, ax, s, f, a0 + 7, 38, a0 + 33, 84, 0, 1.6, trim); fbox(b, ax, s, f, a0 + 9.5, 40.5, a0 + 30.5, 81.5, 1, 2, [0.6, 0.78, 0.93], 0.55);
          fbox(b, ax, s, f, a0 + 19.4, 40.5, a0 + 20.6, 81.5, 2, 2.6, trim); fbox(b, ax, s, f, a0 + 9.5, 60, a0 + 30.5, 61.2, 2, 2.6, trim); fbox(b, ax, s, f, a0 + 5, 35, a0 + 35, 37, 0, 4.2, trim);
          if (rich) { fbox(b, ax, s, f, a0 + 3, 36, a0 + 10, 90, 1.8, 4.2, cc); fbox(b, ax, s, f, a0 + 30, 36, a0 + 37, 90, 1.8, 4.2, cc); fbox(b, ax, s, f, a0 + 2, 88, a0 + 38, 90.4, 2, 4.8, [0.3, 0.22, 0.15]); }
        } else if (h < (rich ? 56 : 22)) {              // Bild
          const y0 = tall ? 74 : 52; fbox(b, ax, s, f, a0 + 9, y0, a0 + 31, y0 + 22, 0, 1.6, [0.32, 0.22, 0.14]); fbox(b, ax, s, f, a0 + 11, y0 + 2, a0 + 29, y0 + 20, 1.2, 1.9, [0.93, 0.9, 0.82]);
          fbox(b, ax, s, f, a0 + 13, y0 + 4, a0 + 27, y0 + 14, 1.9, 2.3, ART[h % 4]); fbox(b, ax, s, f, a0 + 13, y0 + 14, a0 + 27, y0 + 18, 1.9, 2.3, ART[(h + 1) % 4]);
        } else if (h < (rich ? 62 : 0) && !tall) { fbox(b, ax, s, f, a0 + 14, 62, a0 + 26, 74, 0, 2, [0.25, 0.18, 0.12]); fbox(b, ax, s, f, a0 + 15.5, 63.5, a0 + 24.5, 72.5, 2, 2.5, [0.97, 0.96, 0.92]); fbox(b, ax, s, f, a0 + 19.6, 67.5, a0 + 20.4, 72, 2.5, 2.9, [0.1, 0.1, 0.1]); fbox(b, ax, s, f, a0 + 19.6, 67.4, a0 + 24, 68.2, 2.5, 2.9, [0.1, 0.1, 0.1]); }
      }
    }
    if (key === 'home') {                                // Teppiche vor Sofas und Betten
      const RC = [[[0.55, 0.22, 0.25], [0.9, 0.82, 0.62]], [[0.25, 0.4, 0.55], [0.88, 0.85, 0.78]], [[0.3, 0.5, 0.4], [0.9, 0.85, 0.7]]], fl = (x, y) => { const c = sc.tileAt(x, y); return c === '.' || c === ',' || c === 'N'; };
      const rug = (tx0, ty0, tw, th, k) => { const [c1, c2] = RC[k % 3], x = tx0 * TS + 3, z = ty0 * TS + 3, X = (tx0 + tw) * TS - 3, Z = (ty0 + th) * TS - 3; axisBox(b, x, 0.1, z, X, 0.9, Z, c1, 0); axisBox(b, x + 4, 0.9, z + 4, X - 4, 1.2, Z - 4, c2, 0); axisBox(b, x + 8, 1.2, z + 8, X - 8, 1.5, Z - 8, c1, 0); };
      let n = 0;
      for (let ty = 0; ty < sc.rowsN; ty++) for (let tx = 0; tx < sc.cols; tx++) { const c = sc.rows[ty][tx];
        if (c === 'Z' && sc.rows[ty][tx - 1] !== 'Z') { let w = 0; while (sc.rows[ty][tx + w] === 'Z') w++; if (fl(tx, ty + 1) && fl(tx + w - 1, ty + 1) && fl(tx, ty + 2) && fl(tx + w - 1, ty + 2)) rug(tx, ty + 1, w, 2, n++); }
        else if (c === 'B' && fl(tx, ty + 1) && fl(tx, ty + 2)) rug(tx, ty + 1, 1, 2, n++); }
    }
  }
  function furn3(b, f, tpl, TS) {
    const x = f.x, z = f.y, X1 = x + TS, Z1 = z + TS, wood = [0.48, 0.33, 0.2], ax = (a, y0, c0, a1, y1, c1, col2, em) => axisBox(b, a, y0, c0, a1, y1, c1, col2, em || 0);
    switch (f.c) {
      case 'C': ax(x, 0, z + 6, X1, 30, Z1 - 3, [0.48, 0.33, 0.2]); ax(x - 1, 30, z + 4, X1 + 1, 34, Z1 - 1, [0.65, 0.48, 0.31]); break;
      case 'a': ax(x, 0, z + 6, X1, 30, Z1 - 3, [0.85, 0.82, 0.74]); ax(x + 15, 30, z + 2, x + 25, 48, z + 8, [0.91, 0.72, 0.29]); break;
      case 'S': ax(x + 2, 0, z + 2, X1 - 2, 66, Z1 - 4, [0.42, 0.29, 0.18]); for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) ax(x + 5 + j * 8, 6 + i * 20, Z1 - 5, x + 11 + j * 8, 15 + i * 20, Z1 - 1.5, [[0.78, 0.22, 0.18], [0.91, 0.72, 0.29], [0.35, 0.65, 0.84], [0.37, 0.7, 0.48], [0.94, 0.9, 0.82]][(f.tx * 3 + f.ty + i * 2 + j) % 5]); break;
      case 'T': { ax(x + 2, 21, z + 6, X1 - 2, 25.5, Z1 - 4, [0.55, 0.4, 0.24]); ax(x + 1, 25.5, z + 5, X1 - 1, 26.3, Z1 - 3, [0.9, 0.87, 0.8]); ax(x + 4, 18, z + 8, X1 - 4, 21, Z1 - 6, shade(wood, 0.8));
        for (const [a, c0] of [[x + 4, z + 8], [X1 - 8, z + 8], [x + 4, Z1 - 8], [X1 - 8, Z1 - 8]]) ax(a, 0, c0, a + 4, 21, c0 + 4, wood);
        if ((f.tx + f.ty) % 2 === 0) { for (const a of [x + 6, x + 22]) ax(a, 26.3, z + 12, a + 10, 27.1, z + 22, [0.97, 0.97, 0.95]); } else { ax(x + 17, 26.3, z + 15, x + 23, 33, z + 21, [0.3, 0.5, 0.75]); ball(b, x + 20, 36, z + 18, 4.5, [0.9, 0.35, 0.4]); } break; }
      case 'c': { const cc = [[0.78, 0.55, 0.3], [0.5, 0.3, 0.3], [0.35, 0.5, 0.45], [0.8, 0.75, 0.6]][(f.tx + f.ty * 2) % 4], wd = [0.35, 0.24, 0.15];
        for (const [a, c0] of [[12, 12], [26, 12], [12, 26], [26, 26]]) ax(x + a - 1.5, 0, z + c0 - 1.5, x + a + 1.5, 16, z + c0 + 1.5, wd);
        ax(x + 10, 16, z + 10, x + 30, 18, z + 30, wd); ax(x + 11, 18, z + 11, x + 29, 20, z + 29, cc);
        ax(x + 10, 18, z + 9, x + 12, 38, z + 12, wd); ax(x + 28, 18, z + 9, x + 30, 38, z + 12, wd); ax(x + 10, 30, z + 9, x + 30, 36, z + 11, wd); ax(x + 12, 22, z + 9.6, x + 28, 28, z + 11, cc); break; }
      case 'B': { const hc = [[0.35, 0.5, 0.69], [0.62, 0.3, 0.3], [0.35, 0.6, 0.5], [0.72, 0.6, 0.3]][(f.tx * 3 + f.ty) % 4], wd = [0.36, 0.25, 0.15];
        ax(x + 1, 0, z + 1, X1 - 1, 8, Z1 - 1, wd); ax(x + 1, 0, z + 1, X1 - 1, 32, z + 4, wd); ax(x + 1, 0, Z1 - 4, X1 - 1, 13, Z1 - 1, wd); ax(x + 1, 28, z + 1, X1 - 1, 32, z + 5, shade(wd, 1.2));
        ax(x + 3, 8, z + 4, X1 - 3, 14, Z1 - 4, [0.93, 0.91, 0.86]); ax(x + 3, 14, z + 16, X1 - 3, 19.5, Z1 - 4, hc); ax(x + 3, 19.5, z + 16, X1 - 3, 20.6, z + 19, shade(hc, 1.3)); ax(x + 3, 14, z + 16, X1 - 3, 19.5, z + 16.8, shade(hc, 0.75));
        ax(x + 5, 14, z + 5, x + 18, 18.5, z + 14, [1, 0.99, 0.96]); ax(x + 22, 14, z + 5, X1 - 5, 18.5, z + 14, [1, 0.99, 0.96]); break; }
      case 'F': ax(x + 4, 0, z + 3, X1 - 4, 64, Z1 - 4, [0.91, 0.93, 0.94]); ax(x + 4, 38.5, Z1 - 4, X1 - 4, 39.7, Z1 - 3.4, [0.5, 0.54, 0.58]); ax(x + 6, 41, Z1 - 4, x + 8, 58, Z1 - 2.5, [0.6, 0.64, 0.68]); ax(x + 6, 14, Z1 - 4, x + 8, 32, Z1 - 2.5, [0.6, 0.64, 0.68]); ax(x + 14, 48, Z1 - 4, x + 18, 52, Z1 - 3.5, [0.85, 0.35, 0.3]); break;
      case 'K': { const stove = f.tx % 2 === 0;
        ax(x, 0, z + 4, X1, 30, Z1 - 3, [0.88, 0.86, 0.82]); ax(x, 30, z + 3, X1, 32.5, Z1 - 2, [0.35, 0.36, 0.38]);
        ax(x + 3, 3, Z1 - 3, x + 19, 28, Z1 - 2.3, [0.78, 0.76, 0.72]); ax(x + 21, 3, Z1 - 3, X1 - 3, 28, Z1 - 2.3, [0.78, 0.76, 0.72]);
        if (stove) { for (const [a, c0] of [[10, 12], [28, 12], [10, 25], [28, 25]]) { ax(x + a - 4, 32.5, z + c0 - 4, x + a + 4, 33.7, z + c0 + 4, [0.12, 0.12, 0.13]); ax(x + a - 1.2, 33.7, z + c0 - 1.2, x + a + 1.2, 34.2, z + c0 + 1.2, [0.5, 0.15, 0.1]); } ax(x + 6, 8, Z1 - 3, X1 - 6, 24, Z1 - 2.4, [0.12, 0.13, 0.15]); ax(x + 8, 25.5, Z1 - 2.4, X1 - 8, 26.8, Z1 - 1.5, [0.7, 0.72, 0.75]); }
        else { ax(x + 7, 32.5, z + 8, X1 - 7, 33.4, z + 27, [0.72, 0.76, 0.8]); ax(x + 19, 33.4, z + 5, x + 21.2, 43, z + 7.2, [0.8, 0.82, 0.85]); ax(x + 19, 41, z + 5, x + 21.2, 43, z + 14, [0.8, 0.82, 0.85]); ax(x + 16, 14, Z1 - 2.3, x + 17.2, 22, Z1 - 1.4, [0.6, 0.62, 0.66]); ax(x + 22.8, 14, Z1 - 2.3, x + 24, 22, Z1 - 1.4, [0.6, 0.62, 0.66]); } break; }
      case 'W': ax(x + 2, 0, z + 2, X1 - 2, 3, Z1 - 2, [0.8, 0.9, 0.94]); for (const [a, c0, a1, c1] of [[x + 2, z + 2, x + 4, Z1 - 2], [X1 - 4, z + 2, X1 - 2, Z1 - 2], [x + 2, z + 2, X1 - 2, z + 4]]) ax(a, 0, c0, a1, 64, c1, [0.7, 0.88, 0.95]); break;
      case 'L': { if ((f.tx + f.ty) % 2) { ax(x + 10, 0, z + 14, X1 - 10, 14, Z1 - 8, [0.95, 0.96, 0.97]); ax(x + 10, 14, z + 6, X1 - 10, 32, z + 14, [0.93, 0.94, 0.96]); ax(x + 10, 32, z + 5, X1 - 10, 34, z + 15, [0.85, 0.88, 0.9]); ax(x + 12, 14, z + 14, X1 - 12, 15.5, Z1 - 9, [0.88, 0.9, 0.93]); }
        else { ax(x + 14, 0, z + 8, x + 26, 22, z + 18, [0.93, 0.94, 0.96]); ax(x + 6, 22, z + 6, X1 - 6, 30, Z1 - 8, [0.95, 0.96, 0.97]); ax(x + 10, 29, z + 10, X1 - 10, 30.3, Z1 - 12, [0.78, 0.84, 0.9]); ax(x + 18.5, 30, z + 6, x + 21.5, 38, z + 9, [0.7, 0.72, 0.75]); ax(x + 10, 44, z + 1, X1 - 10, 70, z + 2.4, [0.75, 0.88, 0.95], 0.15); } break; }
      case 'Z': { const L0 = tpl.rows[f.ty][f.tx - 1] !== 'Z', R0 = tpl.rows[f.ty][f.tx + 1] !== 'Z', s1 = [0.5, 0.27, 0.2], s2 = [0.6, 0.34, 0.26], s3 = [0.66, 0.39, 0.3];
        for (const a of [x + 2, X1 - 5]) for (const c0 of [z + 10, Z1 - 5]) ax(a, 0, c0, a + 3, 3.5, c0 + 3, [0.2, 0.14, 0.1]);
        ax(x, 3.5, z + 8, X1, 14, Z1 - 2, s1); ax(x, 14, z + 8, X1, 36, z + 16, s2); ax(x, 34, z + 7, X1, 38, z + 17, shade(s2, 1.08));
        if (L0) ax(x, 14, z + 8, x + 5, 27, Z1 - 2, shade(s1, 1.07)); if (R0) ax(X1 - 5, 14, z + 8, X1, 27, Z1 - 2, shade(s1, 1.07));
        ax(x + (L0 ? 5 : 0), 14, z + 16, X1 - (R0 ? 5 : 0), 19.5, Z1 - 3, s3); ax(x + 19.4, 14, z + 16, x + 20.6, 19.7, Z1 - 3, [0.3, 0.16, 0.12]);
        if (L0) ax(x + 6, 19.5, z + 17, x + 14, 29, z + 23, [0.9, 0.78, 0.45]); if (R0) ax(X1 - 14, 19.5, z + 17, X1 - 6, 29, z + 23, [0.45, 0.62, 0.7]); break; }
      case 'P': { const v = (f.tx + f.ty) % 3; ax(x + 11, 0, z + 11, x + 29, 13, z + 29, [0.5, 0.3, 0.18]); ax(x + 12, 13, z + 12, x + 28, 15, z + 28, [0.28, 0.2, 0.13]); ax(x + 19, 15, z + 19, x + 21, 26 + v * 6, z + 21, [0.3, 0.22, 0.12]);
        ball(b, x + 20, 30 + v * 6, z + 20, 12, [0.25, 0.55, 0.28]); ball(b, x + 14, 24 + v * 4, z + 24, 8, [0.3, 0.6, 0.3]); ball(b, x + 26, 25 + v * 4, z + 16, 7, [0.22, 0.5, 0.26]); if (v === 2) ball(b, x + 20, 44, z + 20, 7, [0.8, 0.4, 0.5]); break; }
      case 'A': ax(x + 6, 0, z + 6, X1 - 6, 52, Z1 - 6, [0.18, 0.29, 0.48]); ax(x + 10, 30, Z1 - 7, X1 - 10, 44, Z1 - 5, [0.56, 0.82, 1], 0.5); break;
      case 'R': for (let i = 0; i < 5; i++) ax(x + 2, i * 6, z + 2 + i * 7, X1 - 2, i * 6 + 6, z + 9 + i * 7, [0.42 + i * 0.02, 0.35, 0.28]); break;
      case 'X': case 'Y': case 'J': special3(b, f, tpl, TS); break;
      default: ax(x + 4, 0, z + 4, X1 - 4, 20, Z1 - 4, [0.55, 0.5, 0.45]);
    }
  }
  function special3(b, f, tpl, TS) {
    const x = f.x, z = f.y, X1 = x + TS, Z1 = z + TS, k = f.c === 'X' ? tpl.xKind : (tpl.xKinds || {})[f.c], ax = (a, y0, c0, a1, y1, c1, c, em) => axisBox(b, a, y0, c0, a1, y1, c1, c, em || 0);
    if (k === 'family') { ax(x, 0, z + 6, X1, 26, Z1 - 4, [0.6, 0.43, 0.26]); ax(x + 8, 26, z + 10, X1 - 8, 28, z + 24, [0.96, 0.94, 0.88]); }
    else if (k === 'vault') { ax(x - 1, 0, z + 2, X1 + 1, 40, Z1, [0.3, 0.33, 0.37]); ax(x + 3, 4, Z1 - 1, X1 - 3, 36, Z1 + 3, [0.6, 0.65, 0.7]); ax(x + 12, 16, Z1 + 3, x + 28, 26, Z1 + 5, [0.75, 0.8, 0.84]); ax(x + 18, 19, Z1 + 5, x + 22, 23, Z1 + 7, [0.85, 0.7, 0.28], 0.15); }
    else if (k === 'safe') { ax(x + 2, 0, z + 4, X1 - 2, 36, Z1 - 3, [0.33, 0.36, 0.39]); ax(x + 14, 12, Z1 - 4, x + 26, 24, Z1 - 2, [0.67, 0.7, 0.73]); }
    else if (k === 'crate') ax(x + 3, 0, z + 3, X1 - 3, 30, Z1 - 3, [0.48, 0.35, 0.21]);
    else if (k === 'showcar') {
      ax(x, 0, z + 2, X1, 3, Z1 - 2, [0.2, 0.22, 0.27]);
      const tx = Math.round(x / TS), ty = Math.round(z / TS), rowS = tpl.rows[ty] || '';
      if (rowS[tx - 1] !== 'X') { const i = (tx * 7 + ty * 3) % 5, types = ['sport', 'suv', 'sedan', 'hatch', 'sport'], cols = ['#b3231f', '#f2f2ee', '#2b4c8a', '#e8c21a', '#15171a'];
        vehicle({ type: types[i], color: cols[i], x: x + TS, y: z + TS / 2, a: 0 }, b, new Buf(4096)); }
    }
    else if (k === 'bowl') { ax(x, 0, z, X1, 2, Z1, [0.23, 0.17, 0.11]); for (const [a, c0] of [[20, 10], [13, 18], [27, 18], [20, 26]]) ax(x + a - 3, 2, z + c0 - 3, x + a + 3, 16, z + c0 + 3, [0.95, 0.93, 0.88]); }
    else if (k === 'screen') ax(x, 8, z, X1, 60, z + 4, [0.9, 0.92, 0.95], 0.4);
    else if (k === 'darts') { ax(x + 4, 20, z + 2, X1 - 4, 24, z + 6, [0.17, 0.17, 0.19]); ax(x + 8, 24, z + 2, X1 - 8, 28, z + 6, [0.9, 0.88, 0.8]); }
    else if (k === 'chess') { ax(x + 1, 18, z + 4, X1 - 1, 22, Z1 - 4, [0.42, 0.29, 0.17]); for (const [a, c0] of [[x + 4, z + 6], [X1 - 8, z + 6], [x + 4, Z1 - 8], [X1 - 8, Z1 - 8]]) ax(a, 0, c0, a + 4, 18, c0 + 4, [0.3, 0.2, 0.12]); }
    else if (k === 'jukebox') { ax(x + 4, 0, z + 4, X1 - 4, 56, Z1 - 6, [0.48, 0.14, 0.22]); ax(x + 8, 30, Z1 - 7, X1 - 8, 48, Z1 - 5, [0.95, 0.72, 0.3], 0.7); }
    else if (k === 'dance') ax(x, 0, z, X1, 1, Z1, [0.2, 0.7, 0.9], 0.6);
    else ax(x + 4, 0, z + 4, X1 - 4, 22, Z1 - 4, [0.9, 0.72, 0.29]);
  }

  /* ---------------- Boden-Kacheln (aus der 2D-Karte gebacken) ---------------- */
  function bakeTile(sc, tx, ty) {
    const k = tx + ',' + ty; if (tiles.has(k)) return tiles.get(k);
    const x0 = tx * TILE, y0 = ty * TILE; const env = G.env, old = { z: env.zoom };
    const cam = { zoom: 1, baseZoom: 1, x: x0 + TILE / 2, y: y0 + TILE / 2, vw: TILE, vh: TILE, view: p => ({ x0: x0 - (p || 0) - 1, y0: y0 - (p || 0) - 1, x1: x0 + TILE + (p || 0) + 1, y1: y0 + TILE + (p || 0) + 1 }), toScreen: (x, y) => ({ x: x - x0, y: y - y0 }) };
    const K = TEX / TILE; tileCtx.setTransform(K, 0, 0, K, -x0 * K, -y0 * K); tileCtx.fillStyle = '#8fa36a'; tileCtx.fillRect(x0, y0, TILE, TILE);
    sc.groundOnly = true; env.zoom = 1;
    try { sc.render(tileCtx, cam, env); } catch (e) { /* Kachel bleibt Grundfarbe */ }
    sc.groundOnly = false; env.zoom = old.z;
    const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tileCv);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const t = { tex, used: G.t || 0 }; tiles.set(k, t);
    if (tiles.size > MAXTILES) { let oldK = null, oldT = 1e18; for (const [kk, tt] of tiles) if (tt.used < oldT) { oldT = tt.used; oldK = kk; } if (oldK) { gl.deleteTexture(tiles.get(oldK).tex); tiles.delete(oldK); } }
    R.stats.tiles = tiles.size; return t;
  }

  /* ---------------- Dynamische Objekte ---------------- */
  const D = { bufA: null };
  const ANG = { r: 0, d: Math.PI / 2, l: Math.PI, u: -Math.PI / 2 };
  function headingOf(p, dt) {
    let h = heading.get(p), pp = prevPos.get(p);
    if (h === undefined) { h = ANG[p.dir] !== undefined ? ANG[p.dir] : Math.PI / 2; pp = { x: p.x, y: p.y }; prevPos.set(p, pp); }
    const dx = p.x - pp.x, dy = p.y - pp.y; pp.x = p.x; pp.y = p.y;
    let target = h; if (Math.hypot(dx, dy) > 0.15) target = Math.atan2(dy, dx); else if (!p.moving && ANG[p.dir] !== undefined && !p.isPlayer) target = ANG[p.dir];
    let d = target - h; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; h += d * Math.min(1, dt * 12); heading.set(p, h); return h;
  }
  function person(p, dt, B, BL) {
    const s = p.scale || 1, L = p.look || {}, h = p.faceA !== undefined ? p.faceA : headingOf(p, dt), Y = M4.rotY(-h), sw = p.moving ? Math.sin(p.anim * 1.1) * 0.75 : 0, hi = R.high;
    const skin = col(L.skin, [0.9, 0.72, 0.58]), hair = col(L.hair, [0.2, 0.15, 0.1]), top = col(L.top, [0.3, 0.4, 0.6]), pants = col(L.pants, [0.2, 0.22, 0.3]), shoes = col(L.shoes, [0.1, 0.1, 0.1]);
    const at = (lx, ly, lz) => M4.mul(M4.trans(p.x, p.lift || 0, p.y), M4.mul(Y, M4.trans(lx * s, ly * s, lz * s)));
    const sit = !!p.sitting, bob = sit ? -8.5 * s : p.moving ? Math.abs(Math.cos(p.anim * 1.1)) * 1.2 * s : 0;
    if (sit) for (const side of [-1, 1]) { bx(B, at(5.5, 11.2, side * 3.4), 11.6 * s, 4.6 * s, 4.6 * s, pants, 0, 1, 2.6); bx(B, at(10.4, 5.6, side * 3.4), 4.6 * s, 11.2 * s, 4.6 * s, pants, 0, 1, 2.6); bx(B, at(12, 1.5, side * 3.4), 6.8 * s, 3.2 * s, 5 * s, shoes, 0, 1, 3); }
    else for (const side of [-1, 1]) {
      const ang = sw * side, M = M4.mul(at(0, 17 + bob, side * 3.4), M4.rotZ(ang));
      bx(B, M4.mul(M, M4.trans(0, -8.5 * s, 0)), 4.6 * s, 17 * s, 4.6 * s, pants, 0, 1, 2.6); bx(B, M4.mul(M, M4.trans(1 * s, -16.2 * s, 0)), 6.8 * s, 3.6 * s, 5 * s, shoes, 0, 1, 3);
    }
    bx(B, at(0, 25.5 + bob, 0), 7.6 * s, 17 * s, 11.8 * s, top, 0, 1, 3);
    for (const side of [-1, 1]) { const M = M4.mul(at(0, 32 + bob, side * 7), M4.rotZ(p.armsUp ? 2.7 : sit ? -1.15 : -sw * side * 1.1)); bx(B, M4.mul(M, M4.trans(0, -6.5 * s, 0)), 4 * s, 13.4 * s, 4 * s, top, 0, 1, 2.6); bx(B, M4.mul(M, M4.trans(0, -13.8 * s, 0)), 3.6 * s, 3.6 * s, 3.6 * s, skin, 0, 1, 2); }
    bx(B, at(0, 37.2 + bob, 0), 8.4 * s, 8.6 * s, 8.4 * s, skin, 0, 1, hi ? 2.2 : 4);
    const style = L.style;
    if (style !== 'bald') bx(B, at(-0.8, hi ? 40.2 + bob : 39.6 + bob, 0), 9 * s, hi ? 5.4 * s : 4.2 * s, 9 * s, hair, 0, 1, hi ? 2.4 : 4);
    if (style === 'long' || style === 'pony') bx(B, at(-4.4, 35.5 + bob, 0), 2.6 * s, style === 'long' ? 10 * s : 6 * s, 8.6 * s, hair, 0, 1, 3);
    if (L.cap || L.hat) { bx(B, at(0.4, 41.4 + bob, 0), 9.6 * s, 2.8 * s, 9.6 * s, col(L.cap || L.hat), 0, 1, 3); if (hi) bx(B, at(5, 40.6 + bob, 0), 4 * s, 0.9 * s, 8 * s, shade(col(L.cap || L.hat), 0.85), 0, 1, 3); }
    if (hi) {
      for (const side of [-1, 1]) bx(B, at(4.1, 37.9 + bob, side * 2.3), 0.9 * s, 1.5 * s, 1.3 * s, [0.08, 0.08, 0.1], 0, 1, 2);
      bx(B, at(4.6, 36.2 + bob, 0), 1.6 * s, 1.8 * s, 1.8 * s, shade(skin, 0.88), 0, 1, 2);
      bx(B, at(4.1, 34.1 + bob, 0), 0.8 * s, 0.7 * s, 3.4 * s, shade(skin, 0.7), 0, 1, 2);
      if (L.beard) bx(B, at(0.8, 34.4 + bob, 0), 8.6 * s, 3.6 * s, 8.6 * s, col(L.beard, hair), 0, 1, 2.4);
      if (L.glasses) bx(B, at(4.3, 38 + bob, 0), 0.7 * s, 1.6 * s, 7.4 * s, [0.1, 0.1, 0.12], 0, 1, 3);
    } else box(B, at(4.4, 37 + bob, 0), 1.2 * s, 1.6 * s, 1.8 * s, shade(skin, 0.9), 0);
    if (p.gun) { const gm = at(10, 28 + bob, 4); bx(B, M4.mul(gm, M4.trans(3 * s, 0, 0)), 11 * s, 3 * s, 2.6 * s, [0.07, 0.07, 0.08], 0, 1, 1.2); bx(B, M4.mul(gm, M4.trans(-1 * s, -3.4 * s, 0)), 3 * s, 5 * s, 2.6 * s, [0.1, 0.1, 0.11], 0, 1, 1.2); }
    if (!R.shadowOn) disc(BL, p.x, 0.4, p.y, 9 * s, [0, 0, 0], 0.28, 10);
    if (p.bubble) R.bubbles.push({ x: p.x, y: 46 * s + bob, z: p.y, t: p.bubble }); else if (p.tag) R.bubbles.push({ x: p.x, y: 46 * s + bob, z: p.y, t: p.tag, tag: true });
  }

  /* ---------------- Freizeitpark (nur Online-Leben): statische Teile in eigenem Chunk, bewegte Teile pro Bild ---------------- */
  const seg3 = (b, p0, p1, th, c, em) => { const dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2], L = Math.hypot(dx, dy, dz); if (L < 0.01) return; const yaw = Math.atan2(dz, dx), pit = Math.atan2(dy, Math.hypot(dx, dz)); box(b, M4.mul(M4.trans((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, (p0[2] + p1[2]) / 2), M4.mul(M4.rotY(-yaw), M4.rotZ(pit))), L, th, th, c, em || 0); };
  function parkStatic(b) {
    const P = SIL.park, R0 = P.R, xA = R0.x, zA = R0.y, xB = R0.x + R0.w, zB = R0.y + R0.h, T = M4.trans, wood = [0.43, 0.31, 0.2], red = [0.78, 0.2, 0.17], white = [0.95, 0.95, 0.93], steel = [0.55, 0.58, 0.62];
    flat2(b, xA - 14, xB + 14, zA - 10, zA - 10, zB + 14, zB + 14, 0.5, [0.36, 0.52, 0.28]); flat2(b, xA, xB, zA, zA, zB, zB, 0.8, [0.8, 0.77, 0.7]); flat2(b, P.GATE.x - 24, P.GATE.x + 24, zA - 40, zA - 40, zA + 190, zA + 190, 1.0, [0.72, 0.69, 0.61]);
    for (let x = xA + 60; x < xB; x += 60) flat2(b, x - 0.5, x + 0.5, zA, zA, zB, zB, 1.1, [0.74, 0.71, 0.64]);
    // Zaun
    const gx0 = P.GATE.x - P.GATE.w / 2, gx1 = P.GATE.x + P.GATE.w / 2, rail = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), an = Math.atan2(z1 - z0, x1 - x0); for (const y of [8, 15]) box(b, M4.mul(T((x0 + x1) / 2, y, (z0 + z1) / 2), M4.rotY(-an)), L, 2.2, 2.2, wood); for (let d = 0; d <= L; d += 40) box(b, T(x0 + (x1 - x0) * d / L, 9, z0 + (z1 - z0) * d / L), 4, 18, 4, wood); };
    rail(xA, zA, gx0, zA); rail(gx1, zA, xB, zA); rail(xA, zA, xA, zB); rail(xA, zB, xB, zB); rail(xB, zA, xB, zB);
    // Eingangstor
    for (const x of [gx0 - 8, gx1 + 8]) box(b, T(x, 31, zA), 9, 62, 9, wood); box(b, T(P.GATE.x, 71, zA), gx1 - gx0 + 32, 24, 9, red); box(b, T(P.GATE.x, 71, zA + 5), gx1 - gx0 + 20, 14, 1, white, 0.15);
    for (let i = 0; i < 7; i++) box(b, T(gx0 - 12 + i * ((gx1 - gx0 + 24) / 6), 55, zA + 3), 5, 5, 5, [[1, 0.82, 0.29], [0.29, 0.64, 1], [1, 0.35, 0.48]][i % 3], 0.5);
    // Kassen + Imbiss
    const booth = (k, w, hh, col, roof) => { box(b, T(k.x, hh / 2 + 2, k.y), w, hh + 4, 22, col); box(b, T(k.x, hh + 6, k.y + 2), w + 8, 4, 28, roof); box(b, T(k.x, hh / 2 + 6, k.y + 11.5), w - 10, 10, 1, [0.1, 0.12, 0.15]); box(b, T(k.x, hh / 2 + 1, k.y + 12.5), w - 6, 2, 4, wood); };
    booth(P.KIOSKS[0], 40, 26, [0.9, 0.87, 0.78], red); booth(P.KIOSKS[1], 30, 22, [0.9, 0.87, 0.78], red);
    { const k = P.IMBISS; box(b, T(k.x, 15, k.y), 72, 30, 28, [0.85, 0.66, 0.29]); for (let i = 0; i < 6; i++) box(b, T(k.x - 30 + i * 12, 34, k.y + 6), 12, 3, 40, i % 2 ? white : red); box(b, T(k.x, 16, k.y + 14.5), 60, 12, 1, [0.1, 0.12, 0.15]); box(b, T(k.x, 8, k.y + 17), 66, 3, 6, wood); }
    // Laternen + Bänke
    for (const [x, z] of [[5700, 5200], [6100, 5200], [5700, 5330], [6040, 5400], [5760, 5620], [6000, 5640]]) { box(b, T(x, 17, z), 2.4, 34, 2.4, [0.17, 0.18, 0.21]); box(b, T(x, 36, z), 7, 5, 7, [1, 0.9, 0.62], 0.7); }
    for (const [x, z] of [[5770, 5250], [6030, 5250], [5890, 5390]]) { box(b, T(x, 9, z), 30, 3, 9, wood); box(b, T(x, 15, z - 4), 30, 8, 2, wood); box(b, T(x - 12, 4, z), 3, 8, 8, [0.24, 0.24, 0.27]); box(b, T(x + 12, 4, z), 3, 8, 8, [0.24, 0.24, 0.27]); }
    const [wr, ca, ch, co] = P.RIDES;
    // Riesenrad: Fuß, Streben, Felgen
    const H = 130, Rr = 100, la = Math.atan2(H, 52), L = Math.hypot(H, 52); box(b, T(wr.x, 3, wr.y), 130, 6, 40, [0.5, 0.52, 0.55]);
    for (const z of [-14, 14]) { box(b, M4.mul(T(wr.x - 26, H / 2 + 4, wr.y + z), M4.rotZ(la)), L, 5, 5, steel); box(b, M4.mul(T(wr.x + 26, H / 2 + 4, wr.y + z), M4.rotZ(-la)), L, 5, 5, steel); }
    box(b, T(wr.x, H, wr.y), 8, 8, 40, [0.78, 0.2, 0.17]);
    for (const z of [-13, 13]) for (let i = 0; i < 32; i++) { const ph = i / 32 * 6.2832, ph2 = (i + 1) / 32 * 6.2832; seg3(b, [wr.x + Math.cos(ph) * Rr, H + Math.sin(ph) * Rr, wr.y + z], [wr.x + Math.cos(ph2) * Rr, H + Math.sin(ph2) * Rr, wr.y + z], 3.6, white); if (i % 2) seg3(b, [wr.x + Math.cos(ph) * (Rr - 12), H + Math.sin(ph) * (Rr - 12), wr.y + z], [wr.x + Math.cos(ph2) * (Rr - 12), H + Math.sin(ph2) * (Rr - 12), wr.y + z], 2, red); }
    for (let i = 0; i < 16; i++) { const ph = i / 16 * 6.2832; for (const z of [-13, 13]) box(b, T(wr.x + Math.cos(ph) * Rr, H + Math.sin(ph) * Rr + 3, wr.y + z), 4, 4, 4, [1, 0.88, 0.5], 0.8); }
    // Karussell: Podest + Dach
    cyl(b, T(ca.x, 3, ca.y), 66, 6, 24, [0.62, 0.45, 0.2]); cyl(b, T(ca.x, 7, ca.y), 62, 2, 24, [0.9, 0.85, 0.66]); cyl(b, T(ca.x, 40, ca.y), 6, 80, 10, [0.8, 0.65, 0.2]);
    for (let i = 0; i < 16; i++) { const a0 = i / 16 * 6.2832, a1 = (i + 1) / 16 * 6.2832, am = (a0 + a1) / 2; b.tri([ca.x + Math.cos(a1) * 68, 84, ca.y + Math.sin(a1) * 68], [ca.x + Math.cos(a0) * 68, 84, ca.y + Math.sin(a0) * 68], [ca.x, 112, ca.y], [Math.cos(am) * 0.7, 0.7, Math.sin(am) * 0.7], i % 2 ? white : red, 1, 0); }
    cyl(b, T(ca.x, 84, ca.y), 68, 3, 24, [0.78, 0.2, 0.17]); box(b, T(ca.x, 116, ca.y), 4, 8, 4, [1, 0.82, 0.29], 0.5);
    // Kettenkarussell: Sockel + Mast
    cyl(b, T(ch.x, 4, ch.y), 36, 8, 18, [0.42, 0.46, 0.52]); cyl(b, T(ch.x, 80, ch.y), 5, 160, 10, [0.62, 0.66, 0.7]);
    // Achterbahn: Schienen, Schwellen, Stützen, Station
    const N = 112, pts = []; for (let i = 0; i <= N; i++) pts.push(P.coasterPt(i / N));
    const off = (pt, s) => [pt.x - Math.sin(pt.ang) * 6 * s, pt.z, pt.y + Math.cos(pt.ang) * 6 * s];
    for (let i = 0; i < N; i++) { const a = pts[i], c2 = pts[i + 1]; seg3(b, off(a, -1), off(c2, -1), 2.4, [0.34, 0.37, 0.41]); seg3(b, off(a, 1), off(c2, 1), 2.4, [0.78, 0.2, 0.17]); seg3(b, [a.x, a.z - 3, a.y], [c2.x, c2.z - 3, c2.y], 3, [0.5, 0.53, 0.57]); if (i % 2 === 0) box(b, M4.mul(T(a.x, a.z - 1, a.y), M4.rotY(-a.ang)), 2.5, 1.6, 15, [0.4, 0.3, 0.2]); if (i % 4 === 0 && a.z > 9) box(b, T(a.x, a.z / 2 - 2, a.y), 2.8, a.z - 3, 2.8, [0.62, 0.66, 0.7]); }
    const sx = co.x + 125 + 26, sz = co.y; box(b, T(sx, 3, sz), 48, 6, 46, [0.85, 0.82, 0.74]); for (const [dx, dz] of [[-20, -20], [20, -20], [-20, 20], [20, 20]]) box(b, T(sx + dx, 22, sz + dz), 3, 44, 3, steel); box(b, T(sx, 46, sz), 54, 4, 52, red);
  }
  function parkSync() {
    if (!world) return; const P = SIL.park, on = !!(P && P.on());
    if (on && !world.park) { const b = new Buf(1 << 17); parkStatic(b); const bf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bf); gl.bufferData(gl.ARRAY_BUFFER, b.a.subarray(0, b.n), gl.STATIC_DRAW); world.park = { buf: bf, n: b.n / 11, cx: 5900, cz: 5410 }; world.chunks.push(world.park); }
    else if (!on && world.park) { gl.deleteBuffer(world.park.buf); const i = world.chunks.indexOf(world.park); if (i >= 0) world.chunks.splice(i, 1); world.park = null; }
  }
  function parkDynamic(B, BL) {
    const P = SIL.park; if (!P || !P.on() || Math.hypot(R.cx - 5900, R.cz - 5410) > 1500) return; const ts = P.nowS(), T = M4.trans, [wr, ca, ch, co] = P.RIDES, gcol = [[0.88, 0.27, 0.23], [0.23, 0.56, 0.88], [0.91, 0.72, 0.18], [0.25, 0.69, 0.42]];
    if (P.barrier) { const g0 = P.GATE; box(B, T(g0.x, 14, g0.y), g0.w, 4, 4, [0.84, 0.2, 0.16]); for (let i = 0; i < 6; i++) box(B, T(g0.x - g0.w / 2 + 6 + i * 13, 14, g0.y), 6, 4.2, 4.2, [1, 1, 1]); for (const s of [-1, 1]) box(B, T(g0.x + s * (g0.w / 2 + 2), 10, g0.y), 4, 20, 4, [0.27, 0.27, 0.3]); }
    // Riesenrad
    { const ps = P.pose(wr, ts), H = 130, Rr = 100;
      for (let g = 0; g < 8; g++) { const ph = -Math.PI / 2 + g * Math.PI / 4 - ps.th, cs = Math.cos(ph), sn = Math.sin(ph);
        for (const z of [-13, 13]) box(B, M4.mul(T(wr.x + cs * Rr / 2, H + sn * Rr / 2, wr.y + z), M4.rotZ(ph)), Rr, 2.2, 2.2, [0.82, 0.85, 0.88]);
        const gx = wr.x + cs * Rr, gy = H + sn * Rr, lf = gy - 22, c = gcol[g % 4];
        box(B, T(gx, lf - 2.5, wr.y), 18, 3, 26, shade(c, 0.8)); for (const z of [-12, 12]) box(B, T(gx, lf + 3, wr.y + z), 18, 9, 2, c); box(B, T(gx - 8, lf + 4, wr.y), 2, 11, 24, c); box(B, T(gx, lf + 15, wr.y), 22, 2.5, 30, [0.95,0.95,0.93]); box(B, T(gx, lf + 18.5, wr.y), 2, 8, 2, [0.35, 0.35, 0.38]); }
    }
    // Karussell
    { const ps = P.pose(ca, ts), th = ps.th;
      for (let i = 0; i < 10; i++) { const sp = P.seatPos(ca, i, ts, ps), c = [[0.95, 0.95, 0.95], [0.6, 0.42, 0.24], [0.17, 0.17, 0.2], [0.88, 0.63, 0.7], [0.83, 0.64, 0.3]][i % 5], Mh = M4.mul(T(sp.x, 0, sp.y), M4.rotY(-sp.a));
        box(B, T(sp.x, 40, sp.y), 2.6, 80 - 6, 2.6, [0.85, 0.7, 0.25]); bx(B, M4.mul(Mh, T(0, sp.lift - 5, 0)), 18, 8, 6, c, 0, 1, 3); bx(B, M4.mul(Mh, T(9, sp.lift + 1, 0)), 6, 10, 5, c, 0, 1, 3); bx(B, M4.mul(Mh, T(12, sp.lift + 4, 0)), 5, 5, 4, shade(c, 0.85), 0, 1, 3); for (const z of [-2, 2]) for (const x of [-6, 6]) box(B, M4.mul(Mh, T(x, sp.lift - 12, z)), 2, 8, 2, shade(c, 0.7)); }
      for (let i = 0; i < 6; i++) { const a = th + i * Math.PI / 3; box(B, M4.mul(T(ca.x + Math.cos(a) * 16, 40, ca.y + Math.sin(a) * 16), M4.rotY(-a)), 2, 66, 22, i % 2 ? [0.9, 0.85, 0.6] : [0.78, 0.2, 0.17]); }
    }
    // Kettenkarussell
    { const ps = P.pose(ch, ts), rH = 82 + 70 * ps.amp;
      cyl(B, T(ch.x, rH, ch.y), 46, 5, 18, [0.23, 0.56, 0.88]); cyl(B, T(ch.x, rH + 4, ch.y), 26, 4, 14, [1, 0.82, 0.29]);
      for (let i = 0; i < 12; i++) { const an = i * Math.PI / 6 + ps.th, sp = P.seatPos(ch, i, ts, ps), c = gcol[i % 3], Mh = M4.mul(T(sp.x, 0, sp.y), M4.rotY(-sp.a));
        seg3(B, [ch.x + 42 * Math.cos(an), rH, ch.y + 42 * Math.sin(an)], [sp.x, sp.lift + 8, sp.y], 1.2, [0.5, 0.5, 0.52]); bx(B, M4.mul(Mh, T(0, sp.lift - 2.5, 0)), 11, 3, 12, c, 0, 1, 3); bx(B, M4.mul(Mh, T(-5, sp.lift + 4, 0)), 2.5, 11, 12, c, 0, 1, 3); box(B, M4.mul(Mh, T(5, sp.lift + 2, 0)), 1.5, 1.5, 12, [0.3, 0.3, 0.33]); }
    }
    // Achterbahn-Zug
    { const ps = P.pose(co, ts);
      for (let k = 0; k < 4; k++) { const s1 = ps.s - k * 0.036, a = P.coasterPt(s1), b2 = P.coasterPt(s1 + 0.004), pit = Math.atan2(b2.z - a.z, Math.hypot(b2.x - a.x, b2.y - a.y)), Mh = M4.mul(T(a.x, a.z + 4.5, a.y), M4.mul(M4.rotY(-a.ang), M4.rotZ(pit)));
        bx(B, Mh, 20, 7, 18, k === 0 ? [0.9, 0.27, 0.22] : [0.78, 0.2, 0.17], 0, 1, 3); box(B, M4.mul(Mh, T(-9.5, 3.5, 0)), 2, 8, 18, [0.95, 0.95, 0.95]); if (k === 0) bx(B, M4.mul(Mh, T(11, -1, 0)), 6, 5, 14, [0.95, 0.85, 0.3], 0, 1, 3); for (const z of [-5, 5]) box(B, M4.mul(Mh, T(0, -4.5, z)), 14, 2.5, 2.5, [0.2, 0.2, 0.22]); }
    }
  }

  /* ---------------- Haustiere (Hund/Katze) ---------------- */
  function petModel(p, dt, B, BL) {
    const LK = SIL.pets.look(p.kind, p.bi, p.ci), d = LK.def, c = LK.c, dog = p.kind === 'dog', K = (p.sc || 1) * d.sc;
    const L = d.L * K, H = d.H * K, W = d.W * K, lg = d.leg * K, pose = p.pose || 'stand', moving = p.moving && pose === 'stand';
    const m = col(c.m, [0.5, 0.4, 0.3]), a = col(c.a, [0.8, 0.8, 0.8]), pts = c.pts ? col(c.pts) : null, dark = shade(m, 0.55), earC = pts || (d.ear === 'floppy' || d.ear === 'half' ? shade(m, 0.78) : m);
    const Mb = M4.mul(M4.trans(p.x, 0, p.y), M4.rotY(-(p.a || 0))), at = (M, lx, ly, lz) => M4.mul(Mb, M4.mul(M, M4.trans(lx, ly, lz)));
    const part = (M, sx, sy, sz, cc, n) => bx(B, M4.mul(Mb, M), sx, sy, sz, cc, 0, 1, n !== undefined && n < 1.5 ? 2.6 : 3.4);
    const ph = p.anim || 0, run = (p.spd || 0) > 130, amp = run ? 0.95 : 0.65, sw = moving ? Math.sin(ph) * amp : 0, bob = moving ? Math.abs(Math.cos(ph)) * 0.55 * K * (run ? 1.6 : 1) : 0;
    const sit = pose === 'sit' || pose === 'paw', lie = pose === 'lie' || pose === 'sleep';
    // Rumpf-Matrix (Mitte des Rumpfes) je Pose
    let Tt;
    if (sit) Tt = M4.mul(M4.trans(-L * 0.30, H * 0.30, 0), M4.mul(M4.rotZ(0.78), M4.trans(L * 0.42, H * 0.45, 0)));
    else if (lie) Tt = M4.trans(0, H * 0.5 + 0.3, 0);
    else Tt = M4.trans(0, lg + H * 0.5 + bob, 0);
    const Rr = M4.mul(Tt, M4.ident());
    // Rumpf (zwei Segmente für Form), Bauch, Brust
    part(M4.mul(Rr, M4.trans(-L * 0.12, 0, 0)), L * 0.78, H, W, m);
    part(M4.mul(Rr, M4.trans(L * 0.30, H * 0.06, 0)), L * 0.42, H * 1.06, W * 0.96, m);
    part(M4.mul(Rr, M4.trans(0, -H * 0.36, 0)), L * 0.74, H * 0.3, W * 0.9, a, 1);
    part(M4.mul(Rr, M4.trans(L * 0.44, -H * 0.1, 0)), L * 0.12, H * 0.7, W * 0.62, a, 1);
    if (c.saddle) part(M4.mul(Rr, M4.trans(-L * 0.1, H * 0.34, 0)), L * 0.62, H * 0.36, W * 0.94, col(c.saddle), 1);
    if (c.stripe) for (let i = -1; i <= 1; i++) part(M4.mul(Rr, M4.trans(i * L * 0.2, H * 0.5, 0)), L * 0.07, 0.4 * K + 0.3, W * 0.8, col(c.stripe), 0.2);
    if (c.patch) { part(M4.mul(Rr, M4.trans(-L * 0.15, H * 0.5, W * 0.12)), L * 0.3, 0.4 + 0.3 * K, W * 0.5, col(c.patch), 0.2); part(M4.mul(Rr, M4.trans(L * 0.25, H * 0.5, -W * 0.15)), L * 0.2, 0.4 + 0.3 * K, W * 0.4, col(c.a), 0.2); }
    // Hals + Kopf
    const nl = dog ? H * 0.62 : H * 0.42, hl = dog ? H * 0.82 : H * 0.95, hh = dog ? H * 0.62 : H * 0.92, hw = dog ? W * 0.62 : W * 1.0;
    const na = sit ? 0.55 : lie ? 0.25 : pose === 'eat' ? -0.15 : 0.85, hp = pose === 'eat' ? -1.05 : pose === 'sleep' ? -0.5 : sit ? -0.62 : lie ? 0.1 : -0.55;
    const N = M4.mul(Rr, M4.mul(M4.trans(L * 0.42, H * 0.22, 0), M4.rotZ(na)));
    part(M4.mul(N, M4.trans(nl * 0.5, 0, 0)), nl, H * 0.58, W * 0.6, m);
    const Hd = M4.mul(N, M4.mul(M4.trans(nl, 0, 0), M4.rotZ(hp - na)));
    part(M4.mul(Hd, M4.trans(hl * 0.3, 0, 0)), hl, hh, hw, c.mask && dog ? col(c.mask) : m);
    const sn = dog ? hl * 0.62 : hl * 0.28;
    part(M4.mul(Hd, M4.trans(hl * 0.55 + sn * 0.4, -hh * 0.16, 0)), sn, hh * (dog ? 0.52 : 0.46), hw * (dog ? 0.55 : 0.55), pts || (c.mask ? a : a), 1);
    part(M4.mul(Hd, M4.trans(hl * 0.55 + sn * 0.9, -hh * 0.04, 0)), 1.1 * K, 1.2 * K, hw * 0.36, [0.06, 0.05, 0.05], 0.3);
    if (pose !== 'sleep') for (const sd of [-1, 1]) part(M4.mul(Hd, M4.trans(hl * 0.42, hh * 0.14, sd * hw * 0.3)), 0.7 * K + 0.2, 1.0 * K + 0.3, 1.0 * K + 0.3, dog ? [0.08, 0.05, 0.04] : [0.55, 0.75, 0.3], 0.3);
    else for (const sd of [-1, 1]) part(M4.mul(Hd, M4.trans(hl * 0.42, hh * 0.14, sd * hw * 0.3)), 0.4, 0.3, 1.0 * K + 0.3, dark, 0.2);
    for (const sd of [-1, 1]) {
      if (d.ear === 'floppy') part(M4.mul(Hd, M4.mul(M4.trans(-hl * 0.04, -hh * 0.18, sd * (hw * 0.5 + 0.4)), M4.rotZ(0.1))), 1.1 * K, hh * (dog ? 1.0 : 0.8), 2.2 * K, earC, 0.8);
      else if (d.ear === 'half') part(M4.mul(Hd, M4.mul(M4.trans(hl * 0.02, hh * 0.62, sd * hw * 0.32), M4.rotZ(-0.5))), 1.1 * K, 3.0 * K, 2.4 * K, earC, 0.8);
      else if (d.ear === 'round') part(M4.mul(Hd, M4.trans(-hl * 0.1, hh * 0.52, sd * hw * 0.36)), 1.2 * K, 1.8 * K, 1.8 * K, earC, 0.8);
      else part(M4.mul(Hd, M4.mul(M4.trans(-hl * 0.08, hh * 0.58 + (dog ? 1.4 : 1.0) * K, sd * hw * 0.3), M4.rotX(sd * -0.16))), 1.0 * K, (dog ? 3.6 : 2.7) * K, 2.3 * K, earC, 0.6);
    }
    if (!dog && !lie) for (const sd of [-1, 1]) { part(M4.mul(Hd, M4.trans(hl * 0.62, -hh * 0.08, sd * hw * 0.5)), 0.3, 0.3, 2.4 * K, [0.95, 0.95, 0.95], 0.1); }
    // Schwanz
    const happy = (p.wag || 0.5), wag = pose === 'sleep' ? 0 : Math.sin((p.t || 0) * (dog ? 11 : 4)) * (dog ? 0.55 * happy : 0.25) * (pose === 'lie' && !dog ? 0.3 : 1);
    const tl = dog ? (d.tail === 'thin' ? L * 0.5 : d.tail === 'bush' || d.tail === 'curl' ? L * 0.55 : L * 0.45) : (d.tail === 'fluffy' ? L * 0.8 : L * 0.85), tw = dog ? (d.tail === 'otter' ? 2.8 : d.tail === 'bush' ? 3.1 : d.tail === 'thin' ? 1.2 : 2.0) * K : (d.tail === 'fluffy' ? 3.4 : 1.7) * K;
    const tBase = sit || lie ? M4.mul(Rr, M4.trans(-L * 0.42, -H * 0.1, 0)) : M4.mul(Rr, M4.trans(-L * 0.46, H * 0.25, 0));
    const ang0 = lie ? 0.05 : sit ? 0.05 : dog ? (d.tail === 'curl' ? 1.3 : 0.55) : 1.15;
    let T0 = M4.mul(tBase, M4.mul(M4.rotY(wag), M4.rotZ(Math.PI - ang0)));
    for (let i = 0; i < 3; i++) { const sl = tl / 3; part(M4.mul(T0, M4.trans(sl * 0.5, 0, 0)), sl + 0.3, tw * (1 - i * 0.12), tw * (1 - i * 0.12), pts && !dog ? pts : (i === 2 && !dog && c.stripe ? col(c.stripe) : (i === 2 && dog && d.tail === 'bush' ? a : m)), 0.8); T0 = M4.mul(T0, M4.mul(M4.trans(sl, 0, 0), M4.rotZ(dog ? (d.tail === 'curl' ? -0.7 : -0.25) : (i === 0 ? -0.35 : -0.65)))); }
    // Beine
    const legs = [[0.34, 1, sw], [0.34, -1, -sw], [-0.34, 1, -sw], [-0.34, -1, sw]], lw = 2.5 * K + (dog ? 0.2 : 0), pawC = pts || (c.a !== c.m ? a : m);
    legs.forEach(([fx, sd, ang], i) => {
      const front = fx > 0; let hip, len = lg, rot = ang;
      if (sit) {
        if (front) { hip = M4.trans(L * 0.20, lg + H * 0.74, sd * (W * 0.5 - lw * 0.5)); len = lg + H * 0.74; rot = (pose === 'paw' && sd > 0) ? -1.25 : 0; }
        else { part(M4.trans(-L * 0.40, H * 0.30, sd * (W * 0.5 - 0.2)), L * 0.34, H * 0.62, lw * 1.4, m); part(M4.trans(-L * 0.28, 0.9, sd * (W * 0.5 - 0.2)), L * 0.36, 1.7 * K, lw * 1.3, pawC, 0.6); return; }
      } else if (lie) {
        if (front) { part(M4.trans(L * 0.42 + lg * 0.2, 1.3, sd * (W * 0.34)), lg * 0.75 + 1, 2.2 * K, lw, m); part(M4.trans(L * 0.42 + lg * 0.58, 1.1, sd * (W * 0.34)), 2.2 * K, 2 * K, lw * 1.05, pawC, 0.6); }
        else part(M4.trans(-L * 0.30, 1.6, sd * (W * 0.5)), L * 0.3, 2.8 * K, lw * 1.5, m);
        return;
      } else hip = M4.trans(fx * L, lg + bob * 0.4, sd * (W * 0.5 - lw * 0.5));
      const Mh = M4.mul(hip, M4.rotZ(rot));
      part(M4.mul(Mh, M4.trans(0, -len * 0.5, 0)), lw, len, lw, m, 0.8); part(M4.mul(Mh, M4.trans(0.5 * K, -len + 0.7 * K, 0)), lw * 1.25 + 0.5, 1.5 * K + 0.3, lw * 1.2, pawC, 0.6);
    });
    // Ball
    if (p.ball) { const b = p.ball; if (b.carried) bx(B, M4.mul(Mb, M4.mul(Hd, M4.trans(hl * 0.55 + sn * 0.9, -hh * 0.3, 0))), 3, 3, 3, [0.85, 0.93, 0.2], 0.3, 1, 2.2); else bx(B, M4.trans(b.x, 2, b.y), 3.4, 3.4, 3.4, [0.85, 0.93, 0.2], 0.3, 1, 2.2); }
    if (!R.shadowOn) disc(BL, p.x, 0.4, p.y, L * (lie ? 0.55 : 0.6), [0, 0, 0], 0.3, 10);
    const top = lg + H + (dog ? 11 : 8) * K;
    if (p.bubble) R.bubbles.push({ x: p.x, y: top, z: p.y, t: p.bubble }); else if (pose === 'sleep') R.bubbles.push({ x: p.x, y: top - 3, z: p.y, t: 'z Z' }); else if (p.tag) R.bubbles.push({ x: p.x, y: top, z: p.y, t: p.tag, tag: true });
  }
  const VH = { sedan: [12, 25], suv: [18, 26], sport: [8, 24], hatch: [12, 24], van: [16, 36], bus: [16, 46], police: [12, 25], tractor: [14, 30], truck: [18, 42], ambulance: [16, 36], firetruck: [18, 38] };
  /* Hochwertige Karosserie (Grafikmodus „Hoch“): Fahrgestell, Greenhouse, Radkästen, Stoßfänger, Lichter, Spiegel, Tür-Animation */
  const HIGHCARS = { hatch: 1, sedan: 1, suv: 1, sport: 1, police: 1, van: 1, ambulance: 1 };
  function carFx(v, B, BL, at, Lc, Wc, night) {
    const a = v.a || 0, f = Math.floor((G.t || 0) * 5) % 2;
    if (v.hazard && Math.floor((G.t || 0) * 3) % 2) for (const z of [-1, 1]) for (const x of [-1, 1]) bx(B, at(x * Lc / 2, 13, z * Wc / 2), 3.2, 3.2, 3.2, [1, 0.7, 0.1], 1);
    if (v.siren || (v.type === 'police' && v.sirenOn)) {
      if (f) disc(BL, v.x + Math.sin(-a) * 0, 0.6, v.y, 70, [0.2, 0.35, 1], 0.28, 12); else disc(BL, v.x, 0.6, v.y, 70, [1, 0.2, 0.15], 0.28, 12);
    }
    if (!R.shadowOn) disc(BL, v.x, 0.4, v.y, Math.max(Lc, Wc) * 0.62, [0, 0, 0], 0.3, 12);
    if (night && G.env.night > 0.3) { const c = Math.cos(a), s2 = Math.sin(a); for (const k of [1, 2]) disc(BL, v.x + c * (Lc / 2 + 40 * k), 0.5, v.y + s2 * (Lc / 2 + 40 * k), 36 + k * 14, [1, 0.93, 0.7], 0.16 / k, 10); }
  }
  /* Karosserie als Profil-Loft: Abschnitte von hinten nach vorn {x (Anteil der Länge), y1 (Höhe in Gürtellinien-Anteilen), w (Breiten-Anteil)} */
  function loft(b, at, Lc, hw, y0, secs, c, em, absY) {
    const P = (x, y, z) => { const M = at(x * Lc, y, z * hw); return [M[12], M[13], M[14]]; };
    const nrm = (p0, p1, p3) => { const u = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]], w = [p3[0] - p0[0], p3[1] - p0[1], p3[2] - p0[2]]; const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(n[0], n[1], n[2]) || 1; return [n[0] / l, n[1] / l, n[2] / l]; };
    const q = (p0, p1, p2, p3, k) => b.quad(p0, p1, p2, p3, nrm(p0, p1, p3), k === 1 ? c : shade(c, k), 1, em || 0);
    const yy = s => (absY ? s.y : s.y);
    for (let i = 0; i < secs.length - 1; i++) {
      const a = secs[i], d = secs[i + 1], ya = yy(a), yd = yy(d), ya0 = a.y0 === undefined ? y0 : a.y0, yd0 = d.y0 === undefined ? y0 : d.y0;
      q(P(a.x, ya, -a.w), P(a.x, ya, a.w), P(d.x, yd, d.w), P(d.x, yd, -d.w), 1);                  // oben
      q(P(a.x, ya0, a.w), P(d.x, yd0, d.w), P(d.x, yd, d.w), P(a.x, ya, a.w), 0.86);                // Seite +z
      q(P(d.x, yd0, -d.w), P(a.x, ya0, -a.w), P(a.x, ya, -a.w), P(d.x, yd, -d.w), 0.86);            // Seite -z
    }
    const f = secs[secs.length - 1], r = secs[0], f0 = f.y0 === undefined ? y0 : f.y0, r0 = r.y0 === undefined ? y0 : r.y0;
    q(P(f.x, f0, -f.w), P(f.x, f.y, -f.w), P(f.x, f.y, f.w), P(f.x, f0, f.w), 0.9);                 // Front
    q(P(r.x, r0, r.w), P(r.x, r.y, r.w), P(r.x, r.y, -r.w), P(r.x, r0, -r.w), 0.8);                 // Heck
  }
  /* Karosserieformen: belt = Gürtellinie, cabH = Dachhöhe über Gürtellinie, body = Profil, gl = Fensterprofil (x, Höhenanteil, Breite) */
  const SHAPES = {
    sport: { belt: 11, cabH: 5.6, r0: 3, rad: 6.2, body: [[-.5, .84, .94], [-.45, .95, 1], [-.24, 1, 1], [.16, .99, 1], [.32, .86, 1], [.44, .7, .98], [.5, .62, .93]], gl: [[-.32, 0, .86], [-.13, 1, .66], [.05, 1, .66], [.2, 0, .86]] },
    hatch: { belt: 17, cabH: 11, r0: 4.5, rad: 6.2, body: [[-.5, .93, .94], [-.46, 1, 1], [.22, 1, 1], [.35, .95, 1], [.45, .85, .97], [.5, .8, .93]], gl: [[-.35, 0, .88], [-.31, 1, .78], [-.01, 1, .78], [.17, 0, .88]] },
    sedan: { belt: 17, cabH: 9.5, r0: 5, rad: 6.4, body: [[-.5, .9, .93], [-.46, .97, 1], [-.36, 1, 1], [.2, 1, 1], [.33, .95, 1], [.44, .86, .97], [.5, .8, .93]], gl: [[-.3, 0, .86], [-.19, 1, .72], [.0, 1, .72], [.19, 0, .86]] },
    suv: { belt: 27, cabH: 12, r0: 8, rad: 8.4, body: [[-.5, .95, .96], [-.46, 1, 1], [.28, 1, 1], [.4, .94, 1], [.5, .84, .96]], gl: [[-.4, 0, .92], [-.38, 1, .88], [.1, 1, .88], [.22, 0, .93]] },
    van: { belt: 22, cabH: 14, r0: 5, rad: 7.2, body: [[-.5, .98, .98], [-.47, 1, 1], [.3, 1, 1], [.42, .9, 1], [.5, .72, .95]], gl: [[.1, 0, .96], [.12, 1, .94], [.2, 1, .94], [.34, 0, .96]], box: [-.5, .1] }
  };
  SHAPES.police = SHAPES.sedan; SHAPES.ambulance = SHAPES.van;
  function vehicleHigh(v, B, BL) {
    const T = SIL.draw.carTypes[v.type] || SIL.draw.carTypes.hatch, Lc = T.L, Wc = T.W, a = v.a || 0, type = v.type, lo = !R.high;
    const body = col(v.color, [0.7, 0.7, 0.7]), base = M4.mul(M4.trans(v.x, 0, v.y), M4.rotY(-a)), at = (x, y, z) => M4.mul(base, M4.trans(x, y, z));
    const glass = [0.12, 0.17, 0.23], dark = [0.06, 0.06, 0.07], chrome = [0.72, 0.74, 0.78];
    const sport = type === 'sport', police = type === 'police', suv = type === 'suv', sedan = type === 'sedan';
    const SH = SHAPES[type] || SHAPES.hatch, r0 = SH.r0, belt = SH.belt, hB = belt - r0, cabH = SH.cabH, ys = belt / 18.5;
    const bodyCol = police ? [0.93, 0.94, 0.95] : type === 'ambulance' ? [0.96, 0.96, 0.93] : body, hw = Wc / 2;
    const gl = SH.gl, cx = (gl[1][0] + gl[2][0]) / 2 * Lc, cl = (gl[2][0] - gl[1][0]) * Lc, roofY = belt + cabH, cabX = cx / Lc, cabL = cl / Lc, PP = { rad: SH.rad };
    // Karosserie (Profil mit Motorhaube, Heck) und Fensterband
    loft(B, at, Lc, hw, r0, SH.body.map(s => ({ x: s[0], y: belt * s[1], w: s[2] })), bodyCol, 0);
    loft(B, at, Lc, hw, belt - 0.4, gl.map(s => ({ x: s[0], y: belt + cabH * s[1] + (s[1] ? 0 : 0.2), w: s[2] })), glass, 0);
    bx(B, at(cx, roofY + 0.5, 0), cl + 0.8, 1.2, gl[1][2] * Wc * 0.99, shade(bodyCol, 1.04), 0, 1, 3);        // Dach
    for (const z of [-1, 1]) {                                                                                 // Dach-Holme: A-/C-Säule entlang der Scheibenkante, B-Säule
      const pil = (a0, a1, up) => { const dx = (a1[0] - a0[0]) * Lc, ang = Math.atan2(cabH, dx) * (up ? 1 : -1), mx = (a0[0] + a1[0]) / 2 * Lc, wz = z * hw * (a0[2] + a1[2]) / 2;
        box(B, M4.mul(at(mx, belt + cabH / 2 + 0.2, wz), M4.rotZ(ang)), Math.hypot(cabH, dx), 1.1, 1.1, shade(bodyCol, 0.9), 0); };
      pil(gl[0], gl[1], true); pil(gl[2], gl[3], false);
      box(B, at(gl[1][0] * Lc * 0.5 + gl[2][0] * Lc * 0.5, belt + cabH / 2 + 0.2, z * hw * gl[1][2] * 0.99), 1.4, cabH, 1.1, shade(bodyCol, 0.9), 0);   // B-Säule
    }
    if (SH.box) { const bl = (SH.box[1] - SH.box[0]) * Lc, by0 = r0 + 1, bh = belt + cabH * 1.05 - by0, bcx = SH.box[0] * Lc + bl / 2;       // Laderaum (Van/Rettung): scharfkantiger Kasten
      box(B, at(bcx, by0 + bh / 2, 0), bl, bh, Wc * 0.99, bodyCol, 0);
      box(B, at(bcx, by0 + bh + 0.5, 0), bl + 0.6, 1.2, Wc * 0.99 + 0.6, shade(bodyCol, 1.06), 0);                                         // Dachkante
      box(B, at(-Lc / 2 + 0.2, by0 + bh * 0.55, 0), 0.6, bh * 0.8, 0.8, shade(bodyCol, 0.55), 0);                                          // Hecktür-Fuge
      for (const z of [-1, 1]) box(B, at(bcx + bl * 0.1, by0 + bh * 0.5, z * (Wc / 2 + 0.1)), 0.6, bh * 0.8, 0.5, shade(bodyCol, 0.55), 0); }   // Laderaum (Van/Rettung)
    // Stoßfänger, Kühlergrill, Kennzeichen
    for (const e of [1, -1]) bx(B, at(e * (Lc / 2 - 0.5), 8.3 * ys, 0), 3.6, 4.6 * ys, Wc * 0.96, dark, 0, 1, 6);
    bx(B, at(Lc / 2 + 0.6, 12.3 * ys, 0), 1, 3.4 * ys, Wc * 0.44, dark, 0, 1, 6);
    bx(B, at(Lc / 2 + 1.1, 8.6 * ys, 0), 0.6, 2.4, 8, [0.93, 0.93, 0.9], 0.1);
    bx(B, at(-Lc / 2 - 1.1, 8.6 * ys, 0), 0.6, 2.4, 8, [0.93, 0.93, 0.9], 0.1);
    // Räder mit Radkästen und Felgen
    const wx = type === 'van' || type === 'ambulance' ? [-0.3, 0.3] : [-0.3, 0.3];
    for (const x of wx) for (const z of [-1, 1]) {
      const rad = PP.rad, wy = rad * 0.98, RX = M4.rotX(Math.PI / 2);
      cyl(B, M4.mul(at(x * Lc, wy, z * (hw + 0.1)), RX), rad + 1.5, 0.5, 16, [0.03, 0.03, 0.035]);                       // Radkasten-Schatten an der Seite
      cyl(B, M4.mul(at(x * Lc, wy, z * (hw - 2.1)), RX), rad, 4.6, 16, [0.05, 0.05, 0.06]);                              // Reifen
      cyl(B, M4.mul(at(x * Lc, wy, z * (hw + 0.28)), RX), rad * 0.6, 0.5, 12, chrome);                                    // Felge
      cyl(B, M4.mul(at(x * Lc, wy, z * (hw + 0.55)), RX), rad * 0.18, 0.4, 8, [0.3, 0.3, 0.32]);                          // Nabe
    }
    // Scheinwerfer, Rückleuchten, Spiegel, Türgriffe, Türfuge
    const night = G.env.night > 0.3 || v.lights;
    for (const z of [-1, 1]) {
      bx(B, at(Lc / 2 - 0.4, 12.8 * ys, z * (Wc / 2 - 6.2)), 2.4, (sport ? 2.2 : 3.8), 7, night ? [1, 0.97, 0.78] : [0.95, 0.95, 0.9], night ? 1 : 0.2, 1, 6);
      bx(B, at(-Lc / 2 + 0.4, 12.6 * ys, z * (Wc / 2 - 5.6)), 2.2, (sport ? 2.2 : 3.6), 7.4, v.braking ? [1, 0.1, 0.08] : [0.6, 0.06, 0.06], v.braking ? 1 : 0.3, 1, 6);
      bx(B, at(cabX * Lc + Lc * cabL * 0.5 + 2, r0 + hB + 1.2, z * (Wc / 2 + 0.8)), 2.4, 2.4, 3, shade(bodyCol, 0.85), 0, 1, 6);
      bx(B, at(Lc * 0.02, r0 + hB * 0.62, z * (Wc / 2 + 0.1)), 4, 0.8, 0.8, chrome);
      bx(B, at(Lc * 0.15, r0 + hB * 0.5, z * (Wc / 2 + 0.05)), 0.5, hB * 0.78, 0.5, shade(bodyCol, 0.55));
      bx(B, at(-Lc * 0.15, r0 + hB * 0.5, z * (Wc / 2 + 0.05)), 0.5, hB * 0.78, 0.5, shade(bodyCol, 0.55));
    }
    if (sport) { bx(B, at(-Lc / 2 + 2, r0 + hB + 2.4, 0), 3.5, 1.2, Wc * 0.8, shade(bodyCol, 0.7), 0, 1, 6); for (const z of [-1, 1]) bx(B, at(-Lc / 2 + 2, r0 + hB + 1.2, z * Wc * 0.34), 2, 2.4, 1.4, dark); bx(B, at(0, r0 + hB + 0.3, 0), Lc * 0.8, 0.7, 3.2, [0.95, 0.95, 0.95]); }
    if (suv) { for (const z of [-1, 1]) bx(B, at(cabX * Lc, r0 + hB + cabH + 0.4, z * Wc * 0.34), Lc * cabL * 0.9, 1.2, 1.2, chrome); bx(B, at(-Lc / 2 + 1, r0 + hB * 0.9, 0), 1.4, 5, 5, dark); }
    if (sedan) { bx(B, at(-Lc * 0.4, r0 + hB + 0.7, 0), Lc * 0.2, 1.6, Wc * 0.9, shade(bodyCol, 1.04), 0, 1, 8); }
    if (sport) { bx(B, at(Lc * 0.36, r0 + hB * 0.5, 0), Lc * 0.28, hB * 0.55, Wc * 0.2, shade(bodyCol, 0.75), 0, 1, 6); for (const z of [-1, 1]) bx(B, at(Lc * 0.1, r0 + hB * 0.45, z * (Wc / 2 + 0.2)), Lc * 0.2, 2, 0.8, dark); }
    if (police) {
      for (const z of [-1, 1]) bx(B, at(-Lc * 0.02, r0 + hB * 0.5, z * (Wc / 2 + 0.15)), Lc * 0.86, 3.2, 0.7, [0.1, 0.25, 0.75]);
      const f = v.siren ? Math.floor((G.t || 0) * 6) % 2 : -1, yb = r0 + hB + cabH + 0.6;
      bx(B, at(cabX * Lc, yb - 0.2, 0), 7, 1.6, Wc * 0.56, dark, 0, 1, 6);
      bx(B, at(cabX * Lc, yb + 1.2, -Wc * 0.15), 5.4, 2.4, Wc * 0.2, [0.15, 0.3, 1], f === 1 ? 1 : f === 0 ? 0.15 : 0.35, 1, 6);
      bx(B, at(cabX * Lc, yb + 1.2, Wc * 0.15), 5.4, 2.4, Wc * 0.2, [1, 0.15, 0.12], f === 0 ? 1 : f === 1 ? 0.15 : 0.35, 1, 6);
    }
    if (type === 'ambulance') { for (const z of [-1, 1]) { bx(B, at(-Lc * 0.1, r0 + hB * 0.55, z * (Wc / 2 + 0.2)), Lc * 0.5, 1.6, 0.6, [0.9, 0.15, 0.1]); bx(B, at(-Lc * 0.28, r0 + hB * 0.6, z * (Wc / 2 + 0.25)), 5, 5, 0.6, [0.9, 0.15, 0.1]); } }
    // Fahrertür-Animation (Einsteigen / Aussteigen / Aufbrechen)
    if (v.door > 0.02) {
      const sd = v.doorSide || 1, len = Lc * 0.27, hx = Lc * 0.16, hz = sd * (Wc / 2), ph = sd * v.door * 1.05;
      bx(B, at(hx - len / 2, r0 + hB * 0.5, hz), len, hB + cabH * 0.9, 0.5, [0.04, 0.04, 0.05]);
      const dm = M4.mul(M4.mul(at(hx, r0 + hB * 0.5 + cabH * 0.35, hz), M4.rotY(ph)), M4.trans(-len / 2, 0, 0));
      bx(B, dm, len, hB + cabH * 0.75, 1.6, bodyCol, 0, 1, 8); bx(B, M4.mul(dm, M4.trans(0, hB * 0.35 + 1.5, sd * 0.2)), len * 0.82, cabH * 0.55, 1.2, glass, 0, 1, 6);
    }
    carFx(v, B, BL, at, Lc, Wc, night);
  }

  /* Linienbus: kantiger Aufbau mit Fensterband, Pfeilern, Türen, Zielanzeige, Dachaufbau und Rädern */
  function vehicleBus(v, B, BL) {
    const T = SIL.draw.carTypes.bus, Lc = T.L, Wc = T.W, a = v.a || 0, body = col(v.color, [0.9, 0.72, 0.1]);
    const base = M4.mul(M4.trans(v.x, 0, v.y), M4.rotY(-a)), at = (x, y, z) => M4.mul(base, M4.trans(x, y, z));
    const glass = [0.13, 0.19, 0.26], dark = [0.06, 0.06, 0.07], stripe = shade(body, 0.42), night = G.env.night > 0.3 || v.lights;
    const y0 = 6, h1 = 12, hg = 12, hr = 3;                                                     // Unterbau, Fensterband, Dach
    box(B, at(0, y0 + h1 / 2, 0), Lc, h1, Wc, body, 0);                                          // Unterbau
    box(B, at(0, y0 + 3.2, 0), Lc + 0.6, 3, Wc + 0.6, stripe, 0);                                // dunkler Zierstreifen
    box(B, at(0, y0 + h1 + hg / 2, 0), Lc - 6, hg, Wc - 3, glass, 0);                            // Fensterband
    box(B, at(0, y0 + h1 + hg + hr / 2, 0), Lc, hr, Wc - 1, shade(body, 1.06), 0);               // Dach
    for (let i = -6; i <= 6; i++) for (const z of [-1, 1]) box(B, at(i * (Lc - 18) / 12, y0 + h1 + hg / 2, z * (Wc / 2 - 1.3)), 2.2, hg + 0.4, 1.2, body, 0);   // Fensterpfeiler
    box(B, at(Lc / 2 - 1.6, y0 + h1 + hg / 2, 0), 3.2, hg, Wc - 6, [0.2, 0.28, 0.36], 0.08);     // Frontscheibe
    box(B, at(-Lc / 2 + 1.2, y0 + h1 + hg / 2, 0), 2.4, hg - 3, Wc - 10, glass, 0);             // Heckscheibe
    for (const z of [-1, 1]) for (const dx of [0.3, 0.06]) { box(B, at(Lc * dx, y0 + (h1 + hg) / 2 - 1, z * (Wc / 2 + 0.2)), 12, h1 + hg - 2, 0.7, [0.1, 0.11, 0.13], 0); box(B, at(Lc * dx, y0 + (h1 + hg) / 2 - 1, z * (Wc / 2 + 0.55)), 0.9, h1 + hg - 3, 0.5, [0.7, 0.72, 0.76], 0); }   // Doppeltüren
    box(B, at(Lc / 2 + 0.3, y0 + h1 + hg + 0.4, 0), 0.8, 3.2, 20, [1, 0.62, 0.12], night ? 1 : 0.55);   // Zielanzeige
    box(B, at(-Lc * 0.22, y0 + h1 + hg + hr + 1.6, 0), 36, 3.2, 20, [0.72, 0.74, 0.77], 0);      // Dach-Klimaanlage
    for (const e of [1, -1]) box(B, at(e * (Lc / 2 - 0.4), y0 + 2.6, 0), 3.4, 5.2, Wc + 0.4, dark, 0);   // Stoßfänger
    for (const z of [-1, 1]) { box(B, at(Lc / 2 - 0.2, y0 + 6.4, z * (Wc / 2 - 5)), 1.8, 3.6, 7, night ? [1, 0.96, 0.78] : [0.93, 0.93, 0.88], night ? 1 : 0.15); box(B, at(-Lc / 2 + 0.2, y0 + 6.4, z * (Wc / 2 - 5)), 1.8, 3.4, 7, v.braking ? [1, 0.1, 0.08] : [0.55, 0.06, 0.06], v.braking ? 1 : 0.3); box(B, at(Lc / 2 - 8, y0 + h1 + 4, z * (Wc / 2 + 2.6)), 1.2, 6, 1.4, dark, 0); }   // Lichter, Spiegel
    for (const x of [0.32, -0.3]) for (const z of [-1, 1]) { box(B, at(x * Lc, y0 + 1.5, z * (Wc / 2 - 0.4)), 17, 8, 1.4, dark, 0); const M = M4.mul(at(x * Lc, 6.4, z * (Wc / 2 - 2.2)), M4.rotX(Math.PI / 2)); cyl(B, M, 6.4, 5, 14, [0.06, 0.06, 0.07]); cyl(B, M4.mul(at(x * Lc, 6.4, z * (Wc / 2 + 0.4)), M4.rotX(Math.PI / 2)), 3.4, 0.8, 10, [0.68, 0.7, 0.74]); }   // Räder
    carFx(v, B, BL, at, Lc, Wc, night);
  }

  /* Lkw, Feuerwehr, Traktor: eigene kantige Modelle (scharfe Kanten, Fahrerhaus, Aufbau, Räder) */
  function vehicleHeavy(v, B, BL) {
    const type = v.type, T = SIL.draw.carTypes[type], Lc = T.L, Wc = T.W, a = v.a || 0, hw = Wc / 2, body = col(v.color, [0.7, 0.7, 0.7]);
    const base = M4.mul(M4.trans(v.x, 0, v.y), M4.rotY(-a)), at = (x, y, z) => M4.mul(base, M4.trans(x, y, z));
    const glass = [0.13, 0.19, 0.26], dark = [0.07, 0.07, 0.08], grey = [0.62, 0.64, 0.68], night = G.env.night > 0.3 || v.lights, RX = M4.rotX(Math.PI / 2);
    const wheel = (x, z, rad, wd) => { const wy = rad * 0.98;
      cyl(B, M4.mul(at(x, wy, z * (hw - wd / 2 + 0.2)), RX), rad, wd, 16, [0.05, 0.05, 0.06]);
      cyl(B, M4.mul(at(x, wy, z * (hw + 0.25)), RX), rad * 0.58, 0.5, 12, grey);
      cyl(B, M4.mul(at(x, wy, z * (hw + 0.5)), RX), rad * 0.18, 0.4, 8, [0.3, 0.3, 0.32]); };
    const lamps = (x, y, zz, sz) => { for (const z of [-1, 1]) { box(B, at(x, y, z * zz), 1.6, sz, sz * 1.8, night ? [1, 0.96, 0.78] : [0.93, 0.93, 0.88], night ? 1 : 0.15); box(B, at(-x, y, z * zz), 1.6, sz, sz * 1.6, v.braking ? [1, 0.1, 0.08] : [0.55, 0.06, 0.06], v.braking ? 1 : 0.3); } };
    if (type === 'tractor') {
      for (const z of [-1, 1]) { wheel(-Lc * 0.22, z, 10, 8); wheel(Lc * 0.32, z, 6, 5); box(B, at(-Lc * 0.22, 21, z * (hw - 3)), 22, 1.6, 8, shade(body, 0.9), 0); }
      box(B, at(0, 10, 0), Lc * 0.8, 5, Wc * 0.5, dark, 0);                                                    // Rahmen
      box(B, at(Lc * 0.2, 16, 0), Lc * 0.38, 11, Wc * 0.55, body, 0);                                          // Motorhaube
      box(B, at(Lc * 0.4, 16, 0), 1.2, 8, Wc * 0.45, dark, 0);                                                 // Kühlergrill
      box(B, at(-Lc * 0.12, 27, 0), Lc * 0.3, 20, Wc * 0.66, glass, 0);                                        // Kabine (Glas)
      for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(B, at(-Lc * 0.12 + x * Lc * 0.14, 27, z * Wc * 0.31), 1.4, 20, 1.4, body, 0);   // Kabinenpfosten
      box(B, at(-Lc * 0.12, 38.3, 0), Lc * 0.34, 2, Wc * 0.72, shade(body, 0.85), 0);                          // Dach
      cyl(B, at(Lc * 0.27, 28, Wc * 0.2), 1.1, 14, 8, dark);                                                   // Auspuff
      lamps(Lc * 0.4, 17, Wc * 0.2, 3);
    } else if (type === 'firetruck') {
      const wheelsX = [Lc * 0.33, -Lc * 0.22, -Lc * 0.34];
      for (const x of wheelsX) for (const z of [-1, 1]) wheel(x, z, 8.6, 6);
      box(B, at(0, 10, 0), Lc * 0.96, 5, Wc * 0.8, dark, 0);                                                    // Fahrgestell
      box(B, at(Lc * 0.3, 27, 0), Lc * 0.26, 28, Wc * 0.98, body, 0);                                           // Fahrerhaus
      box(B, at(Lc * 0.3 + Lc * 0.13, 31, 0), 0.8, 11, Wc * 0.82, glass, 0);                                    // Frontscheibe
      for (const z of [-1, 1]) box(B, at(Lc * 0.3 + 2, 31, z * (hw * 0.98 + 0.2)), Lc * 0.14, 10, 0.6, glass, 0);   // Seitenfenster
      box(B, at(-Lc * 0.12, 25, 0), Lc * 0.56, 24, Wc * 0.98, body, 0);                                         // Aufbau
      for (const z of [-1, 1]) { for (let i = -2; i <= 2; i++) box(B, at(-Lc * 0.12 + i * Lc * 0.1, 24, z * (hw * 0.98 + 0.25)), Lc * 0.085, 15, 0.6, [0.36, 0.38, 0.42], 0); box(B, at(0, 18, z * (hw + 0.3)), Lc * 0.96, 2, 0.5, [0.96, 0.96, 0.94], 0); }   // Geräteklappen, Streifen
      box(B, at(-Lc * 0.12, 39, 0), Lc * 0.52, 2.4, 11, grey, 0); for (const z of [-1, 1]) box(B, at(-Lc * 0.12, 41, z * 5), Lc * 0.52, 1.2, 1.2, grey, 0);   // Leiter
      for (let i = -5; i <= 5; i++) box(B, at(-Lc * 0.12 + i * Lc * 0.045, 40.6, 0), 0.8, 1, 10, grey, 0);
      const f = v.siren ? Math.floor((G.t || 0) * 6) % 2 : -1;
      box(B, at(Lc * 0.3, 42, -Wc * 0.18), 4, 2.4, Wc * 0.2, [0.15, 0.3, 1], f === 1 ? 1 : f === 0 ? 0.15 : 0.35); box(B, at(Lc * 0.3, 42, Wc * 0.18), 4, 2.4, Wc * 0.2, [1, 0.15, 0.12], f === 0 ? 1 : f === 1 ? 0.15 : 0.35);
      box(B, at(Lc * 0.43, 12, 0), 3, 4, Wc, dark, 0); lamps(Lc * 0.43, 17, Wc * 0.32, 3.6);
    } else {                                                                                                    // truck
      for (const x of [Lc * 0.34, -Lc * 0.2, -Lc * 0.32]) for (const z of [-1, 1]) wheel(x, z, 8, 6);
      box(B, at(0, 9.5, 0), Lc * 0.96, 5, Wc * 0.8, dark, 0);                                                   // Fahrgestell
      box(B, at(Lc * 0.33, 25, 0), Lc * 0.22, 26, Wc * 0.98, body, 0);                                          // Fahrerhaus
      box(B, at(Lc * 0.33 + Lc * 0.11, 29, 0), 0.8, 11, Wc * 0.82, glass, 0);                                   // Frontscheibe
      for (const z of [-1, 1]) box(B, at(Lc * 0.33 + 2, 29, z * (hw * 0.98 + 0.2)), Lc * 0.11, 10, 0.6, glass, 0);
      box(B, at(Lc * 0.33, 39, 0), Lc * 0.2, 2, Wc * 0.9, shade(body, 1.1), 0);                                 // Spoiler
      box(B, at(-Lc * 0.14, 25, 0), Lc * 0.58, 32, Wc, [0.88, 0.88, 0.85], 0);                                  // Koffer
      for (const z of [-1, 1]) box(B, at(-Lc * 0.14, 25, z * (hw + 0.1)), Lc * 0.58, 4, 0.5, body, 0);           // Farbstreifen
      box(B, at(-Lc * 0.43, 25, 0), 0.8, 26, 1, dark, 0);                                                       // Hecktür-Fuge
      box(B, at(Lc * 0.45, 12, 0), 3, 4, Wc, dark, 0); lamps(Lc * 0.45, 17, Wc * 0.32, 3.6);
    }
    box(B, at(-Lc / 2 + 0.3, 10, 0), 2.6, 4, Wc * 0.96, dark, 0);                                               // Heckstoßstange
    carFx(v, B, BL, at, Lc, Wc, night);
  }

  function vehicle(v, B, BL) {
    if (v.type === 'bus') return vehicleBus(v, B, BL);
    if (v.type === 'truck' || v.type === 'firetruck' || v.type === 'tractor') return vehicleHeavy(v, B, BL);
    if (HIGHCARS[v.type]) return vehicleHigh(v, B, BL);
    const T = SIL.draw.carTypes[v.type] || SIL.draw.carTypes.hatch, Lc = T.L, Wc = T.W, vh = VH[v.type] || VH.hatch, body = col(v.color, [0.7, 0.7, 0.7]), a = v.a || 0, roll = (v.dmg || 0) > 60 ? 0.02 : 0;
    const base = M4.mul(M4.trans(v.x, 0, v.y), M4.rotY(-a)), glass = [0.2, 0.28, 0.36];
    const at = (x, y, z) => M4.mul(base, M4.trans(x, y, z));
    bx(B, at(0, 6 + vh[0] / 2 - 2, 0), Lc, vh[0] - 4, Wc, body, 0);
    const bus = v.type === 'bus' || v.type === 'truck' || v.type === 'firetruck' || v.type === 'ambulance' || v.type === 'van';
    if (v.type === 'bus') { bx(B, at(0, 6 + vh[0], 0), Lc - 4, vh[1] - vh[0] - 2, Wc - 2, shade(body, 0.95), 0); bx(B, at(0, 6 + vh[0] + 8, 0), Lc - 8, 11, Wc, glass, 0); }
    else if (v.type === 'truck' || v.type === 'firetruck') { bx(B, at(Lc * 0.3, 6 + vh[0] + 12, 0), Lc * 0.3, 24, Wc - 2, body, 0); bx(B, at(Lc * 0.3 + 4, 6 + vh[0] + 14, 0), Lc * 0.2, 11, Wc, glass, 0); if (v.type === 'truck') bx(B, at(-Lc * 0.18, 6 + vh[0] + 14, 0), Lc * 0.6, 28, Wc, shade(body, 0.78), 0); }
    else if (bus) { bx(B, at(-Lc * 0.04, 6 + vh[0] + 9, 0), Lc * 0.9, vh[1] - vh[0] - 2, Wc - 2, shade(body, 0.97), 0); bx(B, at(Lc * 0.22, 6 + vh[0] + 9, 0), Lc * 0.2, 11, Wc - 1, glass, 0); }
    else { bx(B, at(-Lc * 0.04, 6 + vh[0] + 5, 0), Lc * 0.52, 12, Wc * 0.86, glass, 0); bx(B, at(-Lc * 0.04, 6 + vh[0] + 11.2, 0), Lc * 0.5, 2.4, Wc * 0.84, shade(body, 0.95), 0); }
    const wx = v.type === 'bus' ? [-0.32, 0.3] : v.type === 'truck' || v.type === 'firetruck' ? [-0.34, -0.2, 0.3] : [-0.3, 0.3];
    for (const x of wx) for (const z of [-1, 1]) { if (R.high) { const M = M4.mul(at(x * Lc, 6, z * (Wc / 2 - 1.5)), M4.rotX(Math.PI / 2)); cyl(B, M, 6.2, 5, 12, [0.07, 0.07, 0.08]); cyl(B, M4.mul(at(x * Lc, 6, z * (Wc / 2 + 0.9)), M4.rotX(Math.PI / 2)), 3, 1.2, 8, [0.62, 0.64, 0.68]); } else box(B, at(x * Lc, 6, z * (Wc / 2 - 1)), 12, 12, 5, [0.07, 0.07, 0.08], 0); }
    const night = G.env.night > 0.3 || v.lights;
    for (const z of [-1, 1]) { bx(B, at(Lc / 2, 12 + 4, z * (Wc / 2 - 6)), 2.2, 4.4, 6.4, night ? [1, 0.96, 0.75] : [0.9, 0.9, 0.85], night ? 1 : 0.15); bx(B, at(-Lc / 2, 12 + 4, z * (Wc / 2 - 6)), 2.2, 4.2, 6.2, v.braking ? [1, 0.1, 0.08] : [0.55, 0.06, 0.06], v.braking ? 1 : 0.25); }
    if (v.type === 'police') { const f = v.siren || v.type === 'police' ? Math.floor((G.t || 0) * 6) % 2 : 0; bx(B, at(-4, 6 + vh[0] + 14, -7), 6, 3, 10, [0.2, 0.3, 1], f ? 1 : 0.3); bx(B, at(-4, 6 + vh[0] + 14, 7), 6, 3, 10, [1, 0.2, 0.2], f ? 0.3 : 1); }
    if (v.hazard && Math.floor((G.t || 0) * 3) % 2) for (const z of [-1, 1]) for (const x of [-1, 1]) bx(B, at(x * Lc / 2, 20, z * Wc / 2), 3, 3, 3, [1, 0.7, 0.1], 1);
    if (!R.shadowOn) disc(BL, v.x, 0.4, v.y, Math.max(Lc, Wc) * 0.62, [0, 0, 0], 0.3, 12);
    if (night && G.env.night > 0.3) { const c = Math.cos(a), s = Math.sin(a); for (const k of [1, 2]) disc(BL, v.x + c * (Lc / 2 + 40 * k), 0.5, v.y + s * (Lc / 2 + 40 * k), 36 + k * 14, [1, 0.93, 0.7], 0.16 / k, 10); }
  }

  R.bubbles = [];
  function collect(sc, out) {
    const cp = G.cur ? G.curP() : null, camx = R.cx, camz = R.cz, near = (x, y, r) => Math.abs(x - camx) < r && Math.abs(y - camz) < r;
    const list = [], veh = [];
    if (sc.kind === 'in') {
      for (const p of sc.npcs || []) list.push(p);
      if (SIL.net) for (const q of SIL.net.entities(G)) list.push(q);
      if (cp && !cp.hidden && G.mode === 'play') { cp.isPlayer = true; list.push(cp); }
      const tmp2 = []; if (SIL.stage) SIL.stage.prepare(tmp2, 0.016); for (const o of tmp2) if (o.look) list.push(o);
      out.pets = SIL.pets ? SIL.pets.entities(G) : []; out.people = list.filter(p => !p.hidden && !p.swim); out.veh = veh; return;
    }
    for (const c of sc.cars) if (near(c.x, c.y, DRAW_R)) veh.push(c);
    for (const v of Object.values(G.vehicles)) if (v.map === G.outMap && near(v.x, v.y, DRAW_R)) veh.push(v);
    const tr = G.traffic[G.outMap]; if (tr) for (const c of tr.cars) if (near(c.x, c.y, DRAW_R)) veh.push(c);
    for (const u of SIL.police.units) if (near(u.veh.x, u.veh.y, DRAW_R)) veh.push(u.veh);
    for (const w of SIL.gang.vehicles()) if (near(w.x, w.y, DRAW_R)) veh.push(w);
    if (SIL.jobs) for (const w of SIL.jobs.entities(G)) if (near(w.x, w.y, 1100)) list.push(w);
    if (SIL.net) { for (const w of SIL.net.vehicles(G)) if (near(w.x, w.y, DRAW_R)) veh.push(w); for (const w of SIL.net.entities(G)) if (near(w.x, w.y, 1100)) list.push(w); }
    for (const o of SIL.police.people) if (near(o.x, o.y, 1100)) list.push(o);
    for (const p of SIL.NPCs.outdoor(G)) if (near(p.x, p.y, 1100)) list.push(p);
    for (const o of G.extra) if (o.look) list.push(o);
    if (SIL.events) for (const o of SIL.events.entities(G)) { if (o.look) list.push(o); else if (o.type) veh.push(o); }
    if (SIL.encounters) for (const o of SIL.encounters.list) if (o.look) list.push(o);
    for (const id in G.chars) { const c = G.chars[id]; if (id !== G.cur.id && c.unlocked && c.loc && c.loc.s === 'out' && c.loc.map === G.outMap) list.push(G.people[id]); }
    if (cp && !cp.hidden && G.mode === 'play') { cp.isPlayer = true; list.push(cp); }
    const tmp = []; if (SIL.stage) SIL.stage.prepare(tmp, 0.016);
    for (const o of tmp) { if (o.type && o.L !== undefined || o.cine) veh.push(o); else if (o.look) list.push(o); }
    out.pets = SIL.pets ? SIL.pets.entities(G).filter(q => near(q.x, q.y, 1100)) : []; out.people = list.filter(p => !p.hidden && !p.swim); out.veh = veh;
  }

  /* ---------------- Kamera ---------------- */
  function camera(dt, sc) {
    let tx, tz, ty = 30, dist = R.dist, pitch = R.pitch, yaw = R.yaw;
    const dv = sc.kind === 'in' ? null : G.drivingVeh, inside = sc.kind === 'in';
    if (G.cine && G.cam) {
      const c = G.cam; tx = (c.rx !== undefined ? c.rx : c.x) + (c.sx || 0); tz = (c.ry !== undefined ? c.ry : c.y) + (c.sy || 0); const zr = Math.max(0.3, (c.zoom || 1) / (c.baseZoom || 1)); dist = inside ? Math.min(190, 230 / zr) : 330 / zr; pitch = inside ? 0.4 : 0.46; ty = inside ? 32 : 14;
      const idx = G.cine.i || 0; yaw = -Math.PI / 2 + ((idx * 0.37) % 1 - 0.5) * 1.1 + Math.sin((G.t || 0) * 0.2) * 0.08; R.cineYaw = yaw;
    } else {
      const P = G.playerPos(); tx = dv ? dv.x : P.x; tz = dv ? dv.y : P.y; ty = dv ? 18 : 30;
      if (dv) { dist = R.dist * 1.15 + Math.min(70, Math.abs(dv.kmh || 0) * 0.55); if ((G.t || 0) - R.lastLook > 2.2) { let d = dv.a - R.yaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; R.yaw += d * Math.min(1, dt * 2.2); } }
      const gp = navigator.getGamepads ? [...navigator.getGamepads()].find(g => g && g.connected) : null;
      if (gp) { const rx = gp.axes[2] || 0, ry = gp.axes[3] || 0; if (Math.abs(rx) > 0.18) { R.yaw += rx * 2.7 * dt; R.lastLook = G.t; } if (Math.abs(ry) > 0.18) { R.pitch = Math.max(0.06, Math.min(1.15, R.pitch + ry * 1.5 * dt)); R.lastLook = G.t; } }
      yaw = R.yaw; pitch = R.pitch;
      if (inside) { dist = Math.min(R.dist * 0.7, 165); pitch = Math.min(0.5, Math.max(0.16, pitch * 0.55)); ty = 34; }
    }
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    let ex = tx - Math.cos(yaw) * dist * cp, ez = tz - Math.sin(yaw) * dist * cp, ey = ty + dist * sp;
    // Kamera-Kollision mit Gebäuden (grob)
    if (!G.cine && !inside) { let best = 1; for (let k = 1; k <= 10; k++) { const f = k / 10, x = tx + (ex - tx) * f, z = tz + (ez - tz) * f, y = ty + (ey - ty) * f; if (y < 125 && hitRect(sc, x, z)) { best = Math.max(0.28, (k - 1.6) / 10); break; } } ex = tx + (ex - tx) * best; ez = tz + (ez - tz) * best; ey = ty + (ey - ty) * best; }
    // Innenräume: Kamera bleibt immer im Raum (Wände begrenzen sie), Wände sind immer voll hoch – kein Ein-/Ausblenden
    if (inside) { let best = 1; const TS = 40; for (let k = 1; k <= 24; k++) { const f = k / 24, x = tx + (ex - tx) * f, z = tz + (ez - tz) * f; if (sc.tileAt(Math.floor(x / TS), Math.floor(z / TS)) === '#' || sc.tileAt(Math.floor((x + Math.sign(ex - tx) * 9) / TS), Math.floor((z + Math.sign(ez - tz) * 9) / TS)) === '#') { best = Math.max(0.12, (k - 2) / 24); break; } } ex = tx + (ex - tx) * best; ez = tz + (ez - tz) * best; ey = ty + (ey - ty) * best; ey = Math.min(ey, 88); }
    if (![tx, tz, ex, ey, ez].every(Number.isFinite)) { R.cur = null; throw new Error('Kamera NaN'); }
    ey = Math.max(ey, 9); R.cx = tx; R.cz = tz; R.ex = ex; R.ey = ey; R.ez = ez;
    R.cur = { x: R.cur ? R.cur.x + (ex - R.cur.x) * Math.min(1, dt * 14) : ex, y: R.cur ? R.cur.y + (ey - R.cur.y) * Math.min(1, dt * 14) : ey, z: R.cur ? R.cur.z + (ez - R.cur.z) * Math.min(1, dt * 14) : ez };
    if (G.cine || R.snap) { R.cur = { x: ex, y: ey, z: ez }; R.snap = false; }
    return { ex: R.cur.x, ey: R.cur.y, ez: R.cur.z, tx, ty: ty + 6, tz };
  }
  function hitRect(sc, x, z) { for (const r of sc.buildings) if (x > r.x - 2 && x < r.x + r.w + 2 && z > r.y - 2 && z < r.y + r.h + 2) return true; return false; }

  /* ---------------- Frame ---------------- */
  let lastT = 0, vpM = null;
  const project = (x, y, z) => { const m = vpM, w = m[3] * x + m[7] * y + m[11] * z + m[15]; if (w <= 0.01) return null; return { x: (m[0] * x + m[4] * y + m[8] * z + m[12]) / w, y: (m[1] * x + m[5] * y + m[9] * z + m[13]) / w, w }; };
  function setAttr(prg, bytesStride, spec) { for (const [name, size, off] of spec) { const a = gl.getAttribLocation(prg, name); if (a < 0) continue; gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, size, gl.FLOAT, false, bytesStride, off * 4); } }
  R.frame = function () {
    try { return (SIL.mini && SIL.mini.active) ? R.miniFrame() : R.frame0(); } catch (e) { R.fail = (R.fail || 0) + 1; R.error = String(e && e.stack || e); if (R.fail > 3) { R.enabled = false; if (cv) { cv.style.display = 'none'; ov.style.display = 'none'; } E.canvas.style.visibility = 'visible'; try { SIL.ui.toast('3D-Fehler – zurück zu 2D.', 'bad'); } catch (x) { /* */ } } else { R.snap = true; world = null; } return false; }
  };

  /* ---------------- Minispiele in 3D (Gefecht, Verfolgung) ---------------- */
  const flat = (b, x0, z0, x1, z1, y, c, em, a) => b.quad([x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0], [0, 1, 0], c, a === undefined ? 1 : a, em || 0);
  R.mc = { yaw: 0 };
  function miniRay(c, W, H, center) {
    if (R.px === undefined && !center) return null; const fx = c.tx - c.ex, fy = c.ty - c.ey, fz = c.tz - c.ez, fl = Math.hypot(fx, fy, fz), f = [fx / fl, fy / fl, fz / fl];
    let rx = f[1] * 0 - f[2] * 1, ry = f[2] * 0 - f[0] * 0, rz = f[0] * 1 - f[1] * 0; rx = -f[2]; ry = 0; rz = f[0]; const rl = Math.hypot(rx, rz) || 1; rx /= rl; rz /= rl;
    const ux = ry * f[2] - rz * f[1], uy = rz * f[0] - rx * f[2], uz = rx * f[1] - ry * f[0], t = Math.tan(0.5), nx = center ? 0 : R.px / window.innerWidth * 2 - 1, ny = center ? 0 : 1 - R.py / window.innerHeight * 2;
    const dx = f[0] + rx * nx * t * (W / H) + ux * ny * t, dy = f[1] + ry * nx * t * (W / H) + uy * ny * t, dz = f[2] + rz * nx * t * (W / H) + uz * ny * t; if (dy >= -0.001) return null; const k = -c.ey / dy; return { x: c.ex + dx * k, y: c.ez + dz * k };
  }
  const miniLook = (col2, top) => ({ skin: col2 || '#d6a583', hair: '#2a2018', style: 'short', top: top || '#2a2a30', pants: '#1c1c22', shoes: '#111' });

  /* Weltmodus der Minispiele: echte 3D-Welt + Spielobjekte des Minispiels */
  /* Titelbild: langsamer Kameraflug über Sillian in derselben 3D-Welt */
  function titleCam(t) {
    const tx = 4900 + Math.sin(t * 0.05) * 260, tz = 3880 + Math.cos(t * 0.04) * 140, a = t * 0.045 + 0.6, r = 520;
    const c = { ex: tx + Math.sin(a) * r, ey: 300 + Math.sin(t * 0.07) * 40, ez: tz + Math.cos(a) * r, tx, ty: 10, tz }; R.cx = tx; R.cz = tz; return c;
  }
  function wmCam(d, dt) {
    const P = d.P, ox = d.world.ox, oy = d.world.oy, tx = ox + P.x, tz = oy + P.y;
    if (R.wmx === undefined || R.snap || Math.abs(R.wmx - tx) > 900) { R.wmx = tx; R.wmz = tz; }
    const k = Math.min(1, dt * 7); R.wmx += (tx - R.wmx) * k; R.wmz += (tz - R.wmz) * k;
    const c = { ex: R.wmx, ey: 440, ez: R.wmz + 290, tx: R.wmx, ty: 0, tz: R.wmz + 10 }; R.cx = c.tx; R.cz = c.tz; return c;
  }
  function wmEnts(d, B, BL, dt) {
    const o = d.opts, ox = d.world.ox, oy = d.world.oy, t = d.t || 0, th = d.th;
    for (const v of (o.vehicles || [])) vehicle({ type: v.type || 'hatch', color: v.color, x: v.x, y: v.y, a: v.a || 0, lights: !!v.lights }, B, BL);
    for (const r of d.covers) { const cc = col(th.cov[0]); bx(B, M4.trans(ox + r[0] + r[2] / 2, 15, oy + r[1] + r[3] / 2), r[2], 30, r[3], cc, 0, 1, 5); bx(B, M4.trans(ox + r[0] + r[2] / 2, 30.5, oy + r[1] + r[3] / 2), r[2] - 6, 3, r[3] - 6, col(th.cov[1]), 0, 1, 5); }
    if (o.exit && (o.goal === 'reach' || (d.item && d.item.got))) { const pl = 0.5 + 0.5 * Math.sin(t * 5); disc(BL, ox + o.exit.x, 0.9, oy + o.exit.y, o.exit.r || 34, [1, 0.8, 0.25], 0.35 + pl * 0.2, 18); box(BL, M4.trans(ox + o.exit.x, 70, oy + o.exit.y), 10, 140, 10, [1, 0.8, 0.25], 1, 0.25); }
    if (d.item && !d.item.got) bx(B, M4.trans(ox + d.item.x, 8, oy + d.item.y), 18, 12, 14, [0.95, 0.8, 0.3], 0.8, 1, 3);
    for (const p of d.pick) bx(B, M4.trans(ox + p.x, 6, oy + p.y), 16, 10, 12, [0.9, 0.9, 0.9], 0, 1, 3);
    const lk = SIL.stage && SIL.stage.lookFor ? SIL.stage.lookFor('angreifer') : null, base = lk ? lk.look : miniLook('#d6a583', '#2a2a30');
    for (const e of d.en) {
      if (e.down > 0 || e.hp <= 0) { box(B, M4.mul(M4.trans(ox + e.x, 3, oy + e.y), M4.rotY(-(e.a || 0))), 30, 6, 12, [0.35, 0.12, 0.12], 0); continue; }
      const br = e.t === 'brute' || e.t === 'boss', L = Object.assign({}, base, e.t === 'boss' ? { top: '#6a1a1a' } : br ? { top: '#3a3a3a' } : e.t === 'guard' ? { top: '#2b4a7a' } : {});
      person({ x: ox + e.x, y: oy + e.y, scale: br ? 1.25 : 1, moving: !!(e.vx || e.vy || e.mv || (e.state && e.state !== 'idle')), anim: t * 9 + e.x * 0.01, faceA: e.a || 0, look: L, gun: d.mode !== 'melee' }, dt, B, BL);
      if (e.state === 'patrol') { const ca = e.a || 0; disc(BL, ox + e.x + Math.cos(ca) * 70, 0.7, oy + e.y + Math.sin(ca) * 70, 80, [1, 0.9, 0.4], 0.07 + e.seen * 0.12, 12); }
    }
    const P = d.P, cp = G.curP(); person({ x: ox + P.x, y: oy + P.y, scale: P.roll > 0 ? 0.8 : (cp.scale || 1), moving: !!(P.moveAn > 0 || P.moving || P.mv), anim: t * 9, faceA: P.a, look: cp.look, gun: d.mode !== 'melee' }, dt, B, BL);
    for (const bb of d.bul) box(BL, M4.trans(ox + bb.x, 18, oy + bb.y), 6, 3, 6, bb.from === 'p' ? [1, 0.93, 0.6] : [1, 0.55, 0.35], 1, 0.95);
    for (const f of d.fx) disc(BL, ox + f.x, 20, oy + f.y, f.k === 'flash' ? 10 : 6, [1, 0.9, 0.55], 0.9, 8);
  }
  R.miniFrame = function () {
    const M = SIL.mini, a = M.active, d = a && a.g.scene3d ? a.g.scene3d() : null, rt = document.getElementById('playfield');
    if (!d || !R.enabled || R.forced2d || !(R.ok === null ? R.init() : R.ok)) { M.v3d = false; document.body.classList.remove('mini3d'); if (rt) rt.classList.remove('v3d'); if (cv && cv.style.display !== 'none') { cv.style.display = 'none'; ov.style.display = 'none'; E.canvas.style.visibility = 'visible'; } return false; }
    M.v3d = true; if (rt) rt.classList.add('v3d'); document.body.classList.add('mini3d');
    if (d.world) { const pp = G.curP(); pp.x = d.world.ox + d.P.x; pp.y = d.world.oy + d.P.y; pp.hidden = false; const A0 = SIL.mini.active; if (A0 && !A0._yawSet) { A0._yawSet = true; const e0 = d.en[0]; if (e0) R.yaw = Math.atan2(e0.y - d.P.y, e0.x - d.P.x); R.snap = true; R.pitch = Math.max(R.pitch, 0.45); } R.wm = d; try { return R.frame0(); } finally { R.wm = null; } }
    if (cv.style.display === 'none') { cv.style.display = 'block'; ov.style.display = 'none'; E.canvas.style.visibility = 'hidden'; }
    const dt = 0.016, t = d.t || 0, dpr = Math.min(window.devicePixelRatio || 1, R.high ? 2 : 1.5), W = Math.floor(window.innerWidth * dpr), H = Math.floor(window.innerHeight * dpr);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; ov.width = W; ov.height = H; }
    const B = new Buf(32768), BL = new Buf(4096); let c, fogc = [0.1, 0.12, 0.15], night = 0, amb, sunc, fogD = 0.0004;
    if (d.kind === 'fight') {
      const th = d.th, o = d.opts, bg = col(th.bg), gr = col(th.grid); night = o.night ? 0.7 : 0.15; fogc = shade(bg, 0.5);
      flat(B, -400, -400, d.W + 400, d.H + 400, 0, bg); for (let x = 0; x <= d.W; x += 48) flat(B, x - 0.6, 0, x + 0.6, d.H, 0.3, gr); for (let y = 0; y <= d.H; y += 48) flat(B, 0, y - 0.6, d.W, y + 0.6, 0.3, gr);
      if (o.scene === 'platform' || o.scene === 'rail') { flat(B, 0, 410, d.W, 470, 0.5, [0.15, 0.15, 0.17]); for (const yy of [425, 455]) flat(B, 0, yy - 1.5, d.W, yy + 1.5, 0.8, [0.45, 0.45, 0.47]); }
      const wc = shade(bg, 1.5); axisBox(B, -40, 0, -40, d.W + 40, 46, 0, wc); axisBox(B, -40, 0, d.H, d.W + 40, 46, d.H + 40, wc); axisBox(B, -40, 0, 0, 0, 46, d.H, wc); axisBox(B, d.W, 0, 0, d.W + 40, 46, d.H, wc);
      for (const h of d.hides) flat(B, h[0], h[1], h[0] + h[2], h[1] + h[3], 0.6, [0.1, 0.2, 0.1]);
      for (const r of d.covers) { const cc = col(th.cov[0]); bx(B, M4.trans(r[0] + r[2] / 2, 15, r[1] + r[3] / 2), r[2], 30, r[3], cc, 0, 1, 5); bx(B, M4.trans(r[0] + r[2] / 2, 30.5, r[1] + r[3] / 2), r[2] - 6, 3, r[3] - 6, col(th.cov[1]), 0, 1, 5); }
      if (o.exit && (o.goal === 'reach' || (d.item && d.item.got))) { const pl = 0.5 + 0.5 * Math.sin(t * 5); disc(BL, o.exit.x, 0.9, o.exit.y, o.exit.r || 34, [1, 0.8, 0.25], 0.35 + pl * 0.2, 18); box(BL, M4.trans(o.exit.x, 60, o.exit.y), 10, 120, 10, [1, 0.8, 0.25], 1, 0.25); }
      if (o.guard) disc(BL, o.guard.x, 0.8, o.guard.y, o.guard.r, [0.35, 0.8, 0.45], 0.18, 24);
      if (d.item && !d.item.got) { bx(B, M4.trans(d.item.x, 8, d.item.y), 18, 12, 14, [0.95, 0.8, 0.3], 0.8, 1, 3); }
      for (const p of d.pick) bx(B, M4.trans(p.x, 6, p.y), 16, 10, 12, [0.9, 0.9, 0.9], 0, 1, 3);
      const mk = (e, top, skin) => ({ x: e.x, y: e.y, scale: 1.45, moving: !!(e.vx || e.vy || e.mv || (e.state && e.state !== 'idle')), anim: t * 9 + e.x * 0.01, faceA: e.a || 0, look: miniLook(skin, top) });
      for (const e of d.en) { if (e.down > 0 || e.hp <= 0) { box(B, M4.mul(M4.trans(e.x, 3, e.y), M4.rotY(-(e.a || 0))), 34, 6, 14, [0.35, 0.12, 0.12], 0); continue; } const pe = mk(e, e.t === 'boss' ? '#6a1a1a' : e.t === 'brute' ? '#3a3a3a' : e.t === 'guard' ? '#2b4a7a' : '#2a2a30', e.skin); if (e.t === 'brute' || e.t === 'boss') pe.scale = 1.8; if (e.state === 'patrol') { const ca = e.a || 0; disc(BL, e.x + Math.cos(ca) * 70, 0.7, e.y + Math.sin(ca) * 70, 80, [1, 0.9, 0.4], 0.07 + e.seen * 0.12, 12); } person(pe, dt, B, BL); }
      const P = d.P, hero = o.hero || {}; const pp = { x: P.x, y: P.y, scale: 1.45, moving: !!(P.moveAn > 0 || P.moving), anim: t * 9, faceA: P.a, look: miniLook(hero.skin || '#e3b090', hero.top || '#3f5f7a') }; if (P.roll > 0) pp.scale = 1.0; person(pp, dt, B, BL);
      for (const bb of d.bul) box(BL, M4.trans(bb.x, 14, bb.y), 5, 3, 5, bb.from === 'p' ? [1, 0.93, 0.6] : [1, 0.55, 0.35], 1, 0.95);
      for (const f of d.fx) disc(BL, f.x, 16, f.y, f.k === 'flash' ? 10 : 6, [1, 0.9, 0.55], 0.9, 8);
      c = { ex: d.W / 2, ey: 560, ez: d.H / 2 + 300, tx: d.W / 2, ty: 0, tz: d.H / 2 + 10 };
    } else {
      const car = d.car, cy = d.cy, RW = d.RW, sc = d.scene, bike = d.bike, hh = d.hash; night = (sc === 'night' || sc === 'rain' || sc === 'forest') ? 0.65 : 0; const gc = sc === 'day' || sc === 'city' ? [0.3, 0.48, 0.24] : sc === 'forest' ? [0.11, 0.18, 0.12] : [0.14, 0.2, 0.15];
      fogc = night ? [0.05, 0.07, 0.12] : [0.72, 0.8, 0.88]; fogD = 0.00055;
      const x0 = Math.floor((car.x - 500) / 20) * 20, x1 = car.x + 1500; flat(B, x0, -900, x1, 1500, 0, gc);
      for (let x = x0; x < x1; x += 20) { const ya = cy(x), yb = cy(x + 20); flat2(B, x, x + 20, ya - RW - 8, yb - RW - 8, ya + RW + 8, yb + RW + 8, 0.4, [0.42, 0.4, 0.36]); flat2(B, x, x + 20, ya - RW, yb - RW, ya + RW, yb + RW, 0.7, [0.2, 0.21, 0.24]); if (Math.floor(x / 20) % 3 === 0) flat2(B, x, x + 20, ya - 1.4, yb - 1.4, ya + 1.4, yb + 1.4, 0.9, [0.85, 0.82, 0.7]); for (const sd of [-1, 1]) flat2(B, x, x + 20, ya + sd * (RW - 9) - 1.2, yb + sd * (RW - 9) - 1.2, ya + sd * (RW - 9) + 1.2, yb + sd * (RW - 9) + 1.2, 0.9, [0.9, 0.88, 0.8]); }
      for (let x = Math.floor((car.x - 300) / 60) * 60; x < car.x + 1300; x += 60) for (let k = 0; k < 4; k++) { const r = hh(x * 0.17 + k * 5.3), side = k % 2 ? 1 : -1, y = cy(x) + side * (RW + 90 + r * 130), sz = 0.8 + r * 0.9; cyl(B, M4.trans(x, 8 * sz, y), 2.6 * sz, 16 * sz, 7, [0.35, 0.24, 0.15]); if (r < 0.55) { scone(B, x, 10 * sz, y, 18 * sz, 46 * sz, 8, [0.12 + r * 0.05, 0.3, 0.2]); } else sbox(B, M4.trans(x, 34 * sz, y), 40 * sz, 34 * sz, 40 * sz, [0.25 + r * 0.1, 0.45, 0.2], 2, 0, 1, 4, 8); }
      for (const cp of d.cps) if (!cp.got && cp.x > car.x - 100 && cp.x < car.x + 1400) { box(BL, M4.trans(cp.x, 40, cy(cp.x)), 8, 80, RW * 2, [0.3, 0.9, 0.5], 1, 0.4); }
      if (d.dist - car.x < 1400) box(BL, M4.trans(d.dist, 40, cy(d.dist)), 8, 80, RW * 2, [1, 0.8, 0.3], 1, 0.45);
      for (const ob of d.obs) { if (ob.x < car.x - 300 || ob.x > car.x + 1500) continue; if (ob.k === 'crate') { if (ob.hp) bx(B, M4.trans(ob.x, 14, ob.y), ob.w, 28, ob.h, [0.63, 0.45, 0.24], 0, 1, 5); } else vehicle({ type: ob.type || 'hatch', color: ob.color, x: ob.x, y: ob.y, a: ob.a || 0 }, B, BL); }
      for (const p of d.ps) { if (p.x < car.x - 500 || p.x > car.x + 1500) continue; vehicle({ type: p.type, color: p.color, x: p.x, y: p.y, a: p.a || 0, lights: true }, B, BL); }
      if (bike) { const M0 = M4.mul(M4.trans(car.x, 0, car.y), M4.rotY(-car.a)); for (const wx of [-14, 14]) cyl(B, M4.mul(M0, M4.mul(M4.trans(wx, 8, 0), M4.rotX(Math.PI / 2))), 8, 4, 12, [0.08, 0.08, 0.09]); bx(B, M4.mul(M0, M4.trans(0, 14, 0)), 36, 8, 7, col(car.color), 0, 1, 3); const pr = { x: car.x, y: car.y, scale: 1, moving: false, anim: 0, faceA: car.a, look: miniLook('#e3b090', '#c9372c') }; person(pr, dt, B, BL); }
      else vehicle({ type: car.type, color: car.color, x: car.x, y: car.y, a: car.a, braking: car.v < 20, dmg: car.dmg, lights: night > 0.3 }, B, BL);
      for (const bb of d.bul) box(BL, M4.trans(bb.x, 14, bb.y), 6, 3, 6, [1, 0.55, 0.35], 1, 0.95);
      let dy = car.a - R.mc.yaw; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI; R.mc.yaw += dy * 0.12; const yw = R.mc.yaw, dd = bike ? 170 : 215, fx2 = Math.cos(yw), fz2 = Math.sin(yw);
      c = { ex: car.x - fx2 * dd, ey: bike ? 78 : 96, ez: car.y - fz2 * dd, tx: car.x + fx2 * 70, ty: 14, tz: car.y + fz2 * 70 };
    }
    R.cx = c.tx; R.cz = c.tz; const inside = true;
    amb = [0.52 * (1 - night) + 0.22 * night, 0.55 * (1 - night) + 0.25 * night, 0.62 * (1 - night) + 0.4 * night]; sunc = [0.78 * (1 - night) + 0.12 * night, 0.72 * (1 - night) + 0.14 * night, 0.62 * (1 - night) + 0.26 * night];
    const sd = [0.45, 0.8, 0.38], sl = Math.hypot(sd[0], sd[1], sd[2]);
    R.shadowOn = !!(R.high && R.shadowOK && SIL.save.getOpt('shadow', true)); let lvp = M4.ident();
    if (R.shadowOn) { const fake = { w: 960, h: 540 }; lvp = shadowPassMini(B, c, sd, sl); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.clearColor(fogc[0], fogc[1], fogc[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND);
    const proj = M4.persp(1.0, W / H, 6, 5200), view = M4.look(c.ex, c.ey, c.ez, c.tx, c.ty, c.tz); vpM = M4.mul(proj, view);
    gl.useProgram(prog); gl.uniformMatrix4fv(loc.uVP, false, vpM); gl.uniformMatrix4fv(loc.uLVP, false, lvp); gl.uniform3f(loc.uAmb, amb[0], amb[1], amb[2]); gl.uniform3f(loc.uSun, sunc[0], sunc[1], sunc[2]); gl.uniform3f(loc.uFog, fogc[0], fogc[1], fogc[2]); gl.uniform1f(loc.uFogD, fogD); gl.uniform3f(loc.uCam, c.ex, c.ey, c.ez); gl.uniform3f(loc.uSunDir, sd[0] / sl, sd[1] / sl, sd[2] / sl); gl.uniform1f(loc.uGlow, Math.min(1, night * 1.6)); gl.uniform1f(loc.uHemi, R.high ? 1 : 0); gl.uniform1f(loc.uShOn, R.shadowOn ? 1 : 0); gl.uniform1f(loc.uTexel, 1 / (shSize || 1024));
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, R.shadowOn ? shTex : dummyTex); gl.uniform1i(loc.uSh, 1); gl.activeTexture(gl.TEXTURE0);
    gl.bindBuffer(gl.ARRAY_BUFFER, dynBuf); gl.bufferData(gl.ARRAY_BUFFER, B.a.subarray(0, B.n), gl.DYNAMIC_DRAW); setAttr(prog, 44, [['aP', 3, 0], ['aN', 3, 3], ['aC', 4, 6], ['aE', 1, 10]]); gl.drawArrays(gl.TRIANGLES, 0, B.n / 11);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.bindBuffer(gl.ARRAY_BUFFER, blendBuf); gl.bufferData(gl.ARRAY_BUFFER, BL.a.subarray(0, BL.n), gl.DYNAMIC_DRAW); setAttr(prog, 44, [['aP', 3, 0], ['aN', 3, 3], ['aC', 4, 6], ['aE', 1, 10]]); gl.drawArrays(gl.TRIANGLES, 0, BL.n / 11); gl.depthMask(true); gl.disable(gl.BLEND);
    R.stats.verts = B.n / 11;
    if (d.kind === 'fight') { const ray = miniRay(c, W, H); if (ray) M.ptrW = ray; }
    return true;
  };
  function flat2(b, xa, xb, ya0, yb0, ya1, yb1, y, c) { b.quad([xa, y, ya0], [xa, y, ya1], [xb, y, yb1], [xb, y, yb0], [0, 1, 0], c, 1, 0); }
  function shadowPassMini(B, c, sd, sl) {
    if (!shFB) initShadow(); if (!R.shadowOK) return M4.ident(); const cx = c.tx, cz = c.tz, E = 620, L = [sd[0] / sl, sd[1] / sl, sd[2] / sl], lvp = M4.mul(M4.ortho(-E, E, -E, E, 10, 3000), M4.look(cx + L[0] * 1300, L[1] * 1300, cz + L[2] * 1300, cx, 0, cz));
    gl.bindFramebuffer(gl.FRAMEBUFFER, shFB); gl.viewport(0, 0, shSize, shSize); gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.useProgram(sprog); gl.uniformMatrix4fv(gl.getUniformLocation(sprog, 'uLVP'), false, lvp);
    gl.bindBuffer(gl.ARRAY_BUFFER, dynBuf); gl.bufferData(gl.ARRAY_BUFFER, B.a.subarray(0, B.n), gl.DYNAMIC_DRAW); setAttr(sprog, 44, [['aP', 3, 0]]); gl.drawArrays(gl.TRIANGLES, 0, B.n / 11); return lvp;
  }

  R.frame0 = function () {
    if (!R.on3d()) { if (cv && cv.style.display !== 'none') { cv.style.display = 'none'; ov.style.display = 'none'; E.canvas.style.visibility = 'visible'; if (document.pointerLockElement) document.exitPointerLock(); } return false; }
    if (document.pointerLockElement === cv && (SIL.ui.modalOpen || SIL.ui.dlgActive || G.cine)) document.exitPointerLock();
    const sc = G.scene, now = G.t || 0, dt = Math.min(0.1, Math.abs(now - lastT) || 0.016); lastT = now;
    if (cv.style.display === 'none') { cv.style.display = 'block'; ov.style.display = 'block'; E.canvas.style.visibility = 'hidden'; R.snap = true; if (!R.hint && G.mode === 'play') { R.hint = true; SIL.ui.toast('3D: Maus bewegen/ziehen = Kamera (Klick = Maus fangen), Mausrad = Abstand, V = 2D', 'info'); } }
    if (R._q !== R.high) { R._q = R.high; world = null; disposeIW(); }
    const dpr = Math.min(window.devicePixelRatio || 1, R.high ? 2 : 1.6), W = Math.floor(window.innerWidth * dpr), H = Math.floor(window.innerHeight * dpr);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; ov.width = W; ov.height = H; }
    const inside = sc.kind === 'in', IW = inside ? interiorWorld(sc) : null;
    if (!inside && (!world || world.sc !== sc)) { world = buildWorld(sc); tiles.forEach(t => gl.deleteTexture(t.tex)); tiles.clear(); }
    if (!inside && world && G.mode !== 'title') parkSync();
    if (G.mode === 'title') G.env.night = 0.25;
    const WM = R.wm, c = G.mode === 'title' ? titleCam(now) : camera(dt, sc);
    gl.viewport(0, 0, W, H);
    const night = inside ? 0 : (G.env.night || 0), fog = inside ? 0 : (G.env.fog || 0), rain = inside ? 0 : (G.env.rain || 0), snow = inside ? 0 : (G.env.snow || 0);
    const day = [0.72, 0.8, 0.88], dusk = [0.05, 0.07, 0.14], fogc = [day[0] * (1 - night) + dusk[0] * night, day[1] * (1 - night) + dusk[1] * night, day[2] * (1 - night) + dusk[2] * night];
    const gray = Math.min(1, fog * 0.6 + rain * 0.45 + snow * 0.3); for (let i = 0; i < 3; i++) fogc[i] = fogc[i] * (1 - gray) + (0.66 - night * 0.5) * gray;
    if (inside) { fogc[0] = 0.06; fogc[1] = 0.08; fogc[2] = 0.105; }
    R.shadowOn = !!(R.high && R.shadowOK && SIL.save.getOpt('shadow', true));
    const sd = inside ? [0.25, 0.9, 0.35] : [0.45, 0.8, 0.38], sl = Math.hypot(sd[0], sd[1], sd[2]), fogD = inside ? 0.00004 : (0.00034 + fog * 0.0011 + rain * 0.0004 + night * 0.00008);
    // Dynamische Objekte
    const B = new Buf(16384), BL = new Buf(4096); R.bubbles = []; const ents = {}; collect(sc, ents);
    if (inside) { interiorWalls(IW, sc, B, c); interiorDynamic(IW, sc, B, BL); }
    for (const p of ents.people) { if (WM && p.isPlayer) continue; person(p, dt, B, BL); }
    for (const q of ents.pets || []) petModel(q, dt, B, BL);
    if (!inside) parkDynamic(B, BL);
    for (const v of ents.veh) vehicle(v, B, BL);
    if (WM) wmEnts(WM, B, BL, dt);
    for (const bb of SIL.gang.bullets) box(BL, M4.trans(bb.x, 16, bb.y), 12, 3, 3, [1, 0.85, 0.4], 1, 0.95);
    if (SIL.jobs && SIL.jobs.active && SIL.jobs.fires.length && G.scene.kind === 'out') for (const f of SIL.jobs.fires) { if (f.hp <= 0) continue; const k = 0.5 + f.hp / f.max * 0.7, w = Math.sin(f.t * 11 + f.x); box(BL, M4.trans(f.x, 14 * k, f.y), 22 * k, 28 * k, 22 * k, [1, 0.35, 0.08], 1, 0.85); box(BL, M4.trans(f.x + w * 2, 34 * k, f.y), 14 * k, 26 * k + w * 4, 14 * k, [1, 0.62, 0.12], 1, 0.9); box(BL, M4.trans(f.x, 54 * k + w * 3, f.y), 7 * k, 16 * k, 7 * k, [1, 0.9, 0.4], 1, 0.9); }
    // Ziel-Leuchtsäule + Laternen-Lichtkegel nachts
    const tp = !inside && !WM && G.mode === 'play' && !G.cine ? G.targetPos() : null; let pin = null;
    if (tp && tp.map === G.outMap) { const pulse = 0.5 + 0.5 * Math.sin((G.t || 0) * 3); box(BL, M4.trans(tp.x, 90, tp.y), 12, 180, 12, [1, 0.78, 0.25], 1, 0.28 + pulse * 0.12); disc(BL, tp.x, 0.6, tp.y, 20 + pulse * 6, [1, 0.8, 0.3], 0.45, 14); pin = tp; }
    if (!inside && night > 0.3) for (const p of sc.props) if (p.t === 'lamp' && Math.abs(p.x - R.cx) < 900 && Math.abs(p.y - R.cz) < 900) disc(BL, p.x, 0.5, p.y, 70, [1, 0.88, 0.55], 0.2 * Math.min(1, night * 1.4), 12);
    let lvp = M4.ident();
    if (R.shadowOn) lvp = shadowPass(IW, B, sc, sd, sl, inside, c);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H);
    gl.clearColor(fogc[0], fogc[1], fogc[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND);
    const proj = M4.persp(1.0, W / H, 6, 5200), view = M4.look(c.ex, c.ey, c.ez, c.tx, c.ty, c.tz); vpM = M4.mul(proj, view);
    const amb = [0.52 * (1 - night) + 0.2 * night, 0.55 * (1 - night) + 0.23 * night, 0.62 * (1 - night) + 0.38 * night], sunc = [0.78 * (1 - night) + 0.09 * night, 0.72 * (1 - night) + 0.12 * night, 0.62 * (1 - night) + 0.22 * night].map(v => v * (1 - gray * 0.35));
    if (inside) { amb[0] = 0.66; amb[1] = 0.63; amb[2] = 0.58; sunc[0] = 0.5; sunc[1] = 0.46; sunc[2] = 0.4; }
    if (inside && G.roomLight === false && sc.lamps && sc.lamps.length) { for (let i = 0; i < 3; i++) { amb[i] *= 0.66; sunc[i] *= 0.6; } }
    const uniforms = (p, L) => { gl.uniformMatrix4fv(L.uVP, false, vpM); gl.uniform3f(L.uAmb, amb[0], amb[1], amb[2]); gl.uniform3f(L.uSun, sunc[0], sunc[1], sunc[2]); gl.uniform3f(L.uFog, fogc[0], fogc[1], fogc[2]); gl.uniform1f(L.uFogD, fogD); gl.uniform3f(L.uCam, c.ex, c.ey, c.ez); gl.uniformMatrix4fv(L.uLVP, false, lvp); gl.uniform1f(L.uShOn, R.shadowOn ? 1 : 0); gl.uniform1f(L.uTexel, 1 / (shSize || 1024)); if (L.uHemi) gl.uniform1f(L.uHemi, R.high ? 1 : 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, R.shadowOn ? shTex : dummyTex); gl.uniform1i(L.uSh, 1); gl.activeTexture(gl.TEXTURE0); gl.uniform3f(L.uSunDir, sd[0] / sl, sd[1] / sl, sd[2] / sl); };
    // Boden
    gl.useProgram(gprog); uniforms(gprog, gloc); gl.uniform1i(gloc.uTex, 0); gl.activeTexture(gl.TEXTURE0);
    const ctx0 = Math.floor(R.cx / TILE), cty0 = Math.floor(R.cz / TILE), span = Math.ceil(DRAW_R / TILE), need = [];
    if (inside) { gl.bindTexture(gl.TEXTURE_2D, IW.tex); gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf); setAttr(gprog, 20, [['aP', 3, 0], ['aT', 2, 3]]); const sw = sc.w, sh = sc.h; gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 0, 0, 0, sw, 0, 0, 1, 0, sw, 0, sh, 1, 1, 0, 0, 0, 0, 0, sw, 0, sh, 1, 1, 0, 0, sh, 0, 1]), gl.DYNAMIC_DRAW); gl.drawArrays(gl.TRIANGLES, 0, 6); }
    else {
    for (let ty = cty0 - span; ty <= cty0 + span; ty++) for (let tx = ctx0 - span; tx <= ctx0 + span; tx++) { if (tx < 0 || ty < 0 || tx * TILE > sc.w || ty * TILE > sc.h) continue; need.push([tx, ty, Math.hypot((tx + 0.5) * TILE - R.cx, (ty + 0.5) * TILE - R.cz)]); }
    need.sort((a, b) => a[2] - b[2]); let baked = 0; const maxBake = R.snap || tiles.size < 6 ? 6 : 1;
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf); setAttr(gprog, 20, [['aP', 3, 0], ['aT', 2, 3]]);
    for (const [tx, ty, d] of need) {
      if (d > DRAW_R + 360) continue; let t = tiles.get(tx + ',' + ty); if (!t && baked < maxBake) { t = bakeTile(sc, tx, ty); baked++; }
      if (t) t.used = now; gl.bindTexture(gl.TEXTURE_2D, t ? t.tex : fallbackTex);
      const x0 = tx * TILE, z0 = ty * TILE, x1 = x0 + TILE, z1 = z0 + TILE, q = new Float32Array([x0, 0, z0, 0, 0, x1, 0, z0, 1, 0, x1, 0, z1, 1, 1, x0, 0, z0, 0, 0, x1, 0, z1, 1, 1, x0, 0, z1, 0, 1]);
      gl.bufferData(gl.ARRAY_BUFFER, q, gl.DYNAMIC_DRAW); gl.drawArrays(gl.TRIANGLES, 0, 6);
    }
    }
    // Statische Welt
    gl.useProgram(prog); uniforms(prog, loc); const glow = inside ? 1 : Math.max(0, Math.min(1, (night - 0.25) * 2.2)); gl.uniform1f(loc.uGlow, glow);
    let verts = 0, chs = 0;
    if (inside) { gl.bindBuffer(gl.ARRAY_BUFFER, IW.buf); setAttr(prog, 44, [['aP', 3, 0], ['aN', 3, 3], ['aC', 4, 6], ['aE', 1, 10]]); gl.drawArrays(gl.TRIANGLES, 0, IW.n); verts += IW.n; }
    else for (const ch of world.chunks) { if (Math.abs(ch.cx - R.cx) > DRAW_R + 380 || Math.abs(ch.cz - R.cz) > DRAW_R + 380) continue; gl.bindBuffer(gl.ARRAY_BUFFER, ch.buf); setAttr(prog, 44, [['aP', 3, 0], ['aN', 3, 3], ['aC', 4, 6], ['aE', 1, 10]]); gl.drawArrays(gl.TRIANGLES, 0, ch.n); verts += ch.n; chs++; }
    gl.bindBuffer(gl.ARRAY_BUFFER, dynBuf); gl.bufferData(gl.ARRAY_BUFFER, B.a.subarray(0, B.n), gl.DYNAMIC_DRAW); setAttr(prog, 44, [['aP', 3, 0], ['aN', 3, 3], ['aC', 4, 6], ['aE', 1, 10]]); gl.drawArrays(gl.TRIANGLES, 0, B.n / 11); verts += B.n / 11;
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    gl.bindBuffer(gl.ARRAY_BUFFER, blendBuf); gl.bufferData(gl.ARRAY_BUFFER, BL.a.subarray(0, BL.n), gl.DYNAMIC_DRAW); setAttr(prog, 44, [['aP', 3, 0], ['aN', 3, 3], ['aC', 4, 6], ['aE', 1, 10]]); gl.drawArrays(gl.TRIANGLES, 0, BL.n / 11);
    gl.depthMask(true); gl.disable(gl.BLEND); R.stats.verts = verts; R.stats.chunks = chs;
    // Overlay: Sprechblasen, Ziel-Pin, Wetter
    octx.setTransform(1, 0, 0, 1, 0, 0); octx.clearRect(0, 0, W, H);
    octx.font = Math.round(13 * dpr) + 'px system-ui, sans-serif'; octx.textAlign = 'center';
    for (const b of R.bubbles) { const q = project(b.x, b.y, b.z); if (!q || Math.abs(q.x) > 1.1) continue; const sx = (q.x * 0.5 + 0.5) * W, sy = (1 - (q.y * 0.5 + 0.5)) * H - 10 * dpr, w = octx.measureText(b.t).width + 16 * dpr; octx.fillStyle = b.tag ? 'rgba(20,40,70,.78)' : 'rgba(255,255,255,.95)'; octx.beginPath(); (octx.roundRect ? octx.roundRect(sx - w / 2, sy - 16 * dpr, w, 22 * dpr, 8 * dpr) : octx.rect(sx - w / 2, sy - 16 * dpr, w, 22 * dpr)); octx.fill(); octx.fillStyle = b.tag ? '#fff' : '#222'; octx.fillText(b.t, sx, sy); }
    if (pin) { const q = project(pin.x, 190, pin.y); if (q && q.x > -1.05 && q.x < 1.05) { const sx = (q.x * 0.5 + 0.5) * W, sy = (1 - (q.y * 0.5 + 0.5)) * H, k = dpr * (1 + Math.sin((G.t || 0) * 4) * 0.1); octx.save(); octx.translate(sx, sy); octx.scale(k, k); octx.fillStyle = '#e8b64a'; octx.strokeStyle = '#222'; octx.lineWidth = 3; octx.beginPath(); octx.moveTo(0, 20); octx.lineTo(-14, -6); octx.arc(0, -8, 14, Math.PI, 0); octx.lineTo(0, 20); octx.fill(); octx.stroke(); octx.fillStyle = '#222'; octx.beginPath(); octx.arc(0, -8, 5, 0, 6.3); octx.fill(); octx.restore(); } else if (q === null || q) { /* außerhalb: Pfeil am Rand */ } }
    if (rain || (snow > 0.15 && G.weather.type === 'snow')) { octx.setTransform(dpr, 0, 0, dpr, 0, 0); G.drawParticles(octx, W / dpr, H / dpr, G.weather.type); }
    if (WM && (document.pointerLockElement === cv || (SIL.mini && SIL.mini.centerAim))) { octx.save(); octx.strokeStyle = 'rgba(255,255,255,.9)'; octx.lineWidth = 2 * dpr; const cx = W / 2, cy = H / 2, r = 9 * dpr; octx.beginPath(); octx.arc(cx, cy, r, 0, 7); octx.moveTo(cx - r * 1.8, cy); octx.lineTo(cx - r * 0.5, cy); octx.moveTo(cx + r * 0.5, cy); octx.lineTo(cx + r * 1.8, cy); octx.moveTo(cx, cy - r * 1.8); octx.lineTo(cx, cy - r * 0.5); octx.moveTo(cx, cy + r * 0.5); octx.lineTo(cx, cy + r * 1.8); octx.stroke(); octx.restore(); }
    if (WM && WM.kind === 'fight') { if (document.pointerLockElement === cv || SIL.mini.centerAim) { const cyaw = Math.atan2(c.tz - c.ez, c.tx - c.ex); SIL.mini.ptrW = { x: WM.P.x + Math.cos(cyaw) * 400, y: WM.P.y + Math.sin(cyaw) * 400 }; } else { const ray = miniRay(c, W, H, false); if (ray) SIL.mini.ptrW = { x: ray.x - WM.world.ox, y: ray.y - WM.world.oy }; } }
    return true;
  };

  /* ---------------- Bedienung ---------------- */
  window.addEventListener('keydown', e => { if (e.code === 'KeyV' && !e.repeat && G.mode === 'play' && !(SIL.ui && (SIL.ui.modalOpen || SIL.ui.dlgActive)) && !(e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName))) R.toggle(); });
  R.setView = function (v) { const on = v === '3d'; if (on === R.enabled) return; R.toggle(on); };
  R.setQuality = function (q) { R.high = q === 'high'; try { SIL.save.setOpt('gfx', q); } catch (e) { /* */ } };
  R.boot = function () { try { R.sens = +SIL.save.getOpt('sens', 1) || 1; } catch (e) { /* */ } try { R.high = SIL.save.getOpt('gfx', 'std') === 'high'; } catch (e) { /* */ } try { const q = location.search, dev = /nocine=1|dev=/.test(q), force = /r3d=1/.test(q), off = /r3d=0/.test(q); if (!off && (force || (!dev && SIL.save.getOpt('r3d', true)))) { R.enabled = true; } } catch (e) { /* */ } };
  R.boot();
})();
