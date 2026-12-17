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
          if (!best || dy < best.dy) best = { dy, role: r, x: pp[k][0], y: pp[k][1], w: ss[k][0], h: ss[k][1] };
        });
        if (best) return best;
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
