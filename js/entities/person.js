/* Personen: Spielfiguren und NPCs (Bewegung, Kollision, Zeichnen) */
(function () {
  'use strict';
  const SIL = window.SIL, U = SIL.util, D = SIL.draw;

  class Person {
    constructor(def) {
      this.id = def.id; this.name = def.name || def.id; this.def = def;
      this.look = def.look || {}; this.scale = def.scale || 1;
      this.x = 0; this.y = 0; this.dir = 'd'; this.anim = 0; this.moving = false; this.r = 9 * Math.max(0.8, this.scale);
      this.loc = { s: 'away' };       // {s:'out',map} | {s:'in',b,f} | {s:'away'}
      this.walkSpeed = def.speed || 92; this.runSpeed = this.walkSpeed * 1.65;
      this.path = null; this.pi = 0; this.wait = 0; this.bubble = null; this.bubbleT = 0;
      this.dest = null; this.inside = null; this.vehicle = null; this.hidden = false; this.sy = 0;
    }
    face(dx, dy) { if (Math.abs(dx) > Math.abs(dy)) this.dir = dx > 0 ? 'r' : 'l'; else if (dy !== 0) this.dir = dy > 0 ? 'd' : 'u'; }
    // Bewegung mit Kollision (achsenweise), liefert true wenn bewegt
    tryMove(scene, dx, dy) {
      let moved = false;
      if (dx) { const nx = this.x + dx; if (!scene.blocked(nx, this.y, this.r, null)) { this.x = nx; moved = true; } }
      if (dy) { const ny = this.y + dy; if (!scene.blocked(this.x, ny, this.r, null)) { this.y = ny; moved = true; } }
      return moved;
    }
    stepAnim(dt, moved, speed) {
      this.moving = moved;
      if (moved) this.anim += dt * (speed / 92) * 9; else this.anim = 0;
    }
    say(text, t) { this.bubble = text; this.bubbleT = t || 3; }
    update(dt) { if (this.bubbleT > 0) { this.bubbleT -= dt; if (this.bubbleT <= 0) this.bubble = null; } }
    draw(ctx) {
      if (this.swim && SIL.swim) SIL.swim.draw(ctx, this); else if (this.sit && SIL.swim) SIL.swim.drawSitter(ctx, this); else D.person(ctx, this);
      if (this.tag && !this.bubble) { ctx.font = 'bold 11px system-ui, sans-serif'; ctx.textAlign = 'center'; const w = ctx.measureText(this.tag).width + 12, x = this.x, y = this.y - 44 * this.scale; ctx.fillStyle = 'rgba(20,40,70,.78)'; D.rr(ctx, x - w / 2, y - 12, w, 17, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(this.tag, x, y + 1); }
      if (this.bubble) {
        ctx.font = '12px system-ui, sans-serif'; ctx.textAlign = 'center';
        const w = ctx.measureText(this.bubble).width + 14, x = this.x, y = this.y - 44 * this.scale;
        ctx.fillStyle = 'rgba(255,255,255,.95)'; D.rr(ctx, x - w / 2, y - 14, w, 20, 8); ctx.fill();
        ctx.fillStyle = '#222'; ctx.fillText(this.bubble, x, y);
      }
    }
  }
  SIL.Person = Person;
})();
