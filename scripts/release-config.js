// electron-builder settings for the public release: the normal settings from package.json, plus real Apple signing.
// Do not run this file directly. Use: npm run release (it checks everything first).
const os = require('os');
const path = require('path');
const base = require('../package.json').build;
const identity = process.env.SHOWME_SIGN_IDENTITY;
if (!/^[0-9A-F]{40}$/.test(identity || '')) throw new Error('Run "npm run release" instead. No Developer ID identity was chosen.');

const config = {
  ...base,
  // Outside the project on purpose: iCloud adds hidden file tags to apps on the Desktop, and Apple signing refuses them.
  directories: { ...base.directories, output: path.join(os.homedir(), 'ShowMe-builds', 'release') },
  forceCodeSigning: true,
  mac: {
    ...base.mac,
    identity,
    hardenedRuntime: true,
    entitlements: 'build/entitlements.mac.plist',
    entitlementsInherit: 'build/entitlements.mac.inherit.plist',
    notarize: true,
  },
  // The name says UNNOTARIZED until scripts/release.js has finished every check, then it is renamed.
  // writeUpdateInfo is off because stapling changes the .dmg afterwards.
  dmg: { ...base.dmg, sign: true, writeUpdateInfo: false, artifactName: '${productName}-${version}-${arch}-UNNOTARIZED.${ext}' },
};
delete config.afterPack; // afterPack is the ad-hoc signing step, only for local builds
module.exports = config;
