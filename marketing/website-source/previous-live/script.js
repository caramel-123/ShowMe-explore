// Showme website. The page reads fine without this file; it adds the practice phone, the video button, the menu and the toy photo.
(() => {
  const root = document.documentElement, $ = (q, e = document) => e.querySelector(q), $$ = (q, e = document) => [...e.querySelectorAll(q)];
  root.classList.add('js');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  // menu on small screens
  const menu = $('#menu'), menuButton = $('.menu-button');
  const openMenu = on => { menu.classList.toggle('open', on); menuButton.setAttribute('aria-expanded', on); menuButton.textContent = on ? 'Close' : 'Menu'; };
  menuButton.addEventListener('click', () => openMenu(!menu.classList.contains('open')));
  menu.addEventListener('click', e => { if (e.target.closest('a')) openMenu(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('open')) { openMenu(false); menuButton.focus(); } });

  // the eye in the logo looks at the pointer
  const eye = $('.eye');
  if (!calm.matches) addEventListener('pointermove', e => {
    const b = eye.getBoundingClientRect(); if (b.bottom < 0) return;
    const x = e.clientX - b.left - b.width / 2, y = e.clientY - b.top - b.height / 2, d = Math.hypot(x, y) || 1, k = Math.min(1, d / 120);
    eye.style.setProperty('--ex', (x / d * k).toFixed(2)); eye.style.setProperty('--ey', (y / d * k).toFixed(2));
  }, { passive: true });

  // practice phone: follow the dot, make the page's letters bigger
  const phone = $('.phone'), say = $('.say'), num = $('.num'), size = $('#size'), reset = $('.reset');
  const dot = Object.assign(document.createElement('i'), { className: 'dot' });
  const STEP = {
    home: ['1', 'Tap <b>Settings</b>.'], settings: ['2', 'Tap <b>Display</b>.'], wrong: ['2', 'Not this page. <b>Go back</b>.'],
    display: ['3', 'Drag it to the <b>right</b>.'], done: ['✓', 'You did it! Much <b>bigger</b>.']
  };
  const tell = key => { const [n, words] = STEP[key]; if (say.innerHTML !== words) { num.textContent = n; say.innerHTML = words; } };
  const pulse = () => { dot.getAnimations().forEach(a => { a.cancel(); a.play(); }); };
  function show(name, keyboard) {
    $$('.screen', phone).forEach(s => { s.hidden = s.dataset.screen !== name; });
    const target = $(`.screen[data-screen=${name}] [data-target]`, phone);
    if (target) { $('span', target).append(dot); pulse(); } else dot.remove();
    tell(name === 'display' && +size.value > 100 ? 'done' : name);
    if (keyboard) (target || size).focus();
  }
  phone.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.name) $('.wrong-name').textContent = b.dataset.name;
    if (b.dataset.go) show(b.dataset.go, e.detail === 0);
    else if ('wrong' in b.dataset) { say.innerHTML = `That’s ${b.textContent.trim()}. Look for <b>Settings</b>.`; pulse(); }
  });
  function grow(v) {
    const before = phone.getBoundingClientRect().top;
    root.style.setProperty('--grow', v / 100); size.style.setProperty('--at', (v - 100) / 40 * 100 + '%'); size.value = v;
    size.setAttribute('aria-valuetext', v === 100 ? 'Normal' : `${v - 100} percent bigger`);
    reset.hidden = v === 100;
    scrollBy({ top: phone.getBoundingClientRect().top - before, behavior: 'instant' });      // the phone stays under the finger
  }
  size.addEventListener('input', () => { grow(+size.value); tell(+size.value > 100 ? 'done' : 'display'); });
  reset.addEventListener('click', () => { grow(100); show('home'); $('#try-title').scrollIntoView({ block: 'center', behavior: 'instant' }); });
  const hear = $('.hear');
  if ('speechSynthesis' in window) hear.addEventListener('click', () => { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(say.textContent); u.lang = 'en-US'; u.rate = .95; speechSynthesis.speak(u); });
  else hear.hidden = true;
  grow(100); show('home');

  // the video
  const video = $('video'), play = $('.play');
  video.controls = false; play.hidden = false;
  play.addEventListener('click', () => { video.controls = true; play.hidden = true; video.play(); video.focus(); });

  // photo or toys
  const box = $('.team-box'), swap = $('.swap');
  const view = v => { box.dataset.view = v; swap.textContent = v === 'toys' ? 'Turn us back' : 'Turn us into toys'; $('.toys').setAttribute('aria-hidden', v !== 'toys'); $('.photo').setAttribute('aria-hidden', v === 'toys'); };
  swap.hidden = false; view('photo');
  swap.addEventListener('click', () => view(box.dataset.view === 'toys' ? 'photo' : 'toys'));

  // downloads: start the file, then show what to do next
  $$('[data-steps]').forEach(a => a.addEventListener('click', () => {
    const steps = document.getElementById(a.dataset.steps); steps.open = true;
    $('.started', a.parentNode).textContent = 'Your download is starting. Here’s what to do next.';
    steps.scrollIntoView({ block: 'nearest' });
  }));
  if (/iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) $$('.iphone').forEach(p => { p.hidden = false; });
})();
