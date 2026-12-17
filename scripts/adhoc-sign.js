// Runs after electron-builder packs the app, before the .dmg is made.
// Gives ShowMe.app an "ad-hoc" signature. Without any signature, Apple Silicon Macs say a downloaded app
// "is damaged" and the only fix is a Terminal command. With it, people open ShowMe the normal way:
// System Settings > Privacy & Security > Open Anyway (no Terminal).
const { execFileSync } = require('child_process');
const path = require('path');
exports.default = async function (context) {
  if (context.electronPlatformName !== 'darwin') return;
  const app = path.join(context.appOutDir, context.packager.appInfo.productFilename + '.app');
  console.log('  • ad-hoc signing', app);
  // iCloud Desktop and Finder add hidden file tags that codesign refuses ("detritus not allowed").
  // Remove them right before signing, and try a few times because iCloud can add them back.
  for (let i = 1; i <= 4; i++) {
    try { execFileSync('xattr', ['-cr', app]); } catch (e) {}
    try {
      execFileSync('codesign', ['--force', '--deep', '--sign', '-', app], { stdio: 'inherit' });
      console.log('  • ad-hoc signing done');
      return;
    } catch (e) { console.warn('  ! ad-hoc signing try ' + i + ' failed' + (i < 4 ? ', trying again' : '')); }
  }
  console.warn('  ! ad-hoc signing failed. Tip: copy the ShowMe-desktop folder somewhere not synced to iCloud (like your home folder) and build there.');
};
