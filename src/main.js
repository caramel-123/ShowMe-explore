// ShowMe desktop (macOS): a see-through overlay that puts a glowing circle on the real button,
// a small floating ShowMe panel, voice in (Whisper, runs on the laptop) and voice out (macOS "say").
const { app, BrowserWindow, screen, ipcMain, shell, systemPreferences, globalShortcut, Tray, nativeImage, Menu, clipboard, nativeTheme } = require('electron');
const { execFile, execFileSync, spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const { GUIDES, SITES, openSite, match, command, scamCheck, screenCheck, SCAM_TRIGGER } = require('./guides');

const SETTINGS_ID = 'com.apple.systempreferences';
const DOCK_ID = 'com.apple.dock';
// Keep the last messages in memory so "Copy problem report" can share them (no Terminal needed).
const LOG = [];
for (const k of ['log', 'warn', 'error']) { const orig = console[k].bind(console); console[k] = (...a) => { LOG.push(new Date().toISOString().slice(11, 19) + ' ' + a.map(x => typeof x === 'string' ? x : (() => { try { return JSON.stringify(x); } catch (e) { return String(x); } })()).join(' ')); if (LOG.length > 400) LOG.shift(); orig(...a); }; }
process.on('uncaughtException', e => console.error('[showme] crash:', e && e.stack || e));
process.on('unhandledRejection', e => console.error('[showme] error:', e && e.stack || e));
const HELPER = path.join(__dirname, '..', 'helper', 'axfind').replace('app.asar', 'app.asar.unpacked'); // in the packaged app the helpers sit outside the archive
// The Swift finder does not understand the @ mark (circle the slider or switch on this row), so 8 guides would miss their target. Use the script finder until it does.
const swiftFinder = () => !!process.env.SHOWME_SWIFT && fs.existsSync(HELPER);
const HELPER_JS = path.join(__dirname, '..', 'helper', 'axfind.js').replace('app.asar', 'app.asar.unpacked');

let panel = null, overlays = [], tray = null, card = null;
let offTrack = false;
const BACK_NAMES = ['Back', 'Go back', 'Go Back', 'Previous page'];
let guide = null, step = 0, misses = 0, openedSettings = false, ticking = false, timer = null;

/* ---------- windows ---------- */
function makeOverlays() {
  overlays.forEach(w => w.destroy());
  overlays = screen.getAllDisplays().map(d => {
    const w = new BrowserWindow({
      x: d.bounds.x, y: d.bounds.y, width: d.bounds.width, height: d.bounds.height,
      transparent: true, frame: false, hasShadow: false, resizable: false, movable: false,
      focusable: false, skipTaskbar: true, alwaysOnTop: true, fullscreenable: false, enableLargerThanScreen: true,
      webPreferences: { preload: path.join(__dirname, 'preload.js') },
    });
    w.setAlwaysOnTop(true, 'screen-saver');
    w.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
    w.setIgnoreMouseEvents(true);
    w.loadFile(path.join(__dirname, 'overlay.html'));
    w.displayBounds = d.bounds;
    return w;
  });
}

function makePanel() {
  const wa = screen.getPrimaryDisplay().workArea;
  const W = 512, H = 72;
  panel = new BrowserWindow({
    x: wa.x + Math.round((wa.width - W) / 2), y: wa.y + wa.height - H - 12, width: W, height: H,
    frame: false, transparent: true, resizable: false, alwaysOnTop: true, fullscreenable: false,
    skipTaskbar: false, hasShadow: false, title: 'Showme', // macOS draws an edge around see-through windows that have a shadow
    webPreferences: { preload: path.join(__dirname, 'preload.js') },
  });
  panel.setAlwaysOnTop(true, 'floating');
  panel.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  panel.loadFile(path.join(__dirname, 'panel.html'));
}

// The step card: its own small window at the top right that you can drag anywhere.
function makeCard() {
  const wa = screen.getPrimaryDisplay().workArea, W = 330;
  card = new BrowserWindow({
    x: wa.x + wa.width - W - 12, y: wa.y + 12, width: W, height: 90, show: false,
    frame: false, transparent: true, resizable: false, alwaysOnTop: true, fullscreenable: false,
    skipTaskbar: true, hasShadow: false, movable: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js') },
  });
  card.setAlwaysOnTop(true, 'screen-saver');
  card.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  card.loadFile(path.join(__dirname, 'card.html'));
}
// The text chip: sits right under the circled field with the text to type, tap it to copy.
let chip = null, chipFor = '';
function makeChip() {
  chip = new BrowserWindow({ width: 200, height: 44, show: false, frame: false, transparent: true, resizable: false, alwaysOnTop: true,
    fullscreenable: false, skipTaskbar: true, hasShadow: false, webPreferences: { preload: path.join(__dirname, 'preload.js') } });
  chip.setAlwaysOnTop(true, 'screen-saver');
  chip.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  chip.loadFile(path.join(__dirname, 'chip.html'));
}
function showChip(rect, text) {
  if (!chip || chip.isDestroyed()) return;
  if (!rect || !text) { chip.hide(); chipFor = ''; return; }
  const d = screen.getDisplayNearestPoint({ x: Math.round(rect.x), y: Math.round(rect.y) }).workArea;
  const b = chip.getBounds();
  let x = Math.round(rect.x), y = Math.round(rect.y + rect.h + 14);
  if (y + b.height > d.y + d.height) y = Math.round(rect.y - b.height - 14); // no room below: put it above
  x = Math.max(d.x + 4, Math.min(x, d.x + d.width - b.width - 4));
  chip.setPosition(x, y);
  const short = text.length > 80 ? text.slice(0, 77) + '…' : text;
  if (chipFor !== text) { chip.webContents.send('chip', short); chipFor = text; }
  if (!chip.isVisible()) chip.showInactive();
}
ipcMain.on('chip-size', (_e, w, h) => { if (chip && !chip.isDestroyed()) { const b = chip.getBounds(); chip.setBounds({ x: b.x, y: b.y, width: Math.min(240, w), height: h }); } });
ipcMain.on('chip-copy', () => { const s = guide && guide.steps[step]; const t = s && (s.prompt || s.copy); if (t) clipboard.writeText(t); });

let cardNow = null;
function showCard(t) {
  cardNow = t;
  if (!card || card.isDestroyed()) return;
  if (!t) { card.hide(); return; }
  card.webContents.send('card', t);
  if (!card.isVisible()) card.showInactive();
}
/* ---------- Scam Alert: every few seconds, read the words in the front window and look for scam signs.
   Everything stays on this Mac: nothing is saved or sent anywhere. It only warns; it never clicks. ---------- */
let lastScan = 'none yet';
let scanning = false, lastAlertKey = '', alertOn = false, alertTimer = null, scamTimer = null;
function setScamAlert(on) {
  prefs.scamAlert = !!on; savePrefs();
  toPanel('scam-alert-setting', !!on);
  if (tray) buildTrayMenu();
  if (!on) clearAlert();
}
let lastOcr = 0;
function readPictures(win) {
  const arg = win ? [win.x, win.y, win.w, win.h].join(',') : 'front';
  const once = () => new Promise(res => execFile('osascript', ['-l', 'JavaScript', HELPER_JS, '--ocr', arg], { timeout: 15000, maxBuffer: 4e6 },
    (err, out) => { try { res(JSON.parse(String(out).trim().split('\n').pop())); } catch (e) { res({ error: 'bad', detail: String(err && err.message || '').slice(0, 200) }); } }));
  if (process.platform !== 'darwin' || process.env.SHOWME_SLOW) return once();
  fsStart(FO);
  if (!FO.proc) return once();
  return new Promise(resolve => { FO.queue.push({ args: ['--ocr', arg], ms: 8000, resolve, fallback: () => once().then(resolve) }); fsNext(FO); });
}
// Red boxes around the picture lines that hold the scary words (grouped into one box per message).
function pictureSpots(lines) {
  const KEY = /(urgent|immediately|locked|suspended|blocked|unusual|verify|click|tap here|link|bit\.ly|tinyurl|https?:|otp|code|pin\b|password|won|winner|prize|claim|congratulations|send money|fee|gift card|within \d+|act now|new number|deny|confirm|account)/i;
  const hits = lines.filter(l => KEY.test(l.t));
  const groups = [];
  for (const l of hits) {
    const g = groups.find(g => l.y - (g.y + g.h) < 40 && Math.abs(l.x - g.x) < 200);
    if (g) { const x2 = Math.max(g.x + g.w, l.x + l.w), y2 = Math.max(g.y + g.h, l.y + l.h); g.x = Math.min(g.x, l.x); g.y = Math.min(g.y, l.y); g.w = x2 - g.x; g.h = y2 - g.y; }
    else groups.push({ x: l.x, y: l.y, w: l.w, h: l.h });
  }
  return groups.sort((a, b) => b.h - a.h).slice(0, 3).map(g => ({ x: g.x - 6, y: g.y - 6, w: g.w + 12, h: g.h + 12 }));
}
function frontBid() {
  return new Promise(res => execFile('osascript', ['-e', 'tell application "System Events" to get bundle identifier of first process whose frontmost is true'], { timeout: 3000 },
    (err, out) => res(String(out || '').trim())));
}
let lastBid = '_'; // the last normal app you used (Notes, Messages, Mail...), checked when Showme or Terminal is in front
function readScreen() {
  return new Promise(res => execFile('osascript', ['-l', 'JavaScript', HELPER_JS, '--screen', lastBid], { timeout: 8000, maxBuffer: 4e6 },
    (err, out) => { try { const r = JSON.parse(String(out).trim().split('\n').pop()); if (r.ok && !r.skip && r.bid) lastBid = r.bid; res(r); } catch (e) { res({ error: 'bad' }); } }));
}
async function scamScan() {
  if (scanning || prefs.scamAlert === false || guide || process.platform !== 'darwin') return;
  scanning = true;
  try {
    // Read the real text and the words inside pictures AT THE SAME TIME (faster warning).
    const [r, o] = await Promise.all([readScreen(), readPictures(null)]);
    if (process.env.SHOWME_DEBUG) console.log('[showme] scam scan', r.app || r.error, r.skip ? 'skipped' : (r.text || '').length + ' chars', (r.spots || []).length + ' spots');
    lastScan = new Date().toTimeString().slice(0, 8) + ' ' + (r.app || r.error || '?') + ': ' + (r.skip ? 'skipped' : (r.text || '').length + ' chars') + ', pictures: ' + (o ? (o.ok ? o.lines.length + ' lines' : 'error ' + (o.error || '')) : 'off');
    if (!r.ok || r.skip) return;
    r.text = r.text || '';
    let hit = screenCheck(r.title + '\n' + r.text);
    // No scam in the real text: also read words inside pictures on screen (screenshots of texts, images on web pages).
    if (!hit && o) {
      if (process.env.SHOWME_DEBUG) console.log('[showme] picture text', o.ok ? o.lines.length + ' lines' : o.error, o.detail || '');
      if (o.ok && o.lines.length) {
        const ph = screenCheck(o.lines.map(l => l.t).join('\n'));
        if (ph) { hit = ph; r.spots = pictureSpots(o.lines); r.text = ''; }
      }
    }
    if (process.env.SHOWME_DEBUG) console.log('[showme] scam check', hit ? 'FOUND ' + hit.key : 'nothing', '| sample:', JSON.stringify((r.text || '').split('\n').filter(l => /urgent|verify|bit\.ly/i.test(l)).slice(0, 2)).slice(0, 300));
    if (!hit) return;
    const key = r.app + '|' + r.title + '|' + hit.key;
    if (key === lastAlertKey) return; // already warned about this one
    // Only warn about text that is still on screen: if you switched apps while we were reading, skip it.
    const fb = await frontBid();
    if (process.env.SHOWME_DEBUG) console.log('[showme] scam alert check', JSON.stringify({ front: fb, read: r.bid, already: key === lastAlertKey }));
    if (fb && r.bid && fb !== r.bid) return; // you switched apps meanwhile
    lastAlertKey = key;
    raiseAlert(hit, r.app, r.spots || []); // red box only where we know the exact words are; the warning card always shows
  } finally { scanning = false; }
}
function raiseAlert(hit, app, spots) {
  alertOn = true;
  toOverlays('scam', spots || []); // red box around the scam text itself (or the whole window if we cannot find it)
  toPanel('alert', true);
  showCard({ title: 'Possible scam on screen' + (app ? ` (${app})` : ''), level: 'scam', say: hit.say + ' Nothing has been sent anywhere.',
    actions: [{ label: 'Show me how to block', cmd: 'pick:sec_calls' }, { label: 'Dismiss', cmd: 'dismiss' }] });
  say(hit.say);
  tellFamily(hit, app).catch(() => {});
  clearTimeout(alertTimer);
  alertTimer = setTimeout(clearAlert, 90000);
}
function clearAlert() {
  if (!alertOn) return;
  alertOn = false; clearTimeout(alertTimer);
  toPanel('alert', false);
  toOverlays('scam', []);
  if (!guide) showCard(null);
}
ipcMain.on('card-action', (_e, cmd) => {
  if (cmd === 'dismiss') { if (alertOn) clearAlert(); else if (!guide) showCard(null); return; }
  if (cmd === 'plans') { if (!guide) showCard(null); openHome('plans'); return; }
  if (String(cmd).startsWith('pick:')) { const g = GUIDES.find(x => x.id === cmd.slice(5)); clearAlert(); if (g) startGuide(g); }
});

// Buttons on the step card (for steps without a button to point at, like the vibe coding lessons).
ipcMain.on('card-copy', () => { const s = guide && guide.steps[step]; if (s && s.prompt) clipboard.writeText(s.prompt); });
ipcMain.on('card-next', () => { if (guide) advance(); });
ipcMain.on('card-size', (_e, h) => {
  if (!card || card.isDestroyed()) return;
  const b = card.getBounds();
  if (Math.abs(b.height - h) > 1) card.setBounds({ x: b.x, y: b.y, width: b.width, height: h });
});

const toPanel = (ch, data) => panel && !panel.isDestroyed() && panel.webContents.send(ch, data);
const toOverlays = (ch, data) => overlays.forEach(w => !w.isDestroyed() && w.webContents.send(ch, data));

/* ---------- speaking (macOS voice) ---------- */
let sayProc = null;
// Talking can be switched off (speaker button on the bar). The choice is remembered.
const PREFS = () => path.join(app.getPath('userData'), 'prefs.json');
let prefs = {};
function loadPrefs() { try { prefs = JSON.parse(fs.readFileSync(PREFS(), 'utf8')); } catch (e) { prefs = {}; } }
function savePrefs() { try { fs.writeFileSync(PREFS(), JSON.stringify(prefs)); } catch (e) {} }
ipcMain.handle('get-muted', () => !!prefs.muted);
ipcMain.handle('get-scam-alert', () => prefs.scamAlert !== false);
ipcMain.on('set-scam-alert', (_e, on) => { setScamAlert(on); });
ipcMain.on('set-muted', (_e, on) => { prefs.muted = !!on; savePrefs(); if (on && sayProc) { try { sayProc.kill(); } catch (e) {} } });

function say(text) {
  if (sayProc) { try { sayProc.kill(); } catch (e) {} }
  if (process.platform !== 'darwin' || prefs.muted) return;
  sayProc = spawn('say', ['-r', '165', text]);
  sayProc.on('error', () => {});
}

// Talk only AFTER the circle is on screen (or after 1.2 s if it is not found yet), so the voice never slows the circle.
let pendingSay = null, sayTimer = null;
function sayLater(text) {
  pendingSay = text; clearTimeout(sayTimer);
  if (sayProc) { try { sayProc.kill(); } catch (e) {} }
  sayTimer = setTimeout(flushSay, 1200);
}
function flushSay() { clearTimeout(sayTimer); if (pendingSay) { const t = pendingSay; pendingSay = null; setTimeout(() => say(t), 30); } }

/* ---------- finding real buttons ---------- */
// One finder stays running in the background, so each search skips the slow start of osascript.
const mkServer = label => ({ label, proc: null, ready: false, buf: '', queue: [], busy: null, fails: 0 });
const FS = mkServer('fast finder'), FO = mkServer('picture reader'); // two helpers, so reading pictures never waits for the button search
function fsStart(S = FS) {
  if (S.proc || S.fails >= 3) return;
  try {
    const p = spawn('osascript', ['-l', 'JavaScript', HELPER_JS, '--serve', '_'], { stdio: ['pipe', 'pipe', 'pipe'] });
    S.proc = p; S.ready = false; S.buf = '';
    p.stdout.on('data', d => {
      S.buf += d.toString();
      let k;
      while ((k = S.buf.indexOf('\n')) >= 0) {
        const line = S.buf.slice(0, k).trim(); S.buf = S.buf.slice(k + 1);
        if (!line) continue;
        let o; try { o = JSON.parse(line); } catch (e) { o = { error: 'bad_output' }; }
        if (o.ready) { S.ready = true; console.log('[showme] ' + S.label + ' ready'); fsNext(S); continue; }
        const job = S.busy; S.busy = null;
        if (job) { clearTimeout(job.t); if (process.env.SHOWME_DEBUG) console.log('[showme] search', job.args[2] || 'full', Date.now() - job.t0, 'ms'); job.resolve(o); }
        fsNext(S);
      }
    });
    p.stderr.on('data', d => { const m = String(d).trim(); if (m) console.log('[showme] finder:', m); });
    const dead = () => {
      if (S.proc !== p) return;
      S.proc = null; S.ready = false; S.fails += 1;
      const jobs = (S.busy ? [S.busy] : []).concat(S.queue.splice(0));
      S.busy = null;
      jobs.forEach(j => { clearTimeout(j.t); j.fallback(); }); // finish these the old way
    };
    p.on('exit', dead); p.on('error', dead);
    setTimeout(() => { if (S.proc === p && !S.ready) { try { p.kill(); } catch (e) {} } }, 5000); // never started: use the old way
  } catch (e) { S.fails += 1; S.proc = null; }
}
function fsNext(S = FS) {
  if (!S.ready || S.busy || !S.queue.length) return;
  const job = S.busy = S.queue.shift(); job.t0 = Date.now();
  job.t = setTimeout(() => { if (S.busy === job) { S.busy = null; try { S.proc.kill(); } catch (e) {} job.resolve({ error: 'helper_failed' }); } }, job.ms);
  try { S.proc.stdin.write(JSON.stringify(job.args) + '\n'); } catch (e) { S.busy = null; clearTimeout(job.t); job.fallback(); }
}
function find(bundle, names, mode) {
  if (process.platform === 'darwin' && !process.env.SHOWME_SLOW && !(swiftFinder() && bundle !== 'browser' && !bundle.startsWith('--'))) {
    fsStart();
    if (FS.proc) return new Promise(resolve => {
      FS.queue.push({ args: [bundle, names.join('|')].concat(mode ? [mode] : []), ms: mode === 'probe' ? 4000 : 15000, resolve,
        fallback: () => findOnce(bundle, names, mode).then(resolve) });
      fsNext();
    });
  }
  return findOnce(bundle, names, mode);
}
function findOnce(bundle, names, mode) {
  return new Promise(resolve => {
    if (process.platform !== 'darwin') return resolve({ error: 'not_mac' });
    // Fast Swift finder if it was built; otherwise the backup finder that ships with macOS (no Xcode needed).
    const fast = swiftFinder() && bundle !== 'browser' && !bundle.startsWith('--'); // the Swift finder only knows Settings and the Dock
    const cmd = fast ? HELPER : 'osascript';
    if (fast && mode === 'probe') return resolve({ ok: true, sig: String(Date.now()) }); // Swift finder has no quick check
    const args = fast ? [bundle, names.join('|')] : ['-l', 'JavaScript', HELPER_JS, bundle, names.join('|')].concat(mode ? [mode] : []);
    execFile(cmd, args, { timeout: fast ? 4000 : 15000 }, (err, stdout, stderr) => {
      const se = String(stderr || '');
      if (!fast && /-1743|not authori/i.test(se)) return resolve({ error: 'no_automation' });
      if (!fast && /assistive|not allowed|-1719|25211/i.test(se)) return resolve({ error: 'not_trusted' });
      if (!fast && se.trim()) console.log('[showme] finder:', se.trim());
      if (err && !stdout) return resolve({ error: 'helper_failed' });
      try { resolve(JSON.parse(String(stdout).trim().split('\n').pop())); } catch (e) { resolve({ error: 'bad_output' }); }
    });
  });
}

function pick(res, s) {
  if (!res || !res.ok || !res.matches || !res.matches.length) return null;
  const w = res.window || {};
  let list = res.matches.slice();
  // Back arrow: only an exact "Back" near the top of the window (not "Background" or "Back up").
  if (s.back) list = list.filter(m => m.exact && (!w.h || (m.y + m.h / 2) < w.y + 110));
  else if (s.app === 'settings' && w.w) {
    const split = w.x + Math.min(280, w.w * 0.36);
    list = list.filter(m => (m.y + m.h / 2) > w.y + 30 && (m.y + m.h / 2) < w.y + w.h);
    if (s.area === 'side') list = list.filter(m => m.x + m.w / 2 < split);
    if (s.area === 'content') list = list.filter(m => m.x + m.w / 2 >= split);
  }
  if (!list.length) return null;
  list.sort((a, b) => (a.i - b.i) || ((b.exact ? 1 : 0) - (a.exact ? 1 : 0)) || (a.y - b.y));
  const m = list[0];
  const r = (s.ctrl && m.ctrl) ? m.ctrl : m; // circle the slider/switch itself when we found one
  return { x: r.x, y: r.y, w: r.w, h: r.h, ctrl: r !== m, frac: r !== m ? r.frac : undefined, val: r !== m ? r.val : undefined }; // frac: where a slider's knob is now (0 to 1)
}
// The button is on this page but scrolled out of view: which way do the fingers go to bring it back?
function outOfView(res, s) {
  const w = res && res.window; if (!w || !w.w || s.app !== 'settings' || !res.matches) return null;
  const split = w.x + Math.min(280, w.w * 0.36), left = s.area === 'side';
  const m = res.matches.filter(m => m.exact && (m.x + m.w / 2 < split) === left).sort((a, b) => a.i - b.i)[0]; if (!m) return null;
  const cy = m.y + m.h / 2;
  return cy >= w.y + w.h ? 'up' : cy <= w.y + 30 ? 'down' : null;
}
function scrollArea(w, s) { const split = Math.min(280, w.w * 0.36); return s.area === 'side' ? { x: w.x, y: w.y + 60, w: split, h: w.h - 80 } : { x: w.x + split, y: w.y + 60, w: w.w - split, h: w.h - 80 }; }

const namesOf = s => s.find.map(n => (s.ctrl ? '@' : '') + n);
async function locate(s) {
  const res = await find(bundleOf(s), namesOf(s));
  return { res, rect: pick(res, s) };
}

// Look for this step's button and the next step's button in one search (twice as fast).
// Fast finder: read the words on the window like a picture (about 0.3 s) and look for the button's name.
// Runs at the same time as the normal finder; whichever finds the button first wins.
const BROWSER_IDS = /safari|chrome|thebrowser|edgemac|brave/i;
const ocrOk = s => s && !s.ctrl && !s.back && (s.app === 'settings' || s.app === 'browser') && Array.isArray(s.find);
function onOwnWindow(l) { return [card, chip, panel].some(w => { if (!w || w.isDestroyed() || !w.isVisible()) return false; const b = w.getBounds(); const cx = l.x + l.w / 2, cy = l.y + l.h / 2; return cx >= b.x && cx <= b.x + b.width && cy >= b.y && cy <= b.y + b.height; }); }
function ocrMatches(o, s, shift) {
  const out = [];
  const lines = o.lines.filter(l => !onOwnWindow(l));
  s.find.forEach((name, i) => {
    const want = String(name).toLowerCase().replace(/[.…]+$/, '').trim(); if (!want) return;
    lines.forEach(l => {
      const t = l.t.toLowerCase().trim();
      if (t === want) out.push({ i: i + shift, x: l.x, y: l.y, w: l.w, h: l.h, exact: true });
      else if (want.length >= 4) {
        const k = t.indexOf(want);
        if (k >= 0 && (k === 0 || /\W/.test(t[k - 1]))) { // a word inside a longer line: estimate where it sits
          const cw = l.w / Math.max(1, t.length);
          out.push({ i: i + shift, x: l.x + cw * k, y: l.y, w: cw * want.length, h: l.h, exact: false });
        }
      }
    });
  });
  return out;
}
async function ocrBoth(s, nx) {
  const o = await readPictures(null);
  if (!o || !o.ok || !o.lines || !o.lines.length) return null;
  const wantBid = s.app === 'settings' ? SETTINGS_ID : null;
  if (wantBid ? o.bid !== wantBid : !BROWSER_IDS.test(o.bid || '')) return null; // the right app is not in front
  const res = m => ({ ok: true, window: o.win, matches: m });
  const a = res(ocrMatches(o, s, 0));
  const b = nx && nx.app === s.app && ocrOk(nx) ? res(ocrMatches(o, nx, 0)) : null;
  return { cur: { res: a, rect: pick(a, s) }, next: nx ? { res: b || res([]), rect: b ? pick(b, nx) : null } : null, ocr: true };
}
async function locateBoth(s, nx) {
  if (!ocrOk(s)) return locateBothAx(s, nx);
  const A = locateBothAx(s, nx), B = ocrBoth(s, nx).catch(() => null);
  const first = await Promise.race([A.then(v => ['ax', v]), B.then(v => ['ocr', v])]);
  if (first[0] === 'ocr') {
    const b = first[1];
    if (b && (b.cur.rect || (b.next && b.next.rect))) { A.catch(() => {}); return b; }
    return A;
  }
  const a = first[1];
  if (a.cur.rect || (a.next && a.next.rect) || a.cur.res.error) return a;
  const b = await B;
  return (b && (b.cur.rect || (b.next && b.next.rect))) ? b : a;
}
async function locateBothAx(s, nx) {
  if (!nx || nx.app !== s.app) return { cur: await locate(s), next: nx ? await locate(nx) : null };
  const L = s.find.length;
  const res = await find(bundleOf(s), namesOf(s).concat(namesOf(nx)));
  if (!res.ok) return { cur: { res, rect: null }, next: { res, rect: null } };
  const part = (keep, shift) => ({ ...res, matches: (res.matches || []).filter(keep).map(m => ({ ...m, i: m.i - shift })) });
  const a = part(m => m.i < L, 0), b = part(m => m.i >= L, L);
  return { cur: { res: a, rect: pick(a, s) }, next: { res: b, rect: pick(b, nx) } };
}

function openSettings() {
  if (process.platform === 'darwin') execFile('open', ['-b', SETTINGS_ID], () => {});
}

/* ---------- guide flow ---------- */
function startGuide(g, asked) {
  if (g.site && !g.ready) { startSiteGuide(g, asked); return; } // website guides first check which page is open
  // "too loud" needs the slider to go the other way than "louder"
  if (asked) g = { ...g, steps: g.steps.map(s => { const o = s.act && s.act.other; return o && o.when.test(asked) ? { ...s, say: o.say, act: { ...s.act, dir: o.dir } } : s; }) };
  resetWatch();
  if (alertOn) { alertOn = false; clearTimeout(alertTimer); toPanel('alert', false); toOverlays('scam', []); }
  guide = g; step = 0; misses = 0; openedSettings = false; lastTarget = null; found = false; sig = null; fsig = null; pre1 = null;
  const n = g.steps.length;
  pushStep();
  if (!timer) timer = setInterval(tick, 120);
  tick(); // look for the field first
  sayLater(g.steps[0].say);
}

// The guide is finished: say so, with a green tick for a few seconds.
function finish(msg) {
  stopGuide(msg);
  const done = { title: 'Finished', level: 'ok', say: msg };
  showCard(done);
  setTimeout(() => { if (!guide && cardNow === done) showCard(null); }, 6000);
}

/* ---------- did you finish this step? ---------- */
let watch = {}; // how the control looked when the step began, and how it looks now
function resetWatch() { clearTimeout(slidDone); dragFrom0 = null; infoDrag = null; settleUntil = 0; watch = {}; }
const isSlide = s => !!(s.act && s.act.kind === 'slide');
const canWatch = s => !!(s.goal || (isSlide(s) && s.app !== 'info'));
// null = cannot tell, false = not yet, true = finished
function goalReached(s, rect) {
  const g = s.goal; if (!g) return null;
  if (g.dark) return !!nativeTheme.shouldUseDarkColors;
  const v = rect && rect.val; if (v === undefined || v === null || v === '') return null;
  if (g.on) return /^(1|true|on)$/i.test(String(v).trim());
  return typeof v === 'string' ? g.is.test(v) : null;
}
// Looks at the control now. Returns { done, msg } when finished, or { note } to show extra help.
function checkDone(s, rect) {
  const first = watch.s !== s; if (first) watch = { s, letGo: watch.letGo };
  if (s.goal) {
    const r = goalReached(s, rect); watch.known = r !== null;
    if (r) return { done: true, msg: first ? s.goal.already || 'This is already set. You are all set!' : s.goal.say };
    return {};
  }
  if (!isSlide(s) || s.app === 'info') return {};
  const let_go = watch.letGo; watch.letGo = false;
  const f = rect && rect.frac;
  if (typeof f !== 'number') return let_go ? { done: true } : {}; // the slider does not say where it is: moving it is enough
  const up = s.act.dir === 'right' || s.act.dir === 'up', prev = watch.prev; watch.prev = f;
  if (watch.start === undefined) {
    watch.start = f;
    if (up ? f >= 0.98 : f <= 0.02) return { done: true, msg: `The slider is already all the way to the ${s.act.dir}. You are all set!` };
    return let_go ? { done: true } : {};
  }
  const moved = (f - watch.start) * (up ? 1 : -1);
  // After you let go, a small move counts. Otherwise (arrow keys, volume keys) wait until it moved clearly and stopped,
  // because the Mac also changes the brightness a little by itself.
  if (let_go ? moved >= 0.02 : moved >= 0.1 && prev === f) return { done: true };
  if (moved <= -0.02 && let_go) return { note: `That went the other way. Hold the round knob and drag it to the ${s.act.dir}.` };
  return {};
}

function stopGuide(msg) {
  resetWatch();
  pendingSay = null; clearTimeout(sayTimer);
  guide = null; step = 0;
  toOverlays('target', null);
  showCard(null);
  showChip(null);
  lastTarget = null;
  toPanel('guide', null);
  if (msg) { toPanel('status', msg); say(msg); }
}

let lastTarget = null, lastAct = null;
// act: a hint for this moment only (scroll, move the pointer); otherwise the step's own act is used.
function pushStep(extra, rect, act) {
  if (!guide) return;
  const info = { name: guide.name, step, total: guide.steps.length, say: guide.steps[step].say, extra: extra || '' };
  toPanel('guide', info);
  if (rect !== undefined) { lastTarget = rect; lastAct = act || null; }
  if (rect && pendingSay) flushSay();
  if (rect && process.env.SHOWME_DEBUG && shownAt) console.log('[showme] circle shown', Date.now() - shownAt, 'ms after the step began');
  // The numbered circle + instruction always show on screen; the circle sits on the real button when we find it.
  const cur = guide.steps[step];
  const t = { rect: lastTarget, num: step + 1, say: info.say, extra: info.extra, total: info.total, prompt: cur.prompt || '', manual: cur.app === 'info' };
  // Last step, and ShowMe cannot see by itself that you are finished: offer a Done button.
  if (step === guide.steps.length - 1 && !(canWatch(cur) && watch.known !== false)) t.manual = true;
  if (cur.web) t.manual = webManual(cur);
  const how = lastAct || (offTrack ? null : cur.act);
  if (how) t.act = { kind: how.kind, dir: how.dir, label: how.label, ctrl: !!(lastTarget && lastTarget.ctrl), frac: lastTarget ? lastTarget.frac : undefined };
  toOverlays('target', t);
  showCard(t);
  showChip(offTrack ? null : t.rect, cur.prompt || cur.copy || '');
}

// found: we already know where this step's button is; sig: what the Settings page looked like then.
let found = false, sig = null, lastFull = 0;
const bundleOf = s => (s.app === 'dock' ? DOCK_ID : s.app === 'browser' ? 'browser' : SETTINGS_ID);
async function probe(s) { const r = await find(bundleOf(s), ['_'], 'probe'); return r.ok ? (r.focus || '') + '#' + r.sig : 'err:' + r.error; } // also notices a click that only moves the selection
async function probeFocus(s) { const r = await find(bundleOf(s), ['_'], 'probe'); return r.ok ? (r.focus || '') + '#' + r.sig : 'err:' + r.error; }
let fsig = null, pre1 = null, shownAt = 0; // how the field looked when the circle appeared (for click-to-continue steps)

function advance(rect) {
  shownAt = Date.now(); step += 1; misses = 0; offTrack = false; lastTarget = rect || null; lastAct = null; resetWatch(); found = !!rect; sig = null; fsig = null; pre1 = null; lastFull = Date.now();
  if (step >= guide.steps.length) { finish(guide.done || 'All done. You did it!'); return; }
  if (guide.steps[step].web || canWatch(guide.steps[step])) lastFull = 0; // see right away if it is already set
  pushStep('', lastTarget);
  sayLater(guide.steps[step].say);
}

// Without Accessibility the Dock just looks empty, so ask macOS directly instead of guessing from an empty answer.
const canSee = () => { try { return process.platform !== 'darwin' || systemPreferences.isTrustedAccessibilityClient(false); } catch (e) { return true; } };
const NO_PERMISSION = 'To see the orange dot, let Showme see your buttons. Press Open on the help bar.';
// A Dock that hides itself has no gear to circle yet: point at the edge where it slides out.
let dockEdge = null;
function hiddenDock(rect) {
  const d = screen.getPrimaryDisplay(), b = d.bounds, a = d.workArea;
  if (rect) { const cx = rect.x + rect.w / 2, cy = rect.y + rect.h / 2; if (cx > b.x && cx < b.x + b.width - 2 && cy > b.y && cy < b.y + b.height - 2) return null; } // it is out
  else if (a.x > b.x || a.width < b.width || a.y + a.height < b.y + b.height) return null; // always showing
  if (!dockEdge) { try { dockEdge = String(execFileSync('defaults', ['read', 'com.apple.dock', 'orientation'], { stdio: ['ignore', 'pipe', 'ignore'] })).trim(); } catch (e) { dockEdge = 'bottom'; } }
  if (dockEdge === 'left') return { side: 'left edge', dir: 'left', rect: { x: b.x + 2, y: b.y + b.height / 2 - 200, w: 12, h: 400 } };
  if (dockEdge === 'right') return { side: 'right edge', dir: 'right', rect: { x: b.x + b.width - 14, y: b.y + b.height / 2 - 200, w: 12, h: 400 } };
  return { side: 'bottom', dir: 'down', rect: { x: b.x + b.width / 2 - 220, y: b.y + b.height - 16, w: 440, h: 10 } };
}

async function tick() {
  if (!guide || ticking || dragFrom0 || Date.now() < settleUntil) return; // do not disturb while you drag
  ticking = true;
  try {
    if (guide.steps[step].app !== 'info' && !canSee()) { found = false; if (misses++ % 25 === 0) pushStep(NO_PERMISSION, null); toPanel('setup', 'accessibility'); return; }
    if (guide.steps[step].web) { await webTick(guide.steps[step]); return; }
    const s = guide.steps[step], nx0 = guide.steps[step + 1], nx = nx0 && nx0.app !== 'info' && !((s.prompt || s.waitNext) && !s.auto) ? nx0 : undefined; // steps where you type or paste wait for Next
    if (s.app === 'info') { if (!lastTarget && misses === 0) { misses = 1; pushStep('', null); } return; } // nothing to point at
    // Click-to-continue: as soon as you click the circled field, paste into it, or press Send, go to the next circle.
    const clickGo = (s.waitNext || s.prompt) && !s.auto && s.app === 'browser';
    if (clickGo && found) {
      const f = await probeFocus(s);
      if (!guide || guide.steps[step] !== s) return;
      if (f.startsWith('err:')) return;
      if (fsig === null) { fsig = f; return; }
      const [a] = f.split('#'), [b] = fsig.split('#');
      if (a === b && f.split('#')[1] === fsig.split('#')[1]) { if (Date.now() - lastFull < 6000) return; } // nothing changed yet (re-check the circle now and then)
      else {
      fsig = null;
      if (!nx0 || nx0.app === 'info') { advance(null); return; }
      // Same field as now (e.g. click the address bar, then paste into it): move on instantly.
      if (nx0.app === s.app && String(nx0.find) === String(s.find)) { advance(lastTarget); tick0(); return; }
      // Already found while you were busy: move there instantly, then double-check in the background.
      if (pre1 && pre1.step === step + 1) { const r = pre1.rect; pre1 = null; advance(r); tick0(); return; }
      advance(null); tick0(); return; // show the next card now; the circle follows as soon as it is found
      }
      // While waiting for your click, look for the next field in advance (once).
      if (!pre1 && Date.now() - shownAt > 700 && nx0 && nx0.app === s.app && String(nx0.find) !== String(s.find)) {
        const want = step + 1; pre1 = { step: -1 };
        const n = await locate(nx0);
        if (guide && step === want - 1 && n.rect) pre1 = { step: want, rect: n.rect };
      }
      return;
    }
    // Fast path: the circle is already showing. Just do a quick check whether the page changed (you clicked),
    // and only then search for the next button. A full re-check still runs every few seconds.
    if (found && !nx && Date.now() - lastFull < (canWatch(s) ? 2500 : 6000)) return; // circle is showing and we wait for Next: re-check now and then
    if (found && nx && Date.now() - lastFull < 2500) {
      const p = await probe(nx);
      if (!guide || guide.steps[step] !== s) return;
      if (sig === null) { sig = p; return; }
      if (p === sig) return;
      sig = p;
      const n = await locate(nx);
      if (!guide || guide.steps[step] !== s) return;
      if (n.rect) { advance(n.rect); tick0(); return; }
      found = false; // page changed but the next button is not there yet: look again for both
    }
    // Note how the page looks BEFORE searching, so a click made during the search is still noticed.
    const pre = nx ? await probe(nx) : null;
    const both = await locateBoth(s, nx);
    lastFull = Date.now();
    if (!guide || guide.steps[step] !== s) return; // the guide changed while we were looking
    if (dragFrom0 || Date.now() < settleUntil) { lastFull = 0; return; } // you started dragging meanwhile: look again after
    const cur = both.cur;
    // ShowMe never clicks or opens anything itself. If Settings is closed, it just tells you to open it.
    if (s.app === 'browser' && cur.res.error === 'not_running') { pushStep('First open Safari or Chrome from your Dock.', null); return; }
    if (s.app === 'settings' && cur.res.error === 'not_running') {
      pushStep('First open System Settings: click the grey gear in your Dock.', null);
      return;
    }
    if (cur.res.error === 'not_trusted') { pushStep('', null); toPanel('setup', 'accessibility'); return; }
    if (cur.res.error === 'no_automation') { pushStep('', null); toPanel('setup', 'automation'); return; }
    if (cur.res.error === 'not_mac') { toPanel('setup', 'mac'); return; }
    toPanel('setup', null);

    if (nx && both.next && both.next.rect) { advance(both.next.rect); tick0(); return; }
    if (s.app === 'dock') {
      const h = hiddenDock(cur.rect);
      if (h) { found = false; offTrack = false; pushStep(`Your Dock is hidden. Move the pointer to the ${h.side} of the screen and it slides out. Then click it.`, h.rect, { kind: 'move', dir: h.dir }); return; }
    }
    // Address bar not reported by the browser: circle the top middle of the browser window, where it always is.
    if (!cur.rect && s.fallbackTop && cur.res.ok && cur.res.window && cur.res.window.w > 200) {
      const w = cur.res.window;
      cur.rect = { x: w.x + w.w * 0.22, y: w.y + (cur.res.matches && cur.res.matches.length ? 8 : 44), w: w.w * 0.56, h: 30 };
    }
    if (cur.rect && (s.app === 'settings' || s.app === 'browser')) {
      // Is another app's window lying on top of the button? Then wait with the dot.
      const f = await find('--front', ['_']);
      if (!guide || guide.steps[step] !== s) return;
      const mine = s.app === 'settings' ? f.bid === SETTINGS_ID : BROWSER_IDS.test(f.bid || '');
      const own = /electron|showme/i.test((f.bid || '') + ' ' + (f.name || ''));
      const c = cur.rect, cx = c.x + c.w / 2, cy = c.y + c.h / 2, w = f.win;
      if (f.ok && !mine && !own && w && cx >= w.x && cx <= w.x + w.w && cy >= w.y && cy <= w.y + w.h) {
        found = false; offTrack = false; pushStep('', null); // keep the dot off the other window; it comes back when the button can be seen
        return;
      }
    }
    if (cur.rect) {
      const d = checkDone(s, cur.rect);
      if (d.done) { console.log('[showme] finished:', s.find[0]); if (nx0) advance(null); else finish(d.msg || 'All done. You did it!'); return; }
      if (d.note) { found = true; sig = pre; offTrack = false; pushStep(d.note, cur.rect); say(d.note); return; }
      misses = 0; if (!found) fsig = null; found = true; sig = pre; offTrack = false;
      pushStep('', cur.rect);
    } else {
      found = false;
      misses += 1;
      // It is on this page, just scrolled out of view: show the two-finger swipe.
      const far = outOfView(cur.res, s);
      if (far) { offTrack = false; pushStep(`You need to scroll to see it. Slide two fingers ${far} on the trackpad, or turn the mouse wheel ${far === 'up' ? 'down' : 'up'}.`, scrollArea(cur.res.window, s), { kind: 'swipe', dir: far }); return; }
      // You went somewhere else (tapped another thing or went back): circle the Back button so you can return.
      if (misses >= 2 && (s.app === 'settings' || s.app === 'browser') && cur.res.ok) {
        const b = await locate({ app: s.app, find: BACK_NAMES, back: true });
        if (!guide || guide.steps[step] !== s) return;
        if (b.rect) { offTrack = true; pushStep('You left this step. Click the Back arrow with the orange dot, then follow the steps again.', b.rect); return; }
      }
      offTrack = false;
      if (misses >= 2) pushStep('', null);
      if (s.app === 'dock' && misses >= 4) { pushStep('Can\'t find it in the Dock? Click the Apple logo at the top left, then System Settings.'); return; }
      if (misses >= 4) pushStep(`I can't see "${s.find[0]}" yet. Make sure the System Settings window is open and not hidden. If it is in the left list, scroll down a little.`);
    }
  } finally { ticking = false; }
}
const tick0 = () => setTimeout(tick, 50);

/* ---------- guides inside websites (Messenger, Facebook, YouTube, Gmail) ----------
   Web pages change a lot, so these steps have their own rules (step.web, written in guides.js):
   go: 'click' the button, 'type' in a box, press 'enter' / 'esc' / 'left' / 'right', 'hover' over something, 'slide' a slider,
       click somewhere in an 'area' of the page, 'look' at something and press Next, or bring the browser to the 'front'.
   When Showme cannot find a button, the card gets a Next button, so nobody gets stuck. Showme never clicks or sends anything. */
let wb = {}, siteAsk = 0; // wb: what we know about the web step you are on
const webNow = s => (wb.s === s ? wb : (wb = { s }));
const inside = (x, y, r, pad = 0) => !!r && x >= r.x - pad && x <= r.x + r.w + pad && y >= r.y - pad && y <= r.y + r.h + pad;
const webLook = q => find('--web', [JSON.stringify(q)]);
const isOwn = r => /electron|showme/i.test((r.frontBid || '') + ' ' + (r.frontName || ''));
function webManual(s) {
  if (['type', 'area', 'look'].includes(s.web.go) || s.web.next || step === guide.steps.length - 1) return true;
  return s.web.go !== 'front' && (misses >= 3 || !hookOn); // cannot find it, or cannot notice your clicks
}
// Is this website already open in the browser window you see?
function siteIsOpen(site, r) {
  if (!r || !r.ok) return false;
  const bar = (r.matches || []).find(m => typeof m.val === 'string'), url = bar ? bar.val.trim() : '', title = r.title || '';
  if (site.notUrl && site.notUrl.test(url) || site.notTitle && site.notTitle.test(title)) return false;
  if (/^\S+\.\S+$/.test(url) && !(site.byTitle && site.byTitle.test(url))) return site.url.test(url);
  return site.title.test(title);
}
const barLook = () => webLook({ groups: [{ n: openSite.BAR, text: true, top: true }], need: [0], quick: true });
async function startSiteGuide(g, asked) {
  const me = ++siteAsk;
  if (guide) stopGuide();
  const r = canSee() ? await barLook() : null;
  if (me !== siteAsk || guide) return; // you asked for something else meanwhile
  const open = r && r.ok && r.window && (r.front || isOwn(r)), first = openSite(SITES[g.site]);
  startGuide({ ...g, ready: true, steps: open ? (siteIsOpen(SITES[g.site], r) ? g.steps : first.slice(1).concat(g.steps)) : first.concat(g.steps), own: g.steps }, asked);
}
// Go to the next step (or skip one when you already did it).
function webGo(n = 1) {
  if (!guide) return;
  const s = guide.steps[step], to = guide.steps[step + n], w = webNow(s);
  let r = null;
  if (to && to.web && n === 1 && to.find.length) r = String(to.find) === String(s.find) ? lastTarget : w.nextRect || null;
  step += n - 1; advance(r); tick0();
}
const webSoon = (s, n, ms = 0) => setTimeout(() => { if (guide && guide.steps[step] === s) webGo(n); }, ms);
const BUTTONISH = /Button|Link|MenuItem|CheckBox|Tab|Slider|Text(Area|Field)|ComboBox/;
// All the places this step's button can be seen, best one first.
function webList(ms, s, win) {
  const o = s.web, c = screen.getCursorScreenPoint(), mid = m => [m.x + m.w / 2, m.y + m.h / 2];
  const far = m => { const [x, y] = mid(m); return o.near === 'cursor' ? Math.hypot(x - c.x, y - c.y) : o.near === 'low' ? -y : o.near === 'middle' && win ? Math.hypot(x - win.x - win.w / 2, y - win.y - win.h / 2) : y; };
  const list = ms.filter(m => !(o.minW && m.w < o.minW)).sort((a, b) => ((b.exact ? 1 : 0) - (a.exact ? 1 : 0)) || (BUTTONISH.test(b.role) - BUTTONISH.test(a.role)) || (a.i - b.i) || (far(a) - far(b)));
  return list.filter((m, k) => !list.slice(0, k).some(p => inside(...mid(m), p) || inside(...mid(p), m))); // a button and the words on it are one thing
}
const asRect = m => ({ x: m.x, y: m.y, w: m.w, h: m.h, frac: m.frac, ctrl: m.frac !== undefined });
// Words on the page, read like a picture: much faster than asking the browser, but only for buttons with words on them.
async function webOcr(s) {
  const o = await readPictures(null);
  if (!o || !o.ok || !o.lines || !BROWSER_IDS.test(o.bid || '')) return [];
  const tidy = x => String(x).toLowerCase().replace(/[‘’]/g, "'").replace(/[.…]+$/, '').trim(), out = [];
  o.lines.filter(l => !onOwnWindow(l) && (!o.win || l.y > o.win.y + 75)).forEach(l => s.find.forEach((n, i) => {
    const want = tidy(n.replace(/\*$/, '')), t = tidy(l.t);
    if (t === want || (/\*$/.test(n) && want.length > 7 && t.startsWith(want))) out.push({ i, exact: t === want, role: '', x: l.x, y: l.y, w: l.w, h: l.h });
  }));
  return out;
}
const WEB_HELP = 'I can\'t see this button yet. If the website asks you to sign in, do that first. You can also do this step yourself, then press Next.';
async function webTick(s) {
  const o = s.web, w = webNow(s), same = () => guide && guide.steps[step] === s, nx = guide.steps[step + 1];
  if (o.go === 'front') { await frontTick(s); return; }
  if (o.go === 'hover' && found && lastTarget) {
    const c = screen.getCursorScreenPoint();
    if (!inside(c.x, c.y, lastTarget)) w.over = 0; else if (!w.over) w.over = Date.now(); else if (Date.now() - w.over > 250) { webGo(); return; }
  }
  if (o.go === 'type' && w.typed && Date.now() - w.typed > 4000) { webGo(); return; } // you stopped typing
  if (Date.now() - lastFull < (found ? 3000 : s.find.length || o.until ? 700 : 2500)) return;
  const nextFind = nx && nx.web && nx.find.length ? nx : null, wantNext = nextFind && (o.until || o.optional || w.typed || misses > 0 || !w.looked);
  const groups = [{ n: s.find, text: o.text, top: o.top }, { n: o.alt ? o.alt.find : [] }, { n: nextFind ? nextFind.find : [], text: nextFind && nextFind.web.text, top: nextFind && nextFind.web.top }];
  const need = o.until || o.optional || w.typed ? (s.find.length ? [0, 2] : [2]) : s.find.length ? [0] : [];
  if (!wantNext) { groups[2].n = []; if (need.includes(2)) need.splice(need.indexOf(2), 1); }
  const ax = webLook({ groups: groups.some(g => g.n.length) ? groups : [], need });
  // Show the dot early if the words can be read from the picture; the browser's own answer replaces it.
  let quick = null, answered = false;
  const pic = s.find.length && !o.text && !o.icon && !o.single && !o.minW ? webOcr(s).catch(() => []).then(l => {
    const best = webList(l, s, w.win); if (!best.length) return; quick = best;
    if (answered || !same() || found) return;
    w.rects = best; misses = 0; found = true; pushStep('', asRect(best[0]));
  }) : null;
  const r = await ax; answered = true;
  if (!same()) return;
  lastFull = Date.now();
  if (r.error === 'not_running') { found = false; pushStep('First open Safari or Chrome from your Dock.', null); return; }
  if (r.error === 'not_trusted' || r.error === 'no_automation') { found = false; pushStep('', null); toPanel('setup', r.error === 'not_trusted' ? 'accessibility' : 'automation'); return; }
  if (r.error === 'not_mac') { toPanel('setup', 'mac'); return; }
  toPanel('setup', null);
  if (r.ok && !r.front && !isOwn(r)) { found = false; w.rects = null; w.win = null; pushStep('', null); return; } // you are in another app: wait
  const all = r.matches || [], of = g => all.filter(m => m.g === g);
  if (r.window) w.win = r.window;
  let list = webList(of(0).filter(m => !m.out), s, r.window);
  if (!list.length && pic) { await Promise.race([pic, new Promise(res => setTimeout(res, 1500))]); if (!same()) return; if (quick) list = quick; }
  const next = nextFind ? webList(of(2).filter(m => !m.out), nextFind, r.window) : [];
  const first = !w.looked; w.looked = true; if (first) w.early = next.length > 0; // was the next button there from the start?
  w.nextRect = next.length && !nextFind.web.single ? asRect(next[0]) : null;
  if (next.length && (o.until || (!list.length && (o.optional || (o.go === 'click' && !w.early && !first))))) { webGo(); return; }
  w.rects = list.length ? list : null;
  if (!list.length && o.top && r.window && r.window.w > 200) list = w.rects = [{ x: r.window.x + r.window.w * 0.22, y: r.window.y + 44, w: r.window.w * 0.56, h: 30 }]; // the address bar is always there
  if (list.length) {
    misses = 0; found = true;
    if (o.single && list.length > 1) { pushStep(o.many || '', null); return; } // several people or posts: you choose, any of them counts
    const rect = asRect(list[0]);
    if (isSlide(s)) { const d = checkDone(s, rect); if (d.done) { webGo(); return; } if (d.note) { pushStep(d.note, rect); say(d.note); return; } }
    pushStep('', rect); return;
  }
  found = false; misses += 1;
  if (!s.find.length) { pushStep('', null); return; }
  const alt = webList(of(1).filter(m => !m.out), { web: {} }, r.window)[0];
  if (alt) { pushStep(o.alt.say, asRect(alt)); return; }
  const off = of(0).filter(m => m.out && !(o.minW && m.w < o.minW) && r.window && m.y < r.window.y + r.window.h + 8000 && m.y > r.window.y - 8000).sort((a, b) => Math.abs(a.y) - Math.abs(b.y))[0];
  if (off && !o.icon) { const u = off.out === 'up', v = r.window; pushStep(`You need to scroll to see it. Slide two fingers ${off.out} on the trackpad, or turn the mouse wheel ${u ? 'down' : 'up'}.`, { x: v.x + v.w * 0.25, y: v.y + 90, w: v.w * 0.5, h: v.h - 120 }, { kind: 'swipe', dir: off.out }); return; }
  if (misses === 3 && !o.quiet && !o.optional) console.log('[showme] not found on the web page:', guide.id, 'step', step + 1, s.find.join(' | '));
  pushStep(misses >= 3 && !o.quiet && !o.optional ? WEB_HELP : '', null);
}
// Step "open the browser": done as soon as Safari or Chrome is the app in front.
async function frontTick(s) {
  if (Date.now() - lastFull < 500) return;
  const same = () => guide && guide.steps[step] === s, r = await barLook();
  if (!same()) return;
  lastFull = Date.now();
  if (r.error === 'not_trusted' || r.error === 'no_automation') { pushStep('', null); toPanel('setup', r.error === 'not_trusted' ? 'accessibility' : 'automation'); return; }
  toPanel('setup', null);
  if (r.ok && r.front) {
    if (!r.window) { pushStep('Hold Command and press N to open a window.', null); return; }
    if (siteIsOpen(SITES[guide.site], r)) guide = { ...guide, steps: [s, ...guide.own] }; // the website is already there
    webGo(); return;
  }
  const res = await find(DOCK_ID, s.find); if (!same()) return;
  const rect = pick(res, s), h = hiddenDock(rect);
  if (h) { found = false; pushStep(`Your Dock is hidden. Move the pointer to the ${h.side} of the screen and it slides out. Then click it.`, h.rect, { kind: 'move', dir: h.dir }); return; }
  found = !!rect; misses = rect ? 0 : misses + 1;
  pushStep(!rect && misses >= 4 ? 'Can\'t find it in the Dock? Open Safari or Chrome any way you like, and I will carry on.' : '', rect);
}
const AREA = { left: [0, 0.42], right: [0.5, 1], page: [0.14, 1] };
function webClick(x, y) {
  const s = guide.steps[step], w = webNow(s), go = s.web.go, nx = guide.steps[step + 1];
  if (onShowMe(x, y) || onOwnWindow({ x, y, w: 0, h: 0 })) return;
  if (go === 'click') { if (found && !offTrack && (w.rects || [lastTarget]).some(r => inside(x, y, r, 10))) webSoon(s, 1); return; }
  if (go === 'area') { const a = AREA[s.web.area], v = w.win; if (v && x > v.x + v.w * a[0] && x < v.x + v.w * a[1] && y > v.y + 80 && y < v.y + v.h) webSoon(s, 1, 300); return; }
  if (go === 'type' && w.typed && w.nextRect && inside(x, y, w.nextRect, 6)) webSoon(s, nx.web.go === 'click' ? 2 : 1); // already on to the next thing
}
function webKey(e, K) {
  if (panel && !panel.isDestroyed() && panel.isFocused()) return; // typing to Showme itself
  const s = guide.steps[step], w = webNow(s), go = s.web.go, nx = guide.steps[step + 1], enter = e.keycode === K.Enter || e.keycode === K.NumpadEnter;
  if (go === 'enter' && enter) webSoon(s, 1);
  else if (go === 'esc' && e.keycode === K.Escape) webSoon(s, 1);
  else if (go === 'left' && e.keycode === K.ArrowLeft) webSoon(s, 1);
  else if (go === 'right' && e.keycode === K.ArrowRight) webSoon(s, 1);
  else if (go === 'click' && s.web.enterToo && enter) webSoon(s, 1);
  else if (go === 'type') {
    if (enter) { if (w.typed && !e.shiftKey && nx && nx.web && (nx.web.go === 'enter' || nx.web.enterToo)) webSoon(s, 2); return; }
    if ([K.Shift, K.ShiftRight, K.Ctrl, K.CtrlRight, K.Alt, K.AltRight, K.Meta, K.MetaRight, K.Tab, K.Escape].includes(e.keycode) || (e.metaKey && e.keycode !== K.V)) return;
    if (!w.typed) lastFull = Math.min(lastFull, Date.now() - 2400); // start looking for the next button
    w.typed = Date.now(); // only when you typed, never what you typed
  }
}
function webScroll() { // the page moved, so the dot must look for its place again
  const s = guide.steps[step]; if (!s.web || !found || !s.find.length || s.web.top || isSlide(s)) return;
  found = false; wb.rects = null; lastFull = 0; settleUntil = Date.now() + 300; lastTarget = null; pushStep('', null);
}

/* ---------- instant reaction to your click or key press ---------- */
// ShowMe only LISTENS for clicks and keys (it never clicks or types anything itself).
// When you click inside the orange dot, it moves on right away instead of waiting to see the screen change.
function moveOn() {
  if (!guide) return;
  const s = guide.steps[step], nx0 = guide.steps[step + 1];
  fsig = null; sig = null;
  if (!nx0 || nx0.app === 'info') { advance(null); return; }
  if (nx0.app === s.app && String(nx0.find) === String(s.find) && lastTarget) { advance(lastTarget); tick0(); return; }
  if (pre1 && pre1.step === step + 1) { const r = pre1.rect; pre1 = null; advance(r); tick0(); return; }
  advance(null); tick0();
}
function onShowMe(x, y) { // a click on Showme's own card or copy box does not count
  return [card, chip].some(w => { if (!w || w.isDestroyed() || !w.isVisible()) return false; const b = w.getBounds(); return x >= b.x && x <= b.x + b.width && y >= b.y && y <= b.y + b.height; });
}
// Slide steps: pressing the slider is only the start. The step is done when you let go after moving it.
let dragFrom0 = null, slidDone = null, settleUntil = 0, infoDrag = null;
// Look at the control again soon (after a click or after letting go of a slider).
function lookAgain(ms) { settleUntil = Date.now() + ms; lastFull = 0; clearTimeout(slidDone); slidDone = setTimeout(tick, ms + 20); }
let hookOn = false;
function startHook() {
  if (hookOn || process.platform !== 'darwin') return;
  try {
    const { uIOhook, UiohookKey } = require('uiohook-napi');
    uIOhook.on('wheel', () => { if (guide) webScroll(); });
    uIOhook.on('mousedown', e => {
      if (guide) {
        const s = guide.steps[step];
        if (s.web && !isSlide(s)) { webClick(e.x, e.y); return; }
        if (s.app === 'info' && isSlide(s) && !onShowMe(e.x, e.y)) { clearTimeout(slidDone); infoDrag = { x: e.x, y: e.y, step }; return; }
        // Switches and menus: any click may have changed it, so look again instead of guessing.
        if (s.goal && found && watch.known) { if (!onShowMe(e.x, e.y)) lookAgain(700); return; }
      }
      if (!guide || !found || !lastTarget || offTrack) return;
      const s = guide.steps[step];
      if (s.app === 'info' || s.prompt || s.key) return; // paste and Enter steps move on with the keyboard instead
      if (onShowMe(e.x, e.y)) return;
      const r = lastTarget, pad = 14;
      if (e.x >= r.x - pad && e.x <= r.x + r.w + pad && e.y >= r.y - pad && e.y <= r.y + r.h + pad) {
        if (isSlide(s)) { clearTimeout(slidDone); dragFrom0 = { x: e.x, y: e.y, step }; toOverlays('target', null); return; } // hide the hint while you drag
        setTimeout(moveOn, 0);
      }
    });
    uIOhook.on('mouseup', e => {
      const k = infoDrag; infoDrag = null;
      if (k && guide && step === k.step) { // a slider Showme cannot see: a drag the right way inside System Settings counts
        const s = guide.steps[step], dx = e.x - k.x, dy = e.y - k.y, along = { right: dx, left: -dx, up: -dy, down: dy }[s.act.dir], side = Math.abs(s.act.dir === 'right' || s.act.dir === 'left' ? dy : dx);
        if (along >= 12 && along > side) slidDone = setTimeout(async () => { const f = await find('--front', ['_']); if (guide && guide.steps[step] === s && !infoDrag && f.bid === SETTINGS_ID) advance(null); }, 1200);
        return;
      }
      const d = dragFrom0; dragFrom0 = null;
      if (!d || !guide || step !== d.step) return;
      if (Math.hypot(e.x - d.x, e.y - d.y) >= 6) { watch.letGo = true; lookAgain(900); } // a moment to try again, then check where the knob is
      else { lastFull = 0; pushStep('', lastTarget); } // only a click: show the hint again
    });
    uIOhook.on('keydown', e => {
      if (!guide) return;
      const s = guide.steps[step];
      if (s.web) { webKey(e, UiohookKey); return; }
      if (s.prompt && e.metaKey && e.keycode === UiohookKey.V) setTimeout(moveOn, 150); // pasted
      else if ((s.key === 'enter' || s.enterToo) && (e.keycode === UiohookKey.Enter || e.keycode === UiohookKey.NumpadEnter)) setTimeout(moveOn, 0);
    });
    uIOhook.start();
    hookOn = true;
    console.log('[showme] instant click detection on');
  } catch (e) { console.log('[showme] instant click detection not available:', String(e && e.message || e)); }
}

/* ---------- understanding requests ---------- */
/* ---------- Free plan: 5 questions a day, back to 5 every new day (Pro and Premium: unlimited) ---------- */
const FREE_LIMIT = 5;
function usage() { const d = new Date().toLocaleDateString('en-CA'); if (!prefs.usage || prefs.usage.day !== d) prefs.usage = { day: d, n: 0 }; return prefs.usage; }
function questionsLeft() { return (prefs.plan || 'free') === 'free' ? Math.max(0, FREE_LIMIT - usage().n) : null; }
function canAsk() {
  if (questionsLeft() !== 0) return true;
  if (guide) stopGuide();
  const msg = `You have used your ${FREE_LIMIT} free questions for today. You get ${FREE_LIMIT} more tomorrow, or upgrade to Pro for unlimited questions.`;
  showCard({ title: 'Free questions used up', level: 'careful', say: msg, actions: [{ label: 'See plans', cmd: 'plans' }, { label: 'Dismiss', cmd: 'dismiss' }] });
  toPanel('status', 'Free questions used up for today.'); say(msg);
  return false;
}
// Learn lessons (vibe coding and more) are part of Pro and Premium.
function learnLocked(g) {
  if (!g || (prefs.plan || 'free') !== 'free' || !['learn', 'vibe'].includes(g.group)) return false;
  if (guide) stopGuide();
  const msg = 'How to vibe code is part of the Pro plan. Upgrade to Pro to open these lessons.';
  showCard({ title: 'How to vibe code is part of Pro', level: 'careful', say: msg, actions: [{ label: 'See Pro plan', cmd: 'plans' }, { label: 'Dismiss', cmd: 'dismiss' }] });
  say(msg); return true;
}
function countQuestion() {
  if ((prefs.plan || 'free') !== 'free') return;
  usage().n++; savePrefs();
  if (homeWin && !homeWin.isDestroyed()) homeWin.webContents.send('usage-changed');
  const left = questionsLeft();
  if (left === 2 || left === 1) setTimeout(() => toPanel('status', `${left} free question${left === 1 ? '' : 's'} left today.`), 4000);
}
ipcMain.handle('get-usage', () => ({ plan: prefs.plan || 'free', used: usage().n, limit: FREE_LIMIT, left: questionsLeft() }));
function handleText(text) {
  text = String(text || '').trim();
  if (!text) return;
  toPanel('heard', text);
  const c = command(text);
  if (guide && c) {
    if (c === 'next') advance();
    else if (c === 'again') say(guide.steps[step].say);
    else stopGuide('Okay, stopped.');
    return;
  }
  if (!canAsk()) return;
  // "Is this a scam? <message>": check the message for warning signs and explain in plain words.
  if (SCAM_TRIGGER.test(text)) {
    const msg = text.replace(SCAM_TRIGGER, '').trim();
    if (!msg) { toPanel('scam-mode'); say('Okay. Paste or read me the message, and I will tell you if it looks like a scam.'); return; }
    const r = scamCheck(msg);
    countQuestion();
    if (guide) stopGuide();
    showCard({ title: r.level === 'scam' ? 'Looks like a scam' : r.level === 'careful' ? 'Be careful' : 'No scam signs found', level: r.level, say: r.say });
    toPanel('status', r.level === 'scam' ? 'This looks like a scam. Do not click.' : r.level === 'careful' ? 'Be careful with this one.' : 'No usual scam signs.');
    say(r.say);
    if (r.level === 'scam') setTimeout(() => { if (!guide) toPanel('status', 'Say "block unknown callers" to learn how to block them.'); }, 9000);
    return;
  }
  const g = match(text);
  if (g) { if (learnLocked(g)) return; countQuestion(); startGuide(g, text); return; }
  const msg = 'Sorry, I did not catch that. Try saying Wi-Fi, bigger letters, video call, or send an email.';
  toPanel('status', msg); say(msg);
}

/* ---------- voice in: Whisper running on this laptop ---------- */
let asr = null, asrLoading = null;
async function getAsr() {
  if (asr) return asr;
  if (!asrLoading) {
    asrLoading = (async () => {
      const t = require('@huggingface/transformers');
      t.env.cacheDir = path.join(app.getPath('userData'), 'models');
      toPanel('status', 'Getting voice ready. The first time takes about a minute.');
      asr = await t.pipeline('automatic-speech-recognition', 'Xenova/whisper-base.en', { dtype: 'q8' });
      return asr;
    })().catch(e => { asrLoading = null; throw e; });
  }
  return asrLoading;
}

let asrChain = Promise.resolve(); // one reading at a time (live words + the final text)
ipcMain.handle('transcribe', (_e, samples) => { const p = asrChain.then(() => transcribeNow(samples)); asrChain = p.catch(() => {}); return p; });
async function transcribeNow(samples) {
  try {
    const pipe = await getAsr();
    const audio = samples instanceof Float32Array ? samples : new Float32Array(samples);
    const out = await pipe(audio);
    const text = String((out && out.text) || '').replace(/\[.*?\]|\(.*?\)/g, '').replace(/\s+/g, ' ').trim();
    return { text };
  } catch (e) {
    return { error: String(e && e.message || e) };
  }
}
ipcMain.on('ask', (_e, text) => handleText(text));
ipcMain.on('pick', (_e, id) => { const g = GUIDES.find(x => x.id === id); if (g && !learnLocked(g) && canAsk()) { countQuestion(); startGuide(g); } });
ipcMain.on('cmd', (_e, c) => {
  if (!guide) return;
  if (c === 'next') advance(); else if (c === 'again') say(guide.steps[step].say); else stopGuide();
});
ipcMain.on('say', (_e, t) => say(t));
ipcMain.on('hush', () => { if (sayProc) try { sayProc.kill(); } catch (e) {} });
ipcMain.on('open-accessibility', () => {
  try { systemPreferences.isTrustedAccessibilityClient(true); } catch (e) {}
  shell.openExternal('x-apple.systempreferences:com.apple.preference.security?Privacy_Accessibility');
});
ipcMain.on('open-automation', () => shell.openExternal('x-apple.systempreferences:com.apple.preference.security?Privacy_Automation'));

/* ---------- home window: Home, Plans (Free / Pro / Premium, not for sale yet), About ---------- */
let homeWin = null;
function openHome(page) {
  if (homeWin && !homeWin.isDestroyed()) { homeWin.show(); homeWin.focus(); if (page) homeWin.webContents.executeJavaScript(`document.querySelector('.nav[data-p=${page}]').click()`).catch(() => {}); return; }
  homeWin = new BrowserWindow({ width: 900, height: 640, minWidth: 820, minHeight: 560, titleBarStyle: 'hiddenInset', trafficLightPosition: { x: 20, y: 30 }, backgroundColor: '#fff7de', title: 'Showme',
    webPreferences: { preload: path.join(__dirname, 'preload.js') } });
  homeWin.loadFile(path.join(__dirname, 'home.html'), page ? { hash: page } : undefined);
  homeWin.on('closed', () => { homeWin = null; });
  setTimeout(() => ensureBar(false), 600);
}
ipcMain.on('open-home', (_e, page) => openHome(page));
ipcMain.handle('version', () => app.getVersion());
// Plan is only shown in the app for now: no payment is taken and no features change.
ipcMain.handle('get-plan', () => prefs.plan || 'free');
ipcMain.handle('set-plan', (_e, p) => { if (['free', 'pro', 'premium'].includes(p)) { prefs.plan = p; savePrefs(); if (homeWin && !homeWin.isDestroyed()) homeWin.webContents.send('usage-changed'); } return prefs.plan; });
/* ---------- Family (Premium): email family members when a scam is caught ----------
   Sends through the Mail app on this Mac (the email account already set up there). Only a short note is sent:
   which app, what kind of scam, and the time. The screen text itself never leaves this Mac. */
function familyPrefs() { const f = prefs.family || {}; return { name: f.name || '', on: f.on !== false, members: Array.isArray(f.members) ? f.members : [], log: Array.isArray(f.log) ? f.log : [] }; }
const MAIL_SCRIPT = `on run argv
  set subj to item 1 of argv
  set bodyText to item 2 of argv
  tell application "Mail"
    if (count of accounts) is 0 then error "no-mail-account"
    set m to make new outgoing message with properties {subject:subj, content:bodyText, visible:false}
    tell m
      repeat with i from 3 to count of argv
        make new to recipient at end of to recipients with properties {address:(item i of argv)}
      end repeat
    end tell
    send m
  end tell
  return "sent"
end run`;
function sendMail(subject, body, to) {
  return new Promise(res => {
    if (process.platform !== 'darwin') return res({ ok: false, error: 'Only works on a Mac.' });
    execFile('osascript', ['-e', MAIL_SCRIPT, subject, body, ...to], { timeout: 30000 }, (err, out, serr) => {
      if (!err) return res({ ok: true });
      const m = String(serr || err.message);
      if (/no-mail-account/.test(m)) return res({ ok: false, error: 'The Mail app has no email account yet. Open Mail and add one first.' });
      if (/-1743|not allowed|Not authorized/i.test(m)) return res({ ok: false, error: 'Showme is not allowed to use Mail. Allow it in System Settings, Privacy and Security, Automation.' });
      res({ ok: false, error: 'Could not send: ' + m.split('\n')[0].slice(0, 160) });
    });
  });
}
function familyLog(entry) { const f = familyPrefs(); f.log = [entry, ...f.log].slice(0, 20); prefs.family = f; savePrefs(); if (homeWin && !homeWin.isDestroyed()) homeWin.webContents.send('family-changed'); }
let lastFamilyMail = 0;
async function tellFamily(hit, app) {
  const f = familyPrefs();
  const to = f.members.map(m => m.email).filter(Boolean);
  if (prefs.plan !== 'premium' || !f.on || !to.length) return false;
  if (Date.now() - lastFamilyMail < 120000) return false; // at most one email every 2 minutes
  lastFamilyMail = Date.now();
  const who = f.name || 'Your family member';
  const when = new Date().toLocaleString('en-SG', { dateStyle: 'medium', timeStyle: 'short' });
  const body = `Hi,\n\nShowme found a possible scam on ${who}'s Mac${app ? ' in ' + app : ''}.\n\nWhat Showme saw: ${(hit.reasons && hit.reasons.join(' ')) || hit.say}\n\nTime: ${when}\n\nShowme has already warned ${f.name || 'them'} on screen. It may help to give them a quick call to check they are okay.\n\nFor privacy, the message itself stays on their Mac and is not included here.\n\n- Showme`;
  const r = await sendMail(`Showme: possible scam on ${who}'s Mac`, body, to);
  familyLog({ t: Date.now(), app: app || '', kind: hit.key || 'scam', ok: r.ok, error: r.error || '' });
  return r.ok;
}
ipcMain.handle('get-family', () => familyPrefs());
ipcMain.handle('set-family', (_e, f) => {
  const cur = familyPrefs();
  const members = (Array.isArray(f.members) ? f.members : []).slice(0, 4)
    .map(m => ({ name: String(m.name || '').slice(0, 60), email: String(m.email || '').trim().slice(0, 120) }))
    .filter(m => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m.email));
  prefs.family = { name: String(f.name || '').slice(0, 60), on: f.on !== false, members, log: cur.log }; savePrefs();
  return familyPrefs();
});
ipcMain.handle('test-family', async () => {
  const f = familyPrefs(); const to = f.members.map(m => m.email);
  if (!to.length) return { ok: false, error: 'Add a family email first.' };
  const r = await sendMail('Showme test: family alerts are working', `Hi,\n\nThis is a test from Showme on ${f.name || 'your family member'}'s Mac.\n\nIf Showme ever finds a possible scam on their screen, you will get an email like this.\n\n- Showme`, to);
  familyLog({ t: Date.now(), app: '', kind: 'test', ok: r.ok, error: r.error || '' });
  return r;
});
// Make sure the help bar is on screen: rebuild it if it was closed, bring it back if it was moved off screen.
function ensureBar(focus) {
  if (!panel || panel.isDestroyed()) { makePanel(); collapsed = false; }
  const b = panel.getBounds();
  const onScreen = screen.getAllDisplays().some(d => { const a = d.workArea; return b.x + b.width > a.x + 20 && b.x < a.x + a.width - 20 && b.y + b.height > a.y + 20 && b.y < a.y + a.height - 20; });
  if (!onScreen) { const wa = screen.getPrimaryDisplay().workArea; panel.setPosition(wa.x + Math.round((wa.width - b.width) / 2), wa.y + wa.height - b.height - 12); }
  panel.setAlwaysOnTop(true, 'floating'); panel.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  if (focus) { panel.show(); panel.focus(); } else panel.showInactive();
  panel.moveTop();
}
ipcMain.on('show-bar', () => ensureBar(true));
ipcMain.on('home-action', (_e, a) => {
  ensureBar(true);
  if (a === 'ask') toPanel('focus-input');
  else if (a === 'scam') toPanel('scam-mode');
  else if (a === 'learn') toPanel('open-folder', 'learn');
});
// A guide chosen on the home page: the page steps aside, so the button to click is not behind it.
function asideThen(fn) { ensureBar(false); if (homeWin && !homeWin.isDestroyed()) homeWin.hide(); setTimeout(fn, 250); }
ipcMain.on('home-pick', (_e, id) => { const g = GUIDES.find(x => x.id === id); if (g && !learnLocked(g) && canAsk()) { countQuestion(); asideThen(() => startGuide(g)); } });
ipcMain.on('home-ask', (_e, text) => { const g = match(String(text || '')); if (g && !SCAM_TRIGGER.test(text)) asideThen(() => handleText(text)); else { ensureBar(false); handleText(text); } });

/* ---------- setup window: permissions with buttons, no Terminal needed ---------- */
let setupWin = null;
function openSetup() {
  if (setupWin && !setupWin.isDestroyed()) { setupWin.show(); setupWin.focus(); return; }
  setupWin = new BrowserWindow({ width: 560, height: 610, resizable: false, titleBarStyle: 'hiddenInset', backgroundColor: '#fff7de', alwaysOnTop: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js') } });
  setupWin.loadFile(path.join(__dirname, 'setup.html'));
  setupWin.on('closed', () => { setupWin = null; });
}
async function permissionStatus() {
  const st = { accessibility: false, automation: false, screen: false, microphone: false };
  try { st.accessibility = systemPreferences.isTrustedAccessibilityClient(false); } catch (e) {}
  try { st.screen = systemPreferences.getMediaAccessStatus('screen') === 'granted'; } catch (e) {}
  try { st.microphone = systemPreferences.getMediaAccessStatus('microphone') === 'granted'; } catch (e) {}
  if (st.accessibility) { const r = await find('--front', ['_']); st.automation = !!(r && r.ok); }
  return st;
}
ipcMain.handle('setup-status', () => permissionStatus());
ipcMain.on('setup-fix', async (_e, k) => {
  const pane = q => shell.openExternal('x-apple.systempreferences:com.apple.preference.security?' + q);
  if (k === 'accessibility') { try { systemPreferences.isTrustedAccessibilityClient(true); } catch (e) {} pane('Privacy_Accessibility'); }
  else if (k === 'automation') { await find('--front', ['_']); pane('Privacy_Automation'); }
  else if (k === 'screen') { readPictures({ x: 0, y: 0, w: 50, h: 50 }).catch(() => {}); pane('Privacy_ScreenCapture'); }
  else if (k === 'microphone') { try { await systemPreferences.askForMediaAccess('microphone'); } catch (e) {} }
});
ipcMain.on('setup-close', () => { prefs.setupDone = true; savePrefs(); if (setupWin && !setupWin.isDestroyed()) setupWin.close(); });
ipcMain.on('relaunch', () => { app.relaunch(); app.exit(0); });
ipcMain.on('open-setup', () => openSetup());
ipcMain.on('copy-report-menu', async () => { await copyReportNow(); });
async function copyReportNow() {
  const st = await permissionStatus();
  const text = ['Showme problem report', 'Version ' + app.getVersion() + ' | macOS ' + process.getSystemVersion() + ' | ' + process.arch + ' | packaged: ' + app.isPackaged,
    'Permissions: ' + JSON.stringify(st), 'Scam Alert: ' + (prefs.scamAlert === false ? 'OFF' : 'on') + ' | guide running: ' + !!guide + ' | last scan: ' + lastScan, 'Finder: ' + (FS.ready ? 'ready' : 'not ready, fails ' + FS.fails) + ' | Pictures: ' + (FO.ready ? 'ready' : 'not ready, fails ' + FO.fails) + ' | Click detection: ' + (hookOn ? 'on' : 'off'),
    '--- last messages ---'].concat(LOG.slice(-120)).join('\n');
  clipboard.writeText(text);
  return true;
}
ipcMain.handle('copy-report', () => copyReportNow());
ipcMain.on('hide', () => panel && panel.hide());
let collapsed = false, savedW = 512, dragFrom = null;
ipcMain.on('mini', (_e, on) => {
  if (!panel || panel.isDestroyed()) return;
  const b = panel.getBounds(), wa = screen.getDisplayMatching(b).workArea;
  if (on) {
    savedW = b.width; collapsed = true;
    // The logo keeps its size and its place on the screen: its middle is 33 from the left and 36 from the bottom of the bar.
    panel.setBounds({ x: b.x + 5, y: b.y + b.height - 64, width: 56, height: 56 });
  } else {
    collapsed = false;
    const x = Math.max(wa.x, Math.min(b.x - 5, wa.x + wa.width - savedW - 8)), y = Math.max(wa.y, Math.min(b.y + b.height - 64, wa.y + wa.height - 72));
    panel.setBounds({ x, y, width: savedW, height: 72 });
  }
});
ipcMain.on('drag-start', (_e, sx, sy) => { if (panel && !panel.isDestroyed()) { const b = panel.getBounds(); dragFrom = { x: b.x, y: b.y, sx, sy }; } });
ipcMain.on('drag-move', (_e, sx, sy) => {
  if (!dragFrom || !panel || panel.isDestroyed()) return;
  panel.setPosition(Math.round(dragFrom.x + sx - dragFrom.sx), Math.round(dragFrom.y + sy - dragFrom.sy));
});
ipcMain.on('resize', (_e, big) => {
  if (!panel || panel.isDestroyed() || collapsed) return;
  const b = panel.getBounds(), h = typeof big === 'number' ? big : big ? 180 : 72;
  if (b.height !== h) panel.setBounds({ x: b.x, y: b.y + b.height - h, width: b.width, height: h });
});
ipcMain.handle('guides', () => GUIDES.filter(g => !g.hidden).map(g => ({ id: g.id, name: g.name, group: g.group, part: g.part, art: g.art, kw: g.kw })));
ipcMain.handle('mic', async () => {
  if (process.platform !== 'darwin') return true;
  try { return await systemPreferences.askForMediaAccess('microphone'); } catch (e) { return false; }
});

/* ---------- start ---------- */
app.whenReady().then(() => {
  startHook();
  setTimeout(async () => { const st = await permissionStatus(); openHome(); if (!prefs.setupDone || !st.accessibility || !st.automation) openSetup(); }, 1200);
  loadPrefs();
  try { if (process.platform === 'darwin' && app.dock && !app.isPackaged) app.dock.setIcon(path.join(__dirname, '..', 'assets', 'icon.png')); } catch (e) { console.error(e); }
  makeOverlays();
  makePanel();
  makeCard();
  makeChip();
  screen.on('display-added', makeOverlays);
  screen.on('display-removed', makeOverlays);
  screen.on('display-metrics-changed', makeOverlays);

  const img = nativeImage.createFromPath(path.join(__dirname, '..', 'assets', 'icon.png')).resize({ width: 18, height: 18 });
  tray = new Tray(img);
  tray.setToolTip('Showme');
  buildTrayMenu();
  scamTimer = setInterval(scamScan, 250); // a new check starts as soon as the last one is done

  globalShortcut.register('Alt+Space', () => { panel.show(); toPanel('listen'); });
  getAsr().then(() => toPanel('status', 'Ready. Press the yellow button and tell me what you need.')).catch(() => toPanel('status', 'Voice could not load. You can still type.'));
});

function buildTrayMenu() {
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Show Showme', click: () => ensureBar(true) },
    { label: 'Open Showme home', click: () => openHome() },
    { label: 'Plans', click: () => openHome('plans') },
    { label: 'Setup and permissions…', click: () => openSetup() },
    { label: 'Copy problem report', click: () => ipcMain.emit('copy-report-menu') },
    { label: 'Scam Alert (checks the screen on this Mac only)', type: 'checkbox', checked: prefs.scamAlert !== false, click: m => setScamAlert(m.checked) },
    { label: 'Talk to Showme (Option + Space)', click: () => { panel.show(); toPanel('listen'); } },
    { type: 'separator' },
    { label: 'Quit', click: () => app.quit() },
  ]));
}

app.on('will-quit', () => { globalShortcut.unregisterAll(); if (hookOn) { try { require('uiohook-napi').uIOhook.stop(); } catch (e) {} } [FS, FO].forEach(S => { if (S.proc) { S.fails = 99; try { S.proc.kill(); } catch (e) {} } }); });
app.on('window-all-closed', () => app.quit());
app.on('activate', () => openHome());
