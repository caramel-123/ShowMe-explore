// Builds the small macOS "button finder" (helper/axfind) from Swift source.
const { execFileSync } = require('child_process');
const path = require('path');
if (process.platform !== 'darwin') { console.log('[showme] Not on macOS: skipping button finder build.'); process.exit(0); }
const src = path.join(__dirname, '..', 'helper', 'axfind.swift');
const out = path.join(__dirname, '..', 'helper', 'axfind');
try {
  execFileSync('swiftc', ['-O', src, '-o', out], { stdio: 'inherit' });
  console.log('[showme] Button finder built.');
} catch (e) {
  console.log('\n[showme] Could not build the button finder. Install Apple command line tools with:\n  xcode-select --install\nthen run: npm run postinstall\n');
}
