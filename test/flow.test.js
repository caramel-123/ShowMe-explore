// Runs the real src/main.js with a pretend screen and a pretend person, and follows the app guides from start to end.
// Nothing opens on your Mac. Run: npm run test:flow   (or: node test/flow.test.js gmail)
const Module = require('module'), { EventEmitter } = require('events'), path = require('path'), { spawn } = require('child_process');
const norm = s => s.toLowerCase().replace(/[‘’]/g, "'").replace(/…/g, '...').trim();
let cursor = { x: 5, y: 5 };
const args = process.argv.slice(2), piece = (args.find(x => /^\d+\/\d+$/.test(x)) || '1/1').split('/').map(Number), groups = args.filter(x => !/^\d+\/\d+$/.test(x));
if (!groups.length) { // every app at the same time
  // each list in a few pieces, so all of them are done in a minute or so
  const jobs = Object.entries({ messenger: 5, facebook: 6, youtube: 4, gmail: 4, shopee: 5, grab: 1 }).flatMap(([g, n]) => Array.from({ length: n }, (_, i) => [g, `${i + 1}/${n}`]));
  let left = jobs.length, bad = 0; const queue = [...jobs];
  const run = () => { const j = queue.shift(); if (j) spawn(process.execPath, [__filename, ...j], { stdio: 'inherit' }).on('exit', c => { bad += c ? 1 : 0; if (!--left) { console.log(bad ? 'Some guides are BAD' : 'Every guide works from start to end'); process.exit(bad ? 1 : 0); } run(); }); };
  for (let i = 0; i < 10; i++) run();
  return;
}
/* ---------- the pretend screen: it shows the button of this step, and the next one only after you did this step ---------- */
let open = false, url = 'newtab.example', labels = [];
const tidy = x => norm(String(x).replace(/\*$/, '')), WIN = { x: 0, y: 0, w: 1200, h: 800 };
const rect = i => ({ x: 560, y: 200 + i * 90, w: 420, h: 24 });
function answer([bundle, a]) {
  if (bundle === '--front') return { ok: true, bid: 'com.google.Chrome', name: 'Google Chrome', win: WIN };
  if (bundle === '--web') {
    const q = JSON.parse(a), matches = [];
    q.groups.forEach((g, n) => (g.n || []).forEach((name, i) => {
      if (g.top) { if (name === 'Address and search bar') matches.push({ g: n, i, exact: true, role: 'AXTextField', x: 300, y: 50, w: 500, h: 28, val: url }); return; }
      labels.forEach((x, k) => { const t = norm(x), exact = t === tidy(name); if (exact || (/\*$/.test(name) && t.startsWith(tidy(name)))) matches.push({ g: n, i, exact, role: g.text ? 'AXTextField' : 'AXButton', ...rect(k) }); });
    }));
    return { ok: true, front: open, frontBid: open ? 'com.google.Chrome' : 'com.apple.finder', window: open ? WIN : null, title: '', matches };
  }
  if (bundle.startsWith('--')) return { ok: false, error: 'no_front' };
  if (bundle === 'com.apple.dock') return { ok: true, window: null, matches: [{ i: a.split('|').indexOf('Google Chrome'), role: 'AXDockItem', x: 700, y: 840, w: 40, h: 40, exact: true, ctrl: null }] };
  return { ok: true, window: WIN, matches: [] };
}
/* ---------- pretend Electron, finder and mouse ---------- */
const sent = []; const hook = new EventEmitter(); hook.start = () => {};
class Win extends EventEmitter {
  constructor() { super(); this.webContents = Object.assign(new EventEmitter(), { send: (ch, d) => sent.push([ch, d]), executeJavaScript: async () => {} }); this.b = { x: 9000, y: 9000, width: 10, height: 10 }; }
  getBounds() { return this.b; } isFocused() { return false; } isDestroyed() { return false; } isVisible() { return true; } loadFile() { return Promise.resolve(); }
}
const any = () => new Proxy(function () {}, { get: (_, k) => k === 'then' ? undefined : k === Symbol.toPrimitive ? () => '' : any(), apply: () => any(), construct: () => any() });
for (const k of ['setAlwaysOnTop', 'setVisibleOnAllWorkspaces', 'setIgnoreMouseEvents', 'setPosition', 'setBounds', 'showInactive', 'show', 'hide', 'focus', 'destroy', 'setSize', 'setContentProtection']) Win.prototype[k] = () => {};
const ipcMain = new EventEmitter(); ipcMain.handle = () => {};
const area = { x: 0, y: 0, width: 1400, height: 900 }, display = { bounds: area, workArea: { ...area, height: 830 } };
const electron = { app: Object.assign(new EventEmitter(), { whenReady: () => ({ then: () => {} }), getPath: () => require('os').tmpdir(), requestSingleInstanceLock: () => true, isPackaged: false, quit() {}, setName() {}, getVersion: () => '0', dock: null, commandLine: { appendSwitch() {} } }),
  BrowserWindow: Win, screen: Object.assign(new EventEmitter(), { getAllDisplays: () => [display], getPrimaryDisplay: () => display, getDisplayNearestPoint: () => display, getCursorScreenPoint: () => cursor }), nativeTheme: { shouldUseDarkColors: false }, ipcMain, shell: any(),
  systemPreferences: { isTrustedAccessibilityClient: () => true }, globalShortcut: any(), Tray: any(), nativeImage: any(), Menu: any(), clipboard: { writeText() {} } };
const load = Module._load, cp = require('child_process');
function fakeSpawn(cmd) {
  const p = new EventEmitter(); p.stdout = new EventEmitter(); p.stderr = new EventEmitter(); p.kill = () => {};
  p.stdin = { write: l => { const a = JSON.parse(l); setTimeout(() => p.stdout.emit('data', JSON.stringify(answer(a)) + '\n'), 5); } };
  if (cmd === 'osascript') setTimeout(() => p.stdout.emit('data', '{"ready":true}\n'), 5);
  return p;
}
Module._load = function (n, ...r) {
  if (n === 'electron') return electron;
  if (n === 'uiohook-napi') return { uIOhook: hook, UiohookKey: { V: 47, Enter: 28, NumpadEnter: 3612, Escape: 1, ArrowLeft: 57419, ArrowRight: 57421, Tab: 15, Shift: 42, ShiftRight: 54, Ctrl: 29, CtrlRight: 3613, Alt: 56, AltRight: 3640, Meta: 3675, MetaRight: 3676 } };
  if (n === 'child_process') return { ...cp, spawn: fakeSpawn, execFile: (c, a, o, cb) => cb && cb(null, '{}', ''), execFileSync: () => 'bottom' };
  return load.call(this, n, ...r);
};
/* ---------- the pretend person ---------- */
const src = require('fs').readFileSync(path.join(__dirname, '../src/main.js'), 'utf8') + '\nmodule.exports = { startGuide, stopGuide, startHook, makeOverlays, makePanel, makeCard, makeChip, now: () => ({ guide, step, found, lastTarget, offTrack }) };';
const m = new Module(path.join(__dirname, '../src/main.js'), module); m.filename = m.id; m.paths = module.paths;
const log = console.log; console.log = () => {}; m._compile(src, m.filename); const M = m.exports;
M.makeOverlays(); M.makePanel(); M.makeCard(); if (M.makeChip) M.makeChip(); M.startHook();
const { GUIDES, SITES } = require('../src/guides'); const sleep = t => new Promise(r => setTimeout(r, t));
// Counts only the time it is awake, so a Mac that falls asleep meanwhile does not spoil the test.
const until = async (f, t) => { for (let k = 0; k < t / 15; k++) { if (f()) return true; await sleep(15); } return false; };
const name = s => s && s.find.length ? [s.find[0].replace(/\*$/, '')] : [];
const press = (x, y) => hook.emit('mousedown', { x, y }), key = k => hook.emit('keydown', { keycode: k });
(async () => {
  let bad = 0, n = 0;
  for (const g of GUIDES.filter(x => x.site && (groups.includes(x.group) || groups.includes(x.id))).filter((_, k) => k % piece[1] === piece[0] - 1)) {
    n++; open = false; url = 'newtab.example'; labels = []; cursor = { x: 5, y: 5 }; let why = ''; M.startGuide(g);
    if (!await until(() => M.now().guide && M.now().guide.steps[0].web.go === 'front', 3000)) why = 'does not start with the browser';
    const steps = why ? [] : M.now().guide.steps; let from = -1, i = 0; const alive = () => M.now().guide;
    while (!why && alive()) {
      i = M.now().step; const s = steps[i], nx = steps[i + 1], o = s.web, where = `step ${i + 1} "${s.say.slice(0, 40)}"`;
      if (i <= from) { why = `${where} came back`; break; }
      from = i; labels = i < 4 ? [] : o.go === 'look' && o.until ? [] : name(s);
      const has = () => M.now().found && M.now().lastTarget, needs = o.go !== 'look' && o.go !== 'area' && s.find.length && !o.optional;
      if (needs && !await until(has, 4500)) { why = `${where}: no dot`; break; }
      if (o.optional && labels.length) await until(has, 4500);
      await sleep(250); if (!alive() || M.now().step !== i) { why = `${where} moved on by itself`; break; }
      const show = () => { labels = name(s).concat(name(nx)); }, r = M.now().lastTarget, mid = r && [r.x + r.w / 2, r.y + r.h / 2], moved = () => !alive() || M.now().step > i;
      if (o.go === 'front') open = true;
      else if (o.go === 'click') { if (mid) press(...mid); else ipcMain.emit('card-next'); }
      else if (o.go === 'type') { press(...(mid || [500, 60])); key(30); if (i >= 4) show(); await sleep(60);
        if (nx && nx.web.go === 'enter') { key(28); if (i < 4) url = SITES[g.site].address; }
        else if (nx && nx.web.go === 'click') { await until(() => false, 900); const k = labels.indexOf(name(nx)[0]), q = rect(k); press(q.x + 9, q.y + 9); if (!await until(moved, 600)) ipcMain.emit('card-next'); }
        else ipcMain.emit('card-next'); }
      else if (o.go === 'enter') { key(28); url = i < 4 ? SITES[g.site].address : url; }
      else if (o.go === 'esc') key(1); else if (o.go === 'left') key(57419); else if (o.go === 'right') key(57421);
      else if (o.go === 'hover') cursor = { x: mid[0], y: mid[1] };
      else if (o.go === 'area') press(o.area === 'left' ? 200 : 900, 500);
      else if (o.go === 'look' && o.until) labels = name(nx);
      else ipcMain.emit('card-next');
      if (o.optional) labels = name(nx);
      if (!await until(moved, 4000)) { why = `${where} (${o.go}) does not move on`; break; }
    }
    if (!why && from < steps.length - 2) why = `ended at step ${from + 1} of ${steps.length}`;
    if (why) { bad++; log('BAD', g.id, why); }
    M.stopGuide(); await sleep(100);
  }
  log(`${groups.join(' ')}${piece[1] > 1 ? ' ' + piece.join('/') : ''}: ${n - bad} of ${n} guides followed from start to end`); process.exit(bad ? 1 : 0);
})();
