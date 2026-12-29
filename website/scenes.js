// Showme toys, part 3: the scenes on the page. Each one is a section with a see-through canvas; the toys stand in its [data-spot].
(() => {
  'use strict';
  const T = window.Toys, { node, box, ball, tube, disc, ring, rod, rad, clamp, mix, ease, C, rnd, pick, len, sub } = T, { sin, cos, PI, max, min, abs, hypot, atan2 } = Math;
  const S = window.Scenes = { calm: matchMedia('(prefers-reduced-motion: reduce)').matches, all: [] };
  const paint = (n, col) => { if (n.part) n.part.col = T.lin(col); n.kids.forEach(k => paint(k, col)); };
  const shine = (n, g) => { if (n.part) n.part.glow = g; n.kids.forEach(k => shine(k, g)); };
  const P = { x: innerWidth / 2, y: innerHeight / 2, t: -1e9 };                                   // where the pointer is
  addEventListener('pointermove', e => { P.x = e.clientX; P.y = e.clientY; P.t = performance.now(); }, { passive: true });
  addEventListener('pointerdown', e => { P.x = e.clientX; P.y = e.clientY; P.t = performance.now(); }, { passive: true });
  const TRICKS = ['jump', 'spin', 'laugh', 'tickle', 'wave', 'cheer', 'twist'];

  class Stage {
    constructor(host, view) {
      this.host = host; this.view = view; this.spot = host.querySelector('[data-spot]') || host; this.root = node(); this.toys = []; this.pins = []; this.tasks = []; this.t = 0; this.seen = false; this.focus = null; this.draw = { floor: 0, span: 9, fade: [7, 13], shade: [.40, .16, 0, .34], bounce: [.9, .68, .2] };
      const c = this.canvas = Object.assign(document.createElement('canvas'), { className: 'stage' }); c.setAttribute('aria-hidden', 'true'); host.prepend(c); this.ctx = c.getContext('2d'); this.paper = new T.Confetti(this.root);
      new ResizeObserver(() => this.size()).observe(host); new ResizeObserver(() => this.size()).observe(this.spot); new IntersectionObserver(es => { this.seen = es[es.length - 1].isIntersecting; if (this.seen) { this.size(); wake(); } }, { rootMargin: '80px' }).observe(host);
      host.addEventListener('pointerdown', e => this.down(e)); host.addEventListener('pointermove', e => this.over(e)); S.all.push(this); this.size();
    }
    add(...toys) { this.toys.push(...toys); return toys[0]; }
    size() {
      const b = this.host.getBoundingClientRect(), s = this.spot.getBoundingClientRect(); if (!b.width || !s.width) return; const q = min(S.sharp, Math.sqrt(3.6e6 / (b.width * b.height))); this.q = q;
      const w = Math.round(b.width * q), h = Math.round(b.height * q); if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; }
      const v = typeof this.view === 'function' ? this.view(s) : this.view; this.cam = T.camera(v, w, h, { x: (s.left - b.left) * q, y: (s.top - b.top) * q, w: s.width * q, h: s.height * q }); this.k = this.cam.k / q; this.lim = [this.at(s.left, s.bottom)[0] + .9, this.at(s.right, s.bottom)[0] - .9]; this.sized?.(this, s); this.dirty = true; wake();
    }
    at(x, y, plane = 0) { const b = this.host.getBoundingClientRect(); return T.onPlane(this.cam, (x - b.left) * this.q, (y - b.top) * this.q, plane); }    // page point to scene point
    of(p) { const [x, y] = T.project(this.cam, p); return [x / this.q, y / this.q]; }                                                                    // scene point to a place in the section
    toDom(el, plane = -3) { const r = el.getBoundingClientRect(); return this.at(r.left + r.width / 2, r.top + r.height / 2, plane); }
    pin(el, where, units = .3) { this.pins.push({ el, where, units }); return el; }
    pop(p, k, power) { if (!S.calm) this.paper.burst(p, k, power); }
    find(x, y) { // which toy is under the finger
      let best = null, far = 1e9; const b = this.host.getBoundingClientRect(); x -= b.left; y -= b.top;
      for (const p of this.toys) { if (!p.root.on || p.still) continue; const o = p.root.p, s = p.size, [ax, ay] = this.of(o), [bx, by] = this.of([o[0], o[1], o[2] + 4.9 * s]), r = 1.0 * s * this.k, u = clamp(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2 || 1), 0, 1), d = hypot(x - ax - (bx - ax) * u, y - ay - (by - ay) * u); if (d < r && o[1] - d / r < far) { far = o[1] - d / r; best = p; } }
      return best;
    }
    busy(e) { return e.target.closest?.('a,button,input,label,form,summary,details,video,.answer,.phone'); }
    over(e) { if (this.hand || e.pointerType !== 'mouse') return; const p = this.busy(e) ? null : this.find(e.clientX, e.clientY); this.host.classList.toggle('grab', !!p); if (p && p !== this.near && !p.act && !p.free) { p.do(p.hover || pick(['wave', 'yes', 'tickle'])); } this.near = p; }
    down(e) {
      if (e.button || this.busy(e)) return; const p = this.find(e.clientX, e.clientY); if (!p) return; if (e.pointerType === 'mouse') e.preventDefault();
      const hand = this.hand = { p, x: e.clientX, y: e.clientY, moved: false }, move = m => { if (e.pointerType !== 'mouse' || S.calm || p.fixed) return; hand.x = m.clientX; hand.y = m.clientY; if (!hand.moved && hypot(m.clientX - e.clientX, m.clientY - e.clientY) > 7) { hand.moved = true; p.held = true; p.free = false; p.act = null; p.dir = null; p.walking = 0; p.vel = [0, 0, 0]; this.host.classList.add('grabbing'); } };
      const up = u => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); this.hand = null; this.host.classList.remove('grabbing'); if (hand.moved) { p.held = false; p.free = p.fall = true; } else if (u.type === 'pointerup') this.poke(p); };
      addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    }
    poke(p) { if (this.onpoke?.(p)) return; let n = pick(TRICKS); if (n === p.last) n = pick(TRICKS); p.last = n; p.do(n); if (n === 'cheer' || n === 'jump') this.pop([p.root.p[0], p.root.p[1] - .6, p.root.p[2] + 4.6 * p.size], 18, .8); this.dirty = true; wake(); }
    travel(p, dt) { // picked up, dropped, walking home
      const o = p.root.p;
      if (p.held) { const g = this.at(this.hand.x, this.hand.y, p.home[1]); g[2] = max(.2, g[2] - 4.0 * p.size); for (const i of [0, 2]) { const n = (g[i] - o[i]) * (1 - Math.exp(-16 * dt)); p.vel[i] = mix(p.vel[i], n / max(dt, .004), .35); o[i] += n; } p.swing = mix(p.swing || 0, clamp(-p.vel[0] * .05, -1, 1), .2); return; }
      if (!p.free) return;
      if (p.fall) { p.vel[2] -= 34 * dt; o[0] += clamp(p.vel[0], -14, 14) * dt; if (o[0] < this.lim[0] && p.vel[0] < 0) p.vel[0] *= -.6; if (o[0] > this.lim[1] && p.vel[0] > 0) p.vel[0] *= -.6; if (o[0] < this.lim[0] - 1) o[0] += (this.lim[0] - o[0]) * min(1, 6 * dt); o[2] += p.vel[2] * dt; if (o[2] <= 0) { o[2] = 0; if (p.vel[2] < -5) { p.vel[2] *= -.30; p.vel[0] *= .45; p.land = .28; } else { p.fall = false; p.land = .28; p.wait = 1.0; p.swing = 0; p.do(pick(['laugh', 'no', 'laugh'])); } } return; }
      if ((p.wait -= dt) > 0) return; const dx = p.home[0] - o[0], dy = p.home[1] - o[1], d = hypot(dx, dy);
      if (d > .06) { const s = min(d, 4.2 * dt); o[0] += dx / d * s; o[1] += dy / d * s; p.dir = atan2(dx, -dy) * (abs(dy) < .5 ? .8 : 1); p.walking = (p.walking || 0) + dt * 13; }
      else { p.walking = 0; p.dir = null; if (o[2] < p.home[2] - .02) o[2] = min(p.home[2], o[2] + 9 * dt); else { p.free = false; p.do('wave'); } }
    }
    tick(dt) {
      this.t += dt; const now = performance.now(), live = now - P.t < 3500, front = live ? this.at(P.x, P.y, -8) : null;
      for (const p of this.toys) {
        if (p.fixedGaze) p.gaze = p.fixedGaze; else if (this.focus) p.gaze = typeof this.focus === 'function' ? this.focus(p) : this.focus; else if (front) p.gaze = front; else if ((p.look = (p.look || 0) - dt) < 0) { p.look = rnd(1.4, 4); const f = pick(this.toys); p.gaze = f !== p && Math.random() < .5 ? [f.root.p[0], f.root.p[1] - 1, f.root.p[2] + 4 * f.size] : [rnd(-7, 7), -14, rnd(2, 7)]; }
        if (p.dir !== null) p.gaze = null; this.travel(p, dt);
        if (!p.act && !p.free && !p.held && p.fun !== false && (p.next -= dt) < 0) { p.next = rnd(5, 11); p.do(pick(p.fun || ['wave', 'yes', 'think', 'jump'])); }
        p.step(dt, this.t);
      }
      this.each?.(dt, this.t); this.paper.step(dt);
    }
    rest() { for (const p of this.toys) { if (p.act) p.act.t = p.act.d * .42; p.still = true; p.step(0, 1); p.snap(); p.still = false; } this.each?.(0, this.t); }
    show() {
      if (!this.cam) return; T.draw(this.root, this.cam, this.ctx, this.canvas.width, this.canvas.height, this.draw); this.dirty = false;
      for (const n of this.pins) { const w = typeof n.where === 'function' ? n.where() : n.where; if (!w) { n.el.style.opacity = 0; continue; } const [x, y] = this.of(w); n.el.style.opacity = 1; n.el.style.fontSize = (n.units * this.k).toFixed(1) + 'px'; n.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`; }
      if (!this.shown) { this.shown = true; this.host.classList.add('live'); }
    }
  }
  S.Stage = Stage;

  /* one clock for all scenes; only what you can see is drawn */
  let running = false, last = 0, slow = 0, count = 0;
  S.sharp = min(2, devicePixelRatio || 1);
  const wake = S.wake = () => { if (!running) { running = true; requestAnimationFrame(t => { last = t; frame(t); }); } };
  let settled = false, was = null;                                                                  // slow device: draw with fewer dots, but only while that really helps
  const sharpen = q => { S.sharp = q; S.all.forEach(s => s.seen && s.size()); };
  const pace = ms => { if (was && ms > was.ms * .88) { sharpen(was.sharp); settled = true; } else if (ms > 23 && S.sharp > 1) { was = { ms, sharp: S.sharp }; sharpen(max(1, S.sharp * .7)); } else was = null; };
  function frame(now) {
    const gap = now - last, dt = clamp(gap / 1000, .001, .04); last = now; let any = false;
    for (const s of S.all) { if (!s.seen || !s.cam) continue; if (S.calm) { if (s.dirty) { s.rest(); s.show(); } continue; } any = true; s.tick(dt); s.show(); }
    if (any && gap < 200 && !settled) { slow += gap; if (++count === 50) { pace(slow / count); slow = count = 0; } }
    if (any) requestAnimationFrame(frame); else running = false;
  }
  S.setCalm = on => { S.calm = on; S.all.forEach(s => { s.dirty = true; }); wake(); };
  const poke = (s, p, name, o) => { p.do(name, o); s.dirty = true; wake(); if (S.calm) setTimeout(() => { p.act = null; s.dirty = true; wake(); }, 1600); };

  /* ---------- first screen: the family around the big phone ---------- */
  S.hero = host => {
    const s = new Stage(host, r => ({ high: 10.7, wide: 8.0, base: -.35, pitch: .07 })), g = s.root, f = s.phone = T.phone(g, 4.15, 7.75, [0, .55, 3.95]), eye = T.eye(f.front, 1.32, [0, 0, .5]); let pulse = 0, wink = 3, px = .13, pz = .13;
    const lola = s.lola = T.lola(g, { at: [-2.45, -1.5, 0], turn: 10 }), kid = s.kid = T.kid(g, { at: [2.45, -1.7, 0], turn: -12, size: .82 }), lolo = s.lolo = T.lolo(g, { at: [0, 1.35, 5.02] }); s.add(lola, kid, lolo); lolo.base = { ax: -1.10, ay: -1.25, az: 1.42 }; lolo.fun = ['wave', 'yes', 'duck', 'think']; lola.fun = ['waveLeft', 'yes', 'twist', 'think']; kid.fun = ['jump', 'spin', 'cheer', 'wave'];
    lola.do('waveLeft', { d: 2.6 }); setTimeout(() => lolo.do('wave'), 700); setTimeout(() => kid.do('jump'), 1100);
    s.each = dt => {
      const h = [f.p[0], f.p[1], f.p[2] + .5], q = lola.gaze || [0, -9, 4], a = atan2(q[0] - h[0], 6), b = atan2(q[2] - h[2], 6), R = eye.R * .30, tx = clamp(a, -1, 1) * R, tz = clamp(b, -1, 1) * R; px = mix(px, tx, 1 - Math.exp(-10 * dt)); pz = mix(pz, tz, 1 - Math.exp(-10 * dt)); if (S.calm) { px = pz = .13; }
      eye.pupil.p[0] = px; eye.pupil.p[2] = pz; wink -= dt; if (wink < -.16) wink = rnd(2.5, 6); pulse = max(0, pulse - dt * 1.6); const z = 1 + .16 * sin(pulse * 9) * pulse; eye.s = [z, 1, wink < 0 ? .08 : z];
      f.r[1] = .012 * sin(s.t * 1.1);
    };
    s.found = ok => { pulse = 1; if (ok) { poke(s, lola, 'cheer'); poke(s, kid, 'jump'); poke(s, lolo, 'yes'); s.pop([0, -2, 6.5], 46); } else { poke(s, lola, 'shrug'); poke(s, lolo, 'no'); poke(s, kid, 'think'); } };
    s.dance = on => { s.toys.forEach((p, i) => { p.act = null; if (on) p.do(i === 2 ? 'twist' : 'dance', { loop: true, d: 1 }); }); s.dirty = true; wake(); };
    return s;
  };

  /* ---------- beside the practice phone: her finger follows the dot ---------- */
  S.helper = host => {
    const s = new Stage(host, { high: 6.3, wide: 5.4, base: -.2, pitch: .06 }), lola = s.lola = T.lola(s.root, { at: [0, 0, 0], turn: 14 }); s.add(lola); lola.fun = false; lola.fixed = true;
    s.each = () => { const d = document.querySelector('.phone .dot'); if (d && d.isConnected && !lola.act) { const p = s.toDom(d, -1.6); lola.aim = p; lola.fixedGaze = p; } else { lola.aim = null; if (!d?.isConnected) { const z = document.querySelector('#size'); lola.fixedGaze = z.offsetParent ? s.toDom(z, -1.6) : null; } } };
    s.say = k => { if (k === 'done') { poke(s, lola, 'cheer'); s.pop([0, -1, 5.4], 50); } else if (k === 'wrong') poke(s, lola, 'no'); else if (k === 'step') poke(s, lola, 'yes', { d: .7 }); };
    return s;
  };

  /* ---------- the three steps ---------- */
  S.steps = (host, words) => {
    const small = () => innerWidth <= 900, s = new Stage(host, () => small() ? { high: 7.4, wide: 6.4, base: -.3, x: -.35, pitch: .06 } : { high: 8.0, wide: 11.2, base: -.35, x: .7, pitch: .06 }), g = s.root;
    const lola = T.lola(g, { at: [-2.3, -.9, 0], turn: 22 }), son = T.son(g, { at: [4.6, -.2, 0], turn: -18 }); s.add(lola, son); lola.fun = son.fun = false; const own = T.phone(son.body, .72, 1.36, [.1, -1.25, 1.35], { d: .12 }); own.r = [rad(-28), 0, PI];
    const f = T.phone(g, 3.2, 6.1, [1.35, .5, 3.1], { screen: '#A9A08D' }), ui = f.front, A = node(ui), B = node(ui), D = node(ui), flat = { glow: 1, shade: false }, slab = (p, w, h, r, col, x, z, y = 0) => T.plate(p, w, h, .05, r, col, [x, y, z], { ...flat, bev: .004 });
    [C.O, C.Y, C.W, C.K, C.W, C.A, C.Y, C.O, C.W].forEach((c, i) => slab(A, .58, .58, .17, c, (i % 3 - 1) * .88, 1.95 - (i / 3 | 0) * .92)); slab(A, 2.62, .74, .36, C.K, 0, -2.15);
    slab(B, 2.66, .92, .26, C.K, 0, 2.18); disc(B, .26, .05, C.Y, [-.98, -.05, 2.18], flat); const rows = [.98, .16, -.66, -1.48]; rows.forEach((z, i) => { slab(B, 2.6, .68, .22, C.C, 0, z); disc(B, .21, .05, [C.A, C.O, C.Y, C.K][i], [-.93, -.05, z], flat); }); const dot = disc(B, .34, .06, C.O, [-.93, -.10, rows[2]], flat);
    const sun = node(D, [0, 0, .75]); disc(sun, .56, .05, C.Y, [0, 0, 0], flat); for (let i = 0; i < 10; i++) { const a = i * PI / 5; rod(sun, [cos(a) * .80, 0, sin(a) * .80], [cos(a) * 1.06, 0, sin(a) * 1.06], .075, C.O, flat); } slab(D, 2.3, .20, .10, C.G, 0, -1.55); const bar = slab(D, 1, .20, .10, C.O, 0, -1.55, -.02), knob = disc(D, .30, .08, C.O, [0, -.08, -1.55], flat);
    const waves = [.55, .95, 1.35].map(R => ring(g, R, .11, C.O, [3.05, .3, 5.6], [PI / 2, 0, 0], { arc: [0, PI / 2] })); let step = -1, tw = 0;
    const pin = (key, z, x, on, units) => s.pin(words[key], () => step === on ? [f.p[0] + x, f.p[1] - .5, f.p[2] + z] : null, units);
    pin('ask', -2.15, 0, 0, .19); pin('card', 2.18, .28, 1, .30); ['w0', 'w1', 'w2', 'w3'].forEach((k, i) => pin(k, rows[i], .20, 1, .30)); s.pin(words.bubble, () => step === 0 ? [small() ? -1.9 : -2.5, -1, 6.5] : null, .40);
    s.go = n => { if (n === step) return; step = n; tw = 0; A.on = n === 0; B.on = n === 1; D.on = n === 2; waves.forEach(w => { w.on = n === 1; }); paint(f.glass, n === 0 ? '#A9A08D' : C.W); lola.aim = null; own.on = n < 2; if (n === 0) { lola.do('talk', { loop: true, d: 1 }); } if (n === 1) poke(s, lola, 'yes'); if (n === 2) { lola.act = null; } words.ask.textContent = ''; s.dirty = true; wake(); };
    const WORDS = 'Make my screen brighter'; let done = false;
    s.each = dt => {
      tw += dt; const inn = S.calm ? 1 : ease(tw / .35), node_ = [A, B, D][step]; if (node_) node_.s = [mix(.86, 1, inn), 1, mix(.86, 1, inn)];
      son.root.on = !small(); son.base = step < 2 ? { ax: -.42, ay: -1.0, az: 1.0, bx: .45, by: -1.0, bz: 1.0, open: .15 } : {}; son.fixedGaze = step < 2 ? [son.home[0] + .1, -2.4, 1.6] : null; if (step === 0 && tw > 3 && tw - dt <= 3) son.do('shrug');
      if (step === 0) { const n = S.calm ? 99 : max(0, (tw - .5) * 15 | 0); words.ask.textContent = WORDS.slice(0, n); lola.fixedGaze = [f.p[0], -4, 5]; if (tw > 5.2 && !S.calm) tw = 0; }
      if (step === 1) { const q = .5 + .5 * sin(tw * 5); dot.s = [1 + .26 * q, 1, 1 + .26 * q]; waves.forEach((w, i) => { const a = clamp(sin(tw * 4 - i * .9) * 1.4, 0, 1); w.s = a > .15 || S.calm ? [1, 1, 1] : [.001, .001, .001]; }); lola.fixedGaze = [f.p[0] - .9, -1, f.p[2] + rows[2]]; if (!lola.act) lola.aim = [f.p[0] - 1.45, -.2, f.p[2] + rows[2] + .1]; }
      if (step === 2) { const a = S.calm ? 1 : ease((tw - .5) / 1.5), x = mix(-1.0, 1.0, a); knob.p[0] = x; bar.p[0] = (x - 1.15) / 2; bar.s = [max(.02, x + 1.15), 1, 1]; sun.r[1] = tw * .5; const z = mix(.7, 1.12, a); sun.s = [z, 1, z]; paint(f.glass, a > .6 ? C.W : a > .3 ? '#E3DCCB' : '#C4BBA6'); lola.fixedGaze = tw < 2.3 ? [f.p[0] + x, -1, f.p[2] - 1.5] : null; if (tw < 2.3 && !S.calm) { lola.aim = [f.p[0] + x - .15, -.1, f.p[2] - 1.55]; done = false; } else { lola.aim = null; if (!done) { done = true; lola.do('cheer', { then: p => p.do('dance') }); son.do('cheer'); s.pop([-1.6, -1.6, 5.2], 60); } if (tw > 9) tw = 0; } }
    };
    s.go(0); return s;
  };

  /* ---------- the wrong turn: walking on a rainbow ---------- */
  S.lost = (host, signs, tell) => {
    const s = new Stage(host, { high: 8.4, wide: 8.4, base: -2.3, pitch: .05 }), g = s.root, R = 9, world = node(g, [0, -1.7, -R]), kid = T.kid(g, { at: [0, 0, 0], turn: 0, size: 1 }); s.add(kid); kid.fun = false; kid.fixed = true; s.draw.floor = null; let a = 0, v = -.20, mode = 'lost', q = 0;
    const posts = signs.map((el, i) => { const n = node(world), last = i === signs.length - 1; n.a = i * .62 + .5; rod(n, [0, 0, -.2], [0, 0, 1.9], .09, C.C); T.plate(n, 2.5, 1.0, .14, .30, last ? C.O : C.C, [0, -.12, 2.35]); s.pin(el, () => { const t = n.t, r = R + 2.35; return n.on ? [sin(t) * r, 0, cos(t) * r - R] : null; }, .44); return n; });
    const goal = posts[posts.length - 1], wrap = x => { const w = .62 * signs.length; x = (x + w / 2) % w; return (x < 0 ? x + w : x) - w / 2; };
    s.sized = () => { const [x, y] = s.of([0, 0, 0]); host.style.setProperty('--wx', x + 'px'); host.style.setProperty('--wy', y + 'px'); host.style.setProperty('--wk', s.k + 'px'); };
    s.back = () => { if (mode === 'lost') { mode = 'back'; poke(s, kid, 'jump'); posts.forEach(n => { n.off = n !== goal && n.t > .62; n.a = n.t - a; }); goal.a = -a + 1.2; if (S.calm) { goal.a = -a + .32; posts.forEach(n => { n.off = n !== goal; }); mode = 'home'; tell('home'); } } else { mode = 'lost'; kid.act = null; posts.forEach((n, i) => { n.off = false; n.a = i * .62 + .8 - a; }); tell('lost'); } s.dirty = true; wake(); };
    s.onpoke = () => { s.back(); return true; };
    s.each = dt => {
      const want = mode === 'lost' ? .20 : mode === 'back' ? -.46 : 0; v = mix(v, want, 1 - Math.exp(-5 * dt)); a += v * dt;                    // the rainbow turns under the feet
      posts.forEach(n => { const t = n.t = mode === 'lost' ? wrap(n.a + a) : n.a + a; n.on = abs(t) < .62 && !n.off && !(mode === 'lost' && n === goal); n.p = [sin(t) * R, .9, cos(t) * R]; n.r[1] = t; });
      if (mode === 'back' && goal.t < .32) { mode = 'home'; q = 0; kid.do('cheer', { then: p => p.do('dance') }); s.pop([0, -1, 5], 60); tell('home'); }
      kid.dir = mode === 'lost' ? rad(-58) : mode === 'back' ? rad(58) : rad(6); kid.walking = abs(v) > .04 && kid.act?.name !== 'jump' ? (kid.walking || 0) + abs(v) * dt * 32 : 0; kid.base = mode === 'lost' ? { brow: -11, open: .16, wide: .7, yaw: .55 * sin(s.t * 1.3), lift: .5 } : { open: 1.1, wide: 1.2, lift: .6 };
    };
    return s;
  };

  /* ---------- true or false ---------- */
  S.quiz = host => {
    const s = new Stage(host, { high: 7.2, wide: 9.2, base: -.3, pitch: .05 }), g = s.root, m = T.lola(g, { at: [-2.3, 0, 0], turn: 5 }), l = T.lolo(g, { at: [2.3, 0, 0], turn: -5 }); s.add(m, l); T.paddle(m, 0, 'yes'); T.paddle(l, 1, 'no'); m.fixed = l.fixed = true; m.fun = l.fun = ['yes', 'think', 'twist'];
    const hold = () => { m.base = { ax: -1.25, ay: -.85, az: 1.30 + .1 * sin(s.t * 3) }; l.base = { bx: 1.25, by: -.85, bz: 1.30 + .1 * sin(s.t * 3 + 1) }; }; hold(); s.each = hold;
    s.sized = (_, r) => { const x = r.width / 4 / s.k; m.home[0] = -x; l.home[0] = x; };
    s.onpoke = p => { host.querySelector(p === m ? '[data-say=true]' : '[data-say=false]').click(); return true; };
    s.tell = (said, right) => { const a = right ? m : l, b = right ? l : m; poke(s, a, 'jump', { then: p => p.do('cheer') }); poke(s, b, said === right ? 'yes' : 'sad'); if (said === right) s.pop([a.home[0], -1, 5.4], 54); };
    return s;
  };

  /* ---------- the four of us ---------- */
  S.team = (host, names) => {
    const s = new Stage(host, { high: 7.0, wide: 12.4, base: -.75, pitch: .06 }), g = s.root, who = [T.mel(g, { at: [-4.35, .3, 0], turn: 8 }), T.liza(g, { at: [-1.5, .3, 0], turn: 3 }), T.mei(g, { at: [1.5, .3, 0], turn: -3 }), T.bun(g, { at: [4.35, .3, 0], turn: -8 })]; s.add(...who); s.draw.span = 11;
    const own = [{ bx: 1.22, by: -.85, bz: 1.35 }, { ax: -1.36, ay: -.55, az: 2.0, bx: 1.36, by: -.55, bz: 2.0 }, { bx: 1.30, by: -.6, bz: 2.1 }, {}], dance = ['yes', 'twist', 'wave', 'jump']; who.forEach((p, i) => { p.base = { ...own[i], open: .4 }; p.fun = ['yes', 'jump', 'laugh', dance[i]]; s.pin(names[i], () => [p.root.p[0], p.root.p[1] - 1.1, -.42], .46); });
    s.hop = () => who.forEach((p, i) => setTimeout(() => poke(s, p, i % 2 ? 'spin' : 'jump'), i * 130)); return s;
  };

  /* ---------- the plane over the download buttons ---------- */
  S.fly = host => {
    const s = new Stage(host, () => innerWidth <= 900 ? { high: 7, wide: 9.5, base: -3.2, pitch: .08 } : { high: 9.5, wide: 10.5, base: -4.4, pitch: .08 }), g = s.root, k = T.plane(g, [0, 0, 0]), her = k.pilot; s.draw.floor = null; s.draw.span = 8; s.add(her); her.fun = false; her.fixed = true; her.still = true; her.base = { ax: -.75, ay: -.95, az: .95, bx: 1.45, by: -.45, bz: 2.5, open: 1.2, wide: 1.25, lift: .5 };
    const clouds = [[-3.7, 4, 2.6, .8], [4.4, 5, 3.4, .62], [3.4, 2.5, -2.9, .85], [-4.6, 3, -2.0, .6]].map(([x, y, z, q]) => { const c = T.cloud(g, [x, y, z], q); c.v = rnd(.16, .34); c.z0 = z; return c; }); let x = 0, z = 0, vx = 0, vz = 0, roll = 0, loop = 0, way = 1, yaw = .7;
    s.each = dt => {
      const t = s.t, near = performance.now() - P.t < 2500, b = host.getBoundingClientRect(), inn = near && P.y > b.top && P.y < b.bottom, m = inn ? s.at(P.x, P.y, 0) : null, gx = m ? clamp(m[0], -4.2, 3.4) : 1.5 * sin(t * .42), gz = m ? clamp(m[2] - .4, -2.4, 2.4) : .9 * sin(t * .83);
      vx = mix(vx, clamp((gx - x) * 1.3, -4, 4), 1 - Math.exp(-2.4 * dt)); vz = mix(vz, clamp((gz - z) * 1.3, -3, 3), 1 - Math.exp(-2.4 * dt)); x += vx * dt; z += vz * dt; if (abs(vx) > .7) way = vx > 0 ? 1 : -1; yaw = mix(yaw, way * .72, 1 - Math.exp(-3 * dt)); roll = mix(roll, clamp(vx * .10, -.4, .4), 1 - Math.exp(-4 * dt)); if (loop > 0) loop = max(0, loop - dt / 1.5);
      const L = loop > 0 ? ease(1 - loop) * 2 * PI : 0; k.p = [x + sin(L) * way * 1.6, 0, z + (1 - cos(L)) * 1.5 + .10 * sin(t * 2.3)]; k.tip.r = [-.14 - vz * .10 - L, roll * -1 - .08 * sin(t * 1.4), yaw]; k.prop.r[1] = t * 26; k.scarf.forEach((c, i) => { c.r = [.2 + .25 * sin(t * 9 + i), 0, .2 * sin(t * 7 + i * 2)]; }); her.fixedGaze = null; her.gaze = null;
      clouds.forEach(c => { c.p[0] -= c.v * dt * (1 + vx * .3); if (c.p[0] < -9) c.p[0] = 9; if (c.p[0] > 9.5) c.p[0] = -9; });
    };
    s.loop = () => { if (loop <= 0) loop = 1; s.pop([x, -1.5, z + 1], 60); poke(s, her, 'laugh'); wake(); };
    host.addEventListener('click', e => { if (s.busy(e) || !s.cam) return; const p = s.at(e.clientX, e.clientY, 0); if (hypot(p[0] - k.p[0], p[2] - k.p[2]) < 2.8) s.loop(); }); return s;
  };

  /* ---------- peekaboo over the bottom of the page ---------- */
  S.peek = host => {
    const s = new Stage(host, r => ({ high: 3.1, wide: innerWidth <= 900 ? 9 : 16, base: 0, pitch: .03 })), g = s.root, k = [T.lola, T.son, T.kid, T.lolo].map((f, i) => f(g, { at: [(i - 1.5) * 2.2, 0, -2.75], turn: 0 })); s.add(...k); s.draw.floor = null; const down = [0, 0, 0, 0];
    k.forEach(p => { p.fixed = true; p.fun = ['yes', 'laugh', 'think']; p.base = { ax: -.95, bx: .95, ay: -1.1, by: -1.1, az: 1.42, bz: 1.42 }; }); s.sized = (_, r) => { const w = r.width / s.k; k.forEach((p, i) => { p.home[0] = (i - 1.5) * min(3.6, w / 4.4); }); };
    s.each = dt => { k.forEach((p, i) => { const [x, y] = s.of([p.home[0], 0, 1]), b = host.getBoundingClientRect(), near = performance.now() - P.t < 1800 && hypot(P.x - b.left - x, P.y - b.top - y) < 1.5 * s.k; if (near) down[i] = 1.1; else down[i] -= dt; p.home[2] = mix(p.home[2], down[i] > 0 ? -6 : -2.75, 1 - Math.exp(-(down[i] > 0 ? 14 : 7) * dt)); }); };
    return s;
  };
})();
