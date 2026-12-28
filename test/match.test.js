const assert = require('assert');
const { match, command, GUIDES } = require('../src/guides');
const cases = {
  'my wifi is not working': 'wifi', 'connect to wi-fi': 'wifi', 'battery dies fast': 'battery', 'make the letters bigger': 'text',
  'the words are too small i cant read': 'text', 'i cannot hear anything': 'volume', 'screen is too dark': 'bright',
  'my laptop is full': 'storage', 'connect my earphones': 'bt', 'update my mac': 'update', 'stop the notifications': 'notif',
  'turn on dark mode': 'dark', 'the time is wrong': 'time', 'change language': 'lang', 'change my password': 'lock',
  'turn on location': 'loc', 'change wallpaper': 'wall', 'make the mouse pointer bigger': 'mouse', 'zoom in': 'zoom',
  'go me to storage in the setting': 'storage', 'batery saver': 'battery', 'blutooth': 'bt', 'banana pizza': null,
};
let fail = 0;
for (const [t, want] of Object.entries(cases)) { const g = match(t); const got = g ? g.id : null; if (got !== want) { fail++; console.log('FAIL', JSON.stringify(t), 'got', got, 'want', want); } }
assert.strictEqual(command('next'), 'next'); assert.strictEqual(command('say again'), 'again'); assert.strictEqual(command('stop'), 'stop');
for (const g of GUIDES) { assert(g.steps.length >= 1, g.id); for (const s of g.steps) assert(s.say && (s.find.length || s.app === 'info' || s.web), g.id); }
console.log(`${Object.keys(cases).length - fail}/${Object.keys(cases).length} phrases matched, ${GUIDES.length} guides`);
process.exit(fail ? 1 : 0);
