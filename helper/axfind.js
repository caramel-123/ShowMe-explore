// Backup button finder (no Xcode needed). Runs with: osascript -l JavaScript axfind.js <bundleId> "Name1|Name2"
// Same output as the Swift helper: {ok, window, matches:[{i,role,x,y,w,h,exact}]} or {error}.
function norm(s) {
  return String(s == null ? '' : s).toLowerCase().replace(/[‐‑‒–]/g, '-').replace(/…/g, '...').replace(/\s+/g, ' ').trim();
}
function run(argv) {
  if (argv[0] === '--serve') return serve();
  return find1(argv);
}
// Stay running and answer one request per line (much faster than starting osascript for every search).
// Each line from ShowMe is a JSON list of arguments; each answer is one JSON line.
function serve() {
  ObjC.import('Foundation');
  const inp = $.NSFileHandle.fileHandleWithStandardInput, outp = $.NSFileHandle.fileHandleWithStandardOutput;
  const write = s => outp.writeData($(s + '\n').dataUsingEncoding($.NSUTF8StringEncoding));
  let buf = '';
  write(JSON.stringify({ ready: true }));
  for (;;) {
    const data = inp.availableData;
    if (!data || data.length === 0) return ''; // ShowMe closed: stop
    buf += $.NSString.alloc.initWithDataEncoding(data, $.NSUTF8StringEncoding).js;
    let k;
    while ((k = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, k); buf = buf.slice(k + 1);
      if (!line.trim()) continue;
      let res;
      try { res = find1(JSON.parse(line)); }
      catch (e) {
        const m = String(e && e.message || e);
        res = JSON.stringify({ error: /-1743|authori/i.test(m) ? 'no_automation' : /assistive|1719|25211/i.test(m) ? 'not_trusted' : 'helper_failed' });
      }
      write(res);
    }
  }
}
function find1(argv) {
  const out = o => JSON.stringify(o);
  if (argv.length < 2) return out({ error: 'usage' });
  const bundle = argv[0];
  if (bundle === '--screen') return readScreen(out, null); // only ever the app in front (what you are looking at)
  if (bundle === '--ocr') return ocr(out, argv[1].split(',').map(Number));
  if (bundle === '--front') return frontInfo(out);
  if (bundle === '--web') return webFind(out, JSON.parse(argv[1]));
  // A name starting with @ means: circle the control (slider, switch, menu) on the same row as this label.
  const raw = argv[1].split('|').filter(Boolean);
  const ctrlFlags = raw.map(x => x.startsWith('@'));
  const names = raw.map(x => norm(x.replace(/^@/, '')));
  const se = Application('System Events');
  // "browser" means: whichever web browser is open (the one in front first).
  const BROWSERS = ['com.apple.Safari', 'com.google.Chrome', 'company.thebrowser.Browser', 'com.microsoft.edgemac', 'com.brave.Browser'];
  const isWeb = bundle === 'browser';
  let p;
  try {
    for (const b of (isWeb ? BROWSERS : [bundle])) {
      const list = se.processes.whose({ bundleIdentifier: b });
      if (!list.length) continue;
      if (!p) p = list[0];
      if (!isWeb || list[0].frontmost()) { p = list[0]; break; }
    }
    if (!p) return out({ error: 'not_running' });
    // Chrome-style browsers only share what is inside web pages when asked to.
    if (isWeb) { try { p.attributes.byName('AXManualAccessibility').value = true; } catch (e) {} try { p.attributes.byName('AXEnhancedUserInterface').value = true; } catch (e) {} }
  } catch (e) {
    const m = String(e && e.message || e);
    if (/-1743|authori/i.test(m)) return out({ error: 'no_automation' });
    if (/assistive|1719|25211/i.test(m)) return out({ error: 'not_trusted' });
    return out({ error: 'not_running' });
  }

  let roots, win = null;
  try {
    if (bundle === 'com.apple.dock') roots = [p];
    else {
      const ws = p.windows;
      if (argv[2] === 'probe') {
        // Quick check (one request): what page is the window showing? Changes when you click something.
        if (!ws.length) return out({ ok: true, sig: 'nowin' });
        const top = ws[0].uiElements.name(), wp = ws[0].position(), wz = ws[0].size();
        let wn = ''; try { wn = ws[0].name(); } catch (e) {}
        // Also note which box has the cursor and how much text is in it: changes when you click a field or paste.
        let fo = '';
        try {
          const f = p.attributes.byName('AXFocusedUIElement').value();
          let v = ''; try { v = f.value(); } catch (e) {}
          let fp = ''; try { fp = f.position().join(','); } catch (e) {}
          let fr = ''; try { fr = f.role(); } catch (e) {}
          fo = [fr, fp, typeof v === 'string' ? v.length : String(v)].join('|');
        } catch (e) {}
        return out({ ok: true, sig: JSON.stringify([wn, top, wp, wz]), focus: fo });
      }
      if (!ws.length) return out({ ok: true, window: null, matches: [] });
      roots = [ws[0]];
      const wp = ws[0].position(), wz = ws[0].size();
      win = { x: wp[0], y: wp[1], w: wz[0], h: wz[1] };
    }
  } catch (e) {
    const m = String(e && e.message || e);
    if (/-1743|authori|not authorized to send/i.test(m)) return out({ error: 'no_automation' });
    if (/assistive|not allowed|1719|25211/i.test(m)) return out({ error: 'not_trusted' });
    return out({ error: 'helper_failed', detail: m });
  }

  // Fast search: read the text of a whole layer of the window at once (3 requests per layer),
  // then ask for the position of only the items that match.
  const t0 = Date.now(), matches = [], dump = argv[2] === 'dump' ? [] : null;
  const safe = f => { try { return f(); } catch (e) { return undefined; } };
  const str = v => (typeof v === 'string' || typeof v === 'number') ? String(v) : '';
  // Flatten a nested answer and remember where each item came from.
  const walk = (a, d, path, outArr) => {
    if (d === 0) { a.forEach((v, i) => outArr.push({ v, path: path.concat(i) })); return; }
    a.forEach((sub, i) => Array.isArray(sub) && walk(sub, d - 1, path.concat(i), outArr));
  };
  const flat = (a, d) => { const o = []; if (Array.isArray(a)) walk(a, d, [], o); return o; };
  const CTRL = ['AXSlider', 'AXCheckBox', 'AXSwitch', 'AXPopUpButton', 'AXComboBox', 'AXMenuButton', 'AXIncrementor', 'AXRadioGroup'];
  const nodeAt = (root, path) => { let el = root; path.forEach(j => { el = el.uiElements[j]; }); return el; };
  // Where a slider's knob is now, 0 (left) to 1 (right). Undefined if the slider does not say.
  // What a control says about itself. Asks the whole group at once, or just this one if the group cannot answer.
  const ask1 = (spec, dd, k, prop, par) => {
    const a = safe(() => spec[prop]());
    if (Array.isArray(a)) { const f = a.flat(dd); if (f.length > k && f[k] !== null && f[k] !== undefined) return f[k]; }
    let el = null;
    if (dd === 0) el = par.uiElements[k];
    else { let n = k; const groups = safe(() => spec.role()) || []; for (let i = 0; i < groups.length; i++) { const g = groups[i], c = Array.isArray(g) ? g.length : 1; if (n < c) { el = par.uiElements[i].uiElements[n]; break; } n -= c; } }
    return el ? safe(() => el[prop]()) : undefined;
  };
  const knob = (spec, dd, k, par) => {
    const one = prop => { const x = ask1(spec, dd, k, prop, par); return x === null || x === undefined ? NaN : Number(x); };
    const v = one('value'), lo = one('minimumValue'), hi = one('maximumValue');
    return hi > lo && v >= lo && v <= hi ? (v - lo) / (hi - lo) : undefined;
  };
  // Look around the label (its row) for a control at the same height, to the right of it.
  const findCtrl = (root, path, ps, sz) => {
    const cy = ps[1] + sz[1] / 2;
    for (let up = 1; up <= 3 && up <= path.length; up++) {
      const par = nodeAt(root, path.slice(0, path.length - up));
      for (const [spec, dd] of [[par.uiElements, 0], [par.uiElements.uiElements, 1]]) {
        const fl = v => Array.isArray(v) ? v.flat(dd) : [];
        const rl = fl(safe(() => spec.role())), pp = fl(safe(() => spec.position())), ss = fl(safe(() => spec.size()));
        if (!rl.length || rl.length !== pp.length || rl.length !== ss.length) continue;
        let best = null;
        rl.forEach((r, k) => {
          if (CTRL.indexOf(r) < 0 || !pp[k] || !ss[k] || ss[k][0] <= 0 || ss[k][1] <= 0) return;
          const dy = Math.abs(pp[k][1] + ss[k][1] / 2 - cy);
          if (dy > Math.max(30, sz[1]) || pp[k][0] + ss[k][0] < ps[0]) return;
          if (!best || dy < best.dy) best = { dy, k, role: r, x: pp[k][0], y: pp[k][1], w: ss[k][0], h: ss[k][1] };
        });
        if (best) { // also say how it is set now, so ShowMe knows when you are finished
          if (best.role === 'AXSlider') best.frac = knob(spec, dd, best.k, par);
          else { const v = ask1(spec, dd, best.k, 'value', par); if (['string', 'number', 'boolean'].includes(typeof v)) best.val = v; }
          return best;
        }
      }
    }
    return null;
  };
  const found = names.map(() => false);
  const scan = (extra, quick, active) => {
    let seen = 0;
    for (const root of roots) {
      let spec = root.uiElements;
      for (let d = 0; d < (isWeb ? 45 : 16) && Date.now() - t0 < (isWeb ? 10000 : 7000); d++) {
        const nmA = safe(() => spec.name());
        if (!Array.isArray(nmA)) break;
        const nm = flat(nmA, d);
        const n = nm.length;
        if (!n) break;
        seen += n;
        const get = prop => { const f = flat(safe(() => spec[prop]()), d); return f.length === n ? f.map(x => x.v) : new Array(n); };
        const more = extra.map(get);
        for (let k = 0; k < n; k++) {
          const texts = [nm[k].v].concat(more.map(a => a[k])).map(str).map(norm).filter(Boolean);
          if (dump && dump.length < 1500) dump.push(d + ' ' + texts.join(' | '));
          for (let i = 0; i < names.length; i++) {
            if (!active[i]) continue;
            const want = names[i];
            const exact = texts.some(t => t === want);
            const pre = !exact && want.length >= 4 && texts.some(t => t.startsWith(want));
            if (!exact && !pre) continue;
            let el = root;
            nm[k].path.forEach(j => { el = el.uiElements[j]; });
            const ps = safe(() => el.position()), sz = safe(() => el.size());
            if (ps && sz && sz[0] > 0 && sz[1] > 0) { matches.push({ i, role: safe(() => el.role()) || '', x: ps[0], y: ps[1], w: sz[0], h: sz[1], exact, ctrl: ctrlFlags[i] ? findCtrl(root, nm[k].path, ps, sz) : null }); if (exact) found[i] = true; }
            break;
          }
        }
        if (!dump && found.every((f, i) => f || !active[i])) return seen; // everything found: stop early
        spec = spec.uiElements;
      }
    }
    return seen;
  };
  // Pass 1 reads only names (fast). Pass 2 also reads descriptions/values, only if nothing was found.
  // Pass 2 looks again only for the names pass 1 missed (some buttons keep their label in a hidden description).
  let seen = scan([], true, names.map(() => true));
  const missing = names.map((_, i) => !found[i]);
  if (dump) { dump.length = 0; matches.length = 0; seen = scan(['description', 'value'], false, names.map(() => true)); }
  else if (missing.some(Boolean)) seen += scan(['description', 'value'], false, missing);
  if (argv[2] === 'press' && matches.length) {
    // Only used by the guide checker (npm run check): click the best match like a person would.
    const m = matches.slice().sort((a, b) => (a.i - b.i) || ((b.exact ? 1 : 0) - (a.exact ? 1 : 0)))[0];
    const at = [Math.round(m.x + Math.min(m.w, 60) / 2), Math.round(m.y + m.h / 2)];
    try { Application(bundle).activate(); delay(0.3); } catch (e) {}
    try { p.click({ at }); } catch (e) { try { se.click({ at }); } catch (e2) { return out({ ok: true, window: win, matches, pressed: false, err: String(e2) }); } }
    return out({ ok: true, window: win, matches, pressed: at });
  }
('\n') + '\n' + out({ ok: true, window: win, matches, ms: Date.now() - t0, seen });
  return out({ ok: true, window: win, matches });
}

// Websites: look for buttons inside the page of the web browser you are using.
// q = { groups: [{ n: ['Reply', 'Send (*'], text, top }], need: [0], quick }
//   A name ending in * may have more words after it. text: only boxes you can type in. top: also look at the browser's own bar.
//   The search stops as soon as every group in "need" is found.
// Answer: which browser, whether it is in front, its window and page title, and the matches. "out" = scrolled out of view (up or down).
const WEB_READY = {};
function webFind(out, q) {
  const se = Application('System Events'), t0 = Date.now();
  const safe = f => { try { return f(); } catch (e) { return undefined; } };
  const BROWSERS = ['com.apple.Safari', 'com.google.Chrome', 'company.thebrowser.Browser', 'com.microsoft.edgemac', 'com.brave.Browser'];
  let fp;
  try { fp = se.processes.whose({ frontmost: true })[0]; fp.name(); }
  catch (e) { const m = String(e && e.message || e); return out({ error: /-1743|authori/i.test(m) ? 'no_automation' : /assistive|1719|25211/i.test(m) ? 'not_trusted' : 'helper_failed' }); }
  const frontBid = safe(() => fp.bundleIdentifier()) || '', frontName = safe(() => fp.name()) || '';
  let p = null, bid = '';
  if (BROWSERS.indexOf(frontBid) >= 0) { p = fp; bid = frontBid; }
  else for (const b of BROWSERS) { const l = se.processes.whose({ bundleIdentifier: b }); if (safe(() => l.length)) { p = l[0]; bid = b; break; } }
  if (!p) return out({ error: 'not_running', frontBid, frontName });
  const front = bid === frontBid, id = bid + ':' + safe(() => p.unixId());
  // Chrome-style browsers only share what is inside web pages when asked to (once is enough).
  if (!WEB_READY[id]) { WEB_READY[id] = 1; try { p.attributes.byName('AXManualAccessibility').value = true; } catch (e) {} try { p.attributes.byName('AXEnhancedUserInterface').value = true; } catch (e) {} }
  const box = el => { const a = safe(() => el.position()), b = safe(() => el.size()); return a && b ? { x: a[0], y: a[1], w: b[0], h: b[1] } : null; };
  const count = safe(() => p.windows.length) || 0;
  const base = { ok: true, bid, front, frontBid, frontName };
  if (!count) return out(Object.assign(base, { window: null, title: '', matches: [] }));
  const roots = [p.windows[0]], w0 = box(roots[0]);
  let main = w0, title = safe(() => roots[0].name()) || '';
  // A small question box ("Allow camera?") can be a window of its own: look at the page behind it too.
  if (count > 1 && w0 && (w0.w < 520 || w0.h < 300)) { roots.push(p.windows[1]); main = box(roots[1]) || w0; title = safe(() => roots[1].name()) || title; }
  const clean = s => norm(String(s == null ? '' : s).replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/[‘’]/g, "'").replace(/[“”]/g, '"'));
  const groups = (q.groups || []).map(g => ({ text: !!g.text, top: !!g.top, n: g.n.map(x => { const star = /\*$/.test(x); return { t: clean(x.replace(/\*$/, '')), star }; }) }));
  const got = groups.map(() => false), need = q.need || [], matches = [], TYPE = /AXTextArea|AXTextField|AXComboBox|AXSearchField/;
  const walk = (a, d, path, o) => { if (!Array.isArray(a)) return; if (d === 0) { a.forEach((v, i) => o.push({ v, path: path.concat(i) })); return; } a.forEach((x, i) => walk(x, d - 1, path.concat(i), o)); };
  const flat = (a, d) => { const o = []; walk(a, d, [], o); return o; };
  const limit = q.quick ? 1500 : 5000, deep = q.quick ? 9 : 60, done = () => need.length > 0 && need.every(i => got[i]);
  for (const root of roots) {
    const win = box(root) || main; if (!win || !groups.length) break;
    let spec = root.uiElements;
    for (let d = 0; d < deep && Date.now() - t0 < limit && !done(); d++) {
      const names = safe(() => spec.name()); if (!Array.isArray(names)) break;
      const nm = flat(names, d); if (!nm.length) break;
      const de = flat(safe(() => spec.description()), d), same = de.length === nm.length; // icon buttons keep their name in the description
      nm.forEach((it, k) => {
        const texts = [it.v, same ? de[k].v : ''].filter(x => typeof x === 'string' && x).map(clean);
        if (!texts.length || matches.length > 60) return;
        groups.forEach((g, gi) => {
          let i = -1, exact = false;
          g.n.forEach((n, j) => { if (i >= 0 || !n.t) return; if (texts.some(t => t === n.t)) { i = j; exact = true; } else if (n.star && texts.some(t => t.startsWith(n.t))) i = j; });
          if (i < 0) return;
          let el = root; it.path.forEach(j => { el = el.uiElements[j]; });
          const role = safe(() => el.role()) || ''; if (g.text && !TYPE.test(role)) return;
          const b = box(el); if (!b || b.w < 4 || b.h < 4) return; // hidden
          const cx = b.x + b.w / 2, cy = b.y + b.h / 2, m = Object.assign({ g: gi, i, exact, role }, b);
          if (cx < win.x || cx > win.x + win.w) return;
          if (root === roots[0] && !g.top && win.h > 300 && cy >= win.y && cy < win.y + 75) return; // tabs and address bar, not the page
          if (cy < win.y || cy < win.y + 75 && win.h > 300 && !g.top) m.out = 'down'; else if (cy > win.y + win.h) m.out = 'up';
          if (role === 'AXSlider') { const v = Number(safe(() => el.value())), lo = Number(safe(() => el.minimumValue())), hi = Number(safe(() => el.maximumValue())); if (hi > lo && v >= lo && v <= hi) m.frac = (v - lo) / (hi - lo); }
          if (g.top) { const v = safe(() => el.value()); if (typeof v === 'string') m.val = v.slice(0, 300); }
          matches.push(m); if (!m.out) got[gi] = true;
        });
      });
      spec = spec.uiElements;
    }
    if (done()) break;
  }
  return out(Object.assign(base, { window: main, title, matches, ms: Date.now() - t0 }));
}

// Scam Alert: read the words in the front window (stays on this Mac; nothing is saved or sent).
function readScreen(out, lastBid) {
  const se = Application('System Events');
  const safe = f => { try { return f(); } catch (e) { return undefined; } };
  let p;
  try { p = se.processes.whose({ frontmost: true })[0]; p.name(); }
  catch (e) { const m = String(e && e.message || e); return out({ error: /assistive|1719|25211/i.test(m) ? 'not_trusted' : 'no_front' }); }
  let app = safe(() => p.name()) || '', bid = safe(() => p.bundleIdentifier()) || '', cover = null, behind = false;
  // Never scan ShowMe itself, terminals, code editors or AI chat apps (they show code and example text, not messages to you).
  const SKIP = /electron|showme|terminal|iterm|warp|code|cursor|xcode|sublime|zed|jetbrains|intellij|claude|chatgpt|anthropic|openai/i;
  if (SKIP.test(app + ' ' + bid)) {
    // ShowMe or Terminal is in front: check the app you were using just before (e.g. Notes, Messages, Mail) instead.
    const q = lastBid && lastBid !== '_' ? safe(() => se.processes.whose({ bundleIdentifier: lastBid })[0]) : null;
    if (!q || !safe(() => q.visible())) return out({ ok: true, app, bid, skip: true });
    // Remember where the front window is: text hidden behind it is NOT on your screen and must not be flagged.
    const fw = safe(() => p.windows[0]), fp = fw && safe(() => fw.position()), fz = fw && safe(() => fw.size());
    if (fp && fz) cover = { x: fp[0], y: fp[1], w: fz[0], h: fz[1] };
    p = q; app = safe(() => p.name()) || ''; bid = lastBid; behind = true;
  }
  const ws = safe(() => p.windows);
  if (!ws || !safe(() => ws.length)) return out({ ok: true, app, bid, title: '', text: '' });
  const w = ws[0], title = safe(() => w.name()) || '';
  const parts = [], cands = [], t0 = Date.now(); let chars = 0, spec = w.uiElements;
  // Words that often appear in scams: used only to find WHERE on screen the scary text is.
  const KEY = /(urgent|immediately|locked|suspended|blocked|unusual activity|verify|click here|tap here|click the link|bit\.ly|tinyurl|otp|one.time|pin\b|password|won|winner|prize|claim|congratulations|send money|processing fee|pay the fee|gift card|within 24|act now|new number|i'?m in trouble)/gi;
  const walkP = (a, d, path, o) => { if (!Array.isArray(a)) return; if (d === 0) { a.forEach((v, i) => o.push({ v, path: path.concat(i) })); return; } a.forEach((x, i) => walkP(x, d - 1, path.concat(i), o)); };
  for (let d = 0; d < 22 && Date.now() - t0 < 1000 && chars < 8000; d++) {
    const nmA = safe(() => spec.name()); if (!Array.isArray(nmA)) break;
    const items = []; walkP(nmA, d, [], items);
    if (!items.length) break;
    const vals = []; walkP(safe(() => spec.value()), d, [], vals);
    if (vals.length !== items.length && items.length <= 400) {
      // Reading all values at once failed: read text boxes one by one (Notes, Mail and Messages keep the text there).
      const roles = []; walkP(safe(() => spec.role()), d, [], roles);
      vals.length = 0;
      roles.forEach(({ v, path }) => {
        if (!/AXTextArea|AXTextField|AXStaticText/.test(String(v)) || vals.length > 60) return;
        let el = w; path.forEach(j => { el = el.uiElements[j]; });
        const tv = safe(() => el.value()); if (typeof tv === 'string') vals.push({ v: tv, path });
      });
    }
    const both = items.concat(vals);
    both.forEach(({ v, path }) => {
      if (typeof v !== 'string' || v.length < 3 || chars >= 8000) return;
      parts.push(v); chars += v.length;
      const hits = new Set((v.match(KEY) || []).map(x => x.toLowerCase())).size;
      if (hits >= 2) cands.push({ hits, len: v.length, path });
    });
    spec = spec.uiElements;
  }
  // Positions of the most scam-looking pieces of text (most warning words, then the shortest = most specific).
  // A spot counts as hidden when most of it sits under the front window.
  const hidden = r => { if (!cover) return false; const ix = Math.max(0, Math.min(r.x + r.w, cover.x + cover.w) - Math.max(r.x, cover.x)), iy = Math.max(0, Math.min(r.y + r.h, cover.y + cover.h) - Math.max(r.y, cover.y)); return ix * iy > 0.5 * r.w * r.h; };
  cands.sort((a, b) => (b.hits - a.hits) || (a.len - b.len));
  const spots = [], seenPath = new Set();
  for (const c of cands) {
    const k = c.path.join('.'); if (seenPath.has(k)) continue; seenPath.add(k);
    let el = w; c.path.forEach(j => { el = el.uiElements[j]; });
    const ps = safe(() => el.position()), sz = safe(() => el.size());
    if (ps && sz && sz[0] > 4 && sz[1] > 4 && !hidden({ x: ps[0], y: ps[1], w: sz[0], h: sz[1] })) spots.push({ x: ps[0], y: ps[1], w: sz[0], h: sz[1] });
    if (spots.length >= 2) break;
  }
  if (!spots.length) {
    // Backup: the text box you clicked into (e.g. the note you are reading), if it holds the scary words.
    const f = safe(() => p.attributes.byName('AXFocusedUIElement').value());
    const fv = f && safe(() => f.value());
    if (typeof fv === 'string' && new Set((fv.match(KEY) || []).map(x => x.toLowerCase())).size >= 2) {
      const ps = safe(() => f.position()), sz = safe(() => f.size());
      if (ps && sz && sz[0] > 4 && sz[1] > 4) spots.push({ x: ps[0], y: ps[1], w: sz[0], h: Math.min(sz[1], 400) });
    }
  }
  const wp = safe(() => w.position()), wz = safe(() => w.size());
  const win = wp && wz ? { x: wp[0], y: wp[1], w: wz[0], h: wz[1] } : null;
  // Checking an app behind the front one: only warn if the scary text can actually be seen.
  if (behind && !spots.length) return out({ ok: true, app, bid, skip: true, hiddenBehind: true });
  return out({ ok: true, app, bid, title, win, spots, behind, text: Array.from(new Set(parts)).join('\n') });

}

// Read words inside PICTURES on screen (e.g. a screenshot of a scam text) with the Mac's own text recognition.
// Takes a picture of one area of the screen, reads it, then deletes the picture. Nothing leaves this Mac.
function ocr(out, r) {
  let frontBid = '';
  if (isNaN(r[0])) { // "front": use the window of the app in front (skipping ShowMe, Terminal, code editors, AI apps)
    const se = Application('System Events');
    const safe = f => { try { return f(); } catch (e) { return undefined; } };
    const p = safe(() => se.processes.whose({ frontmost: true })[0]);
    const nm = (safe(() => p.name()) || '') + ' ' + (safe(() => p.bundleIdentifier()) || '');
    if (!p || /electron|showme|terminal|iterm|warp|code|cursor|xcode|sublime|zed|jetbrains|intellij|claude|chatgpt|anthropic|openai/i.test(nm)) return out({ ok: true, lines: [], skip: true });
    const w0 = safe(() => p.windows[0]), ps = w0 && safe(() => w0.position()), sz = w0 && safe(() => w0.size());
    if (!ps || !sz) return out({ ok: true, lines: [], skip: true });
    r = [ps[0], ps[1], sz[0], sz[1]];
    frontBid = safe(() => p.bundleIdentifier()) || '';
  }
  const [x, y, w, h] = r;
  if (!(w > 20 && h > 20)) return out({ error: 'bad_area' });
  const app = Application.currentApplication(); app.includeStandardAdditions = true;
  const file = '/tmp/showme-ocr-' + Date.now() + '.png';
  try { app.doShellScript(`/usr/sbin/screencapture -x -R${Math.round(x)},${Math.round(y)},${Math.round(w)},${Math.round(h)} ${file}`); }
  catch (e) { return out({ error: 'no_capture', detail: String(e) }); }
  const lines = [];
  try {
    ObjC.import('Foundation'); ObjC.import('Vision');
    const req = $.VNRecognizeTextRequest.alloc.init;
    req.recognitionLevel = 1; // fast (about 5x quicker; plenty for scam words)
    req.usesLanguageCorrection = true;
    const handler = $.VNImageRequestHandler.alloc.initWithURLOptions($.NSURL.fileURLWithPath(file), $.NSDictionary.dictionary);
    handler.performRequestsError($.NSArray.arrayWithObject(req), null);
    const res = req.results;
    const n = res ? res.count : 0;
    for (let i = 0; i < n; i++) {
      const o = res.objectAtIndex(i);
      const c = o.topCandidates(1);
      if (!c || !c.count) continue;
      const text = c.objectAtIndex(0).string.js;
      const b = o.boundingBox; // 0..1, measured from the bottom-left
      const bx = b.origin.x, by = b.origin.y, bw = b.size.width, bh = b.size.height;
      lines.push({ t: text, x: x + bx * w, y: y + (1 - by - bh) * h, w: bw * w, h: bh * h });
    }
  } catch (e) { try { app.doShellScript('rm -f ' + file); } catch (e2) {} return out({ error: 'no_vision', detail: String(e) }); }
  try { app.doShellScript('rm -f ' + file); } catch (e) {}
  lines.sort((a, b) => (a.y - b.y) || (a.x - b.x));
  return out({ ok: true, lines, bid: frontBid, win: { x, y, w, h } });
}

// Which app is in front, where its window is, and where its yellow minimise button is.
function frontInfo(out) {
  const se = Application('System Events');
  const safe = f => { try { return f(); } catch (e) { return undefined; } };
  const p = safe(() => se.processes.whose({ frontmost: true })[0]);
  if (!p) return out({ ok: false });
  const bid = safe(() => p.bundleIdentifier()) || '', name = safe(() => p.name()) || '';
  const w = safe(() => p.windows[0]);
  const ps = w && safe(() => w.position()), sz = w && safe(() => w.size());
  let min = null;
  const b = w && safe(() => w.buttons.whose({ subrole: 'AXMinimizeButton' })[0]);
  const bp = b && safe(() => b.position()), bz = b && safe(() => b.size());
  if (bp && bz) min = { x: bp[0], y: bp[1], w: bz[0], h: bz[1] };
  return out({ ok: true, bid, name, win: ps && sz ? { x: ps[0], y: ps[1], w: sz[0], h: sz[1] } : null, min });
}
