// Showme toys, part 2: the people and their things. Same bodies as the toys on our posters, but alive: every joint is a small spring.
(() => {
  'use strict';
  const T = window.Toys, { node, box, ball, tube, disc, ring, rod, down, sub, len, dot, unit, clamp, mix, ease, rad } = T;
  const { sin, cos, PI, max, min, abs, sqrt, random, atan2, hypot } = Math, TAU = 2 * PI;
  const C = T.C = { Y: '#FFD60A', A: '#FFB305', O: '#FF8A00', K: '#1C1C21', W: '#FFFFFF', C: '#FFF3D1', G: '#DAD7D2', D: '#2B2522', L: '#F2C29B', M: '#D99A6C' };
  const pick = T.pick = a => a[random() * a.length | 0], rnd = T.rnd = (a, b) => a + random() * (b - a);
  const blend = (a, b, t) => { a = T.lin(a); b = T.lin(b); return a.map((x, i) => mix(x, b[i], t)); };

  /* what a body can do; every number is a target that a spring runs after */
  const REST = { ax: -1.12, ay: -.1, az: -.35, bx: 1.12, by: -.1, bz: -.35, yaw: 0, pitch: 0, roll: 0, ex: 0, ey: 0, open: .55, wide: 1, brow: 0, lift: 0, shut: 0, z: 0, lean: 0, side: 0, twist: 0, la: 0, lb: 0, sa: 0, sb: 0 };
  const KEYS = Object.keys(REST), FAST = new Set(['shut', 'ex', 'ey', 'open']);
  const hop = (t, a, d, h) => { const x = (t - a) / d; return x <= 0 || x >= 1 ? 0 : 4 * h * x * (1 - x); };
  const hands = (p, x, y, z) => { p.ax = -x; p.bx = x; p.ay = p.by = y; p.az = p.bz = z; };
  const glad = (p, k = 1) => { p.open = .55 + .75 * k; p.wide = 1 + .25 * k; p.lift = .6 * k; };
  const ACTS = T.ACTS = {
    wave: [1.9, (p, t) => { p.bx = 1.45 + .32 * sin(t * 12); p.by = -.4; p.bz = 2.4; p.roll = .10; p.side = .04; glad(p); }],
    waveLeft: [1.9, (p, t) => { p.ax = -1.45 - .32 * sin(t * 12); p.ay = -.4; p.az = 2.4; p.roll = -.10; p.side = -.04; glad(p); }],
    jump: [1.15, (p, t, s) => { const air = t > .2 && t < .82; s.up = hop(t, .2, .62, 1.7); if (t < .2) { p.z = -.42; hands(p, 1.2, .4, .1); } else if (air) { hands(p, 1.45, -.3, 2.55); p.sa = .28; p.sb = -.28; } else p.z = t < .95 ? -.30 : 0; s.st = air ? 1 + .10 * sin((t - .2) / .62 * PI) : t < .95 && t > .8 ? .90 : 1; glad(p); }],
    cheer: [2.1, (p, t, s) => { s.up = hop(t, .1, .45, .75) + hop(t, .62, .45, .75) + hop(t, 1.14, .45, .75); hands(p, 1.35 + .12 * sin(t * 24), -.35, 2.6); p.z = s.up ? 0 : -.16; p.sa = s.up * .3; p.sb = -s.up * .3; p.roll = .10 * sin(t * 6); glad(p, 1.1); }],
    spin: [1.2, (p, t, s) => { s.up = hop(t, .15, .75, 1.15); s.turn = TAU * ease((t - .12) / .85); if (t < .15) p.z = -.35; hands(p, 1.75, -.1, 1.25); glad(p); }],
    dance: [4.6, (p, t, s) => { const b = t * 7.4, q = sin(b), h = sin(b / 2); p.z = -.05 - .13 * abs(cos(b)); p.twist = .30 * h; p.roll = .15 * q; p.side = .07 * q; p.ax = -1.35; p.bx = 1.35; p.ay = p.by = -.5; p.az = h > 0 ? 2.35 : .35; p.bz = h > 0 ? .35 : 2.35; p.la = max(0, q) * -.55; p.lb = max(0, -q) * -.55; p.shut = .1; glad(p); }],
    twist: [3.4, (p, t) => { const b = t * 8; p.twist = .42 * sin(b); p.z = -.16 - .08 * cos(b); p.ax = -.95 + .3 * sin(b); p.bx = .95 + .3 * sin(b); p.ay = p.by = -.75; p.az = p.bz = .75; p.roll = -.12 * sin(b); glad(p); }],
    laugh: [1.7, (p, t) => { p.z = .05 * sin(t * 34); p.pitch = -.22; p.shut = .72; p.open = 1.35; p.wide = 1.35; p.ax = -.55; p.bx = .55; p.ay = p.by = -.85; p.az = p.bz = .55; p.lean = -.06; }],
    no: [1.4, (p, t) => { p.yaw = .48 * sin(t * 11) * (1 - t / 1.6); p.brow = -9; p.open = .22; p.wide = .8; }],
    yes: [1.2, (p, t) => { p.pitch = .26 * sin(t * 11); glad(p, .7); }],
    think: [2.6, (p, t) => { p.bx = .30; p.by = -1.02; p.bz = 1.62; p.roll = .13; p.pitch = -.10; p.ex = .7; p.ey = .9; p.open = .16; p.wide = .6; p.brow = -5; p.lift = .5; }],
    talk: [2.4, (p, t) => { p.open = .45 + .6 * abs(sin(t * 9.5)) * (.6 + .4 * sin(t * 3.1)); p.bx = 1.05 + .2 * sin(t * 4); p.by = -.75; p.bz = .95 + .2 * sin(t * 5); p.roll = .05 * sin(t * 3.4); p.lift = .4; }],
    shrug: [1.5, p => { hands(p, 1.45, -.55, .85); p.roll = .16; p.z = .03; p.brow = -8; p.open = .18; p.lift = .5; }],
    sad: [1.8, p => { p.pitch = .34; p.brow = -13; p.open = .14; p.wide = .7; p.lean = .06; hands(p, 1.02, -.25, -.40); }],
    tickle: [1.0, (p, t) => { p.side = .10 * sin(t * 26); p.z = .04 * sin(t * 31); hands(p, .72, -.62, .92); p.shut = .75; p.open = 1.2; p.wide = 1.3; }],
    duck: [1.5, p => { p.z = -1.0; p.lean = .2; hands(p, .5, -.75, 1.6); p.shut = .8; p.open = .2; }],
  };

  class Person {
    constructor(parent, { who, top = C.Y, skin = C.L, hair = C.G, legs = C.K, shoes = C.O, at = [0, 0, 0], turn = 0, size = 1, sleeve, cuff } = {}) {
      this.who = who; this.home = [...at]; this.face0 = rad(turn); this.size = size; this.seed = rnd(0, 50); this.up = this.turn = 0; this.st = 1; this.act = null; this.base = {}; this.next = rnd(2, 6); this.eyeAt = rnd(1, 4); this.gaze = null; this.v = {}; this.rz = rad(turn); this.dir = null; this.land = 0; this.n = { ...REST }; this.goal = { ...REST }; for (const k of KEYS) this.v[k] = 0;
      const root = this.root = node(parent, at, [0, 0, this.face0]); root.s = [size, size, size]; const t = this.tilt = node(root), b = this.body = node(t, [0, 0, 1.45]);
      this.leg = [-1, 1].map(x => { const l = node(t, [x * .37, 0, 1.5]); box(l, [.66, .74, 1.45], legs, [0, 0, -.68], .16); box(l, [.7, 1.0, .34], shoes, [0, -.12, -1.33], .15); return l; });
      box(b, [1.62, .92, 1.75], top, [0, 0, .86], .24); this.sh = [[-1.05, 0, 1.42], [1.05, 0, 1.42]];
      this.arm = [0, 1].map(i => { const u = node(b, this.sh[i]), f = node(b); box(u, [.52, .56, 1.02], sleeve || top, [0, 0, -.36], .2); box(f, [.46, .48, 1.0], skin, [0, 0, -.40], .2); box(f, [.50, .52, .26], skin, [0, 0, -.80], .12); if (sleeve) box(f, [.53, .55, .84], sleeve, [0, 0, -.26], .18); if (cuff) box(f, [.50, .52, .18], cuff, [0, 0, -.68], .08); return [u, f]; });
      this.finger = box(this.arm[1][1], [.17, .17, .5], skin, [.1, 0, -1.1], .08); this.finger.on = false;
      const h = this.neck = node(b, [0, 0, 1.72]); this.skin = skin; this.hair = hair;
      box(h, [1.5, 1.36, 1.42], skin, [0, 0, .74], .36).part.round = true; for (const x of [-1, 1]) ball(h, .17, skin, [x * .77, .02, .66], [.7, 1, 1]);
      this.eyes = [-1, 1].map(x => ball(h, .115, '#141418', [x * .31, -.69, .74], [1, .35, 1]));
      for (const x of [-1, 1]) ball(h, .14, blend(C.O, skin, .55), [x * .50, -.655, .45], [1, .22, 1]);
      this.mouth = tube(h, .21, .05, '#1B0D0E', [0, -.69, .42], [PI / 2, 0, 0], .21, .004, { arc: [PI, PI] });
      this.brow = [-1, 1].map(x => box(h, [.34, .09, .10], hair, [x * .31, -.71, 1], .045)); this.browZ = 1; this.grin = null; this.signs = [];
      this.apply();
    }
    reach(i, to, pole) { // bends the arm so that the hand is at `to`, in the body's own space
      const S = this.sh[i], a = .80, b = .92; let d = sub(to, S); const L = clamp(len(d), .35, a + b - .002), u = unit(d);
      let q = pole || [i ? .5 : -.5, .35, -1]; const k = dot(q, u); q = unit([q[0] - u[0] * k, q[1] - u[1] * k, q[2] - u[2] * k]);
      const x = (a * a - b * b + L * L) / (2 * L), y = sqrt(max(0, a * a - x * x)), E = S.map((s, j) => s + u[j] * x + q[j] * y), H = S.map((s, j) => s + u[j] * L), [U, F] = this.arm[i];
      U.q = down(sub(E, S)); F.p = E; F.q = down(sub(H, E)); return H;
    }
    do(name, more = {}) { if (!ACTS[name]) return this; this.act = { name, t: 0, d: more.d || ACTS[name][0], ...more }; return this; }
    lookAt(p) { this.gaze = p; return this; }
    step(dt, t) {
      const g = Object.assign(this.goal, REST, this.base), a = this.act; this.up = this.turn = 0; this.st = 1;
      g.z += .022 * sin(t * 2.1 + this.seed); g.roll += .025 * sin(t * .9 + this.seed); g.az += .04 * sin(t * 2.1 + this.seed); g.bz += .04 * sin(t * 2.1 + this.seed + .6);
      if (this.gaze) { // turn the head and the eyes to a point in the scene
        const s = this.size, hx = this.root.p[0], hy = this.root.p[1], hz = this.root.p[2] + 3.9 * s, dx = this.gaze[0] - hx, dy = this.gaze[1] - hy, dz = this.gaze[2] - hz;
        let y = atan2(dx, -dy) - this.root.r[2]; y = atan2(sin(y), cos(y)); const p = -atan2(dz, hypot(dx, dy)); g.yaw = clamp(y * .72, -.8, .8); g.pitch = clamp(p * .62, -.42, .40); g.ex = clamp(y * 1.4, -1, 1); g.ey = clamp(-p * 1.6, -1, 1);
      }
      if (this.held) { const q = t * 13; hands(g, 1.5, -.2, 2.2); g.ax -= .25 * sin(q); g.bx += .25 * sin(q + 1); g.la = .5 * sin(q) + clamp(this.swing || 0, -1, 1) * .5; g.lb = -.5 * sin(q) + clamp(this.swing || 0, -1, 1) * .5; g.side = clamp(this.swing || 0, -.6, .6); g.open = 1.3; g.wide = .85; g.lift = 1; }
      else if (a) { a.t += dt; const u = a.loop ? a.t : min(a.t, a.d); ACTS[a.name][1](g, u, this); if (!a.loop && a.t >= a.d) { this.act = null; this.up = this.turn = 0; this.st = 1; a.then?.(this); } }
      if (this.still) { this.up = this.turn = 0; this.st = 1; }
      if (this.walking) { const q = this.walking; g.la += .62 * sin(q); g.lb -= .62 * sin(q); g.z += -.06 + .07 * abs(cos(q)); g.ay += .55 * sin(q); g.by -= .55 * sin(q); g.twist += .10 * sin(q); }
      if (this.aim) { const w = this.aim, s = this.size, [ox, oy, oz] = this.root.p, r = this.root.r[2] + this.n.twist, x = (w[0] - ox) / s, y = (w[1] - oy) / s, z = (w[2] - oz) / s - 1.45, lx = x * cos(r) + y * sin(r), ly = -x * sin(r) + y * cos(r), S = this.sh[1], d = unit([lx - S[0], ly - S[1], z - S[2]]); g.bx = S[0] + d[0] * 1.66; g.by = S[1] + d[1] * 1.66; g.bz = S[2] + d[2] * 1.66; }
      this.finger.on = !!this.aim; this.eyeAt -= dt; if (this.eyeAt < 0) { g.shut = 1; if (this.eyeAt < -.13) this.eyeAt = rnd(1.4, 5); }
      const far = (this.dir ?? this.face0) - this.rz; this.rz += atan2(sin(far), cos(far)) * (1 - Math.exp(-9 * dt)); if (this.land > 0) { this.land -= dt; this.st *= 1 - .24 * sin(clamp(this.land / .28, 0, 1) * PI); }
      const n = this.n, v = this.v, m = min(4, Math.ceil(dt / .009)), h = dt / m;
      for (const k of KEYS) { const K = FAST.has(k) ? 900 : 190, D = FAST.has(k) ? 58 : 19; for (let i = 0; i < m; i++) { v[k] += ((g[k] - n[k]) * K - v[k] * D) * h; n[k] += v[k] * h; } }
      this.apply();
    }
    snap() { Object.assign(this.n, this.goal); this.rz = this.dir ?? this.face0; for (const k of KEYS) this.v[k] = 0; this.apply(); }
    apply() {
      const n = this.n, o = this.root, st = this.st, w = 1 / sqrt(st), hip = max(.35, 1.5 + n.z);
      if (!this.held && !this.free) { o.p[0] = this.home[0]; o.p[1] = this.home[1]; o.p[2] = this.home[2] + this.up * this.size; }
      o.r[2] = this.rz + this.turn; this.tilt.s = [w, w, st]; this.tilt.r = [n.lean, n.side, 0]; this.body.p[2] = hip - .05; this.body.r[2] = n.twist;
      this.leg.forEach((l, i) => { l.p[2] = hip; l.s[2] = hip / 1.5; l.r[0] = i ? n.lb : n.la; l.r[1] = i ? n.sb : n.sa; });
      const A = this.reach(0, [n.ax, n.ay, n.az], n.az > 1.5 ? [-1, .1, -.1] : null), B = this.reach(1, [n.bx, n.by, n.bz], n.bz > 1.5 ? [1, .1, -.1] : null); for (const s of this.signs) { s.e.p = [...(s.i ? B : A)]; s.e.r[2] = n.twist * -1; }
      this.neck.r = [n.pitch, n.roll, n.yaw]; const lid = max(.09, 1 - clamp(n.shut, 0, 1));
      this.eyes.forEach((e, i) => { e.s = [1, .35, lid]; e.p[0] = (i ? .31 : -.31) + n.ex * .09; e.p[2] = .74 + n.ey * .08; });
      this.brow.forEach((b, i) => { b.r[1] = (i ? -1 : 1) * rad(n.brow); b.p[2] = this.browZ + n.lift * .12 - abs(n.brow) * .0035; });
      const wide = n.open > .75 || !this.grin; this.mouth.on = wide; if (this.grin) this.grin.on = !wide; this.mouth.s = [max(.3, n.wide), max(.12, n.open) * .95, 1];
    }
  }
  T.Person = Person;

  /* ---------- the family ---------- */
  const glasses = (p, R = .285, q = .045, col = C.K) => { const g = p.glasses = node(p.neck, [0, -.75, .74]); for (const x of [-1, 1]) { ring(g, R, q, col, [x * .33, 0, 0]); box(g, [.05, .72, .06], col, [x * .70, .36, .02], .02); } box(g, [.14, .06, .06], col, [0, 0, .03], .02); p.browZ = 1.12; };
  const FAMILY = {
    lola(p, h, H) {
      box(h, [1.62, 1.46, .80], H, [0, .07, 1.18], .38).part.round = true; box(h, [1.60, .80, 1.1], H, [0, .42, .86], .34); p.bun = ball(h, .44, H, [0, .16, 1.86]); glasses(p);
      for (let i = 0; i < 9; i++) { const a = rad(200 + i * 17.5); ball(p.body, .075, C.O, [.50 * cos(a), -.40 - .10 * abs(sin(a)), 1.74 + .36 * sin(a)]); }
    },
    lolo(p, h, H) { for (const x of [-1, 1]) ball(h, .26, H, [x * .74, .2, .80], [.7, 1.1, 1.1]); box(h, [.5, .1, .14], H, [0, -.71, .47], .06); p.mouth.p[2] = .40; },
    son(p, h, H) { for (const [x, y, z, q] of [[-.52, -.42, 1.36, .30], [-.18, -.52, 1.46, .32], [.18, -.52, 1.46, .32], [.52, -.42, 1.36, .30], [-.66, -.05, 1.36, .34], [.66, -.05, 1.36, .34], [-.35, -.1, 1.62, .38], [0, -.18, 1.70, .38], [.35, -.1, 1.62, .38], [-.60, .38, 1.30, .36], [.60, .38, 1.30, .36], [-.2, .38, 1.58, .40], [.2, .38, 1.58, .40], [-.62, .45, .92, .30], [.62, .45, .92, .30], [0, .58, 1.15, .42], [-.3, .62, .85, .34], [.3, .62, .85, .34]]) ball(h, q, H, [x, y, z]); },
    kid(p, h, H) { box(h, [1.60, 1.46, .55], H, [0, .05, 1.30], .27); box(h, [1.58, .8, .8], H, [0, .38, 1.0], .3); ball(h, .80, C.O, [0, .05, 1.36], [1, .98, .66]).part.round = true; tube(h, .62, .11, C.O, [0, -.52, 1.42], [rad(-6), 0, 0], .62, .05); ball(h, .10, C.Y, [0, .05, 1.90]); },
  };
  const LOOKS = { lola: { top: C.Y, skin: C.L, hair: C.G }, lolo: { top: C.K, skin: C.M, hair: '#F0EEEA' }, son: { top: C.O, skin: C.M, hair: '#2A2627', legs: C.K, shoes: C.W }, kid: { top: C.C, skin: C.M, hair: C.D, shoes: C.W } };
  for (const k in LOOKS) T[k] = (parent, o = {}) => { const p = new Person(parent, { who: k, ...LOOKS[k], ...o }); FAMILY[k](p, p.neck, p.hair); return p; };

  /* ---------- the four of us, as in the team photo ---------- */
  const HAIR = '#262022', lock = (h, H, x, y, z, a, b, c, i = 0, j = 0, k = 0) => { const n = ball(h, 1, H, [x, y, z], [a, b, c]); n.r = [rad(i), rad(j), rad(k)]; return n; };
  const strip = (parent, a, b, y, w, col, d = .05) => { const dx = b[0] - a[0], dz = b[1] - a[1], n = box(parent, [w, d, hypot(dx, dz)], col, [(a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2], .02); n.r[1] = atan2(dx, dz); return n; };
  const ribbon = (p, col, card) => { for (const x of [-1, 1]) strip(p.body, [x * .33, 1.72], [x * .03, .66], -.535, .12, col, .03); if (card) { box(p.body, [.46, .04, .60], card, [.02, -.55, .32], .02); box(p.body, [.34, .02, .10], C.O, [.02, -.575, .38], .01); } };
  const blazer = (p, shirt, edge, w = .36) => { box(p.body, [w * 1.9, .05, 1.64], shirt, [0, -.455, .90], .02); for (const x of [-1, 1]) { strip(p.body, [x * (w + .02), 1.72], [x * (w + .10), .42], -.49, .24, edge); strip(p.body, [x * (w + .12), 1.70], [x * (w + .20), 1.16], -.495, .24, edge); } };
  const frames = (p, w, h, q, col, half) => { const g = p.glasses = node(p.neck, [0, -.75, .73]), X = w / 2 + .055, c = min(w, h) * .22; for (const x of [-1, 1]) { const e = node(g, [x * X, 0, 0]), a = w / 2, b = h / 2, P = [[-a + c, b], [a - c, b], [a, b - c], [a, -b + c], [a - c, -b], [-a + c, -b], [-a, -b + c], [-a, b - c]]; P.forEach((s, i) => { const n = P[(i + 1) % 8]; if (!half || (s[1] >= 0 && n[1] >= 0)) rod(e, [s[0], 0, s[1]], [n[0], 0, n[1]], q, col); }); box(g, [.05, .76, q * 2], col, [x * .78, .38, h * .22], .01); } box(g, [.13, .05, q * 2], col, [0, -.01, h * .2], .01); p.browZ = 1.10; };
  const grin = (p, w, d, z, tilt = 0) => { const R = (w * w / 4 + d * d) / (2 * d), a = Math.asin(w / 2 / R); p.grin = ring(p.neck, R, .03, '#5A2A2C', [0, -.70, z - d + R], [PI / 2, 0, 0], { arc: [-PI / 2 - a, 2 * a] }); p.grin.r[1] = rad(tilt); };
  const sign = (p, i, kind) => { const e = node(p.body), m = p.skin, q = i ? 1 : -1, f = (x, z, a, l, w = .175) => { const n = box(e, [w, .19, l], m, [x + sin(rad(a)) * l / 2, 0, z + cos(rad(a)) * l / 2], .08); n.r[1] = rad(a); }; box(e, [.52, .40, .50], m, [0, 0, 0], .16); if (kind === 'v') { f(-.12, .12, -15, .72); f(.12, .12, 15, .72); } if (kind === 'rock') { f(-.17, .12, -8, .66); f(.17, .12, 8, .56); } if (kind === 'thumb') f(0, .12, -q * 4, .56, .21); p.signs.push({ e, i }); return e; };
  const TEAM = {
    mel: [{ top: '#2B2D38', skin: '#D49C82', hair: HAIR, legs: '#24252E', sleeve: '#2B2D38' }, (p, h, H) => { blazer(p, '#17171C', '#3F4252', .34); ribbon(p, '#6F9DF5'); box(h, [1.58, 1.36, .50], H, [0, .12, 1.32], .25); box(h, [1.57, .86, .92], H, [0, .36, 1.0], .30); for (const a of [[-.50, -.42, 1.40, .36, .30, .24, 0, -34], [-.18, -.52, 1.52, .40, .28, .22, 0, -22], [.20, -.54, 1.52, .44, .27, .22, 0, 16], [.52, -.44, 1.38, .36, .28, .23, 0, 36], [-.32, -.05, 1.60, .46, .44, .24, 0, -14], [.22, -.10, 1.66, .52, .46, .24, 0, 8], [0, .35, 1.58, .60, .40, .26]]) lock(h, H, ...a); frames(p, .52, .37, .021, '#4A4E5E'); grin(p, .34, .07, .40, 3); sign(p, 1, 'thumb'); }],
    liza: [{ top: '#2F3A63', skin: '#EAB7A0', hair: HAIR, legs: '#2F3A63', shoes: C.W, sleeve: '#2F3A63' }, (p, h, H) => { blazer(p, C.W, '#3F4C7C', .34); ribbon(p, '#6F9DF5'); box(h, [1.60, 1.34, .60], H, [0, .12, 1.20], .29); for (const x of [-1, 1]) { lock(h, H, x * .36, -.02, 1.42, .50, .70, .30, 0, x * 14); box(h, [.30, .50, 2.10], H, [x * .76, -.24, .02], .14); lock(h, H, x * .42, -.60, 1.36, .50, .20, .24, 0, x * 33); lock(h, H, x * .66, -.60, 1.08, .20, .16, .40, 0, x * -8); } box(h, [1.62, .74, 2.40], H, [0, .42, .08], .32); frames(p, .50, .34, .017, '#6B5A52', true); grin(p, .42, .12, .42); sign(p, 0, 'rock'); sign(p, 1, 'rock'); }],
    mei: [{ top: C.W, skin: '#F4C6B1', hair: HAIR, legs: '#2A2C36', shoes: C.W }, (p, h, H) => { box(p.body, [1.67, .98, 1.42], '#7E8598', [0, 0, .70], .20); ribbon(p, '#6F9DF5', '#6F9DF5'); box(h, [1.60, 1.34, .60], H, [0, .12, 1.20], .29); for (const x of [-1, 1]) lock(h, H, x * .36, -.02, 1.42, .50, .70, .30, 0, x * 14); box(h, [1.64, .78, 2.55], H, [.02, .44, -.02], .34); box(h, [.30, .50, 1.95], H, [-.76, -.24, .12], .14); lock(h, H, -.48, -.58, 1.33, .46, .20, .26, 0, -38); lock(h, H, -.70, -.56, 1.02, .18, .17, .40, 0, 6); lock(h, H, .28, -.58, 1.42, .56, .20, .23, 0, 20); lock(h, H, .70, -.34, 1.24, .17, .34, .30, 0, -10); box(p.arm[1][1], [.50, .52, .10], '#D9C27A', [0, 0, -.60], .04); grin(p, .42, .13, .42, -4); sign(p, 1, 'v'); }],
    bun: [{ top: '#343B52', skin: '#EAB69E', hair: HAIR, legs: '#2A2D38', shoes: C.W, sleeve: '#343B52', cuff: C.W }, (p, h, H) => { blazer(p, C.W, '#454D68', .42); ribbon(p, '#6F9DF5'); box(h, [1.52, 1.30, .60], H, [0, .12, 1.26], .28); box(h, [1.56, .80, .95], H, [0, .36, .92], .30); let s = 5; const q = (a, b) => { s = (s * 16807) % 2147483647; return a + s / 2147483647 * (b - a); }; for (let i = 0; i < 34; i++) { const a = rad(i * 137.5), k = (i + .5) / 34, r = sqrt(k), w = q(.20, .27); lock(h, H, .76 * r * cos(a), .06 + .70 * r * sin(a), 1.32 + .42 * sqrt(max(0, 1 - k * .96)), w, w, q(.17, .22)); } for (const [x, z, w] of [[-.66, 1.16, .19], [-.46, 1.24, .19], [-.27, 1.13, .16], [-.08, 1.23, .18], [.12, 1.14, .15], [.32, 1.24, .19], [.52, 1.14, .17], [.68, 1.20, .19]]) lock(h, H, x, -.62, z, w, .17, w); for (const x of [-1, 1]) { lock(h, H, x * .76, -.30, 1.10, .17, .24, .24); lock(h, H, x * .76, .10, 1.02, .18, .26, .28); } frames(p, .56, .46, .040, C.K); grin(p, .30, .045, .39); }],
  };
  for (const k in TEAM) T[k] = (parent, o = {}) => { const [look, more] = TEAM[k], p = new Person(parent, { who: k, ...look, ...o }); more(p, p.neck, p.hair); p.base.open = .3; return p; };

  /* ---------- things ---------- */
  T.plate = (parent, w, h, d, r, col, p, o = {}) => { // a flat slab with round corners, standing up and facing you
    const g = node(parent, p), b = o.bev ?? min(.06, d * .45), x = w / 2 - r, z = h / 2 - r; box(g, [w - 2 * r, d, h], col, [0, 0, 0], b, undefined, o); box(g, [w, d, h - 2 * r], col, [0, 0, 0], b, undefined, o);
    for (const i of [-1, 1]) for (const j of [-1, 1]) tube(g, r, d, col, [i * x, 0, j * z], [PI / 2, 0, 0], r, b, o); return g;
  };
  T.eye = (parent, R, p, white = C.W) => { const g = node(parent, p), o = { glow: 1, shade: false }; disc(g, R, .05, C.O, [0, 0, 0], o); disc(g, R * .594, .05, white, [0, -.03, 0], o); g.pupil = disc(g, R * .258, .05, C.O, [R * .1, -.06, R * .1], o); g.R = R; return g; };
  T.phone = (parent, w, h, p, { screen = C.W, d = .5 } = {}) => { const g = node(parent, p), r = w * .115, m = w * .045; T.plate(g, w, h, d, r, C.K, [0, 0, 0], { bev: .10 }); g.glass = T.plate(g, w - 2 * m, h - 2 * m, .05, r - m * .7, screen, [0, -d / 2 - .012, 0], { glow: .95, shade: false, bev: .004 }); g.front = node(g, [0, -d / 2 - .05, 0]); g.gw = w - 2 * m; g.gh = h - 2 * m; return g; };
  T.cloud = (parent, p, k = 1) => { const g = node(parent, p); g.s = [k, k, k]; for (const [a, b, r] of [[-1.0, 0, .62], [-.25, .32, .82], [.62, .12, .70], [1.25, -.08, .48]]) ball(g, r, C.W, [a, 0, b], [1, .8, .92], { shade: false, glow: .35 }).part.round = true; return g; };
  T.paddle = (p, i, kind) => { const e = node(p.body), y = kind === 'yes'; e.r = [rad(-6), rad(i ? 9 : -9), 0]; tube(e, .10, 1.7, C.W, [0, 0, .75]); disc(e, 1.22, .24, y ? C.Y : C.O, [0, 0, 2.5]); const s = [[[-.54, 2.50], [-.15, 2.06]], [[-.15, 2.06], [.60, 3.0]]], x = [[[-.44, 2.06], [.44, 2.94]], [[.44, 2.06], [-.44, 2.94]]]; for (const [a, b] of y ? s : x) rod(e, [a[0], -.20, a[1]], [b[0], -.20, b[1]], .13, C.K); p.signs.push({ e, i }); return e; };
  T.plane = (parent, p) => {
    const g = node(parent, p), e = node(g, [0, 0, 0]); box(e, [1.75, 4.7, 1.55], C.W, [0, .1, 0], .74).part.round = true; box(e, [7.4, 1.45, .26], C.O, [0, -.35, -.28], .13); box(e, [3.0, .95, .20], C.O, [0, 2.25, .18], .10); box(e, [.24, 1.05, 1.45], C.O, [0, 2.20, .85], .12).r[0] = rad(-14);
    const nose = node(e, [0, -2.20, 0]); disc(nose, .62, .35, C.Y); g.prop = node(e, [0, -2.52, 0]); ball(g.prop, .27, C.K); box(g.prop, [2.9, .10, .30], C.K, [0, -.02, 0], .05); for (const s of [-1, 1]) for (const y of [-1.15, 1.05]) tube(e, .20, .06, C.Y, [s * .885, y, .18], [0, PI / 2, 0]);
    const m = g.pilot = T.lola(e, { at: [0, -.05, -1.02], size: .92 }); m.leg.forEach(l => { l.on = false; }); ring(m.body, .62, .17, C.O, [0, .02, 1.62], [0, 0, 0]); g.scarf = [box(m.body, [.34, 1.15, .10], C.O, [-.12, .95, 1.52], .05), box(m.body, [.34, 1.15, .10], C.O, [.16, 1.0, 1.62], .05)]; box(m.neck, [1.67, 1.51, .26], C.O, [0, .05, 1.13], .12); g.tip = e; return g;
  };
  T.Confetti = class { // paper dots that pop, fall and lie down
    constructor(parent, max = 90) { this.bits = Array.from({ length: max }, (_, i) => { const n = node(parent); const s = rnd(.10, .19); if (i % 3) tube(n, s, .05, pick([C.Y, C.O, C.W, C.A]), undefined, undefined, s, .02); else box(n, [s * 1.7, .05, s * 1.7], pick([C.Y, C.O, C.W]), undefined, .02); n.on = false; return { n, v: [0, 0, 0], w: [0, 0, 0], life: 0 }; }); this.i = 0; }
    burst(p, k = 40, power = 1) { for (let j = 0; j < k; j++) { const b = this.bits[this.i++ % this.bits.length], a = rnd(0, TAU), u = rnd(.4, 1) * power; b.n.p = [...p]; b.v = [cos(a) * 5.2 * u, sin(a) * 2.4 * u - 1, rnd(6, 13) * u]; b.w = [rnd(-9, 9), rnd(-9, 9), rnd(-6, 6)]; b.life = rnd(2.6, 4); b.n.on = true; b.n.s = [1, 1, 1]; } }
    step(dt, floor = .04) { for (const b of this.bits) { if (b.life <= 0) continue; b.life -= dt; const p = b.n.p; b.v[2] -= 15 * dt; for (const j of [0, 1, 2]) { b.v[j] *= 1 - 1.1 * dt; p[j] += b.v[j] * dt; b.n.r[j] += b.w[j] * dt; } if (p[2] < floor && b.v[2] < 0) { p[2] = floor; b.v = [b.v[0] * .5, b.v[1] * .5, b.v[2] * -.25]; b.w = b.w.map(x => x * .4); } if (b.life < .4) { const k = max(.01, b.life / .4); b.n.s = [k, k, k]; } if (b.life <= 0) b.n.on = false; } }
  };
})();
