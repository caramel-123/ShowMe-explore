// Taken from ../motion/film.js, so both kinds of video share the same shapes, words and logo. Change it there and run make_helpers in render.sh.
const root = document.getElementById('root'), W = +root.dataset.width, H = +root.dataset.height, tall = H > W, S = 270, COLS = tall ? 4 : 8, ROWS = tall ? 8 : 4;
const gx = c => tall ? S * c : S * c - 120, gy = r => tall ? S * r - 120 : S * r, $ = id => document.getElementById(id);
let seed = 11 + PLAN.n * 97; const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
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
