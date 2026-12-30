// Writes Art.kt: the shapes of the pubmats and the icons of the website, as lines Android can draw.
// Run from the project folder: node android/art/make-art.js
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..', '..');
const n = v => +(+v).toFixed(2);

/* ---------- SVG paths to plain M, L, C and Z ---------- */
function arc(x1, y1, rx, ry, phi, big, sweep, x2, y2) {
  if (!rx || !ry) return [['L', x2, y2]]; phi *= Math.PI / 180; const c = Math.cos(phi), s = Math.sin(phi), dx = (x1 - x2) / 2, dy = (y1 - y2) / 2, a = c * dx + s * dy, b = -s * dx + c * dy;
  const l = a * a / rx / rx + b * b / ry / ry; if (l > 1) { rx *= Math.sqrt(l); ry *= Math.sqrt(l); }
  const k = (big === sweep ? -1 : 1) * Math.sqrt(Math.max(0, (rx * rx * ry * ry - rx * rx * b * b - ry * ry * a * a) / (rx * rx * b * b + ry * ry * a * a))), cx = k * rx * b / ry, cy = -k * ry * a / rx, mx = c * cx - s * cy + (x1 + x2) / 2, my = s * cx + c * cy + (y1 + y2) / 2;
  const t0 = Math.atan2((b - cy) / ry, (a - cx) / rx); let d = Math.atan2((-b - cy) / ry, (-a - cx) / rx) - t0; if (sweep && d < 0) d += 2 * Math.PI; if (!sweep && d > 0) d -= 2 * Math.PI;
  const m = Math.ceil(Math.abs(d) / (Math.PI / 2) - 1e-6) || 1, e = d / m, h = 4 / 3 * Math.tan(e / 4), out = [], at = (u, v) => [mx + c * rx * u - s * ry * v, my + s * rx * u + c * ry * v];
  for (let i = 0; i < m; i++) { const p = t0 + i * e, q = p + e; out.push(['C', ...at(Math.cos(p) - h * Math.sin(p), Math.sin(p) + h * Math.cos(p)), ...at(Math.cos(q) + h * Math.sin(q), Math.sin(q) - h * Math.cos(q)), ...at(Math.cos(q), Math.sin(q))]); }
  return out;
}
function plain(d) {
  const out = []; let x = 0, y = 0, sx = 0, sy = 0, last = null;
  for (const [, cmd, rest] of d.matchAll(/([MLHVCSQTAZ])([^MLHVCSQTAZ]*)/gi)) {
    const C = cmd.toUpperCase(), rel = cmd !== C, v = [];
    if (C === 'A') { const re = /\s*,?\s*([-+]?[\d.]+(?:e[-+]?\d+)?)\s*,?\s*([-+]?[\d.]+)\s*,?\s*([-+]?[\d.]+)\s*,?\s*([01])\s*,?\s*([01])\s*,?\s*([-+]?(?:\d+\.?\d*|\.\d+))\s*,?\s*([-+]?(?:\d+\.?\d*|\.\d+))/g; for (const m of rest.matchAll(re)) v.push(...m.slice(1).map(Number)); }
    else v.push(...(rest.match(/[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi) || []).map(Number));
    if (C === 'Z') { out.push(['Z']); x = sx; y = sy; last = null; continue; }
    const size = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7 }[C];
    for (let i = 0, first = true; i + size <= v.length; i += size, first = false) {
      const p = v.slice(i, i + size), ox = rel ? x : 0, oy = rel ? y : 0;
      if (C === 'M' && first) { x = p[0] + ox; y = p[1] + oy; sx = x; sy = y; out.push(['M', x, y]); last = null; }
      else if (C === 'M' || C === 'L') { x = p[0] + ox; y = p[1] + oy; out.push(['L', x, y]); last = null; }
      else if (C === 'H') { x = p[0] + ox; out.push(['L', x, y]); last = null; }
      else if (C === 'V') { y = p[0] + oy; out.push(['L', x, y]); last = null; }
      else if (C === 'C' || C === 'S') { const q = p.map((w, j) => w + (j % 2 ? oy : ox)), c = C === 'C' ? q : [...(last && last[0] === 'C' ? [2 * x - last[1], 2 * y - last[2]] : [x, y]), ...q]; out.push(['C', ...c]); last = ['C', c[2], c[3]]; x = c[4]; y = c[5]; }
      else if (C === 'Q' || C === 'T') { const q = p.map((w, j) => w + (j % 2 ? oy : ox)), [a, b, ex, ey] = C === 'Q' ? q : [...(last && last[0] === 'Q' ? [2 * x - last[1], 2 * y - last[2]] : [x, y]), ...q]; out.push(['C', x + 2 / 3 * (a - x), y + 2 / 3 * (b - y), ex + 2 / 3 * (a - ex), ey + 2 / 3 * (b - ey), ex, ey]); last = ['Q', a, b]; x = ex; y = ey; }
      else if (C === 'A') { const ex = p[5] + ox, ey = p[6] + oy; out.push(...arc(x, y, p[0], p[1], p[2], p[3], p[4], ex, ey)); x = ex; y = ey; last = null; }
    }
  }
  return out;
}
/* ---------- moving and turning ---------- */
const mul = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]], ONE = [1, 0, 0, 1, 0, 0];
const turned = t => [...(t || '').matchAll(/(\w+)\(([^)]*)\)/g)].reduce((m, [, f, a]) => { const [p, q = 0, r = 0] = a.split(/[\s,]+/).filter(Boolean).map(Number), k = p * Math.PI / 180, c = Math.cos(k), s = Math.sin(k);
  return mul(m, f === 'translate' ? [1, 0, 0, 1, p, q] : f === 'scale' ? [p, 0, 0, q || p, 0, 0] : mul(mul([1, 0, 0, 1, q, r], [c, s, -s, c, 0, 0]), [1, 0, 0, 1, -q, -r])); }, ONE);
const text = (cmds, m) => cmds.map(([c, ...v]) => c + v.map((_, i) => i % 2 ? null : n(m[0] * v[i] + m[2] * v[i + 1] + m[4]) + ' ' + n(m[1] * v[i] + m[3] * v[i + 1] + m[5])).filter(Boolean).join(' ')).join('');

const ring = (r, x = 50, y = 50) => `M${x - r} ${y}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0Z`;
const box = (x, y, w, h, r) => (r = Math.min(r, w / 2, h / 2), r ? `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z` : `M${x} ${y}H${x + w}V${y + h}H${x}Z`);

/** Each piece: f = filled, o = filled where lines cross an odd number of times (rings), s8 = a line 8 wide. h in front: cut out of what is under it. */
function icon(svg) {
  const out = [], stack = [ONE];
  for (const [, close, tag, body, self] of svg.matchAll(/<(\/?)(\w+)([^>]*?)(\/?)>/g)) {
    if (close) { if (tag === 'g') stack.pop(); continue; }
    const a = Object.fromEntries([...body.matchAll(/([\w-]+)="([^"]*)"/g)].map(m => [m[1], m[2]])), m = mul(stack[stack.length - 1], turned(a.transform)); if (tag === 'g') { stack.push(m); continue; }
    const g = k => +(a[k] || 0), d = tag === 'path' ? a.d : tag === 'circle' ? ring(g('r'), g('cx'), g('cy')) : tag === 'rect' ? box(g('x'), g('y'), g('width'), g('height'), g('rx') || g('ry')) : tag === 'ellipse' ? null : null;
    if (!d) throw Error('unknown piece ' + tag); const cmds = plain(d), k = Math.hypot(m[0], m[1]), cut = v => /hole|#fff/i.test(v || '') ? 'h' : '';
    if (a.fill !== 'none') out.push(cut(a.fill) + 'f' + text(cmds, m));
    if (a.stroke && a.stroke !== 'none') out.push(cut(a.stroke) + 's' + n((+a['stroke-width'] || 1) * k) + text(cmds, m));
  }
  return out.join('|');
}
const page = fs.readFileSync(path.join(root, 'website/index.html'), 'utf8'), ART = {};
for (const [, name, svg] of page.matchAll(/<symbol id="i-([\w-]+)" viewBox="0 0 100 100">(.*?)<\/symbol>/gs)) ART[name] = icon(svg);
// Three the website does not have
ART.mute = ART.volume.split('|')[0] + '|s8M68 38L88 62|s8M88 38L68 62'; ART.reply = 's12' + text(plain('M42 24L18 48L42 72M20 48H58A24 24 0 0 1 82 72V78'), ONE); ART.check = 's15' + text(plain('M24 52L43 70L77 33'), ONE);
Object.assign(ART, Object.fromEntries(Object.entries({
  bag: ['f' + box(16, 34, 68, 56, 14), 's8M34 40V30A16 16 0 0 1 66 30V40', 'hs7M36 54A14 13 0 0 0 64 54'],
  cart: ['s9M8 20H20L31 62H76', 'f' + 'M24 30H88Q92 30 91 34L83 58Q82 62 78 62H33Z', 'f' + ring(8, 38, 80), 'f' + ring(8, 70, 80)],
  car: ['f' + 'M24 24H76Q80 24 82 28L88 46Q94 48 94 55V74Q94 78 90 78H10Q6 78 6 74V55Q6 48 12 46L18 28Q20 24 24 24Z', 'hf' + 'M29 33H71L76 46H24Z', 'hf' + ring(5, 22, 60), 'hf' + ring(5, 78, 60), 'f' + box(12, 72, 16, 16, 5), 'f' + box(72, 72, 16, 16, 5)],
  food: ['s8M30 14V38M18 14V32A12 12 0 0 0 42 32V14M30 44V86', 's9M70 60V86', 'f' + 'M66 14Q84 20 82 58Q82 62 78 62H66Z'],
  star: ['f' + 'M50 12L61 38L89 40L67 58L74 86L50 71L26 86L33 58L11 40L39 38Z', 's8M50 12L61 38L89 40L67 58L74 86L50 71L26 86L33 58L11 40L39 38Z'],
  ticket: ['f' + box(8, 24, 84, 52, 10), 'hf' + ring(9, 8, 50), 'hf' + ring(9, 92, 50), 'hs6M62 34V38M62 48V52M62 62V66'],
  wallet: ['f' + box(10, 26, 80, 56, 12), 's8M20 26L66 16', 'hf' + box(60, 46, 34, 18, 9), 'f' + ring(4.5, 71, 55)],
  shield: ['f' + 'M50 8L86 22V48Q86 78 50 94Q14 78 14 48V22Z', 'hs9M34 50L46 62L67 38'],
  flag: ['s9M24 14V90', 'f' + 'M24 16H80Q84 16 82 20L72 36L82 52Q84 56 80 56H24Z'],
  block: ['s12' + ring(36), 's12M26 26L74 74'],
  user: ['f' + ring(20, 50, 30), 'f' + 'M14 90Q14 56 50 56Q86 56 86 90Q86 92 84 92H16Q14 92 14 90Z'],
  tv: ['f' + box(8, 18, 84, 56, 10), 's8M34 86H66', 'hf' + 'M42 34L62 46L42 58Z'],
  eye: ['f' + 'M4 50Q26 18 50 18Q74 18 96 50Q74 82 50 82Q26 82 4 50Z', 'hf' + ring(19), 'f' + ring(9)],
  pin: ['f' + 'M34 10H66L62 38Q76 44 76 58H24Q24 44 38 38Z', 's8M50 58V90'],
  game: ['f' + 'M30 26H70Q91 26 95 60Q97 80 84 80Q76 80 70 68H30Q24 80 16 80Q3 80 5 60Q9 26 30 26Z', 'hs8M33 38V56M24 47H42', 'hf' + ring(5.5, 62, 53), 'hf' + ring(5.5, 75, 41)],
  ask: ['s13M31 36Q31 17 50 17Q70 17 70 35Q70 47 58 53Q50 57 50 66', 'f' + ring(8, 50, 86)],
  turn: ['s10M22 46A29 29 0 0 1 74 34', 's10M78 54A29 29 0 0 1 26 66', 'f' + 'M84 12V42H54Z', 'f' + 'M16 88V58H46Z'],
  trophy: ['f' + 'M26 12H74V36Q74 58 50 60Q26 58 26 36Z', 's7M26 20H12Q10 42 30 46', 's7M74 20H88Q90 42 70 46', 'f' + box(45, 56, 10, 20, 2), 'f' + box(28, 74, 44, 14, 5)],
  coin: ['f' + ring(40), 'hs7' + ring(26), 'hs8M50 40V60'],
}).map(([k, v]) => [k, v.map(x => { const [, h, d] = /^(h?f|h?s[\d.]+?)(M.*)$/.exec(x); return h + text(plain(d), ONE); }).join('|')])));
// The shapes, from the videos (marketing/quiz/helpers.js)
const code = fs.readFileSync(path.join(root, 'marketing/quiz/helpers.js'), 'utf8'), SH = new Function(code.slice(code.indexOf('const ring'), code.indexOf('const defs')) + ';return SH')();
SH.half = 'M0 100A50 50 0 0 1 100 100Z'; for (const k in SH) ART['shape-' + k] = (k === 'clover' ? 'f' : 'o') + text(plain(SH[k]), ONE);

const out = `package com.showme.phone

/** The shapes of the pubmats and the icons of the website, on a 100 by 100 field. Made by android/art/make-art.js, do not edit. */
internal val ART = mapOf(
${Object.entries(ART).map(([k, v]) => `    "${k}" to "${v}",`).join('\n')}
)
`;
fs.writeFileSync(path.join(root, 'android/app/src/main/java/com/showme/phone/Art.kt'), out); fs.writeFileSync(process.argv[2] || '/dev/null', JSON.stringify(ART));
// The same drawings for the desktop app
fs.writeFileSync(path.join(root, 'src/look/art.js'), `/* The shapes of the pubmats and the icons, on a 100 by 100 field. Made by android/art/make-art.js, do not edit. */\nconst ART=${JSON.stringify(ART)};\n`); console.log(Object.keys(ART).length, 'pieces,', out.length, 'letters');
