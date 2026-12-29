// One quiz video, 1080x1920, drawn from window.PLAN (made by build.py). Words stay clear of the top, the bottom and the right edge, where Instagram and Facebook put their buttons.
(() => {
/*HELPERS*/
const P = PLAN, T = P.T, { R, E } = T, ORANGE = '#FF8A00', two = P.a.length === 2;
const p = $('s1'); p.classList.add('G' + P.lay);
// ---------- the wall of squares, with the big picture ----------
const wallBox = div(p, 0, 0, W, 1000), hc = P.lay, K = P.n % 2 ? 'W' : 'Y', y0 = -80, taken = {};
for (const i of [0, 1]) for (const j of [1, 2]) taken[[hc + i, j]] = K;
const cells = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) if (!taken[[c, r]]) cells.push([c, r]);
const small = paint(cells, taken, 'O').map(([c, r, k, n]) => Object.assign(tile(wallBox, S * c, y0 + S * r, S, k, n), { c, r, k }));
const count = small.find(e => e.r === 2 && e.c === (hc === 0 ? 3 : hc === 2 ? 0 : P.n % 4 < 2 ? 0 : 3)), rest = small.filter(e => e !== count);
const C = K === 'W' ? { k: '#fff', a: 'url(#gY)', b: '#FFEDB0', c: '#FFC62A', t: '#fff' } : { k: '#FFE98E', a: '#fff', b: '#fff', c: '#fff', t: '#FFF3CC' };
const hero = div(wallBox, S * hc, y0 + S, S * 2, S * 2, 'tile ' + K, `<svg viewBox="0 0 100 100" width="430" height="430" style="overflow:visible">${HERO[P.hero].draw(C)}</svg>`, 'z-index:2');
const q1 = s => hero.querySelector(s); q1.all = s => [...hero.querySelectorAll(s)];
small.forEach((e, i) => go(e, { scale: .93 }, { scale: 1 }, 0, .4 + (i % 3) * .08, 'back.out(1.6)')); go(hero, { scale: .95 }, { scale: 1 }, 0, .45, 'back.out(1.6)');
HERO[P.hero].play(q1, 0, R); dance(rest, .5, T.c, .5, .45); dance([count], .5, T.c - .3, 1, 1);
const qEnd = T.q[1], mv = T.a[0][0] - .42; go(wallBox, { y: 0 }, { y: -190 }, mv, .5, 'power3.inOut');
// 3, 2, 1 in one of the squares
const cs = count.querySelector('svg'); hide(cs, T.c); [3, 2, 1].forEach((n, i) => { const b = document.createElement('b'); b.className = 'num'; b.textContent = n; b.style.cssText = `font-size:215px;color:${ORANGE}`; count.appendChild(b); show(b, T.c + i * .5); hide(b, T.c + (i + 1) * .5); go(b, { scale: 1.7, rotation: -14 }, { scale: 1, rotation: 0 }, T.c + i * .5, .28); });
const sp = document.createElement('div'); sp.style.gridArea = '1/1'; sp.innerHTML = shape('sunburst', 'O', 200); count.appendChild(sp); show(sp, R); go(sp, { scale: 0, rotation: -120 }, { scale: 1, rotation: 0 }, R, .5, 'back.out(1.8)');
dance([...rest], R, E, .5, .6); go(sp, { rotation: 0 }, { rotation: 360 }, R + .6, 3, 'none');
// a row of squares along the bottom, under the buttons of the apps
const foot = paint([[0, 0], [1, 0], [2, 0], [3, 0]], {}, 'O').map(([c, r, k, n], i) => tile(p, S * c, 1650, S, k === 'O' ? 'Y' : k, n)); foot.forEach((e, i) => { if (i && foot[i - 1].classList.contains('Y') && e.classList.contains('Y')) { e.className = 'a tile W'; e.innerHTML = shape(pick(['circle', 'leaf', 'flower', 'clover']), 'O', S * .74); } });
foot.forEach((e, i) => go(e, { scale: .93 }, { scale: 1 }, .1 + i * .07, .4, 'back.out(1.3)')); dance(foot, 1, E, .5, .5);
// ---------- the question ----------
const LH = 1.04, h1 = P.z1 * LH * P.q.length, h2 = P.z2 * LH * P.q.length, k = P.z2 / P.z1, qy1 = 1195 - h1 / 2, qy2 = 752 - h2 / 2;
const qb = div(p, 70, qy1, 960, h1, '', '', `font-size:${P.z1}px;transform-origin:0 0`), words = [];
P.q.forEach((l, i) => { const L = document.createElement('span'); L.className = 'line'; L.style.height = P.z1 * LH + 'px'; qb.appendChild(L); l.split(' ').forEach((w, j, a) => { const s = document.createElement('span'); s.className = 'w'; s.textContent = w + (j < a.length - 1 ? ' ' : ''); L.appendChild(s); words.push(s); }); go(L, { x: 26 + i * 12 }, { x: 0 }, 0, .35 + i * .06, 'back.out(1.6)'); });
{ const len = words.map(w => w.textContent.length + 1.5), sum = len.reduce((a, b) => a + b), d = T.q[1] - T.q[0] - .1; let a = 0; words.forEach((w, i) => { const t = T.q[0] + .1 + d * a / sum; a += len[i]; gsap.set(w, { transformOrigin: '50% 80%' }); if (t > .35) { go(w, { y: 0, scale: 1 }, { y: -.13 * P.z1, scale: 1.07 }, t - .05, .09, 'power2.out'); go(w, { y: -.13 * P.z1, scale: 1.07 }, { y: 0, scale: 1 }, t + .05, .22, 'power2.in'); } }); }
go(qb, { y: 0, scale: 1 }, { y: qy2 - qy1, scale: k }, mv + .03, .5, 'power3.inOut');
// ---------- the answers ----------
const X = 70, CW = 890, RH = 156, RP = 180, Y0 = 968, INK = '#4A2E0A', rows = [], spots = [];
const mark = ok => ok ? '<path d="M20 53l21 21 40-46" fill="none" stroke="currentColor" stroke-width="17" stroke-linecap="round" stroke-linejoin="round"/>' : '<path d="M26 26l48 48M74 26l-48 48" fill="none" stroke="currentColor" stroke-width="17" stroke-linecap="round"/>';
const card = (y, h, letter, text, kind) => { const c = div(p, X, y, CW, h, 'W', '', 'overflow:hidden;box-shadow:0 14px 34px rgba(176,76,0,.16)'); const l = div(c, 0, 0, RH, RH, 'tile ' + kind, letter); div(c, RH + 38, 0, CW - RH - 60, RH, '', text, `font-size:${two ? 96 : P.za}px;line-height:${RH - 6}px;white-space:nowrap;color:${INK}`); c.letter = l; return c; };
const kindOf = i => 'YOY'[i], ink = kd => kd === 'O' ? '#fff' : ORANGE;
if (!two) P.a.forEach((t, i) => { const y = Y0 + RP * i, c = card(y, RH, `<b class="num" style="font-size:112px;color:${ink(kindOf(i))}">${'ABC'[i]}</b>`, t, kindOf(i)), s = T.a[i][0]; go(c, { x: 1060 }, { x: 0 }, s - .16, .34, 'power4.out'); go(c.letter, { rotation: -180, scale: .3 }, { rotation: 0, scale: 1 }, s - .05, .4, 'back.out(1.5)'); go(c, { scale: 1 }, { scale: 1.035 }, s + .2, .1); go(c, { scale: 1.035 }, { scale: 1 }, s + .32, .3); rows.push(c); spots.push([X + CW + 8, y + RH / 2]); });
else P.a.forEach((t, i) => { const w = 430, x = X + i * 460, y = Y0 + 10, ok = t === 'True', c = div(p, x, y, w, 440, i ? 'Y' : 'W', `<svg viewBox="0 0 100 100" width="210" height="210" style="position:absolute;left:110px;top:50px;color:${ORANGE}">${mark(ok)}</svg><div style="position:absolute;left:0;right:0;top:288px;text-align:center;font-size:116px;color:${INK}">${t}</div>`), s = T.a[i][0]; go(c, { y: 1040, rotation: i ? 14 : -14 }, { y: 0, rotation: 0 }, s - .2, .4, 'back.out(1.2)'); go(c.firstChild, { scale: 0, rotation: -90 }, { scale: 1, rotation: 0 }, s + .02, .4, 'back.out(1.8)'); rows.push(c); spots.push([x + w - 34, y + 34]); });
// ---------- the Showme dot looks for the answer ----------
const D = 92, dot = div(p, -D / 2, -D / 2, D, D, '', '', 'z-index:6'), halo = div(dot, -20, -20, D + 40, D + 40, '', '', 'border-radius:50%;background:rgba(255,255,255,.62)'), core = div(dot, 0, 0, D, D, '', '', 'border-radius:50%;background:radial-gradient(circle at 34% 30%,#FFB13A,#FF7A00 72%)');
gsap.set(dot, { x: 1200, y: 900 }); { const n = rows.length, way = []; let c = 0; for (let t = T.c - .25; t < R - .05; t += .25) way.push([t, c++ % n]); used.add(core); let from = [1300, 860], last = way[way.length - 1]; if (last[1] === P.ok) last[1] = (P.ok + 1) % n; if (way.length > 1 && way[way.length - 2][1] === last[1]) way.splice(way.length - 2, 1);
  const hop = (a, b, t, d, high) => { go(dot, { x: a[0] }, { x: b[0] }, t, d, 'none'); const m = Math.min(a[1], b[1]) - high; tl.fromTo(dot, { y: a[1] }, { y: m, duration: d * .45, ease: 'power2.out', immediateRender: false }, t); tl.fromTo(dot, { y: m }, { y: b[1], duration: d * .55, ease: 'power2.in', immediateRender: false }, t + d * .45); go(core, { scaleX: 1.3, scaleY: .74 }, { scaleX: 1, scaleY: 1 }, t + d, .16); };
  way.forEach(([t, i]) => { hop(from, spots[i], t - .02, .2, 46); go(rows[i], { scale: 1.03 }, { scale: 1 }, t + .18, .2); from = spots[i]; }); hop(from, spots[P.ok], R - .24, .24, 90); }
beat2(R + .5, E - .1, t => go(halo, { scale: 1.25 }, { scale: 1 }, t, .45, 'power2.out')); go(halo, { scale: 1.8 }, { scale: 1 }, R, .4);
function beat2(a, b, f) { for (let t = a; t < b; t += .5) f(t); }
// ---------- the answer ----------
const bigH = RH + 40 + P.fact.length * 90 + 44, win = rows[P.ok], [sx, sy] = spots[P.ok];
rows.forEach((c, i) => { if (i === P.ok) return; if (two) go(c, { scale: 1, autoAlpha: 1, rotation: 0 }, { scale: 0, autoAlpha: 0, rotation: 40 }, R + .02, .3, 'power2.in'); else go(c, { x: 0, autoAlpha: 1 }, { x: -1100, autoAlpha: 1 }, R + .02 + i * .04, .3, 'power2.in'); });
for (let i = 0; i < 16; i++) { const q = i / 16 * Math.PI * 2 + rnd(), far = 260 + rnd() * 260, z = 46 + rnd() * 44, e = div(p, sx - z / 2, sy - z / 2, z, z, '', shape(pick(['circle', 'sparkle', 'flower', 'leaf', 'quarter', 'sunburst']), 'WYW'[i % 3], z), 'z-index:5'); gsap.set(e, { autoAlpha: 0 }); tl.set(e, { autoAlpha: 1 }, R); go(e, { x: 0, y: 0, scale: .3, rotation: 0 }, { x: Math.cos(q) * far, y: Math.sin(q) * far, scale: 1, rotation: 240 * (i % 2 ? 1 : -1) }, R, .6, 'power3.out'); go(e, { scale: 1 }, { scale: 0 }, R + .5, .3, 'power2.in'); }
let box = win; go(win, { scale: 1.1 }, { scale: 1 }, R, .35, 'back.out(2)');
if (two) { const i = P.ok, m = R + .62; go(win, { scale: 1, autoAlpha: 1 }, { scale: .5, autoAlpha: 0 }, m, .16, 'power2.in'); box = card(Y0, bigH, `<svg viewBox="0 0 100 100" width="104" height="104" style="color:#fff">${mark(P.a[i] === 'True')}</svg>`, P.a[i], 'O'); gsap.set(box, { transformOrigin: `${i ? 78 : 26}% 40%` }); show(box, m + .1); go(box, { scale: .5 }, { scale: 1 }, m + .1, .35, 'back.out(1.4)'); go(dot, { x: sx }, { x: X + CW + 8 }, m, .4, 'power3.inOut'); go(dot, { y: sy }, { y: Y0 + RH / 2 }, m, .4, 'power3.inOut'); }
else { const y = Y0 + RP * P.ok; gsap.set(win, { zIndex: 4 }); go(win, { height: RH }, { height: bigH }, R + .45, .4, 'back.out(1.2)'); if (P.ok) { go(win, { y: 0 }, { y: Y0 - y }, R + .3, .4, 'power3.inOut'); go(dot, { y: sy }, { y: Y0 + RH / 2 }, R + .3, .4, 'power3.inOut'); } go(win.letter, { rotation: 0 }, { rotation: 360 }, R, .6, 'back.out(1.4)'); }
P.fact.forEach((l, i) => { const e = div(box, 44, RH + 38 + i * 90, CW - 60, 90, '', l, `font-size:${P.zf}px;line-height:86px;white-space:nowrap;color:#8A4300`), len = T.fact[1] - T.fact[0], t = T.fact[0] - .05 + i * len * .46; go(e, { y: 60, autoAlpha: 0 }, { y: 0, autoAlpha: 1 }, t, .3, 'power4.out'); });
go(p, { scale: 1 }, { scale: 1.03 }, R, E - R, 'none');
// ---------- the end ----------
{ const e = $('s2'); e.classList.add('B'); stairs(e, E - .35, .45, P.n % 2 === 0); const g = group(e, [[0, 7], [1, 7], [0, 6], [3, 0], [2, 0], [3, 1]], {}, 'O'); pop(g, E - .05, .05); dance(g, E + .75, T.dur - .1, .5, .5);
  const L = logo(e, 880, 760); arrive(L, E); blink(L, E + 1.3); look(L, [0, 0], [-10, 26], E + 1.6); look(L, [-10, 26], [0, 0], E + 2.5);
  say(e, 0, 930, 112, [[['Show', E + .52], ['the', E + .76], ['step,', E + .92]], [['learn', E + 1.52], ['by', E + 1.8], ['doing', E + 1.98]]], '', 'rise', 1.1, 'center');
  const pl = div(e, 210, 1240, 660, 136, 'pill W', 'Did you get it?', `color:${ORANGE};font-size:78px;line-height:126px;text-align:center`); go(pl, { scaleX: 0, scaleY: .3 }, { scaleX: 1, scaleY: 1 }, E + 2.3, .35, 'back.out(1.5)'); }
defs.innerHTML = `<svg width="0" height="0"><defs>${grad('gO', '#FFBE3D', '#FF8A00')}${grad('gY', '#FFF4C2', '#FFD93B')}${[...grains].map(px => `<pattern id="n${px}" patternUnits="userSpaceOnUse" width="${30000 / px}" height="${30000 / px}"><image href="assets/speckle.png" width="${30000 / px}" height="${30000 / px}"/></pattern>`).join('')}</defs></svg>`;
window.__timelines = window.__timelines || {}; window.__timelines.main = tl;
})();
