// Showme website. The page reads fine without this file; it adds the live toys, the Ask bar, the practice phone, the shapes you can throw, and the quiz.
(() => {
  'use strict';
  const root = document.documentElement, $ = (q, e = document) => e.querySelector(q), $$ = (q, e = document) => [...e.querySelectorAll(q)];
  root.classList.add('js');
  const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const icon = id => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), u = document.createElementNS('http://www.w3.org/2000/svg', 'use'); s.setAttribute('aria-hidden', 'true'); u.setAttribute('href', '#i-' + id); s.append(u); return s; };
  const plain = html => html.replace(/<[^>]+>/g, ''), pick = a => a[Math.random() * a.length | 0], clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const S = window.Scenes, wants = matchMedia('(prefers-reduced-motion: reduce)');
  let calm = wants.matches, live = false; try { live = !!S && Toys.start(); } catch { live = false; }
  try { if (localStorage.getItem('calm') === '1') calm = true; } catch { /* private window */ }
  const scene = (name, ...a) => { if (!live) return null; try { return S[name](...a); } catch (e) { console.error(name, e); return null; } };
  const seen = (el, fn, o) => new IntersectionObserver(es => fn(es[es.length - 1].isIntersecting, es[es.length - 1]), o).observe(el);

  /* menu on small screens */
  const menu = $('#menu'), menuButton = $('.menu-button');
  const openMenu = on => { menu.classList.toggle('open', on); menuButton.setAttribute('aria-expanded', on); menuButton.textContent = on ? 'Close' : 'Menu'; };
  menuButton.addEventListener('click', () => openMenu(!menu.classList.contains('open')));
  menu.addEventListener('click', e => { if (e.target.closest('a')) openMenu(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('open')) { openMenu(false); menuButton.focus(); } });

  /* reading out loud, only when asked */
  const canTalk = 'speechSynthesis' in window; let talking = 0;
  function talk(lines, each = () => {}) {
    if (!canTalk) return; speechSynthesis.cancel(); const me = ++talking; let i = 0;
    const next = () => { if (me !== talking) return; if (i >= lines.length) { each(-1); return; } const u = new SpeechSynthesisUtterance(lines[i]); u.lang = 'en-US'; u.rate = .95; each(i++); u.onend = u.onerror = next; speechSynthesis.speak(u); }; next();
  }
  const hush = () => { talking++; if (canTalk) speechSynthesis.cancel(); };

  /* the logo eyes look at the pointer and blink */
  const eyes = $$('.eye,.o');
  addEventListener('pointermove', e => {
    if (calm) return;
    for (const eye of eyes) { const b = eye.getBoundingClientRect(); if (b.bottom < 0 || b.top > innerHeight) continue; const x = e.clientX - b.left - b.width / 2, y = e.clientY - b.top - b.height / 2, d = Math.hypot(x, y) || 1, k = Math.min(1, d / 120); eye.style.setProperty('--ex', (x / d * k).toFixed(2)); eye.style.setProperty('--ey', (y / d * k).toFixed(2)); }
  }, { passive: true });
  setInterval(() => { if (calm || document.hidden) return; eyes.forEach(e => e.classList.add('shut')); setTimeout(() => eyes.forEach(e => e.classList.remove('shut')), 130); }, 4300);

  /* tiles turn when you touch them, and now and then on their own */
  const turn = t => { t.n = (t.n || 0) + 1; t.style.setProperty('--turn', t.n); }, tiles = $$('[data-turn]');
  tiles.forEach(t => { t.addEventListener('pointerenter', () => calm || turn(t)); t.addEventListener('click', () => turn(t)); });
  setInterval(() => { if (calm || document.hidden) return; const near = tiles.filter(t => { const b = t.getBoundingClientRect(); return b.bottom > 0 && b.top < innerHeight; }); if (near.length) turn(pick(near)); }, 1700);

  /* the hanging shapes dip when the pointer passes */
  const hang = $$('.awning i'); $('.awning').addEventListener('pointermove', e => { if (calm) return; hang.forEach(h => { const b = h.getBoundingClientRect(), d = Math.abs(e.clientX - b.left - b.width / 2) / b.width; h.style.setProperty('--pull', Math.max(0, 1 - d / 1.8) * b.width * .55 + 'px'); }); });
  $('.awning').addEventListener('pointerleave', () => hang.forEach(h => h.style.setProperty('--pull', '0px')));

  /* ---------- asking: the same search and the same steps as the app ---------- */
  const SKIP = new Set('how the and can want with you what for are adjust change make turn set fix phone help please need paano ang mga yung cant dont not working too put get use'.split(' '));
  const tokens = t => t.toLowerCase().replaceAll('wi-fi', 'wifi').replace(/['’]/g, '').split(/[^\p{L}\p{N}]+/u).filter(w => w.length > 2);
  const apart = (a, b) => { let p = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const n = [i]; for (let j = 1; j <= b.length; j++) n[j] = Math.min(p[j] + 1, n[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = n; } return p[b.length]; };
  const near = (w, x) => x === w ? 3 : w.length >= 4 && (x.startsWith(w) || (x.length >= 4 && w.startsWith(x))) ? 2 : w.length >= 4 && x.length >= 4 && apart(w, x) <= (w.length >= 7 ? 2 : 1) ? 2 : 0;
  const best = (w, list) => Math.max(0, ...list.map(x => near(w, x)));
  const ranked = t => { const all = tokens(t), some = all.filter(w => !SKIP.has(w)), w = some.length ? some : all; return w.length ? GUIDES.map(g => [g, w.reduce((n, x) => n + Math.max(best(x, tokens(g.name)) * 2, best(x, tokens(g.about + ' ' + g.words))), 0)]).filter(r => r[1] > 0).sort((a, b) => b[1] - a[1]) : []; };
  const SHAPE = ['sun clover', 'orange flower', 'sun circle', 'orange clover', 'sun flower', 'orange circle', 'sun clover'];
  function answer(box, g) {
    hush(); const list = make('ol'); g.steps.forEach((s, i) => { const li = make('li', { className: 'in' }, make('b', { className: 's ' + SHAPE[i % SHAPE.length], textContent: i + 1 }), make('span', { innerHTML: s })); li.style.setProperty('--i', i); list.append(li); });
    const card = make('div', { className: 'answer-card' }, make('p', { className: 'from', textContent: g.app === 'Settings' ? 'In your phone’s Settings' : 'In ' + g.app }), make('h3', { textContent: g.name }), list);
    const after = make('p', { className: 'after' }); if (canTalk) { const b = make('button', { type: 'button', className: 'pill' }, icon('volume'), 'Read it to me'); b.addEventListener('click', () => { talk(g.steps.map(plain), i => $$('li', list).forEach((li, n) => { li.classList.toggle('now', n === i); })); }); after.append(b); }
    after.append(make('a', { className: 'link', href: '#download', textContent: 'See it with the dot, in the app' })); if (box === heroAnswer) after.append(again()); card.append(after); box.replaceChildren(card); box.hidden = false;
  }
  const again = () => { const b = make('button', { type: 'button', className: 'link plain', textContent: 'Ask something else' }); b.addEventListener('click', () => { q.value = ''; clear(); q.focus(); }); return b; };
  const bar = $('.ask-bar'), q = $('#q'), heroAnswer = $('#hero-answer'), tries = $('.tries'), lead = $('.hero-lead'), heroGo = $('.hero .actions'); bar.hidden = tries.hidden = false;
  const open = on => { lead.hidden = tries.hidden = heroGo.hidden = on; heroAnswer.hidden = !on; }, clear = () => { open(false); hush(); };
  const choices = (words, list) => { const row = make('div', { className: 'choices' }); list.forEach(g => { const b = make('button', { type: 'button', textContent: g.name }); b.addEventListener('click', () => { q.value = g.name; answer(heroAnswer, g); hero?.found(true); $('button', heroAnswer)?.focus({ preventScroll: true }); }); row.append(b); }); heroAnswer.replaceChildren(make('div', { className: 'answer-card' }, make('h3', { textContent: words }), row)); heroAnswer.hidden = false; };
  function ask(text) {
    const r = ranked(text); if (!text.trim()) { clear(); q.focus(); return; } hush(); open(true);
    if (!r.length) { choices('We don’t have that one yet. Try one of these.', ['text', 'wifi', 'video-call'].map(id => GUIDES.find(g => g.id === id))); hero?.found(false); return; }
    const top = r.filter(x => x[1] === r[0][1]); if (top.length > 1) { choices('Which one do you mean?', top.slice(0, 4).map(x => x[0])); hero?.found(false); return; }
    answer(heroAnswer, r[0][0]); hero?.found(true);
  }
  bar.addEventListener('submit', e => { e.preventDefault(); ask(q.value); });
  q.addEventListener('input', () => { if (!q.value) clear(); });
  tries.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { q.value = b.textContent; ask(b.textContent); } });
  { // the box types its own examples until you use it
    const LINES = ['Make the letters bigger', 'lakas ng tunog', 'Skip an ad', 'Post a photo', 'wifi', 'Reply to one message', 'Free up space']; let n = 0, i = LINES[0].length, wait = 24, back = true;
    setInterval(() => { if (calm || document.hidden || document.activeElement === q || q.value) return; if (wait-- > 0) return; const w = LINES[n]; if (back) { i--; if (i <= 0) { back = false; n = (n + 1) % LINES.length; wait = 4; } } else if (++i >= LINES[n].length) { back = true; wait = 28; } q.placeholder = (back ? w : LINES[n]).slice(0, Math.max(0, i)) || ' '; }, 70);
  }

  /* ---------- first screen ---------- */
  const hero = scene('hero', $('.hero')), toyBar = $('.toy-bar'), dance = $('.dance'), calmButton = $('.calm');
  if (hero) { toyBar.hidden = false; dance.addEventListener('click', () => { const on = dance.getAttribute('aria-pressed') !== 'true'; dance.setAttribute('aria-pressed', on); dance.textContent = on ? 'Stop dancing' : 'Make them dance'; if (on && calm) setCalm(false); hero.dance(on); }); }
  function setCalm(on) { calm = on; root.classList.toggle('still', on); calmButton.setAttribute('aria-pressed', on); calmButton.textContent = on ? 'Let them move' : 'Stop the moving'; if (live) S.setCalm(on); pit(); try { localStorage.setItem('calm', on ? '1' : '0'); } catch { /* private window */ } }
  calmButton.addEventListener('click', () => setCalm(!calm));

  /* ---------- practice phone: follow the dot, make the page's letters bigger ---------- */
  const helper = scene('helper', $('.try-grid')), phone = $('.phone'), say = $('.say'), num = $('.num'), size = $('#size'), reset = $('.reset'), dot = make('i', { className: 'dot' });
  const STEP = { home: ['1', 'Tap <b>Settings</b>.'], settings: ['2', 'Tap <b>Display</b>.'], wrong: ['2', 'Not this page. <b>Go back</b>.'], display: ['3', 'Drag it to the <b>right</b>.'], done: ['✓', 'You did it! Much <b>bigger</b>.'] };
  const tell = key => { const [n, words] = STEP[key]; if (say.innerHTML !== words) { num.textContent = n; say.innerHTML = words; } };
  const pulse = () => dot.getAnimations().forEach(a => { a.cancel(); a.play(); }), move = c => { phone.classList.remove('won', 'nope'); void phone.offsetWidth; phone.classList.add(c); };
  let won = false;
  function show(name, keyboard) {
    $$('.screen', phone).forEach(s => { s.hidden = s.dataset.screen !== name; }); const target = $(`.screen[data-screen=${name}] [data-target]`, phone);
    if (target) { $('span', target).append(dot); pulse(); } else dot.remove();
    tell(name === 'display' && +size.value > 100 ? 'done' : name); if (keyboard) (target || size).focus();
  }
  phone.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; if (b.dataset.name) $('.wrong-name').textContent = b.dataset.name;
    if (b.dataset.go) { helper?.say(b.dataset.go === 'wrong' ? 'wrong' : 'step'); show(b.dataset.go, e.detail === 0); }
    else if ('wrong' in b.dataset) { say.innerHTML = `That’s ${b.textContent.trim()}. Look for <b>Settings</b>.`; pulse(); move('nope'); helper?.say('wrong'); }
  });
  function grow(v) {
    const before = phone.getBoundingClientRect().top; root.style.setProperty('--grow', v / 100); size.style.setProperty('--at', (v - 100) / 40 * 100 + '%'); size.value = v;
    size.setAttribute('aria-valuetext', v === 100 ? 'Normal' : `${v - 100} percent bigger`); reset.hidden = v === 100; scrollBy({ top: phone.getBoundingClientRect().top - before, behavior: 'instant' });   // the phone stays under the finger
  }
  size.addEventListener('input', () => { grow(+size.value); const big = +size.value > 100; tell(big ? 'done' : 'display'); if (+size.value >= 125 && !won) { won = true; move('won'); helper?.say('done'); } if (!big) won = false; });
  reset.addEventListener('click', () => { won = false; grow(100); show('home'); $('#try-title').scrollIntoView({ block: 'center', behavior: 'instant' }); });
  const hear = $('.hear'); if (canTalk) hear.addEventListener('click', () => talk([say.textContent])); else hear.hidden = true;
  grow(100); show('home');

  /* ---------- three steps, told while you scroll ---------- */
  {
    const stage = $('.how-stage'), track = $('.how-track'), pins = Object.fromEntries($$('[data-pin]', stage).map(e => [e.dataset.pin, e])), steps = scene('steps', stage, pins), items = $$('.steps li'); let on = -1, ticking = false;
    const shots = live ? [] : ['ask', 'dot', 'tap'].map(k => make('img', { src: `img/step-${k}.webp`, alt: '', className: 'shot', loading: 'lazy' })); $('.how-spot').append(...shots);
    const step = () => {
      ticking = false; const b = track.getBoundingClientRect(); if (b.bottom < -200 || b.top > innerHeight + 200) return; const small = innerWidth <= 900, line = innerHeight * (small ? .72 : .5); let n = 0;
      items.forEach((li, i) => { if (li.getBoundingClientRect().top < line) n = i; }); if (n !== on) { on = n; items.forEach((li, i) => li.classList.toggle('on', i === n)); shots.forEach((m, i) => m.classList.toggle('on', i === n)); steps?.go(n); }
      stage.style.setProperty('--draw', calm ? 1 : clamp((innerHeight * .75 - b.top) / (b.height - innerHeight * .35), .04, 1).toFixed(3));
    };
    const later = () => { if (!ticking) { ticking = true; requestAnimationFrame(step); } }; addEventListener('scroll', later, { passive: true }); addEventListener('resize', later); step();
  }

  /* ---------- the wrong turn ---------- */
  {
    const host = $('.lost'), words = $('.lead', host), b = $('.go-back'), label = $('span', b), first = words.textContent;
    const lost = scene('lost', host, $$('[data-sign]', host), k => { words.textContent = k === 'home' ? 'Back on the right page. That’s all it takes, and nothing got broken.' : first; label.textContent = k === 'home' ? 'Get lost again' : 'Go back'; $('use', b).setAttribute('href', k === 'home' ? '#i-play' : '#i-back'); });
    if (lost) { b.hidden = false; b.addEventListener('click', lost.back); }
  }

  /* ---------- the video ---------- */
  const video = $('video'), play = $('.play'); video.controls = false; play.hidden = false;
  play.addEventListener('click', () => { hush(); video.controls = true; play.hidden = true; video.play(); video.focus(); });

  /* ---------- the pit: every guide is a shape you can throw ---------- */
  const LOOK = { bright: ['brightness', 'Brighter screen'], text: ['letters', 'Bigger letters'], volume: ['volume', 'Louder sound'], dark: ['moon', 'Dark mode'], wall: ['photo', 'New wallpaper'], wifi: ['wifi', 'Wi-Fi'], bt: ['ears', 'Earphones'], battery: ['battery', 'Battery'], notif: ['bell', 'Fewer alerts'], storage: ['box', 'Free space'], update: ['down', 'Update it'], lock: ['lock', 'Screen lock'], lang: ['globe', 'Language'], time: ['clock', 'Date and time'],
    'yt-find': ['search', 'Find a video'], 'yt-play': ['play', 'Pause and play'], 'yt-full': ['full', 'Full screen'], 'yt-cc': ['words', 'Captions'], 'yt-loud': ['volume', 'Louder video'], 'yt-back': ['back', 'Go back a little'], 'yt-slow': ['clock', 'Slow it down'], 'yt-skip': ['skip', 'Skip an ad'], 'yt-sub': ['heart', 'Follow a channel'], 'yt-again': ['video', 'Watch it again'], 'yt-share': ['send', 'Send a video'],
    'fb-photo': ['photo', 'Post a photo'], 'fb-post': ['pen', 'Write a post'], 'fb-like': ['thumb', 'Like a post'], 'fb-comment': ['chat', 'Comment'], 'fb-share': ['send', 'Share a post'], 'fb-birthday': ['cake', 'Happy birthday'], 'fb-add': ['add', 'Add a friend'], 'fb-accept': ['family', 'Accept a friend'], 'fb-profile': ['camera', 'Profile picture'], 'fb-delete': ['trash', 'Delete a post'],
    'gm-read': ['mail', 'Read an email'], 'gm-reply': ['chat', 'Answer an email'], 'gm-write': ['pen', 'Write an email'], 'gm-photo': ['photo', 'Email a photo'], 'gm-open': ['clip', 'Open a file'], 'gm-save': ['down', 'Save a file'], 'gm-find': ['search', 'Find an email'], 'gm-forward': ['send', 'Forward it'], 'gm-delete': ['trash', 'Delete an email'], 'gm-undo': ['back', 'Get it back'],
    'video-call': ['video', 'Video call'], 'voice-call': ['call', 'Voice call'], 'answer-call': ['call', 'Answer a call'], 'send-message': ['send', 'Send a message'], 'send-photo': ['photo', 'Send a photo'], 'find-person': ['search', 'Find a person'], 'group-chat': ['family', 'Group chat'], reply: ['chat', 'Reply'], 'add-to-group': ['add', 'Add to a group'], 'see-photos': ['photo', 'See photos'], 'take-photo': ['camera', 'Take a photo'], 'voice-message': ['mic', 'Voice message'], smiley: ['smile', 'Send a smiley'], react: ['heart', 'React'], 'save-photo': ['down', 'Save a photo'], unsend: ['trash', 'Take it back'], 'mute-chat': ['bell', 'Quiet chat'] };
  const FORMS = ['sun circle', 'orange flower', 'pale clover', 'ink circle', 'sun flower', 'orange circle', 'sun clover'], APPS = ['Settings', 'Messenger', 'Facebook', 'YouTube', 'Gmail'];
  const pitBox = $('.pit'), pitList = $('ul', pitBox), pitAnswer = $('#pit-answer'), kinds = $('.kinds'); let balls = [], app = APPS[0], pitOn = false, running = false, heavy = 0;
  kinds.hidden = false; APPS.forEach(a => { const b = make('button', { type: 'button', className: 'pill', textContent: a === 'Settings' ? 'Phone settings' : a }); b.dataset.app = a; b.addEventListener('click', () => { app = a; fill(); }); kinds.append(b); });
  function fill() {
    $$('.pill', kinds).forEach(b => b.setAttribute('aria-pressed', b.dataset.app === app)); pitList.replaceChildren(); balls = GUIDES.filter(g => g.app === app).map((g, i) => { const [ic, short] = LOOK[g.id] || ['play', g.name], form = FORMS[(i * 3 + APPS.indexOf(app)) % FORMS.length], b = make('button', { type: 'button', className: 'thing' + (form.startsWith('ink') ? ' ink' : '') }, make('i', { className: 's ' + form }), icon(ic), make('span', { textContent: short })); b.setAttribute('aria-label', short + ': ' + g.name); b.setAttribute('aria-pressed', 'false'); pitList.append(make('li', {}, b)); const o = { g, el: b, x: 0, y: 0, vx: 0, vy: 0, a: 0, va: 0 }; b.addEventListener('click', e => { if (o.threw) { o.threw = false; return; } choose(o, true); }); b.addEventListener('pointerdown', e => grabBall(o, e)); return o; });
    choose(balls.find(o => o.g.id === 'text') || balls[0]); pit(true);
  }
  function choose(o, byHand) { balls.forEach(b => { b.el.classList.toggle('picked', b === o); b.el.setAttribute('aria-pressed', b === o); }); answer(pitAnswer, o.g); if (byHand) { if (!calm) { o.vy -= 620; o.va += 5; roll(); } if (innerWidth <= 900) pitAnswer.scrollIntoView({ block: 'nearest' }); } }
  function pit(drop) { // sizes, and where each shape starts
    const w = pitBox.clientWidth, h = pitBox.clientHeight; if (!balls.length) return; const moving = !calm; pitBox.classList.toggle('moving', moving); const d = clamp(Math.sqrt(w * h * .56 / balls.length), 92, 164) * Math.min(1.12, +getComputedStyle(root).getPropertyValue('--grow') || 1);
    balls.forEach((o, i) => { o.r = d / 2 * (moving ? 1 - (i % 3) * .05 : 1); o.el.style.setProperty('--d', o.r * 2 + 'px'); if (!moving) { o.el.style.transform = ''; return; } if (drop || !o.y) { o.x = o.r + Math.random() * (w - 2 * o.r); o.y = -o.r - (i * d * .55); o.vx = (Math.random() - .5) * 200; o.vy = 0; o.a = (Math.random() - .5) * .5; } else o.x = clamp(o.x, o.r, w - o.r); }); if (moving) roll();
  }
  const roll = () => { heavy = 0; if (!running && pitOn && !calm) { running = true; let t0 = performance.now(); const f = t => { const dt = Math.min(.033, (t - t0) / 1000); t0 = t; if (!pitOn || calm) { running = false; return; } for (let i = 0; i < 2; i++) physics(dt / 2); balls.forEach(o => { o.el.style.transform = `translate(${(o.x - o.r).toFixed(1)}px,${(o.y - o.r).toFixed(1)}px) rotate(${o.a.toFixed(3)}rad)`; }); if (balls.every(o => !o.held && Math.hypot(o.vx, o.vy) < 9)) { if (++heavy > 40) { running = false; return; } } else heavy = 0; requestAnimationFrame(f); }; requestAnimationFrame(f); } };
  function physics(dt) {
    const w = pitBox.clientWidth, h = pitBox.clientHeight, R = parseFloat(getComputedStyle(pitBox).borderTopLeftRadius) || 0;
    for (const o of balls) {
      if (o.held) { o.vx = (o.tx - o.x) * 16; o.vy = (o.ty - o.y) * 16; } else o.vy += 1700 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.vx *= 1 - .5 * dt; o.va += (o.vx / o.r * .5 - o.va) * Math.min(1, 3 * dt); o.va -= o.a * 5 * dt; o.a = clamp(o.a + o.va * dt, -.42, .42);   // words stay readable
      if (o.x < o.r) { o.x = o.r; o.vx = Math.abs(o.vx) * .45; } if (o.x > w - o.r) { o.x = w - o.r; o.vx = -Math.abs(o.vx) * .45; } if (o.y > h - o.r - 6) { o.y = h - o.r - 6; if (o.vy > 0) o.vy *= -.34; o.vx *= 1 - 3 * dt; }
      if (o.y < R && o.y > -o.r) for (const cx of [R, w - R]) if (cx === R ? o.x < R : o.x > w - R) { const dx = o.x - cx, dy = o.y - R, l = Math.hypot(dx, dy); if (l > R - o.r && l > 0) { const k = (R - o.r) / l; if (o.vy < 0 || o.y > o.r) { o.x = cx + dx * k; if (o.vy < 0) o.vy *= -.3; } } }
    }
    for (let n = 0; n < 3; n++) for (let i = 0; i < balls.length; i++) for (let j = i + 1; j < balls.length; j++) {
      const a = balls[i], b = balls[j], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || .01, gap = (a.r + b.r) * .985 - l; if (gap <= 0) continue; const nx = dx / l, ny = dy / l, wa = a.held ? 0 : b.held ? 1 : .5; a.x -= nx * gap * wa; a.y -= ny * gap * wa; b.x += nx * gap * (1 - wa); b.y += ny * gap * (1 - wa);
      const v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; if (v < 0) { const p = v * (Math.abs(v) > 60 ? .66 : .5); if (!a.held) { a.vx += nx * p; a.vy += ny * p; } if (!b.held) { b.vx -= nx * p; b.vy -= ny * p; } }
    }
    for (const o of balls) { o.x = clamp(o.x, o.r, w - o.r); if (o.y > h - o.r - 6) o.y = h - o.r - 6; }
  }
  function grabBall(o, e) {
    if (calm || e.button || e.pointerType !== 'mouse') return; e.preventDefault(); o.el.focus({ preventScroll: true }); const b = pitBox.getBoundingClientRect(), ox = e.clientX - b.left - o.x, oy = e.clientY - b.top - o.y; let moved = false; o.tx = o.x; o.ty = o.y;
    const go = m => { const r = pitBox.getBoundingClientRect(); if (!moved && Math.hypot(m.clientX - e.clientX, m.clientY - e.clientY) > 6) moved = o.held = true; if (moved) { o.tx = clamp(m.clientX - r.left - ox, 0, r.width); o.ty = m.clientY - r.top - oy; roll(); } }, up = () => { removeEventListener('pointermove', go); removeEventListener('pointerup', up); o.held = false; o.vx = clamp(o.vx, -1500, 1500); o.vy = clamp(o.vy, -1500, 1500); o.threw = moved; setTimeout(() => { o.threw = false; }, 60); roll(); };
    addEventListener('pointermove', go); addEventListener('pointerup', up);
  }
  pitBox.addEventListener('pointermove', e => { if (calm || balls.some(o => o.held) || e.pointerType !== 'mouse') return; const b = pitBox.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, k = Math.hypot(e.movementX, e.movementY); if (k < 5) return; for (const o of balls) if (Math.hypot(o.x - x, o.y - y) < o.r * 1.02 && !o.el.matches('.picked')) { o.vx += e.movementX * 5; o.vy += e.movementY * 3; roll(); } });
  let dropped = false; seen(pitBox, on => { pitOn = on; if (on) { if (!dropped) { dropped = true; pit(true); } else roll(); } }, { threshold: .15 });
  let pw = 0; new ResizeObserver(() => { if (Math.abs(pitBox.clientWidth - pw) > 2) { pw = pitBox.clientWidth; pit(); } else if (pitOn) roll(); }).observe(pitBox); fill();

  /* ---------- true or false ---------- */
  {
    const ASK = [[false, 'Closing all your apps saves battery.', 'Your phone already rests the apps you’re not using. Opening them again from zero can even use more.'], [true, 'Bluetooth is named after a king.', 'King Harald Bluetooth of Denmark, more than a thousand years ago.'], [true, 'A little plane at the top of your screen can stop your calls.', 'That’s airplane mode. Turn it off in Settings and normal calls can come in again.'], [false, 'The first cellphone was lighter than the phones we have now.', 'The one used in the first cellphone call, in 1973, weighed about 1.1 kilos.'], [true, 'The first text message ever sent said “Merry Christmas”.', 'It was sent on December 3, 1992.'], [false, 'Showme taps the buttons for you.', 'It only points. You do the tapping, so your hands learn the way.']];
    const box = $('.quiz'), count = $('.quiz-count'), words = $('.quiz-ask'), why = $('.quiz-why'), nextRow = $('.quiz-next'), next = $('button', nextRow), says = $$('[data-say]', box), arch = $$('.arches .arch'); let n = 0, score = 0, over = false; box.hidden = false; const toys = scene('quiz', box);
    if (!live) $('.quiz-spot').append(make('img', { src: 'img/grandma-think.webp', alt: '', className: 'still-toy', style: 'height:100%;width:auto;margin:auto', loading: 'lazy' }));
    const put = () => { const a = ASK[n]; count.textContent = `${n + 1} of ${ASK.length}`; words.textContent = a[1]; why.hidden = nextRow.hidden = true; says.forEach(b => { b.disabled = false; b.classList.remove('right'); }); arch.forEach(a => a.classList.remove('yes')); };
    says.forEach(b => b.addEventListener('click', () => { if (over || b.disabled) return; const said = b.dataset.say === 'true', a = ASK[n], ok = said === a[0]; if (ok) score++; says.forEach(x => { x.disabled = true; x.classList.toggle('right', (x.dataset.say === 'true') === a[0]); }); arch[a[0] ? 0 : 1].classList.add('yes'); why.textContent = (ok ? 'Yes, that’s right. ' : `It’s ${a[0] ? 'true' : 'false'}. `) + a[2]; why.hidden = nextRow.hidden = false; next.textContent = n === ASK.length - 1 ? 'See my score' : 'Next one'; toys?.tell(said, a[0]); next.focus({ preventScroll: true }); }));
    next.addEventListener('click', () => { if (over) { over = false; n = score = 0; put(); says[0].focus({ preventScroll: true }); return; } if (++n < ASK.length) { put(); says[0].focus({ preventScroll: true }); return; } over = true; count.textContent = 'All done'; words.textContent = `You got ${score} out of ${ASK.length}.`; why.textContent = score === ASK.length ? 'Every single one! Now try them on your family.' : score > 3 ? 'Good going. Now try them on your family.' : 'The answers are the fun part. Want another go?'; next.textContent = 'Play again'; arch.forEach(a => a.classList.add('yes')); if (toys) { toys.tell(true, true); setTimeout(() => toys.tell(false, false), 500); } }); put();
  }

  /* ---------- about us: toys, or the real photo ---------- */
  {
    const box = $('.team-box'), swap = $('.swap'), photo = $('.photo'), team = scene('team', box, $$('[data-tag]', box));
    if (team) { const view = v => { box.dataset.view = v; const toys = v === 'toys'; swap.textContent = toys ? 'Show the real us' : 'Turn us into toys'; photo.setAttribute('aria-hidden', toys); $('.cap-toys').hidden = !toys; $('.cap-photo').hidden = toys; if (toys) setTimeout(team.hop, 350); }; swap.hidden = false; view('toys'); swap.addEventListener('click', () => view(box.dataset.view === 'toys' ? 'photo' : 'toys')); }
  }

  /* ---------- downloads: start the file, then show what to do next ---------- */
  const fly = scene('fly', $('.download')); scene('peek', $('.peek'));
  $$('[data-steps]').forEach(a => a.addEventListener('click', () => { const steps = document.getElementById(a.dataset.steps); steps.open = true; $('.started', a.parentNode).textContent = 'Your download is starting. Here’s what to do next.'; steps.scrollIntoView({ block: 'nearest' }); fly?.loop(); }));
  if (/iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) $$('.iphone').forEach(p => { p.hidden = false; });

  /* ---------- the dot: it shows the next thing to tap, like the app does ---------- */
  {
    const d = make('i', { className: 'guide-dot' }), all = $$('[data-guide]'); d.setAttribute('aria-hidden', 'true'); document.body.append(d); const used = new WeakSet(); let now = null;
    all.forEach(e => ['click', 'input'].forEach(k => e.addEventListener(k, () => { used.add(e); place(); })));
    const place = () => { let best = null, far = 1e9; for (const e of all) { if (used.has(e) || e.disabled || !e.offsetParent) continue; const b = e.getBoundingClientRect(), m = Math.abs(b.top + b.height / 2 - innerHeight / 2); if (b.top > 90 && b.bottom < innerHeight - 10 && m < far) { far = m; best = e; } } if (!best) { d.classList.remove('on'); now = null; return; } const b = best.getBoundingClientRect(), x = b.right + scrollX - Math.min(12, b.width * .1), y = b.top + scrollY + 6; if (now !== best && !d.classList.contains('on')) { d.style.transitionProperty = 'opacity'; } d.style.translate = `${Math.min(x, root.clientWidth - 22)}px ${y}px`; if (now !== best) { void d.offsetWidth; d.style.transitionProperty = ''; } now = best; d.classList.add('on'); };
    setInterval(() => { if (!document.hidden) place(); }, 450); place();
  }
  if (calm) setCalm(true); wants.addEventListener('change', e => setCalm(e.matches));
})();
