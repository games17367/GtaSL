/* Fahrzeuge: Spieler-Renault (Arcade-Fahrphysik, Tank, Schaden) und Verkehr auf der B100 */
(function () {
  'use strict';
  const SIL = window.SIL, U = SIL.util, D = SIL.draw;
  const KMH = 0.27;                 // px/s → km/h (Anzeige)
  const toPx = kmh => kmh / KMH;

  /* Fahreigenschaften je Fahrzeugtyp: acc = Beschleunigung, vmax = Höchstgeschwindigkeit (px/s), steer = Lenkrate, brake = Bremskraft */
  const SPEC = {
    hatch: { acc: 340, vmax: 440, steer: 2.7, brake: 560, label: 'Kleinwagen' },
    sedan: { acc: 360, vmax: 470, steer: 2.6, brake: 580, label: 'Limousine' },
    suv: { acc: 330, vmax: 430, steer: 2.4, brake: 560, label: 'SUV' },
    sport: { acc: 520, vmax: 580, steer: 3.1, brake: 640, label: 'Sportwagen' },
    van: { acc: 270, vmax: 370, steer: 2.3, brake: 500, label: 'Transporter' },
    police: { acc: 470, vmax: 540, steer: 3.0, brake: 640, label: 'Streifenwagen' },
    truck: { acc: 190, vmax: 290, steer: 1.7, brake: 420, label: 'Lkw' },
    bus: { acc: 180, vmax: 270, steer: 1.5, brake: 400, label: 'Bus' },
    tractor: { acc: 110, vmax: 125, steer: 2.0, brake: 380, label: 'Traktor' },
    ambulance: { acc: 330, vmax: 430, steer: 2.5, brake: 560, label: 'Rettungswagen' },
    firetruck: { acc: 200, vmax: 300, steer: 1.7, brake: 420, label: 'Feuerwehr' }
  };
  const specOf = t => SPEC[t] || SPEC.hatch;

  class Vehicle {
    constructor(o) {
      Object.assign(this, { type: 'hatch', color: '#f4f4f2', x: 0, y: 0, a: 0, v: 0, fuel: 38, tank: 45, dmg: 0, owner: 'franz', name: 'Renault', steer: 0, braking: false, hazard: false, sy: 0, loc: 'out', parked: true, plate: 'LZ 482 AB' }, o);
      this.L = D.carTypes[this.type].L; this.W = D.carTypes[this.type].W;
    }
    get kmh() { return Math.abs(this.v) * KMH; }
    // Kollisionspunkte (Mitte, vorn, hinten, Ecken)
    pts() {
      const c = Math.cos(this.a), s = Math.sin(this.a), hl = this.L / 2 - 11, hw = this.W / 2 - 10, out = [];
      for (const [lx, ly] of [[0, 0], [hl, 0], [-hl, 0], [hl, hw], [hl, -hw], [-hl, hw], [-hl, -hw]]) out.push([this.x + c * lx - s * ly, this.y + s * lx + c * ly]);
      return out;
    }
    hits(scene, nx, ny, na) {
      const c = Math.cos(na), s = Math.sin(na), hl = this.L / 2 - 11, hw = this.W / 2 - 10;
      for (const [lx, ly] of [[0, 0], [hl, 0], [-hl, 0], [hl, hw], [hl, -hw], [-hl, hw], [-hl, -hw]]) if (scene.blocked(nx + c * lx - s * ly, ny + s * lx + c * ly, 5, null)) return true;
      return false;
    }
    update(dt, inp, scene, G) {
      const fuelOk = this.fuel > 0, broken = this.dmg >= 100;
      const thr = (inp.up && fuelOk && !broken) ? 1 : 0, brk = inp.down ? 1 : 0, hb = inp.hand;
      const surf = scene.surfaceAt ? scene.surfaceAt(this.x, this.y) : 1;
      if (this.admin) { this.dmg = 0; this.fuel = Math.max(this.fuel, 30); } const sp0 = specOf(this.type), sp = this.admin ? { acc: sp0.acc * 1.8, vmax: sp0.vmax * 1.7, steer: sp0.steer, brake: 950, label: sp0.label } : sp0, grip = 1, vmax = sp.vmax * (surf === 0 ? 0.9 : 1) * (1 - this.dmg / 260);   // neben der Straße (Wiese) nur leicht langsamer
      if (thr) { if (this.v >= 0) this.v += (sp.acc - this.v * (sp.acc / 680)) * dt * (1 - this.dmg / 200); else this.v += 560 * dt; }
      if (brk) { if (this.v > 8) { this.v -= sp.brake * dt; this.braking = true; } else if (!thr) { this.v -= 200 * dt; this.braking = false; } } else this.braking = false;
      if (hb) { this.v -= Math.sign(this.v) * Math.min(Math.abs(this.v), 700 * dt); this.braking = true; }
      if (!thr && !brk) this.v -= Math.sign(this.v) * Math.min(Math.abs(this.v), (60 + Math.abs(this.v) * 0.35) * dt);
      if (!fuelOk && this.v > 0) this.v -= Math.min(this.v, 120 * dt);
      this.v = U.clamp(this.v, -130, vmax * grip + (grip === 1 ? 0 : 0));
      const sv = Math.abs(this.v);
      const target = inp.steerA !== undefined ? inp.steerA : (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
      this.steer += (target - this.steer) * Math.min(1, dt * 7);
      const eff = Math.max(sv, thr ? 70 : 0); const rate = this.steer * sp.steer * U.clamp(eff / 70, 0, 1) / (1 + sv / 420);
      const na = this.a + rate * dt * Math.sign(this.v || 1);
      const dx = Math.cos(na) * this.v * dt, dy = Math.sin(na) * this.v * dt;
      if (!this.hits(scene, this.x + dx, this.y + dy, na)) { this.x += dx; this.y += dy; this.a = na; }
      else if (!this.hits(scene, this.x + dx, this.y, na)) { this.x += dx; this.a = na; this.v *= 0.7; }
      else if (!this.hits(scene, this.x, this.y + dy, na)) { this.y += dy; this.a = na; this.v *= 0.7; }
      else {
        const imp = sv; if (imp > 40) { this.dmg = Math.min(100, this.dmg + imp * 0.045); if (G) G.onCrash(this, imp); }
        this.v = -this.v * 0.25;
      }
      if (fuelOk) this.fuel = Math.max(0, this.fuel - sv * dt * 0.0003 * (0.5 + thr));
      this.dist = (this.dist || 0) + sv * dt;
    }
    draw(ctx, env) {
      const night = env && env.night > 0.25 || (env && env.fog);
      D.car(ctx, this, this.lights || night);
    }
  }

  /* ---------------- Verkehr ---------------- */
  class TrafficCar extends Vehicle {
    constructor(o) { super(Object.assign({ parked: false }, o)); }
  }

  const ang0 = d => { while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
  class Traffic {
    constructor(map) {
      this.map = map; this.route = map.routes.b100; this.total = this.route.cum[this.route.cum.length - 1]; this.cars = [];
      this.rng = U.rng(77); this.fine = 0;
      for (let i = 0; i < 14; i++) this.spawn(true);
    }
    spawn(anywhere) {
      const r = this.rng, dir = r() < 0.5 ? 1 : -1;
      const types = ['hatch', 'sedan', 'hatch', 'van', 'suv', 'truck', 'tractor', 'bus', 'police', 'hatch', 'sedan', 'suv'];
      const rareSport = r() < 0.05, type = rareSport ? 'sport' : types[Math.floor(r() * types.length)];
      const colors = ['#c9c9c9', '#2b3d57', '#8a2a2a', '#223', '#e6e6e0', '#3d6a45', '#a68a4a', '#555'];
      const c = new TrafficCar({ type, color: type === 'police' ? '#f0f0f0' : type === 'bus' ? '#e8b800' : type === 'tractor' ? '#2f7a3a' : type === 'truck' ? '#d8d8d4' : (type === 'sport' ? ['#c21f1f', '#e8c21a', '#1f5fb0', '#f2f2f2', '#15171a', '#e07a10'] : colors)[Math.floor(r() * (type === 'sport' ? 6 : colors.length))], owner: 'npc', plate: '' });
      c.dir = dir; c.s = anywhere ? 300 + r() * (this.total - 600) : (dir > 0 ? 0 : this.total);
      c.vmax = type === 'tractor' ? toPx(32) : type === 'bus' ? toPx(48) : toPx(46 + r() * 6);
      c.v = c.vmax; c.lane = this.route.hw * 0.45 + 2; this.place(c);
      this.cars.push(c); return c;
    }
    place(c) {
      const p = U.pointAt(this.route.pts, this.route.cum, c.s); const a = p.a + (c.dir > 0 ? 0 : Math.PI);
      c.a = a; c.x = p.x - Math.sin(a) * c.lane; c.y = p.y + Math.cos(a) * c.lane;
    }
    limitAt(x) { for (const z of this.map.speedZones) if (x >= z.x0 && x < z.x1) return z.kmh; return 80; }
    update(dt, G) {
      const pl = G.drivingVeh, scene = G.scene, persons = [G.curP()].concat(SIL.NPCs.outdoor(G));
      for (const c of this.cars) {
        let target = Math.min(c.vmax, toPx(this.limitAt(c.x)) * 1.05); const fx = Math.cos(c.a), fy = Math.sin(c.a);
        // Hindernisse vorn
        const look = 70 + c.v * 0.55;
        const chk = (ox, oy, rad) => { const rx = ox - c.x, ry = oy - c.y, f = rx * fx + ry * fy, l = Math.abs(-rx * fy + ry * fx); return f > c.L / 2 - 10 && f < look + c.L / 2 && l < rad; };
        let block = false;
        if (pl && pl !== c && scene === G.scenes.sillian && chk(pl.x, pl.y, 30)) block = true;
        let yieldTo = false;
        if (SIL.police) for (const pv of SIL.police.vehicles()) {
          if (pv === c) continue; const rx = c.x - pv.x, ry = c.y - pv.y, f = rx * Math.cos(pv.a) + ry * Math.sin(pv.a), l = Math.abs(-rx * Math.sin(pv.a) + ry * Math.cos(pv.a));
          if (pv.siren && f > -30 && f < 280 && l < 90 && Math.cos(ang0(pv.a - c.a)) > 0.5) { yieldTo = true; break; }
          if (!yieldTo && chk(pv.x, pv.y, 34)) { block = true; break; }
        }
        c.lane += ((yieldTo ? this.route.hw * 0.93 : this.route.hw * 0.45 + 2) - c.lane) * Math.min(1, dt * 2.2); if (yieldTo) target = Math.min(target, toPx(25));
        if (scene === G.scenes.sillian) for (const p of persons) if (p.loc.s === 'out' && !p.hidden && chk(p.x, p.y, 34)) { block = true; break; }
        if (!block) for (const o of this.cars) if (o !== c && o.dir === c.dir && chk(o.x, o.y, 40)) { block = true; target = Math.min(target, o.v); break; }
        if (block) { c.v = Math.max(0, c.v - 520 * dt); c.braking = true; } else { c.braking = false; c.v += U.clamp(target - c.v, -300 * dt, 150 * dt); }
        c.s += c.dir * c.v * dt; this.place(c);
        if (c.s < -20 || c.s > this.total + 20) { c.s = c.dir > 0 ? 0 : this.total; c.v = c.vmax; }
      }
    }
    // Spieler gegen Verkehr: verkleinerte, gedrehte Rechtecke (SAT) – vorbeifahren auch bei dichtem Verkehr
    collide(veh, G) {
      const box = (o, fl, fw) => ({ x: o.x, y: o.y, c: Math.cos(o.a), s: Math.sin(o.a), hl: o.L / 2 * fl, hw: o.W / 2 * fw });
      const A = box(veh, 0.88, 0.74);
      for (const c of this.cars) {
        if (Math.abs(c.x - veh.x) > 130 || Math.abs(c.y - veh.y) > 130) continue;
        const B = box(c, 0.88, 0.74);
        const dx = B.x - A.x, dy = B.y - A.y; let best = 1e9, bx = 0, by = 0, hit = true;
        for (const ax of [[A.c, A.s], [-A.s, A.c], [B.c, B.s], [-B.s, B.c]]) {
          const ra = A.hl * Math.abs(ax[0] * A.c + ax[1] * A.s) + A.hw * Math.abs(ax[0] * -A.s + ax[1] * A.c);
          const rb = B.hl * Math.abs(ax[0] * B.c + ax[1] * B.s) + B.hw * Math.abs(ax[0] * -B.s + ax[1] * B.c);
          const dist = dx * ax[0] + dy * ax[1], ov = ra + rb - Math.abs(dist);
          if (ov <= 0) { hit = false; break; }
          if (ov < best) { best = ov; const sg = dist > 0 ? -1 : 1; bx = ax[0] * sg; by = ax[1] * sg; }
        }
        if (!hit) continue;
        const imp = Math.abs(veh.v) + Math.abs(c.v) * 0.4;
        const push = Math.min(best + 0.5, 14); veh.x += bx * push; veh.y += by * push;   // sanft herausschieben
        if (imp > 55) { veh.dmg = Math.min(100, veh.dmg + imp * 0.04); if (G && veh === G.drivingVeh) G.onCrash(veh, imp, c); if (G && SIL.police) SIL.police.onCollide(veh, c, imp); }
        veh.v *= imp > 120 ? 0.55 : 0.9; c.v *= 0.6;   // Streifschuss bremst kaum
      }
    }
  }

  SIL.Vehicle = Vehicle; SIL.VSPEC = SPEC; SIL.vspec = specOf; SIL.Traffic = Traffic; SIL.KMH = KMH; SIL.toPx = toPx;
})();
