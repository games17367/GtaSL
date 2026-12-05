/* Canvas, Kamera, Hauptschleife */
(function () {
  'use strict';
  const SIL = window.SIL, U = SIL.util;

  class Camera {
    constructor() { this.x = 0; this.y = 0; this.zoom = 1; this.baseZoom = 1; this.vw = 800; this.vh = 600; this.shakeT = 0; this.shakeA = 0; this.sx = 0; this.sy = 0; this.bounds = null; }
    resize(w, h, zoomBase) { this.vw = w; this.vh = h; this.baseZoom = zoomBase; }
    view(margin) { margin = margin || 0; const hw = this.vw / (2 * this.zoom) + margin, hh = this.vh / (2 * this.zoom) + margin; return { x0: this.x - hw, x1: this.x + hw, y0: this.y - hh, y1: this.y + hh }; }
    snap(x, y) { this.x = x; this.y = y; this.clampBounds(); }
    follow(x, y, dt, lead) {
      const k = 1 - Math.pow(0.0008, dt);
      this.x += (x - this.x) * k; this.y += (y - this.y) * k;
      this.clampBounds();
    }
    clampBounds() {
      const b = this.bounds; if (!b) return;
      const hw = this.vw / (2 * this.zoom), hh = this.vh / (2 * this.zoom);
      if (b.w * 1 < hw * 2) this.x = b.x + b.w / 2; else this.x = U.clamp(this.x, b.x + hw, b.x + b.w - hw);
      if (b.h < hh * 2) this.y = b.y + b.h / 2; else this.y = U.clamp(this.y, b.y + hh, b.y + b.h - hh);
    }
    shake(a, t) { this.shakeA = Math.max(this.shakeA, Math.min(a, 14)); this.shakeT = Math.max(this.shakeT, Math.min(t, 1)); this.shakeT0 = Math.max(this.shakeT0 || 0, this.shakeT); }
    update(dt) {
      if (this.shakeT > 0) { this.shakeT -= dt; const f = Math.max(0, this.shakeT) / (this.shakeT0 || 1); this.sx = (Math.random() - 0.5) * this.shakeA * f; this.sy = (Math.random() - 0.5) * this.shakeA * f; if (this.shakeT <= 0) { this.shakeT0 = 0; this.shakeA = 0; this.sx = this.sy = 0; } }
    }
    apply(ctx, dpr) {
      const z = this.zoom * dpr;
      ctx.setTransform(z, 0, 0, z, (this.vw / 2 - (this.x + this.sx) * this.zoom) * dpr, (this.vh / 2 - (this.y + this.sy) * this.zoom) * dpr);
    }
    toWorld(px, py) { return { x: (px - this.vw / 2) / this.zoom + this.x, y: (py - this.vh / 2) / this.zoom + this.y }; }
    toScreen(wx, wy) { return { x: (wx - this.x) * this.zoom + this.vw / 2, y: (wy - this.y) * this.zoom + this.vh / 2 }; }
  }

  SIL.Camera = Camera;

  SIL.engine = {
    canvas: null, ctx: null, dpr: 1, cam: new Camera(), running: false, last: 0, update: null, render: null, maxDpr: 2,
    init(canvas) {
      this.canvas = canvas; this.ctx = canvas.getContext('2d', { alpha: false });
      const rs = () => this.resize();
      window.addEventListener('resize', rs); rs();
    },
    resize() {
      const w = window.innerWidth, h = window.innerHeight;
      this.dpr = Math.min(window.devicePixelRatio || 1, this.maxDpr);
      this.canvas.width = Math.floor(w * this.dpr); this.canvas.height = Math.floor(h * this.dpr);
      this.canvas.style.width = w + 'px'; this.canvas.style.height = h + 'px';
      const touch = document.body.classList.contains('touch') || (window.matchMedia && matchMedia('(pointer:coarse)').matches); this.cam.resize(w, h, touch ? Math.max(0.8, h / 470) : Math.max(0.6, h / 700));
      if (this.onResize) this.onResize(w, h);
    },
    start() {
      if (this.running) return; this.running = true; this.last = performance.now();
      const loop = now => {
        if (!this.running) return;
        let dt = (now - this.last) / 1000; this.last = now;
        if (dt > 0.1) dt = 0.1;
        try { if (this.update) this.update(dt); if (this.render) this.render(dt); this.errStreak = 0; }
        catch (e) { console.error(e); this.errors = (this.errors || 0) + 1; this.errStreak = (this.errStreak || 0) + 1; if (this.errStreak > 120) { this.running = false; } }
        SIL.input.end();
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    }
  };
})();
