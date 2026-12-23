// Makes the public ShowMe .dmg: Developer ID signed, notarized by Apple, stapled, then checked.
//   npm run release:check   checks this Mac is ready. Builds nothing, uploads nothing.
//   npm run release         same checks, asks you to type yes, then builds and uploads to Apple for notarization.
// Needs: a "Developer ID Application" certificate in the keychain, and APPLE_KEYCHAIN_PROFILE set to the NAME of a
// profile saved with "xcrun notarytool store-credentials". No password or key is ever read or stored here.
// Any problem stops the release. It never falls back to ad-hoc signing.
const { spawnSync } = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const readline = require('readline/promises');
const ROOT = path.join(__dirname, '..');
const pkg = require('../package.json');
const OUT = path.join(os.homedir(), 'ShowMe-builds', 'release'); // same folder as scripts/release-config.js
const APP = path.join(OUT, 'mac-arm64', pkg.build.productName + '.app');
const RAW = path.join(OUT, `${pkg.build.productName}-${pkg.version}-arm64-UNNOTARIZED.dmg`);
const DMG = path.join(OUT, `${pkg.build.productName}-${pkg.version}-arm64.dmg`);
const fail = m => { throw new Error(m); };

function capture(cmd, args) {
  const r = spawnSync(cmd, args, { cwd: ROOT, encoding: 'utf8' });
  return { ok: !r.error && r.status === 0, stdout: r.stdout || '', all: ((r.stdout || '') + (r.stderr || '') + (r.error ? r.error.message : '')).trim() };
}
function must(what, cmd, args) {
  const r = capture(cmd, args);
  if (!r.ok) fail(`${what} failed.\n${r.all}`);
  console.log('  ok  ' + what);
  return r.all;
}

function preflight() {
  if (process.platform !== 'darwin') fail('The release can only be made on a Mac.');
  const disk = fs.statfsSync(os.homedir()), freeGB = disk.bavail * disk.bsize / 1e9;
  if (freeGB < 2.5) fail(`Only ${freeGB.toFixed(1)} GB of disk space is free. Free up at least 2.5 GB first.`);
  for (const t of ['notarytool', 'stapler']) must(t + ' is installed', 'xcrun', ['--find', t]);

  const ids = capture('security', ['find-identity', '-v', '-p', 'codesigning']).stdout.split('\n')
    .map(l => l.match(/\b([0-9A-F]{40})\b "(Developer ID Application: .+)"/)).filter(Boolean).map(m => ({ hash: m[1], name: m[2] }));
  if (!ids.length) fail('No "Developer ID Application" certificate was found on this Mac. See step 2 in release/OWNER-STEPS.md.');
  const want = process.env.SHOWME_SIGN_IDENTITY;
  const id = want ? ids.find(i => i.hash === want) : ids[0];
  if (!id) fail('SHOWME_SIGN_IDENTITY does not match a Developer ID Application certificate on this Mac.');
  if (!want && ids.length > 1) fail('More than one Developer ID Application certificate was found. Set SHOWME_SIGN_IDENTITY to the 40-character code of the one to use:\n'
    + ids.map(i => `  ${i.hash}  ${i.name}`).join('\n'));
  console.log('  ok  certificate: ' + id.name);

  const profile = process.env.APPLE_KEYCHAIN_PROFILE;
  if (!profile) fail('APPLE_KEYCHAIN_PROFILE is not set. It must be the name of your saved notarytool profile. See step 3 in release/OWNER-STEPS.md.');
  must(`notarytool profile "${profile}" works`, 'xcrun', ['notarytool', 'history', '--keychain-profile', profile]);

  must('tests pass', 'npm', ['test']);
  return { id, profile };
}

function build(id) {
  fs.rmSync(OUT, { recursive: true, force: true });
  const env = { ...process.env, SHOWME_SIGN_IDENTITY: id.hash };
  // electron-builder would use these instead of the saved profile or chosen certificate, so keep them out.
  for (const k of Object.keys(env)) if (/^CSC_|^APPLE_(ID|APP_SPECIFIC_PASSWORD|TEAM_ID|API_KEY|API_KEY_ID|API_ISSUER)$/.test(k)) delete env[k];
  const r = spawnSync(process.execPath, [require.resolve('electron-builder/cli.js'), '--mac', '--arm64', '--publish', 'never', '--config', 'scripts/release-config.js'],
    { cwd: ROOT, env, stdio: 'inherit' });
  if (r.status !== 0) fail('electron-builder stopped with an error (see above).');
}

function checkSignature(file, id) {
  const info = must('signature details of ' + path.basename(file), 'codesign', ['-dvv', file]);
  if (!info.includes('Authority=' + id.name)) fail(path.basename(file) + ' is not signed with ' + id.name);
  if (!/^Timestamp=/m.test(info)) fail(path.basename(file) + ' has no secure timestamp.');
  return info;
}

function verifyApp(id) {
  must('app signature is valid', 'codesign', ['--verify', '--deep', '--strict', APP]);
  const helper = path.join(APP, 'Contents', 'Resources', 'app.asar.unpacked', 'helper', 'axfind');
  for (const f of [APP, helper]) if (!/flags=0x[0-9a-f]+\([^)]*runtime/.test(checkSignature(f, id))) fail(path.basename(f) + ' does not have the hardened runtime.');
  must('app has its notarization ticket', 'xcrun', ['stapler', 'validate', APP]);
  must('Gatekeeper accepts the app', 'spctl', ['-a', '-vv', APP]);
}

function notarizeDmg(profile) {
  console.log('  ..  sending the .dmg to Apple. This is often minutes, but a first submission can take much longer.');
  const r = capture('xcrun', ['notarytool', 'submit', RAW, '--keychain-profile', profile, '--wait', '--output-format', 'json']);
  let j = {}; try { j = JSON.parse(r.stdout); } catch (e) {}
  if (!r.ok || j.status !== 'Accepted') fail(`Apple did not accept the .dmg (status: ${j.status || 'unknown'}).\n${r.all}`
    + (j.id ? `\nSee why with: xcrun notarytool log ${j.id} --keychain-profile "${profile}"` : ''));
  console.log('  ok  Apple accepted the .dmg');
  must('ticket stapled to the .dmg', 'xcrun', ['stapler', 'staple', RAW]);
  must('.dmg ticket is valid', 'xcrun', ['stapler', 'validate', RAW]);
  must('Gatekeeper accepts the .dmg', 'spctl', ['-a', '-vv', '-t', 'open', '--context', 'context:primary-signature', RAW]);
}

(async () => {
  console.log('Checking this Mac');
  const { id, profile } = preflight();
  if (process.argv.includes('--check')) { console.log('\nReady to release. Nothing was built or uploaded.'); return; }

  console.log(`\nAbout to build and UPLOAD to Apple for notarization:\n  ${pkg.build.productName} ${pkg.version} (${pkg.build.appId})\n  signed by ${id.name}\nThis does not publish anything. The file stays on this Mac.`);
  if (!process.stdin.isTTY) fail('This step needs a person. Run it in your own Terminal and type yes.');
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const answer = await rl.question('Type yes to continue: '); rl.close();
  if (answer.trim().toLowerCase() !== 'yes') fail('Stopped. Nothing was built or uploaded.');

  build(id);
  console.log('Checking the app');
  verifyApp(id);
  checkSignature(RAW, id);
  console.log('Notarizing the .dmg');
  notarizeDmg(profile);
  fs.renameSync(RAW, DMG);
  console.log(`\nDone. This is the file to share:\n  ${DMG}\nSHA-256: ${crypto.createHash('sha256').update(fs.readFileSync(DMG)).digest('hex')}`);
})().catch(e => { console.error('\nRELEASE STOPPED: ' + e.message + '\nDo not share any .dmg from this run.'); process.exit(1); });
