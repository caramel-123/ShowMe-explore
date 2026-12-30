/* Drawings, squares and the logo with the moving eye, for every window of the Mac app. Needs art.js. */
let artNo = 0;
/** One drawing. ink: O orange, W white, D dark. Pieces with "h" are cut out of what is under them. */
function pic(name, ink = 'O') {
  const id = 'a' + (++artNo), text = ART[name];
  if (!text) return '';
  const body = text.split('|').map(t => {
    const m = /^(h?)([fos])([\d.]*)(M.*)$/.exec(t), c = m[1] ? '#000' : '#fff';
    return m[2] === 's' ? `<path d="${m[4]}" fill="none" stroke="${c}" stroke-width="${m[3]}" stroke-linecap="round" stroke-linejoin="round"/>` : `<path d="${m[4]}" fill="${c}"${m[2] === 'o' ? ' fill-rule="evenodd"' : ''}/>`;
  }).join('');
  const fill = ink === 'W' ? '#fff' : ink === 'D' ? '#2e2415' : `url(#${id}g)`;
  return `<svg class="art" viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFA82E"/><stop offset="1" stop-color="#FF8A00"/></linearGradient><mask id="${id}" maskUnits="userSpaceOnUse" x="-5" y="-5" width="110" height="110">${body}</mask></defs><rect x="-5" y="-5" width="110" height="110" fill="${fill}" mask="url(#${id})"/></svg>`;
}
/** A small square with a drawing on it; two in turn are never the same color. */
const chip = (name, kind, px) => `<span class="chip k${kind}"${px ? ` style="width:${px}px;height:${px}px;border-radius:${Math.round(px / 4)}px"` : ''}>${pic(name, kind === 'O' ? 'W' : 'O')}</span>`;
/** The staircase of the pubmats. Each square: column, row, color, shape, ink. */
function stairs(el, px, rows = 3) {
  const S = [[3, 1, 'Y', 'flower', 'O'], [2, 2, 'O', 'sunburst', 'W'], [3, 2, 'W', 'eye', 'O'], [1, 3, 'Y', 'leaf', 'O'], [2, 3, 'W', 'clover', 'O'], [3, 3, 'O', 'ring', 'W']].filter(s => s[1] > 3 - rows);
  el.style.cssText = `grid-template:repeat(${rows},${px}px)/repeat(3,${px}px)`;
  el.innerHTML = S.map(([c, r, k, s, ink]) => `<i class="k${k}" style="grid-area:${r - 3 + rows}/${c}"><span style="width:${s === 'eye' ? 62 : 72}%;height:${s === 'eye' ? 62 : 72}%">${pic('shape-' + s, ink)}</span></i>`).join('');
}
/** The logo. Its dot looks around like an eye. */
const logo = (id, cls = '') => `<svg class="logo ${cls}" aria-hidden="true" viewBox="28 28 200 200"><defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="59.4" y1="49.6" x2="206.4" y2="216.2"><stop offset="0" stop-color="#FFD60A"/><stop offset="1" stop-color="#FF8A00"/></linearGradient></defs><path d="M30 128a98 98 0 1 1 196 0a98 98 0 1 1-196 0ZM70 128a58 58 0 1 0 116 0a58 58 0 1 0-116 0Z" fill="url(#${id})" fill-rule="evenodd"/><circle class="eye" cx="142" cy="114" r="22" fill="url(#${id})"/></svg>`;
function liveEyes() {
  document.querySelectorAll('.eye').forEach(e => {
    const P = [[0, 0], [-33, 6], [-30, 27], [-6, 34], [9, 17], [-14, -9], [-14, 14]]; let i = 0;
    const look = () => { if (e.dataset.spin) { setTimeout(look, 900); return; } if (!document.hidden && !matchMedia('(prefers-reduced-motion:reduce)').matches) { i = (i + 1 + Math.floor(Math.random() * (P.length - 1))) % P.length; e.style.transform = `translate(${P[i][0]}px,${P[i][1]}px)`; } else e.style.transform = ''; setTimeout(look, 1300 + Math.random() * 1700); };
    setTimeout(look, 1200);
  });
}
/** The apps and topics, in the order of the first page. */
const TOPICS = [
  { id: 'mac', name: 'My Mac', art: 'settings', has: g => !g.group || g.group === 'everyday' },
  { id: 'messenger', name: 'Messenger', art: 'chat', logo: true },
  { id: 'facebook', name: 'Facebook', art: 'thumb', logo: true },
  { id: 'youtube', name: 'YouTube', art: 'play', logo: true },
  { id: 'gmail', name: 'Gmail', art: 'mail', logo: true },
  { id: 'shopee', name: 'Shopee', art: 'bag', logo: true },
  { id: 'grab', name: 'Grab', art: 'car', logo: true },
  { id: 'security', name: 'Security', art: 'shield' },
  { id: 'vibe', name: 'Build an app', art: 'star', pro: true },
];
/** The picture of an app: its real logo (look/logos, the icons of the App Store), or one of our drawings. */
const face = t => t.logo ? `<span class="chip logoapp"><img src="look/logos/${t.id}.png" alt="" draggable="false"></span>` : chip(t.art, 'O');
const inTopic = (t, g) => t.has ? t.has(g) : g.group === t.id;
/** A drawing for each guide. */
const GUIDE_ART = { wifi: 'wifi', bt: 'ears', battery: 'battery', bright: 'brightness', text: 'letters', zoom: 'search', volume: 'volume', notif: 'bell', dark: 'moon', storage: 'trash', update: 'down', time: 'clock', lang: 'globe', lock: 'lock', loc: 'place', wall: 'photo', mouse: 'pin',
  sec_lock: 'lock', sec_finger: 'user', sec_2fa: 'shield', sec_calls: 'block', sec_apps: 'down', sec_perm: 'eye', sec_pass: 'lock', sec_update: 'turn', sec_find: 'place', sec_bank: 'wallet', vibe_intro: 'ask', vibe_todo: 'check', vibe_site: 'globe', vibe_calc: 'add',
  ms_video: 'video', ms_voice: 'call', ms_answer: 'bell', ms_send: 'send', ms_photo: 'photo', ms_find: 'search', ms_reply: 'reply', ms_group: 'family', ms_media: 'photo', ms_smiley: 'smile', ms_react: 'heart', ms_unsend: 'trash',
  fb_photo: 'photo', fb_write: 'pen', fb_like: 'thumb', fb_comment: 'chat', fb_share: 'reply', fb_bday: 'cake', fb_add: 'add', fb_accept: 'check', fb_pic: 'user', fb_delete: 'trash',
  yt_find: 'search', yt_pause: 'pause', yt_full: 'full', yt_cc: 'words', yt_loud: 'volume', yt_back: 'back', yt_slow: 'clock', yt_skip: 'skip', yt_sub: 'bell', yt_again: 'turn', yt_share: 'send',
  gm_read: 'mail', gm_reply: 'reply', gm_new: 'pen', gm_open: 'clip', gm_save: 'down', gm_photo: 'photo', gm_find: 'search', gm_fwd: 'send', gm_del: 'trash', gm_undel: 'turn' };
/** Shorter names for the lists. */
const SHORT = { sec_lock: 'Turn on a screen lock', sec_2fa: 'Turn on login codes (2FA)', sec_perm: 'See who uses my camera', sec_apps: 'Block unknown apps', sec_calls: 'Block unknown callers', sec_pass: 'Make a strong password', sec_update: 'Update to stay safe', sec_find: 'Turn on Find My', sec_bank: 'Lock my banking apps', sec_finger: 'Add my fingerprint' };
const nameOf = g => SHORT[g.id] || g.name;
/** Inside the list of an app: "Block someone in Gmail" is just "Block someone". */
const nameIn = g => g.id === 'yt_upload' ? g.name : nameOf(g).replace(/ (in|on|of) (Messenger|Facebook|YouTube|Gmail|Shopee)$/, '');
/** The long lists say the drawing themselves. */
const artOf = g => g.art || GUIDE_ART[g.id] || 'star';
