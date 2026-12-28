// Checks every ShowMe guide on this Mac: for each step it looks for the button, clicks it (like you would),
// and reports whether the circle would appear. Run with System Settings closed:  npm run check
// Optional: npm run check -- bright dark   (only those guides)
const { execFileSync, execFile } = require('child_process');
const path = require('path');
const { GUIDES } = require('../src/guides');
const JS = path.join(__dirname, '..', 'helper', 'axfind.js');
const SET = 'com.apple.systempreferences';
const sleep = ms => new Promise(r => setTimeout(r, ms));
function finder(names, mode) {
  return new Promise(res => execFile('osascript', ['-l', 'JavaScript', JS, SET, names.join('|')].concat(mode ? [mode] : []), { timeout: 20000 },
    (err, out, se) => { try { res(JSON.parse(String(out).trim().split('\n').pop())); } catch (e) { res({ error: (se || String(err || 'no output')).trim() }); } }));
}
function visible(r, m) {
  const w = r.window; if (!w) return true;
  const cy = m.y + m.h / 2; return cy > w.y + 30 && cy < w.y + w.h;
}
// "Now drag the slider" steps have no button to look for: leave them out.
GUIDES.forEach(g => { if (g.steps.some(s => s.app !== 'info')) g.steps = g.steps.filter(s => !(s.app === 'info' && s.act)); });
(async () => {
  if (process.platform !== 'darwin') { console.log('Run this on the Mac.'); return; }
  const only = process.argv.slice(2);
  const list = GUIDES.filter(g => (!only.length || only.includes(g.id)) && g.steps.every(s => s.app === 'dock' || s.app === 'settings'));
  let pass = 0, fail = 0; const problems = [];
  for (const g of list) {
    try { execFileSync('osascript', ['-e', 'tell application "System Settings" to quit']); } catch (e) {}
    await sleep(1200);
    execFileSync('open', ['-b', SET]);
    await sleep(2500);
    const line = [];
    let ok = true;
    for (let i = 1; i < g.steps.length; i++) {             // step 1 is the Dock; we opened Settings ourselves
      const s = g.steps[i], last = i === g.steps.length - 1;
      const names = s.find.map(n => (s.ctrl ? '@' : '') + n);
      let r = null;
      for (let t = 0; t < 3 && !(r && r.matches && r.matches.length); t++) { if (t) await sleep(1200); r = await finder(names, last ? '' : 'press'); }
      if (r.error) { line.push(`step ${i + 1}: ERROR ${r.error}`); ok = false; break; }
      const m = (r.matches || [])[0];
      if (!m) { line.push(`step ${i + 1}: NOT FOUND "${s.find.join('" / "')}"`); ok = false; break; }
      let note = `step ${i + 1}: ok (${m.role})`;
      if (!visible(r, m)) { note = `step ${i + 1}: found but OFF-SCREEN (needs scrolling) "${s.find[0]}"`; ok = false; }
      if (s.ctrl) note += (m.ctrl ? `, control ${m.ctrl.role}` : ', NO CONTROL found (circle goes on the label)');
      if (s.ctrl && !m.ctrl) ok = false;
      line.push(note);
      if (!last) await sleep(1500);
    }
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${g.name}\n      ${line.join('\n      ')}`);
    ok ? pass++ : (fail++, problems.push(g.id));
  }
  console.log(`\n${pass}/${list.length} guides passed${problems.length ? '. Problems: ' + problems.join(', ') : ''}`);
})();
