// Builds the small macOS "button finder" (helper/axfind) from Swift source.
//   npm install / npm run postinstall : tries to build it; if that fails, says so and lets the install finish.
//   npm run dist / npm run release    : electron-builder calls the beforePack function below, which STOPS the build on failure.
const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const SRC = path.join(__dirname, '..', 'helper', 'axfind.swift');
const OUT = path.join(__dirname, '..', 'helper', 'axfind');
const MIN_MACOS = require('../package.json').build.mac.minimumSystemVersion; // otherwise the helper only targets this Mac's own macOS version

const run = (cmd, args) => {
  const r = spawnSync(cmd, args, { encoding: 'utf8' });
  return { ok: !r.error && r.status === 0, out: ((r.stdout || '') + (r.stderr || '') + (r.error ? String(r.error.message) : '')).trim() };
};

// Some Command Line Tools updates leave an old file behind, and every Swift build then fails with
// "redefinition of module 'SwiftBridging'". Hide that one leftover file from this compile only (nothing on the Mac is changed).
function withoutLeftover(args) {
  const dir = path.join(run('xcode-select', ['-p']).out, 'usr', 'include', 'swift');
  if (!fs.existsSync(path.join(dir, 'module.modulemap')) || !fs.existsSync(path.join(dir, 'bridging.modulemap'))) return null;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'showme-swift-'));
  try {
    const empty = path.join(tmp, 'empty.modulemap'), overlay = path.join(tmp, 'overlay.yaml');
    fs.writeFileSync(empty, '');
    fs.writeFileSync(overlay, JSON.stringify({ version: 0, 'case-sensitive': 'false', roots: [
      { name: dir, type: 'directory', contents: [{ name: 'module.modulemap', type: 'file', 'external-contents': empty }] }] }));
    return run('swiftc', ['-vfsoverlay', overlay, '-Xcc', '-ivfsoverlay', '-Xcc', overlay].concat(args));
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}

// Builds and checks the helper. Throws if anything is wrong.
function buildHelper(arch) {
  fs.rmSync(OUT, { force: true }); // a failed build must never leave an old helper behind
  const args = ['-O', '-target', `${arch}-apple-macos${MIN_MACOS}`, SRC, '-o', OUT];
  let r = run('swiftc', args);
  if (!r.ok && /redefinition of module 'SwiftBridging'/.test(r.out)) {
    console.log('[showme] Command Line Tools have a leftover duplicate file. Trying again without it.');
    r = withoutLeftover(args) || r;
  }
  if (!r.ok) throw new Error('swiftc could not build helper/axfind.\n' + r.out);
  fs.accessSync(OUT, fs.constants.X_OK);
  const archs = run('lipo', ['-archs', OUT]);
  if (!archs.ok || archs.out !== arch) throw new Error(`helper/axfind should be ${arch} but is "${archs.out}".`);
}

exports.default = async function beforePack(context) {
  if (context.electronPlatformName !== 'darwin') return;
  const { Arch } = require('electron-builder');
  if (context.arch !== Arch.arm64) throw new Error('ShowMe is only packaged for Apple Silicon (arm64).');
  buildHelper('arm64');
  console.log('  • button finder built and checked (arm64)');
};

if (require.main === module) {
  if (process.platform !== 'darwin') { console.log('[showme] Not on macOS: skipping button finder build.'); process.exit(0); }
  try {
    buildHelper(process.arch === 'x64' ? 'x86_64' : 'arm64');
    console.log('[showme] Button finder built.');
  } catch (e) {
    console.log('\n[showme] ' + e.message + '\n\n[showme] Could not build the button finder. Install Apple command line tools with:\n  xcode-select --install\nthen run: npm run postinstall\n');
  }
}
