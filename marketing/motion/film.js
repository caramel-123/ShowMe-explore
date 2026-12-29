// The Showme motion video. One script draws both sizes: 1920x1080 (index.html) and 1080x1920 (tall.html). Every time is in seconds and follows sound.py (120 beats a minute).
(() => {
const root = document.getElementById('root'), W = +root.dataset.width, H = +root.dataset.height, tall = H > W, S = 270, COLS = tall ? 4 : 8, ROWS = tall ? 8 : 4;
const gx = c => tall ? S * c : S * c - 120, gy = r => tall ? S * r - 120 : S * r, $ = id => document.getElementById(id);
let seed = 11; const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const pick = a => a[Math.floor(rnd() * a.length)];
const tl = gsap.timeline({ paused: true }), used = new WeakSet();
// from one state to another at time t. The first use of a thing also decides how it looks before that
const go = (el, from, to, t, d = .3, ease = 'power4.out') => { tl.fromTo(el, from, { ...to, duration: d, ease, immediateRender: !used.has(el) }, t); used.add(el); };
const hide = (el, t) => tl.set(el, { autoAlpha: 0 }, t), show = (el, t) => { gsap.set(el, { autoAlpha: 0 }); tl.set(el, { autoAlpha: 1 }, t); };
const div = (p, x, y, w, h, cls = '', html = '', style = '') => { const e = document.createElement('div'); e.className = 'a ' + cls; e.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px;${style}`; e.innerHTML = html; p.appendChild(e); return e; };

// ---------- shapes ----------
const ring = (r, x = 50, y = 50) => `M${x - r} ${y}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0Z`;
const turn = (k, x, y) => { for (; k > 0; k--) [x, y] = [100 - y, x]; return x + ' ' + y; };
const star = (n, a, b) => 'M' + Array.from({ length: n * 2 }, (_, i) => { const r = i % 2 ? b : a, q = Math.PI * i / n; return (50 + r * Math.sin(q)).toFixed(2) + ' ' + (50 - r * Math.cos(q)).toFixed(2); }).join('L') + 'Z';
const SH = {
  circle: ring(50), quarter: 'M0 100A100 100 0 0 1 100 0V100Z', leaf: 'M0 0H50A50 50 0 0 1 100 50V100H50A50 50 0 0 1 0 50Z',
  hourglass: 'M0 0H100A50 50 0 0 1 0 0ZM0 100A50 50 0 0 1 100 100Z',
  pinwheel: [0, 1, 2, 3].map(k => `M${turn(k, 50, 0)}L${turn(k, 100, 0)}A50 50 0 0 1 ${turn(k, 50, 50)}Z`).join(''),
  clover: 'M50 0A25 25 0 0 1 100 25A25 25 0 0 1 100 50A25 25 0 0 1 75 100A25 25 0 0 1 50 100A25 25 0 0 1 0 75A25 25 0 0 1 0 50A25 25 0 0 1 25 0A25 25 0 0 1 50 0Z',
  flower: 'M' + Array.from({ length: 12 }, (_, i) => { const q = Math.PI * i / 6; return (50 + 41 * Math.sin(q)).toFixed(2) + ' ' + (50 - 41 * Math.cos(q)).toFixed(2); }).map((p, i) => i ? `A11 11 0 0 1 ${p}` : p).join('') + `A11 11 0 0 1 50 9Z`,
  sunburst: star(12, 50, 34), sparkle: 'M50 0Q55 45 100 50Q55 55 50 100Q45 55 0 50Q45 45 50 0Z', ring: ring(50) + ring(26), eye: ring(50) + ring(29.6) + ring(11.2, 57, 43),
  dots: [18, 50, 82].flatMap(x => [18, 50, 82].map(y => ring(12, x, y))).join('') };
SH.clover = [[27, 27], [73, 27], [27, 73], [73, 73]].map(([x, y]) => ring(27, x, y)).join('') + 'M27 27H73V73H27Z';
const defs = document.createElement('div'); defs.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden'; root.appendChild(defs); const grains = new Set();
const grad = (id, a, b) => `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
const grain = px => { px = Math.round(px / 10) * 10 || 10; grains.add(px); return `url(#n${px})`; };
const FILL = { W: '#fff', Y: 'url(#gY)', O: 'url(#gO)' };
const shape = (name, kind, px) => { const rule = name === 'clover' ? 'nonzero' : 'evenodd', d = SH[name]; return `<svg class="sh" viewBox="0 0 100 100" width="${px}" height="${px}"><path d="${d}" fill="${FILL[kind]}" fill-rule="${rule}"/>${kind === 'W' ? '' : `<path d="${d}" fill="${grain(px)}" fill-rule="${rule}"/>`}</svg>`; };
const icon = (name, kind, px, hole) => `<svg class="ic" viewBox="0 0 100 100" width="${px}" height="${px}" style="color:${kind === 'W' ? '#fff' : '#FF8F0A'};--hole:${hole}">${PARTS.icons[name]}</svg>`;
const HOLE = { W: '#fff', Y: '#FFE98E', O: '#FFA42B' };
// a tile of the grid; the thing in it never has the color of the tile
const tile = (p, x, y, s, k, name, k2, part = .74) => { const full = name === 'quarter'; k2 = k2 || (k === 'W' ? 'O' : k === 'Y' ? pick('OW') : pick('WY')); if (full && k2 === 'W') k2 = k === 'Y' ? 'O' : 'Y'; return div(p, x, y, s, s, 'tile ' + k, name ? shape(name, k2, full ? s : s * part) : ''); };
const NAMES = ['circle', 'quarter', 'leaf', 'hourglass', 'pinwheel', 'clover', 'flower', 'sunburst', 'sparkle', 'ring', 'eye', 'dots'];
// a set of cells in which no two neighbors have the same color. taken: cells that already have one
const paint = (cells, taken = {}, ground) => { const mine = new Set(cells.map(String)), base = { ...taken }; if (ground) for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) if (!mine.has(c + ',' + r) && !base[[c, r]]) base[[c, r]] = ground;
  let k, ok; for (let go = 0; go < 400 && !ok; go++) { k = { ...base }; ok = true; for (const [c, r] of cells) { const no = [[c - 1, r], [c + 1, r], [c, r - 1], [c, r + 1]].map(q => k[q]), o = [...'WYO'].filter(q => !no.includes(q)); if (!o.length) { ok = false; k[[c, r]] = 'Y'; } else k[[c, r]] = pick(o); } }
  let last; return cells.map(([c, r]) => { let n = pick(NAMES); while (n === last) n = pick(NAMES); last = n; return [c, r, k[[c, r]], n]; }); };
const group = (p, cells, taken, ground) => paint(cells, taken, ground).map(([c, r, k, n]) => Object.assign(tile(p, gx(c), gy(r), S, k, n), { c, r }));
const pop = (els, t, gap = .05, d = .45) => els.forEach((e, i) => go(e, { scale: 0, rotation: i % 2 ? 90 : -90 }, { scale: 1, rotation: 0 }, t + i * gap, d, 'back.out(1.5)'));
// on every beat some of the shapes turn a quarter
const dance = (els, t0, t1, step = .5, share = .5) => { const at = els.map(() => 0); let k = 0; for (let t = t0; t < t1 - .01; t += step, k++) els.forEach((e, i) => { if ((i * 7 + k * 3) % 10 >= share * 10) return; const s = e.querySelector('svg.sh'); if (!s) return; go(s, { rotation: at[i] }, { rotation: at[i] += 90 }, t, .36, 'power3.out'); }); };
// words: [[text, when], ...] one array for each line
const say = (p, x, y, size, lines, cls = '', how = 'slam', lh = 1.02, align = 'left', w = W) => { const box = div(p, x, y, w, size * lh * lines.length, cls, '', `font-size:${size}px;text-align:${align}`), all = []; lines.forEach(L => { const l = document.createElement('span'); l.className = 'line'; l.style.height = size * lh + 'px'; box.appendChild(l); L.forEach(([word, t], i) => { const s = document.createElement('span'); s.className = 'w'; s.textContent = word + (i < L.length - 1 ? ' ' : ''); l.appendChild(s); all.push(s); if (t < .1) go(s, { scale: .9 }, { scale: 1 }, 0, .3); else if (how === 'slam') go(s, { scale: 1.7, autoAlpha: 0 }, { scale: 1, autoAlpha: 1 }, t - .05, .15, 'power3.in'); else go(s, { y: size * .9, rotation: 9, autoAlpha: 0 }, { y: 0, rotation: 0, autoAlpha: 1 }, t - .04, .3, 'power4.out'); }); }); box.words = all; return box; };
// a wipe with an edge like stairs
const stairs = (el, t, d, right = false, ease = 'power3.inOut') => { const n = ROWS, h = H / n, z = right ? W + 10 : -10, q = [], way = W + 20 + n * S * .55; for (let i = 0; i < n; i++) { const e = `(var(--e) * ${way}px - ${10 + i * S * .55}px)`, x = right ? `calc(${W}px - ${e})` : `calc${e}`; q.push(`${x} ${h * i}px`, `${x} ${h * (i + 1)}px`); } el.style.clipPath = `polygon(${z}px 0px, ${q.join(', ')}, ${z}px ${H}px)`; go(el, { '--e': 0 }, { '--e': 1 }, t, d, ease); };
const wall = el => { const e = div(el, 0, 0, W, H); return e; };

// ---------- 1: too much (0 to 4.5) ----------
{ const p = $('s1'), box = wall(p), pc = tall ? [0, 3] : [2, 5], pr = tall ? [3, 4] : [1, 2]; p.classList.add('O');
  const names = Object.keys(PARTS.icons).filter(n => !['letters', 'back'].includes(n));
  const cells = (z, m) => { const o = []; for (let r = 0; r < ROWS * m; r++) for (let c = 0; c < COLS * m; c++) if (!(c >= pc[0] * m && c < (pc[1] + 1) * m && r >= pr[0] * m && r < (pr[1] + 1) * m)) o.push([c, r]); return o; };
  const near = m => { const k = {}; for (let r = pr[0] * m; r < (pr[1] + 1) * m; r++) for (let c = pc[0] * m; c < (pc[1] + 1) * m; c++) k[[c, r]] = 'O'; return k; };
  const make = (m, fill) => paint(cells(0, m), near(m)).map(([c, r, k], i) => { const s = S / m, e = div(box, gx(0) + c * s, gy(0) + r * s, s, s, 'tile ' + k); fill(e, k, s, i); return e; });
  const swap = (e, list, times) => list.forEach((s, i) => { if (i) show(s, times[i]); if (i < list.length - 1) hide(s, times[i + 1]); if (times[i] > 0) go(s, { scale: .45, rotation: pick([-40, 40, 0]) }, { scale: 1, rotation: 0 }, times[i], .24, 'back.out(2)'); });
  const A = make(1, (e, k, s, i) => { e.innerHTML = [0, 1, 2, 3].map(() => icon(pick(names), k === 'O' ? 'W' : 'O', s * .7, HOLE[k])).join(''); const o = (i % 3) * .125; swap(e, [...e.children], [0, .5 + o, 1 + o, 1.5 + o]); });
  const mid = e => { const b = [e.offsetLeft + S / 4 - W / 2, e.offsetTop + S / 4 - H / 2]; return Math.hypot(...b); };
  make(2, (e, k, s, i) => { e.innerHTML = [0, 1, 2].map(() => icon(pick(names), k === 'O' ? 'W' : 'O', s * .64, HOLE[k])).join(''); const o = (i % 4) * .0833; swap(e, [...e.children], [2, 2.5 + o, 3 + o]); }).forEach(e => go(e, { scale: 0 }, { scale: 1 }, 1.97 + mid(e) / 1100 * .3, .22, 'back.out(1.6)'));
  const C = make(2, (e, k, s, i) => { e.innerHTML = `<b class="num" style="font-size:${s * .56}px;color:${k === 'O' ? '#fff' : '#FF8A00'}">${i + 1}</b>`; });
  C.forEach((e, i) => { go(e, { scale: 0, rotation: -60 }, { scale: 1, rotation: 0 }, 3 + 1.36 * Math.pow(i / C.length, .8), .16, 'power3.out'); });
  const panel = div(box, gx(pc[0]), gy(pr[0]), S * 4, S * 2, 'O', '', 'z-index:3'), z = 176, y0 = 270 - z * 1.02;
  const a = say(panel, 0, y0, z, [[["Where's", .06], ['the', .44]], [['button?!', .66]]], '', 'slam', 1, 'center', 1080), b = say(panel, 0, y0, z, [[['Too', 1.53], ['many', 1.69]], [['icons!', 2]]], '', 'slam', 1, 'center', 1080), c = say(panel, 0, y0, z, [[['Too', 3.02], ['many', 3.18]], [['steps!', 3.5]]], '', 'slam', 1, 'center', 1080);
  hide(a, 1.45); hide(b, 2.95);
  for (const t of [.66, 2, 3.5]) go(panel, { scale: 1.07 }, { scale: 1 }, t + .1, .3);
  go(box, { scale: 1.03 }, { scale: 1.1 }, 0, 4.5, 'power2.in');
  for (let t = 2.6, k = 0; t < 4.47; t += 1 / 15, k++) { const q = 13 * ((t - 2.6) / 1.9) ** 1.5; tl.set(box, { x: (rnd() - .5) * 2 * q, y: (rnd() - .5) * 2 * q, rotation: (rnd() - .5) * q * .09 }, t); } }

// ---------- the logo: an eye and six letters ----------
const logo = (p, w, y) => { const k = w / 826.8, h = 256 * k, box = div(p, (W - w) / 2, y - h / 2, w, h);
  box.innerHTML = `<svg viewBox="0 0 826.8 256" width="${w}" height="${h}"><g class="word">${PARTS.letters.map(d => `<path d="${d}" fill="#fff"/>`).join('')}</g><g class="eye"><g class="lid"><path d="M30 128a98 98 0 1 1 196 0a98 98 0 1 1-196 0ZM70 128a58 58 0 1 0 116 0a58 58 0 1 0-116 0Z" fill="#fff" fill-rule="evenodd"/><circle class="pupil" cx="142" cy="114" r="22" fill="#fff"/></g></g></svg>`;
  const q = s => box.querySelector(s); box.eye = q('.eye'); box.lid = q('.lid'); box.pupil = q('.pupil'); box.letters = [...box.querySelectorAll('.word path')]; box.at = (x, y2) => [(W - w) / 2 + x * k, y - h / 2 + y2 * k]; box.k = k; return box; };
const arrive = (L, t) => { gsap.set(L.lid, { svgOrigin: '128 128' }); gsap.set(L.eye, { svgOrigin: '128 128' });
  go(L.eye, { x: 285, scale: 0, rotation: -200 }, { x: 285, scale: 1.55, rotation: 0 }, t - .03, .3, 'back.out(1.5)'); go(L.eye, { x: 285, scale: 1.55 }, { x: 0, scale: 1 }, t + .17, .34, 'power3.inOut');
  L.letters.forEach((e, i) => { gsap.set(e, { transformOrigin: '50% 100%' }); go(e, { x: -150 - i * 30, scale: 0, autoAlpha: 0 }, { x: 0, scale: 1, autoAlpha: 1 }, t + .24 + i * .042, .36, 'back.out(1.7)'); }); };
const blink = (L, t) => { go(L.lid, { scaleY: 1 }, { scaleY: .08 }, t - .07, .07, 'power2.in'); go(L.lid, { scaleY: .08 }, { scaleY: 1 }, t, .13, 'power2.out'); };
const look = (L, from, to, t) => go(L.pupil, { x: from[0], y: from[1] }, { x: to[0], y: to[1] }, t, .2, 'power3.out');
const corner = tall ? [[0, 7], [1, 7], [0, 6], [3, 0], [2, 0], [3, 1]] : [[0, 3], [1, 3], [0, 2], [7, 0], [6, 0], [7, 1]];

// ---------- 2: stop, and the dot that is left becomes the logo (4.5 to 8) ----------
{ const p = $('s2'), z = tall ? 400 : 520, right = tall ? 905 : 1420, base = H / 2 + z * .34, r = z * .085; p.classList.add('W');
  const box = div(p, 0, base - z * .87, right, z * 1.2, 'or', '', `font-size:${z}px;text-align:right;line-height:1.02`); [...'Stop'].forEach((ch, i) => { const s = document.createElement('span'); s.className = 'w'; s.textContent = ch; box.appendChild(s); go(s, { y: 0, scaleY: 1, autoAlpha: 1 }, { y: z * .5, scaleY: 0, autoAlpha: 0 }, 5.1 + i * .035, .2, 'power3.in'); });
  go(box, { scale: 1.35 }, { scale: 1 }, 4.5, .16, 'power4.out');
  const bg = div(p, 0, 0, W, H, 'B', '', 'z-index:1'), dx = right + r * 1.5 + 6, dy = base - r * 1.15; const far = Math.hypot(W, H) / 2 + 20;
  const dot = div(p, dx - r, dy - r, r * 2, r * 2, '', '', 'border-radius:50%;background:#FF9A18;z-index:1'); go(dot, { scale: 1.35 }, { scale: 1 }, 4.5, .16);
  go(dot, { x: 0, scaleX: 1 }, { x: W / 2 - dx }, 5.2, .36, 'power2.inOut'); const y1 = H / 2 - dy, up = dot; tl.to(up, { y: Math.min(0, y1) - 190, duration: .19, ease: 'power2.out' }, 5.2); tl.to(up, { y: y1, duration: .17, ease: 'power2.in' }, 5.39); tl.to(up, { scaleX: 1.35, scaleY: .7, duration: .05 }, 5.56); tl.to(up, { scaleX: 1, scaleY: 1, duration: .1 }, 5.61);
  hide(dot, 5.76); const meet = say(p, 0, H / 2 - (tall ? 290 : 290), tall ? 150 : 160, [[['Meet', 5.68]]], 'or', 'rise', 1.02, 'center'); hide(meet, 5.93);
  go(bg, { clipPath: `circle(${r}px at ${W / 2}px ${H / 2}px)`, autoAlpha: 0 }, { autoAlpha: 1 }, 5.72, .01, 'none'); go(bg, { clipPath: `circle(${r}px at ${W / 2}px ${H / 2}px)` }, { clipPath: `circle(${far}px at ${W / 2}px ${H / 2}px)` }, 5.74, .27, 'power3.in');
  const top = div(p, 0, 0, W, H, '', '', 'z-index:2'), T = group(top, corner, {}, 'O'); pop(T, 6.1, .06); dance(T, 6.75, 7.7, .25, .4);
  const L = logo(top, tall ? 900 : 1240, H / 2); arrive(L, 6); look(L, [0, 0], [-26, 2], 7); blink(L, 7.18); look(L, [-26, 2], [0, 0], 7.32); window.EYE = L.at(142, 114); window.EYER = 22 * L.k; }

// ---------- the big tile with small ones around it, used by 3 and 7 ----------
const block = (p, flip, ground) => { let big, around = [];
  if (tall) { const r0 = flip ? 4 : 1; big = [gx(1), gy(r0)]; for (const r of [r0 - 1, r0, r0 + 1, r0 + 2]) for (let c = 0; c < 4; c++) if (!((c === 1 || c === 2) && (r === r0 || r === r0 + 1)) && !(flip && r === r0 - 1) && !(!flip && r === r0 + 2)) around.push([c, r]); if (flip) for (let c = 0; c < 4; c++) around.push([c, 7]); }
  else { const c0 = flip ? 5 : 1; big = [gx(c0), gy(1)]; for (let r = 0; r < 4; r++) for (const c of flip ? [5, 6, 7] : [0, 1, 2]) if (!((c === c0 || c === c0 + 1) && (r === 1 || r === 2))) around.push([c, r]); }
  return { big, around }; };
const bigKeys = (big, k) => { const o = {}; const c = Math.round((big[0] - gx(0)) / S), r = Math.round((big[1] - gy(0)) / S); for (const i of [0, 1]) for (const j of [0, 1]) o[[c + i, r + j]] = k; return o; };

// ---------- 3: one, just ask (8 to 10) ----------
{ const p = $('s3'); p.classList.add('W'); const [ex, ey] = EYE; go(p, { clipPath: `circle(${EYER}px at ${ex}px ${ey}px)` }, { clipPath: `circle(${Math.hypot(W, H)}px at ${ex}px ${ey}px)` }, 7.62, .42, 'power3.in');
  const { big, around } = block(p, false), g = group(p, around, bigKeys(big, 'O'), 'W'); pop(g, 7.95, .03, .4); dance(g, 8.5, 9.8, .5, .5);
  const b = div(p, big[0], big[1], S * 2, S * 2, 'tile O', `<b class="num" style="font-size:430px">1</b>`); go(b, { scale: 0, rotation: -90 }, { scale: 1, rotation: 0 }, 7.9, .32, 'back.out(1.4)'); go(b.firstChild, { y: 420 }, { y: 0 }, 8, .34, 'back.out(1.4)');
  const x = tall ? 90 : 790, y = tall ? 800 : 300, z = tall ? 212 : 220; say(p, x, y, z, [[['Just', 8.5], ['ask.', 8.86]]], 'or', 'rise');
  const w = tall ? 900 : 960, ph = 160, py = y + z + (tall ? 70 : 80), pill = div(p, x, py, w, ph, 'pill Y'); go(pill, { scaleX: .12, scaleY: 0 }, { scaleX: 1, scaleY: 1 }, 8.55, .34, 'back.out(1.3)'); gsap.set(pill, { transformOrigin: '92% 50%' });
  const text = 'Make the text bigger', t = div(pill, 58, 0, w - 200, ph, 'ink', [...text].map(c => `<span style="opacity:0">${c === ' ' ? '&nbsp;' : c}</span>`).join(''), `font-size:${tall ? 66 : 72}px;line-height:${ph - 6}px;white-space:nowrap`); [...t.children].forEach((e, i) => tl.set(e, { opacity: 1 }, 8.9 + i * .034));
  const m = div(pill, w - ph + 14, 14, ph - 28, ph - 28, 'tile', icon('mic', 'W', 84, '#FF9A18'), 'border-radius:50%;background:linear-gradient(135deg,#FFB02E,#FF8A00)'); for (const q of [8.86, 9.1, 9.35, 9.6]) go(m, { scale: 1.22 }, { scale: 1 }, q, .2, 'power2.out');
  const bars = div(p, x, py + ph + 60, w, 130, '', '', 'display:flex;gap:18px;align-items:center'); const n = tall ? 24 : 26; for (let i = 0; i < n; i++) { const e = document.createElement('div'); e.style.cssText = `width:19px;height:120px;border-radius:10px;background:${i % 3 === 1 ? '#FFD93B' : '#FF9A18'};flex:none`; bars.appendChild(e); let last = .16; go(e, { scaleY: 0 }, { scaleY: last }, 8.6 + i * .008, .15); for (let q = 8.86; q < 9.95; q += .125) { const env = Math.sin(Math.PI * (i + .5) / n), v = .16 + env * rnd() * .84; go(e, { scaleY: last }, { scaleY: v }, q, .125, 'sine.inOut'); last = v; } } }

// ---------- 4 and 5: the dot shows where, and you tap it (10 to 14) ----------
{ const p = $('s4'); p.classList.add('B'); stairs(p, 9.7, .42, true);
  const row = tall ? [[0, 0], [1, 0], [2, 0], [3, 0], [1, 1]] : [[0, 0], [2, 0], [3, 0], [0, 3]], nc = tall ? [0, 1] : [1, 0], g = group(p, row, { [nc]: 'W' }, 'O'); pop(g, 9.95, .05); dance(g, 10.5, 13.9, .5, .55);
  const num = div(p, gx(nc[0]), gy(nc[1]), S, S, 'tile W', `<b class="num or" style="font-size:225px">2</b><b class="num or" style="font-size:225px">3</b>`); go(num, { scale: 0, rotation: -90 }, { scale: 1, rotation: 0 }, 9.88, .34, 'back.out(1.4)'); go(num.children[0], { y: 0 }, { y: -270 }, 11.9, .24, 'power3.inOut'); go(num.children[1], { y: 270 }, { y: 0 }, 11.92, .3, 'back.out(1.5)');
  const x = tall ? 70 : 150, y = tall ? 446 : 330, z = tall ? 152 : 186;
  const one = say(p, x, y, z, [[['The', 10.5], ['dot', 10.64]], [['shows', 10.96], ['you', 11.26]], [['where.', 11.44]]], '', 'rise'); one.words.forEach((e, i) => go(e, { y: 0 }, { y: -90, autoAlpha: 0 }, 11.84 + i * .025, .16, 'power2.in'));
  const two = say(p, x, tall ? 450 : 360, tall ? 204 : 270, [[['You', 12.74]], [['tap', 12.98], ['it.', 13.12]]], '', 'slam', .98);
  // the phone: no outlines, one soft shadow
  const pw = tall ? 640 : 560, px = tall ? 330 : 1190, py = tall ? 1000 : 110, ph = 1240, P = div(p, px, py, pw, ph, 'W', '', 'border-radius:84px;box-shadow:0 40px 90px rgba(190,84,0,.28);overflow:hidden');
  go(P, { y: H - py + 40, rotation: 9 }, { y: 0, rotation: 0 }, 9.98, .55, 'power4.out'); div(P, pw / 2 - 75, 30, 150, 30, 'pill', '', 'background:#FFE9A6');
  const first = div(P, 0, 0, pw, ph), second = div(P, 0, 0, pw, ph, 'W'); div(first, 52, 96, 500, 80, 'ink', 'Settings', 'font-size:66px;line-height:80px');
  const rh = 146, y0 = 204, rows = [['wifi', 'Wi-Fi', 'Y'], ['brightness', 'Display', 'O'], ['volume', 'Sound', 'Y'], ['battery', 'Battery', 'O'], ['lock', 'Lock', 'Y'], ['camera', 'Camera', 'O']].map(([i, n, k], j) => { const r = div(first, 26, y0 + j * rh, pw - 52, rh - 14, '', '', 'border-radius:40px'); div(r, 22, 18, 96, 96, 'tile ' + k, icon(i, k === 'O' ? 'W' : 'O', 62, HOLE[k]), 'border-radius:28px'); div(r, 146, 0, 340, rh - 14, 'ink', n, `font-size:54px;line-height:${rh - 18}px`); go(r, { x: 300, autoAlpha: 0 }, { x: 0, autoAlpha: 1 }, 10.14 + j * .06, .36); return r; });
  const tx = px + pw - (tall ? 120 : 108), ty = py + y0 + rh + (rh - 14) / 2; const cam = div(p, 0, 0, 0, 0);
  go(rows[1], { backgroundColor: 'rgba(255,217,59,0)' }, { backgroundColor: 'rgba(255,217,59,.42)' }, 11.25, .16);
  // the dot flies in an arc from the word to the place
  const dr = 46, sx = tall ? 716 : 925, sy = tall ? 524 : 430, D = div(p, tx - dr, ty - dr, dr * 2, dr * 2, '', '', 'z-index:3'), halo = [0, 1].map(() => div(D, 0, 0, dr * 2, dr * 2, '', '', 'border-radius:50%;background:rgba(255,154,24,.38)')), core = div(D, 0, 0, dr * 2, dr * 2, '', '', 'border-radius:50%;background:radial-gradient(circle,#FF8A00 0 52%,#fff 54%)');
  go(D, { x: sx - tx, autoAlpha: 0 }, { x: sx - tx, autoAlpha: 1 }, 10.6, .02, 'none'); go(core, { scale: 0 }, { scale: 1.25 }, 10.6, .18, 'back.out(2)'); tl.to(D, { x: 0, duration: .47, ease: 'sine.inOut' }, 10.78); tl.to(D, { y: 0, duration: .47, ease: 'back.in(1.4)' }, 10.78); gsap.set(D, { y: sy - ty }); go(core, { scale: 1.25 }, { scale: 1 }, 11.25, .16);
  halo.forEach((h, i) => { gsap.set(h, { scale: 0 }); for (const t of [11.25, 11.75, 12.25]) go(h, { scale: 1, opacity: 1 }, { scale: 2.5, opacity: 0 }, t + i * .14, .42, 'power2.out'); });
  // you tap it
  const ox = tx - px, oy = ty - py; P.style.transformOrigin = `${ox}px ${oy}px`; go(P, { scale: 1 }, { scale: 1.12 }, 11.95, .5, 'power3.inOut'); go(D, { scale: 1 }, { scale: 1.3 }, 11.95, .5, 'power3.inOut');
  go(core, { scale: 1 }, { scale: 1.5 }, 12.6, .3, 'power2.out'); go(core, { scale: 1.5 }, { scale: .62 }, 12.92, .08, 'power3.in'); go(P, { scale: 1.12 }, { scale: 1.07 }, 12.94, .06, 'power2.in'); go(P, { scale: 1.07 }, { scale: 1.12 }, 13, .3, 'back.out(3)'); go(core, { scale: .62, autoAlpha: 1 }, { scale: 2.6, autoAlpha: 0 }, 13, .18, 'power2.out');
  const wave = div(p, tx - 900, ty - 900, 1800, 1800, '', '', 'border-radius:50%;background:rgba(255,255,255,.5);z-index:2'); go(wave, { scale: .03, autoAlpha: 0 }, { scale: .03, autoAlpha: 1 }, 12.99, .01, 'none'); go(wave, { scale: .03, autoAlpha: 1 }, { scale: 1, autoAlpha: 0 }, 13, .55, 'power2.out');
  ['flower', 'leaf', 'sparkle', 'quarter', 'circle', 'pinwheel', 'clover', 'sunburst', 'hourglass', 'sparkle', 'leaf', 'flower'].forEach((n, i) => { const q = Math.PI * 2 * i / 12 + .2, s = 90 + (i % 3) * 26, e = div(p, tx - s / 2, ty - s / 2, s, s, '', shape(n, i % 2 ? 'W' : 'Y', s), 'z-index:4'), far = Math.min(tall ? 600 : 2000, 420 + (i % 4) * 130); go(e, { x: 0, y: 0, scale: 0, rotation: 0, autoAlpha: 1 }, { x: Math.cos(q) * far, y: Math.sin(q) * far, scale: 1, rotation: 200 }, 13, .5, 'power3.out'); go(e, { scale: 1 }, { scale: 0 }, 13.36 + (i % 4) * .04, .26, 'power2.in'); });
  go(second, { clipPath: `circle(0px at ${ox}px ${oy}px)` }, { clipPath: `circle(1500px at ${ox}px ${oy}px)` }, 13, .34, 'power2.in');
  div(second, 52, 96, 500, 80, 'ink', 'Text size', 'font-size:66px;line-height:80px'); const aa = div(second, 0, 210, pw, 330, 'or', 'Aa', 'text-align:center;font-size:310px;line-height:330px'); go(aa, { scale: .28 }, { scale: 1 }, 13.18, .46, 'back.out(1.6)');
  const track = div(second, 70, 600, pw - 140, 40, 'pill Y'), knob = div(second, 70, 576, 88, 88, '', '', 'border-radius:50%;background:linear-gradient(135deg,#FFB02E,#FF8A00)'); go(knob, { x: 20 }, { x: pw - 140 - 88 }, 13.18, .46, 'power3.out'); }

// ---------- 6: a wrong turn, and back (14 to 16) ----------
{ const p = $('s6'); p.classList.add('B'); stairs(p, 13.7, .4, false);
  const n = tall ? 8 : 8, main = i => S * i - 120, start = tall ? 3 : 0, J = 4, goal = 6, at = (a, b) => tall ? [b, a] : [a, b], cell = (i, j) => at(main(i), 270 * j); // i along the road, j across it
  const taken = {}, key = (i, j) => tall ? [j, i] : [i, j], roadK = i => i % 2 ? 'O' : 'Y'; for (let i = start; i < n; i++) taken[key(i, 2)] = roadK(i); taken[key(J, 3)] = roadK(J + 1);
  const rest = []; if (tall) { for (let r = 3; r < 8; r++) for (const c of [0, 1, 3]) if (!(r === J && c === 3)) rest.push([c, r]); } else for (let c = 0; c < 8; c++) if (c !== J) rest.push([c, 3]);
  const g = group(p, rest, taken); dance(g, 14, 15.9, .5, .4);
  const R = 92, band = d => `<svg viewBox="0 0 270 270" width="270" height="270"><path d="${d}" fill="none" stroke="#fff" stroke-width="${R}"/></svg>`, line = tall ? 'M135 -2V272' : 'M-2 135H272', cross = tall ? 'M-2 135H272' : 'M135 -2V272', bend = tall ? 'M135 -2V0A135 135 0 0 0 270 135H272' : 'M-2 135H0A135 135 0 0 1 135 270V272';
  const T = {}; for (let i = start; i < n; i++) { const [x, y] = cell(i, 2); T[i] = div(p, x, y, S, S, 'tile ' + roadK(i), i === goal ? '' : i > goal ? shape('leaf', 'W', 200) : band(i === J ? bend : line)); }
  const w = div(p, ...cell(J, 3), S, S, 'tile ' + roadK(J + 1), band(cross)); T[J].insertAdjacentHTML('beforeend', band(line)); const [b1, b2] = T[J].children; go(b1, { rotation: 0, scale: 1 }, { rotation: 90, scale: 0 }, 15.02, .16, 'power2.in'); go(b2, { rotation: -90, scale: 0 }, { rotation: 0, scale: 1 }, 15.14, .24, 'back.out(1.6)');
  const G = T[goal]; G.innerHTML = shape('sunburst', 'W', 216) + shape('circle', 'O', 96); go(G.children[0], { rotation: 0, scale: .62 }, { rotation: 90, scale: 1.12 }, 15.5, .4, 'back.out(2)'); go(G, { scale: 1 }, { scale: 1.22 }, 15.48, .2, 'back.out(3)'); G.style.zIndex = 2; go(G, { scale: 1.22 }, { scale: 1 }, 15.7, .2);
  // the dot rolls: straight, round the bend, and stops
  const r = 40, D = div(p, 0, 0, r * 2, r * 2, '', '', 'border-radius:50%;background:linear-gradient(135deg,#FFB02E,#FF8A00);z-index:4;margin:' + (-r) + 'px'), a = tall ? 'y' : 'x', b = tall ? 'x' : 'y', mid = 675, m0 = main(start) - (tall ? -30 : 60), mJ = main(J), dead = 945;
  gsap.set(D, { [a]: m0, [b]: mid }); const mv = (k, from, to, t, d, e) => tl.fromTo(D, { [k]: from }, { [k]: to, duration: d, ease: e, immediateRender: false }, t);
  mv(a, m0, mJ, 13.86, .3, 'none'); mv(a, mJ, mJ + 135, 14.16, .14, 'sine.out'); mv(b, mid, mid + 135, 14.16, .14, 'sine.in'); mv(b, mid + 135, dead, 14.3, .14, 'power2.out');
  for (let k = 0; k < 5; k++) tl.set(D, { [a]: mJ + 135 + (k % 2 ? -11 : 11) * (1 - k / 5) }, 14.46 + k * .045); tl.set(D, { [a]: mJ + 135 }, 14.69);
  mv(b, dead, mid + 135, 14.76, .12, 'power2.in'); mv(b, mid + 135, mid, 14.88, .14, 'sine.out'); mv(a, mJ + 135, mJ, 14.88, .14, 'sine.in'); mv(a, mJ, mJ - 40, 15.02, .06, 'power2.out'); mv(a, mJ - 40, main(goal) + 135, 15.14, .36, 'power2.inOut'); go(D, { scale: 1 }, { scale: 0 }, 15.5, .12, 'power2.in');
  const z = tall ? 190 : 214, x = tall ? 70 : 150, y = tall ? 210 : 150, q1 = say(p, x, y, z, tall ? [[['Wrong', 14.02]], [['turn?', 14.22]]] : [[['Wrong', 14.02], ['turn?', 14.22]]], '', 'slam'); go(q1, { rotation: 0, y: 0 }, { rotation: 5, y: 0 }, 14.42, .16, 'back.out(3)'); q1.style.transformOrigin = '0% 100%'; hide(q1, 14.72);
  say(p, x, y, tall ? 176 : 196, tall ? [[['It', 14.76], ['helps', 14.84]], [['you', 15.1], ['back.', 15.26]]] : [[['It', 14.76], ['helps', 14.84], ['you', 15.1], ['back.', 15.26]]], '', 'rise'); }

// ---------- 7: four things, four hits (16 to 19) ----------
{ const p = $('s7'), list = [[16, 'Wi-Fi', ['Wi-Fi'], 'B', false], [16.75, 'video', ['Video', 'calls'], 'W', true], [17.75, 'photo', ['Photos'], 'B', false], [18.5, 'mail', ['Email'], 'W', true]], P = []; p.style.background = 'none';
  const from = [{ x: W, y: 0 }, { x: 0, y: H }, { x: -W, y: 0 }, { x: 0, y: -H }];
  list.forEach(([t, ic, words, k, flip], i) => { const q = div(p, 0, 0, W, H, k, '', `z-index:${i + 1}`); P.push(q); go(q, from[i], { x: 0, y: 0 }, t - .15, .2, 'power3.out'); if (i) go(P[i - 1], { x: 0, y: 0 }, { x: -from[i].x * .35, y: -from[i].y * .35 }, t - .15, .2, 'power3.out');
    const { big, around } = block(q, flip), bk = k === 'W' ? 'O' : 'Y', g = group(q, around, bigKeys(big, bk), k === 'W' ? 'W' : 'O'); pop(g, t - .06, .014, .28); dance(g, t + .25, t + .7, .25, .6);
    const B = div(q, big[0], big[1], S * 2, S * 2, 'tile ' + bk), c = bk === 'O' ? '#fff' : '#FF8F0A', hole = HOLE[bk], s = 390; const svg = h => `<svg viewBox="0 0 100 100" width="${s}" height="${s}">${h}</svg>`;
    if (i === 0) { B.innerHTML = svg(`<circle cx="50" cy="76" r="9" fill="${c}"/>${[[24, 33, 57, 67], [44, 18.9, 43, 81.1], [64, 4.8, 29, 95.2]].map(([r, x, y, x2]) => `<path d="M${x} ${y}A${r} ${r} 0 0 1 ${x2} ${y}" fill="none" stroke="${c}" stroke-width="11.5" stroke-linecap="round"/>`).join('')}`); [...B.querySelectorAll('circle,path')].forEach((e, j) => { gsap.set(e, { svgOrigin: '50 76' }); go(e, { scale: 0 }, { scale: 1 }, t - .02 + j * .085, .26, 'back.out(1.8)'); if (j) go(e, { opacity: 1 }, { opacity: .35 }, t + .36 + j * .05, .09, 'none'); if (j) go(e, { opacity: .35 }, { opacity: 1 }, t + .45 + j * .05, .1, 'none'); }); }
    if (i === 1) { B.innerHTML = svg(`<rect x="6" y="26" width="60" height="48" rx="15" fill="${c}"/><path d="M71 44l17-11a4.500 4.500 0 0 1 7 3.800v26.400a4.500 4.500 0 0 1-7 3.800l-17-11z" fill="${c}"/><circle cx="24" cy="45" r="4.500" fill="${hole}"/><circle cx="48" cy="45" r="4.500" fill="${hole}"/><path d="M26 56a11 11 0 0 0 20 0" fill="none" stroke="${hole}" stroke-width="5.500" stroke-linecap="round"/>`); const e = B.querySelectorAll('rect,path,circle'); go(e[0], { scale: 0, transformOrigin: '50% 50%' }, { scale: 1 }, t - .02, .3, 'back.out(1.6)'); go(e[1], { x: -40 }, { x: 0 }, t + .08, .3, 'back.out(2)'); [e[2], e[3]].forEach(o => { gsap.set(o, { transformOrigin: '50% 50%' }); go(o, { scale: 0 }, { scale: 1 }, t + .2, .2, 'back.out(2)'); go(o, { scaleY: 1 }, { scaleY: .1 }, t + .5, .06); go(o, { scaleY: .1 }, { scaleY: 1 }, t + .57, .1); }); gsap.set(e[4], { transformOrigin: '50% 0%' }); go(e[4], { scale: 0 }, { scale: 1 }, t + .26, .24, 'back.out(2)'); }
    if (i === 2) { B.innerHTML = svg(`<defs><clipPath id="ph"><rect x="8" y="14" width="84" height="72" rx="17"/></clipPath></defs><rect x="8" y="14" width="84" height="72" rx="17" fill="#fff"/><g clip-path="url(#ph)"><circle cx="34" cy="38" r="10" fill="#FFC531"/><path d="M4 92L34 52a5 5 0 0 1 8 0L72 92Z" fill="${c}"/><path d="M40 92L64 60a5 5 0 0 1 8 0L98 92Z" fill="#FFB02E"/></g>`); const e = B.querySelectorAll('svg>rect,g circle,g path'); gsap.set(e[0], { transformOrigin: '50% 50%' }); go(e[0], { scale: 0, rotation: -14 }, { scale: 1, rotation: 0 }, t - .02, .28, 'back.out(1.6)'); go(e[1], { y: 60 }, { y: 0 }, t + .12, .34, 'back.out(1.6)'); go(e[2], { y: 60 }, { y: 0 }, t + .06, .3, 'power4.out'); go(e[3], { y: 60 }, { y: 0 }, t + .12, .32, 'power4.out'); }
    if (i === 3) { B.innerHTML = svg(`<rect x="6" y="22" width="88" height="60" rx="16" fill="${c}"/><path d="M22 41l28 20 28-20" fill="none" stroke="${hole}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="90" cy="24" r="13" fill="#FFD93B"/>`); const e = B.querySelectorAll('rect,path,circle'); [0, 2].forEach(j => gsap.set(e[j], { transformOrigin: '50% 50%' })); go(e[0], { scale: 0 }, { scale: 1 }, t - .02, .26, 'back.out(1.6)'); go(e[1], { y: -40, opacity: 0 }, { y: 0, opacity: 1 }, t + .08, .22, 'back.out(1.8)'); go(e[2], { scale: 0 }, { scale: 1 }, t + .22, .24, 'back.out(3)'); }
    go(B, { scale: .7, rotation: flip ? 40 : -40 }, { scale: 1, rotation: 0 }, t - .1, .34, 'back.out(1.5)');
    const z = tall ? 260 : 270, n = words.length, tw = tall ? 940 : 1000, x = tall ? 70 : flip ? 150 : 790, y = tall ? (flip ? 230 + (2 - n) * 130 : 1010) : (H - z * n) / 2 - 14; say(q, x, y, z, words.map((o, j) => [[o, t + .03 + j * .28]]), k === 'W' ? 'or' : '', 'slam', 1, 'left', tw); }); }

// ---------- 8: the line (19 to 21.5) ----------
{ const p = $('s8'); p.classList.add('B'); go(p, { clipPath: `inset(${H / 2 + 2}px 0px ${H / 2 + 2}px 0px)` }, { clipPath: 'inset(0px 0px 0px 0px)' }, 18.93, .13, 'power3.in');
  const outer = [], inner = []; for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) (tall ? (r < 2 || r > 5) : (r === 0 || r === 3)) ? outer.push([c, r]) : inner.push([c, r]);
  const all = paint([...outer, ...inner]), z = tall ? 208 : 226, box = div(p, 0, 0, W, H), g = all.slice(0, outer.length).map(([c, r, k, n]) => Object.assign(tile(box, gx(c), gy(r), S, k, n), { c, r }));
  g.forEach(e => { const top = e.r < ROWS / 2, i = tall ? e.c + e.r * .5 : e.c; go(e, { y: top ? -620 : 620 }, { y: 0 }, 18.95 + (i % 8) * .025, .36, 'power4.out'); });
  let rot = 0; for (let t = 19.5; t < 21.1; t += .5, rot += 90) g.forEach(e => { const s = e.querySelector('svg.sh'); go(s, { rotation: rot }, { rotation: rot + 90 }, t + (e.c + e.r) * .02, .34, 'power3.out'); });
  const L1 = tall ? [[['Show', 19.06]], [['the', 19.3], ['step,', 19.46]], [['learn', 20.03], ['by', 20.33]], [['doing', 20.5]]] : [[['Show', 19.06], ['the', 19.3], ['step,', 19.46]], [['learn', 20.03], ['by', 20.33], ['doing', 20.5]]];
  const y = tall ? 960 - z * 2 - 6 : 540 - z - 8, s = say(p, 0, y, z, L1, '', 'slam', 1, 'center'); go(s, { scale: 1 }, { scale: 1.05 }, 19.5, 1.6, 'none');
  const fill = all.slice(outer.length).map(([c, r, k, n]) => Object.assign(tile(p, gx(c), gy(r), S, k, n), { c, r })); fill.forEach(e => go(e, { scale: 0, rotation: 90 }, { scale: 1, rotation: 0 }, 21.06 + Math.abs(e.c + .5 - COLS / 2) * -.03 + .12 + Math.abs(e.r + .5 - ROWS / 2) * -.02 + .06, .24, 'power3.out')); }

// ---------- 9: home (21.5 to 26) ----------
{ const p = $('s9'); p.classList.add('B'); go(p, { clipPath: `circle(0px at ${W / 2}px ${H / 2}px)` }, { clipPath: `circle(${Math.hypot(W, H) / 2 + 10}px at ${W / 2}px ${H / 2}px)` }, 21.4, .22, 'power2.in');
  const y = tall ? 800 : 410, L = logo(p, tall ? 900 : 1080, y); arrive(L, 21.5);
  const g = group(p, corner, {}, 'O'); pop(g, 21.75, .06); dance(g, 22.5, 25.6, .5, .4);
  const z = tall ? 104 : 104, fy = y + (tall ? 240 : 215); say(p, 0, fy, z, [[['Free', 22.27], ['to', 22.46], ['download', 22.58]]], '', 'rise', 1.1, 'center');
  const w = tall ? 860 : 900, h = 146, pill = div(p, (W - w) / 2, fy + z * 1.1 + 52, w, h, 'pill W', 'getshowme.vercel.app', `color:#FF8A00;font-size:${tall ? 74 : 78}px;line-height:${h - 8}px;text-align:center;letter-spacing:-.02em`); go(pill, { scaleX: 0, scaleY: .3 }, { scaleX: 1, scaleY: 1 }, 23, .4, 'back.out(1.4)'); go(pill, { scale: 1 }, { scale: 1.06 }, 23.5, .12, 'power2.out'); go(pill, { scale: 1.06 }, { scale: 1 }, 23.62, .25);
  look(L, [0, 0], [-6, 30], 23.9); blink(L, 24.4); look(L, [-6, 30], [0, 0], 24.75); go(L.eye, { rotation: 0, scale: 1 }, { rotation: 360 }, 24.75, .6, 'power3.inOut'); }

defs.innerHTML = `<svg width="0" height="0"><defs>${grad('gO', '#FFBE3D', '#FF8A00')}${grad('gY', '#FFF4C2', '#FFD93B')}${[...grains].map(px => `<pattern id="n${px}" patternUnits="userSpaceOnUse" width="${30000 / px}" height="${30000 / px}"><image href="assets/speckle.png" width="${30000 / px}" height="${30000 / px}"/></pattern>`).join('')}</defs></svg>`;
window.__timelines = window.__timelines || {}; window.__timelines.main = tl;
})();
