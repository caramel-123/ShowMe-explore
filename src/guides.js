// ShowMe guides for macOS System Settings (macOS 13 Ventura and newer),
// plus the forgiving matcher that turns what someone says into a guide.
//
// Each step:
//   app:  'dock' (the Dock) or 'settings' (System Settings)
//   find: labels to look for on screen (first match wins)
//   area: 'side' = left list of System Settings, 'content' = right side, 'any'
//   say:  what ShowMe says and shows

const OPEN = { app: 'dock', find: ['System Settings'], area: 'any', say: 'Click the grey gear called System Settings in your Dock at the bottom of the screen.' };
const side = (name, say) => ({ app: 'settings', find: [name], area: 'side', say: say || `On the left, click ${name}.` });
// ctrl: true means circle the slider / switch / menu on that row, not the label text.
const content = (find, say, ctrl) => ({ app: 'settings', find: [].concat(find), area: 'content', say, ctrl: !!ctrl });

const GUIDES = [
  { id: 'wifi', name: 'Connect to Wi-Fi', kw: ['wifi', 'wireless', 'internet', 'online', 'get online', 'offline', 'router', 'wayfay', 'hotel wifi', 'network'],
    steps: [OPEN, side('Wi-Fi'), content(['Other Networks', 'Known Networks', 'Wi-Fi'], 'Find your Wi-Fi name in the list and click Connect next to it. Then type the password.')] },
  { id: 'bt', name: 'Connect earphones or a speaker', kw: ['bluetooth', 'earphones', 'earbuds', 'headset', 'headphones', 'speaker', 'pair', 'airpods', 'mouse', 'keyboard', 'wireless mouse', 'wireless keyboard', 'connect a speaker', 'trackpad'],
    steps: [OPEN, side('Bluetooth'), content(['Nearby Devices', 'My Devices', 'Bluetooth'], 'Put your device in pairing mode. When its name shows here, click Connect next to it.')] },
  { id: 'battery', name: 'Make the battery last longer', kw: ['battery', 'battery saver', 'low power', 'power saving', 'dies fast', 'drains', 'drain', 'low battery', 'lowbat', 'charge', 'charging', 'dies', 'dies quickly', 'battery life'],
    steps: [OPEN, side('Battery'), content(['Low Power Mode'], 'Next to Low Power Mode, pick Only on Battery. Your battery will last longer.', true)] },
  { id: 'bright', name: 'Make the screen brighter', kw: ['brightness', 'bright', 'brighter', 'dim', 'dimmer', 'screen too dark', 'too dark', 'cant see screen', 'glare'],
    steps: [OPEN, side('Displays'), content(['Brightness'], 'Drag the Brightness slider to the right to make it brighter, or left to make it dimmer.', true)] },
  { id: 'text', name: 'Make the letters bigger', kw: ['font', 'font size', 'text size', 'letters', 'bigger letters', 'small letters', 'big text', 'cant read', 'hard to read', 'bigger text', 'text too small', 'small text', 'bigger words', 'words', 'small words'],
    steps: [OPEN, side('Accessibility'), content(['Display'], 'Click Display.'), content(['Text size', 'Text Size'], 'Click Text size, then drag the slider to the right. The letters get bigger.')] },
  { id: 'zoom', name: 'Zoom in on the screen', kw: ['zoom', 'magnify', 'magnifier', 'zoom in', 'make everything bigger', 'enlarge', 'screen bigger', 'make the screen bigger'],
    steps: [OPEN, side('Accessibility'), content(['Zoom'], 'Click Zoom.'), content(['Use keyboard shortcuts to zoom', 'Use scroll gesture with modifier keys to zoom'], 'Turn this on. Then press Option, Command and the equals key together to zoom in.', true)] },
  { id: 'volume', name: 'Make the sound louder', kw: ['volume', 'louder', 'loud', 'sound', 'cant hear', 'cannot hear', 'hear', 'quiet', 'mute', 'speaker volume'],
    steps: [OPEN, side('Sound'), content(['Output volume', 'Output Volume'], 'Drag the Output volume slider to the right to make it louder.', true)] },
  { id: 'notif', name: 'Stop annoying alerts', kw: ['notification', 'notifications', 'alerts', 'pop up', 'popups', 'too many messages', 'annoying', 'spam', 'pop ups', 'popping', 'banners', 'banner'],
    steps: [OPEN, side('Notifications'), content(['Application Notifications', 'Show previews'], 'Click the app that bothers you below, then switch off Allow notifications.')] },
  { id: 'dark', name: 'Turn on dark mode', kw: ['dark mode', 'dark theme', 'night mode', 'black background', 'appearance'],
    steps: [OPEN, side('Appearance'), content(['Dark'], 'Click Dark. The screen turns dark and is easier on the eyes at night.')] },
  { id: 'storage', name: 'Free up space', kw: ['storage', 'space', 'full', 'disk full', 'memory', 'not enough space', 'laptop is full', 'computer is full', 'slow', 'delete files'],
    steps: [OPEN, side('General'), content(['Storage'], 'Click Storage.'), content(['Recommendations', 'Documents', 'Applications'], 'Look at Recommendations, or click the i button next to a category to see what is big and remove what you do not need.')] },
  { id: 'update', name: 'Update your Mac', kw: ['update', 'software update', 'system update', 'upgrade', 'new version', 'latest', 'up to date', 'out of date'],
    steps: [OPEN, side('General'), content(['Software Update'], 'Click Software Update.'), content(['Update Now', 'Upgrade Now', 'Restart Now', 'Automatic updates'], 'If you see Update Now, click it. Keep your laptop plugged in.')] },
  { id: 'time', name: 'Fix the date and time', kw: ['time', 'date', 'clock', 'wrong time', 'time zone', 'timezone'],
    steps: [OPEN, side('General'), content(['Date & Time'], 'Click Date and Time.'), content(['Set time and date automatically', 'Set time zone automatically using your current location'], 'Turn on Set time and date automatically.', true)] },
  { id: 'lang', name: 'Change the language', kw: ['language', 'english', 'change language', 'translate', 'region'],
    steps: [OPEN, side('General'), content(['Language & Region'], 'Click Language and Region.'), content(['Preferred Languages'], 'Under Preferred Languages, click the plus button and pick your language.')] },
  { id: 'lock', name: 'Change your password', kw: ['password', 'change password', 'passcode', 'login password', 'new password'],
    steps: [OPEN, side('Touch ID & Password', 'On the left, click Touch ID and Password. If you do not see it, click Users and Groups.'), content(['Change...', 'Change…', 'Password'], 'Click Change next to Password, then type your old and new password.')] },
  { id: 'loc', name: 'Turn on location', kw: ['location', 'gps', 'map', 'maps', 'where am i'],
    steps: [OPEN, side('Privacy & Security'), content(['Location Services'], 'Click Location Services, then turn it on at the top. Apps like Maps need this.')] },
  { id: 'wall', name: 'Change the wallpaper', kw: ['wallpaper', 'background', 'desktop picture', 'picture'],
    steps: [OPEN, side('Wallpaper'), content(['Add Photo...', 'Add Photo…', 'Add Folder or Album', 'Wallpaper'], 'Click any picture you like. It becomes your new background.')] },
  { id: 'mouse', name: 'Make the pointer bigger', kw: ['pointer', 'cursor', 'mouse pointer', 'cant find mouse', 'arrow too small', 'bigger cursor', 'arrow', 'bigger arrow'],
    steps: [OPEN, side('Accessibility'), content(['Display'], 'Click Display.'), content(['Pointer size', 'Pointer'], 'Drag the Pointer size slider to the right. The arrow gets bigger.', true)] },
];

// A step with no button to find: ShowMe just shows and reads the instruction (used for phone-only tips).
const info = say => ({ app: 'info', find: [], area: 'any', say });
const APPLE_ACCT = side('Apple Account', 'On the left, click your name at the top (Apple Account).');

/* ---------- Security and Protection: scams target older people most ---------- */
const SECURITY = [
  { id: 'sec_lock', name: 'Turn on a screen lock or fingerprint', kw: ['screen lock', 'lock my screen', 'lock the screen', 'auto lock', 'lock automatically', 'require password'],
    steps: [OPEN, side('Lock Screen'), content(['Require password after screen saver begins or display is turned off', 'Require password'], 'Next to Require password, pick Immediately. Now nobody can use your Mac when you walk away.', true)] },
  { id: 'sec_finger', hidden: true, name: 'Add your fingerprint (Touch ID)', kw: ['fingerprint', 'touch id', 'finger print', 'thumbprint', 'finger'],
    steps: [OPEN, side('Touch ID & Password', 'On the left, click Touch ID and Password.'), content(['Add Fingerprint', 'Add Fingerprint…', 'Add Fingerprint...'], 'Click Add Fingerprint, then rest your finger on the top-right key again and again until it is done.')] },
  { id: 'sec_2fa', name: 'Turn on 2FA (a code sent to your phone when you log in)', kw: ['2fa', 'two factor', 'two-factor', 'verification code', 'two step', 'otp', 'security code', 'code when i log in', 'login code'],
    steps: [OPEN, APPLE_ACCT, content(['Sign-In & Security', 'Password & Security'], 'Click Sign-In and Security.'), content(['Two-Factor Authentication', 'Two-factor authentication'], 'Check that Two-Factor Authentication says On. If it does not, click it and follow the steps. Now a code goes to your phone when someone logs in.')] },
  { id: 'sec_calls', name: 'Block unknown callers and report spam', kw: ['block', 'unknown caller', 'unknown number', 'spam call', 'scam call', 'block number', 'report spam', 'robocall', 'scam calls', 'spam calls'],
    steps: [info('This one is on your phone. On iPhone: open Settings, then Apps, then Phone, and turn on Silence Unknown Callers. On Android: open the Phone app, tap the three dots, then Settings, then Blocked numbers, and turn on Unknown. To report a spam text, forward it to your phone company.')] },
  { id: 'sec_apps', name: 'Turn off install from unknown sources', kw: ['unknown sources', 'unknown apps', 'fake apps', 'unknown developer', 'install apps safely', 'app store only', 'virus', 'malware'],
    steps: [OPEN, side('Privacy & Security'), content(['Allow applications from', 'Allow applications downloaded from'], 'Next to Allow applications from, pick App Store. This stops fake apps from getting in.', true)] },
  { id: 'sec_perm', name: 'Check which apps can see your camera, mic and location', kw: ['camera', 'microphone', 'mic', 'spying', 'who can see me', 'permissions', 'privacy', 'app permissions'],
    steps: [OPEN, side('Privacy & Security'), content(['Camera'], 'Click Camera.'), content(['Camera'], 'Switch off any app you do not know or do not use. Then go back and do the same for Microphone and Location Services.')] },
  { id: 'sec_pass', name: 'Make a strong password and use a password manager', kw: ['strong password', 'password manager', 'weak password', 'safe password', 'passwords app', 'hacked'],
    steps: [OPEN, side('Touch ID & Password', 'On the left, click Touch ID and Password.'), content(['Change...', 'Change…', 'Password'], 'Click Change next to Password. Use 3 or more random words, like purple-mango-river-42. Save your other passwords in the Passwords app.')] },
  { id: 'sec_update', name: 'Update so security holes get fixed', kw: ['security update', 'security holes', 'patch', 'protect from hackers'],
    steps: [OPEN, side('General'), content(['Software Update'], 'Click Software Update.'), content(['Update Now', 'Upgrade Now', 'Restart Now', 'Automatic updates'], 'If you see Update Now, click it. Updates close the holes hackers use. Keep your laptop plugged in.')] },
  { id: 'sec_find', name: 'Turn on Find My in case it is lost', kw: ['find my', 'find my mac', 'find my phone', 'lost', 'stolen', 'track my laptop', 'lose', 'lose my laptop'],
    steps: [OPEN, APPLE_ACCT, content(['iCloud'], 'Click iCloud.'), content(['Find My Mac', 'Find My'], 'Check that Find My Mac is On. If it is off, click it and turn it on. Now you can find your Mac if it is lost or stolen.')] },
  { id: 'sec_bank', name: 'Lock down GCash or banking apps', kw: ['gcash', 'bank', 'banking', 'e wallet', 'ewallet', 'maya', 'paypal', 'bank app', 'mpin'],
    steps: [info('This one is on your phone. Open GCash or your bank app, go to Profile or Settings, then Security. Turn on fingerprint or face login, set a 6-digit MPIN nobody can guess, and turn on login alerts. Never share your OTP code, not even with someone who says they are from the bank.')] },
];
SECURITY.forEach(g => { g.group = 'security'; });

/* ---------- Learn > How to vibe code: build small things by asking Claude or ChatGPT ----------
   Each step can carry a prompt: the step card shows it with a Copy button. Add new projects to this list. */
const ask = (say, prompt) => ({ app: 'info', find: [], area: 'any', say, prompt });
// web(): a step inside Safari or Chrome. ShowMe circles the field or button; "type" is the text to type or paste (shown with a Copy button).
const web = (find, say, type) => ({ app: 'browser', find: [].concat(find), area: 'any', say, prompt: type || '' });
const DOCK_BROWSER = { app: 'dock', find: ['Google Chrome', 'Safari', 'Arc', 'Microsoft Edge'], area: 'any', say: 'Click Chrome (or Safari) in your Dock to open the internet.' };
const ADDRESS_BAR = ['Address and search bar', 'Smart Search Field', 'Search or enter website name', 'Search or type URL', 'Address bar', 'Search or type web address'];
const CHAT_BOX = ['Write your prompt to Claude', 'Message Claude', 'How can I help you today?', 'Reply to Claude', 'Ask anything', 'Message ChatGPT', 'Chat input', 'Send a message'];
const SEND = ['Send message', 'Send Message', 'Send prompt', 'Send', 'Submit'];
const wait = st => Object.assign(st, { waitNext: true }); // you press Next (or say "next") when done
// One click or one action per step, so it is truly step by step.
function vibeSteps(prompt, tryIt, change, finish) {
  return [
    DOCK_BROWSER,
    wait(Object.assign(web(ADDRESS_BAR, 'Click the address bar at the top of the window.'), { fallbackTop: true, copy: 'claude.ai' })),
    wait(Object.assign(web(ADDRESS_BAR, 'Tap Copy under the text, then press Command and V to paste it into the address bar.', 'claude.ai'), { fallbackTop: true })),
    Object.assign(web(ADDRESS_BAR, 'Press Enter to open Claude. If it asks you to sign in, sign in with Google or your email.'), { fallbackTop: true, key: 'enter' }),
    wait(Object.assign(web(CHAT_BOX, 'Click the chat box.'), { copy: prompt })),
    wait(web(CHAT_BOX, 'Tap Copy under the text, then press Command and V to paste your request.', prompt)),
    wait(Object.assign(web(SEND, 'Click the Send arrow. Pressing Enter also works.'), { enterToo: true })),
    info(tryIt),
    wait(Object.assign(web(CHAT_BOX, 'Now ask for a change. Click the chat box again.'), { copy: change })),
    wait(web(CHAT_BOX, 'Tap Copy under the text, then press Command and V to paste the change.', change)),
    wait(Object.assign(web(SEND, 'Click the Send arrow.'), { enterToo: true })),
    finish,
  ];
}
const VIBE = [
  { id: 'vibe_intro', name: 'What is vibe coding?', kw: ['vibe coding', 'what is vibe coding', 'vibe code', 'learn coding', 'learn to code', 'coding for beginners'],
    steps: [
      info('Vibe coding means you build apps by describing them in plain words. You tell an AI like Claude or ChatGPT what you want, it writes the code, and you look at the result.'),
      info('You do not need to know code. The secret is to be clear: say what it is, what it should do, and how it should look. Then ask for small changes one at a time.'),
      info('Try one of the projects in this folder: a to-do list, a simple website, or a calculator. Each takes about 10 minutes.')] },
  { id: 'vibe_todo', name: 'Build a simple to-do list', kw: ['to do', 'todo', 'to-do list', 'task list', 'notes app', 'note app', 'simple note', 'checklist app'],
    steps: vibeSteps(
      'Build me a simple to-do list app as one HTML file. I can type a task, press Add, tick it when it is done, and delete it. Save my tasks so they are still there after I close the page. Use big text and big buttons.',
      'Wait while Claude builds it. Your app appears on the right side. Try it: add a task, then tick it. Press Next when you are ready.',
      'Make the Add button bigger and green, and show how many tasks are left at the top.',
      web(['Download', 'Copy', 'Publish', 'Share'], 'Click Download to keep your app. Double-click the file to open it. You built it!')) },
  { id: 'vibe_site', name: 'Build a simple website about you', kw: ['website', 'web site', 'web page', 'webpage', 'personal site', 'portfolio', 'landing page'],
    steps: vibeSteps(
      'Build me a simple one-page personal website as one HTML file. Show my name, a short hello, three things I love, a space for my photo, and a Contact me button. Use a warm, friendly design that looks good on a phone too.',
      'Wait while Claude builds it. Look at the preview on the right and think about what to change. Press Next when you are ready.',
      'Change the name to [your name], the hello to [one sentence about you], and the three things to [thing 1], [thing 2] and [thing 3]. Make the colours blue and white.',
      web(['Publish', 'Share', 'Download', 'Copy'], 'Click Publish to get a link you can send to your friends.')) },
  { id: 'vibe_calc', name: 'Build a calculator', kw: ['calculator', 'calculate', 'math app', 'adding machine'],
    steps: vibeSteps(
      'Build a simple calculator as one HTML file. Big buttons for numbers 0 to 9, plus, minus, times, divide, equals and clear. Show the numbers large at the top. Make it easy to read for older people.',
      'Wait while Claude builds it. Try it: press 12, plus, 30, equals. It should show 42. Press Next when you are ready.',
      'Add a Back button that deletes the last number, and show the full sum above the answer, like 12 + 30.',
      web(['Download', 'Copy', 'Publish'], 'Click Download to keep your calculator. Double-click the file to open it.')) },
];
VIBE.forEach(g => { g.group = 'vibe'; });
GUIDES.forEach(g => { if (!g.group) g.group = 'everyday'; });
GUIDES.push(...SECURITY, ...VIBE);

/* ---------- "Is this a scam?" (simple warning signs, explained in plain words) ---------- */
const SCAM_SIGNS = [
  [/(https?:\/\/|www\.|bit\.ly|tinyurl|\.xyz|\.top|click (here|this|the link)|tap (here|the link))/i, 'It asks you to click a link.'],
  [/(urgent|immediately|within \d+ ?(hours?|hrs?|days?|minutes?)|within 24|within 1|today only|act now|right away|last warning|final notice|deadline|avoid (additional|extra|late) (fees?|charges?)|before it'?s too late)/i, 'It tries to rush you.'],
  [/(locked|suspended|blocked|deactivated|on hold|unusual activity|suspicious activity|verify your account|confirm your account|been fined|unpaid (toll|fine|bill|fee)|outstanding (parking |traffic )?(fine|payment|balance|toll)|you owe|penalty)/i, 'It says your account has a problem or you owe money.'],
  [/(otp|one.time|pin|password|verification code|security code|cvv|card number)/i, 'It asks for a code, PIN or password.'],
  [/(won|winner|prize|reward|claim|lucky|free gift|congratulations|jackpot|raffle)/i, 'It says you won something.'],
  [/(send money|transfer|pay (a|the|this) (fee|fine)|pay now|to pay|complete the payment|payment required|processing fee|load|gift card|bitcoin|crypto|cash in)/i, 'It asks you to send money or pay a fee.'],
  [/(package|parcel|delivery|customs).*(fee|pay|failed|held|detained|cannot be delivered|could not be delivered|incomplete address|invalid (zip|address)|confirm (your|the) (zip|address)|update (your|the) address)/i, 'It is a fake delivery problem.'],
  [/(this is your (son|daughter|grandson|granddaughter)|new number|lost my phone|i'?m in trouble|emergency)/i, 'Someone pretends to be family in trouble.'],
  [/(\b(ato|iras|cpf|lta|ica|mom|police|tax office|customs|usps|ups|fedex|dhl|singpost|singapore post|ninja ?van|lazada|shopee|amazon|dbs|ocbc|uob|posb|hsbc|maybank|gcash|paypal|netflix|apple id|grab)\b)/i, 'It pretends to be a well-known company or the government.'],
  [/((work|working) from home.*(\$|s\$|php|₱)\s?\d+|(\$|s\$|php|₱)\s?\d+\s?(\/|per |an )\s?(hour|hr|day).*(home|own hours|part.?time|interested)|shortlisted for a job|choose your own hours|easy money|earn (up to )?(\$|s\$|php|₱)\s?\d+.*(daily|a day|per day|weekly))/i, 'It offers easy money or a job that is too good to be true.'],
];
const SCAM_TRIGGER = /^(is this a scam|scam check|check (this|if)|is this (real|legit|fake)|scam)\b[\s:,-]*/i;
function scamCheck(msg) {
  const reasons = SCAM_SIGNS.filter(([re]) => re.test(msg)).map(([, why]) => why);
  if (reasons.length >= 2) return { level: 'scam', reasons, say: `This looks like a scam. ${reasons.join(' ')} Do not click, reply or send anything. Delete it, and block the number.` };
  if (reasons.length === 1) return { level: 'careful', reasons, say: `Be careful. ${reasons[0]} Do not click or share codes. If it says it is your bank, call the number on the back of your card instead.` };
  return { level: 'ok', reasons, say: 'I do not see the usual scam signs. Still, never share codes or passwords, and if you are unsure, ask a family member.' };
}

/* ---------- forgiving matcher (typos, word order, Taglish-free English) ---------- */
const norm = s => (' ' + String(s).toLowerCase().replace(/wi[\s-]?fi/g, 'wifi').replace(/blue tooth/g, 'bluetooth').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim() + ' ');
function lev(x, y) {
  if (Math.abs(x.length - y.length) > 2) return 9;
  const d = [...Array(y.length + 1).keys()];
  for (let i = 1; i <= x.length; i++) {
    let p = d[0]; d[0] = i;
    for (let j = 1; j <= y.length; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (x[i - 1] === y[j - 1] ? 0 : 1)); p = t; }
  }
  return d[y.length];
}
const near = (a, b) => a === b || (b.length >= 5 && lev(a, b) <= (b.length >= 7 ? 2 : 1));
function score(text, g) {
  const n = norm(text), toks = n.trim().split(' ');
  let sc = 0;
  for (const k of g.kw) {
    const kn = norm(k), kt = kn.trim().split(' ');
    if (n.includes(kn)) sc += 3 * kt.length;
    else if (kt.every(t => toks.some(x => near(x, t)))) sc += 2 * kt.length;
  }
  return sc;
}
function match(text) {
  let best = null, bs = 0;
  for (const g of GUIDES) { const s = score(text, g); if (s > bs) { bs = s; best = g; } }
  return bs >= 2 ? best : null;
}
const COMMANDS = [
  ['next', /^(next|ok|okay|done|go|continue|i did it)$/],
  ['again', /^(repeat|again|say again|what|say that again)$/],
  ['stop', /^(stop|exit|close|cancel|finish|never mind|nevermind)$/],
];
function command(text) {
  const n = norm(text).trim();
  if (n.split(' ').length > 4) return null;
  for (const [c, re] of COMMANDS) if (re.test(n)) return c;
  return null;
}

// Stricter check for Scam Alert (reads whole screens, so normal pages and technical text must not trigger it).
// A warning needs, in ONE short piece of text (a message, a line, a bubble):
//   an "ask" sign (pushy link, asks for a code/PIN, asks for money)  AND  a "pressure" sign (rush, account problem, prize, fake delivery, fake family).
const ASK = new Set([0, 3, 5, 9]), PRESSURE = new Set([1, 2, 4, 6, 7, 8, 9]);
const LINK_PUSH = /(click (here|this|the link|below)|tap (here|the link|below)|(via|use|open|through|at) the link|link (below|above|within)|log ?in below|\[suspicious link\]|please (visit|go to|click|tap|call us at|call)\b|call (us|this number) (at|on|now)|bit\.ly|tinyurl|shorturl\.at|is\.gd|cutt\.ly|rb\.gy|tiny\.cc|t\.ly|s\.id\/|ow\.ly|https?:\/\/\S*\.(vip|life|live|shop|icu|cc|click|buzz|rest|cyou|top|xyz|info|help|online|site|cfd|sbs)\b|\.com-[a-z0-9]|verify (your|now|here)|(visit|go to|log ?in at|update at|open) *(https?:\/\/|www\.)|https?:\/\/\S*(-account|-secure|-verify|-login|-update|-support|\.help\b|\.xyz\b|\.top\b|\.info\b))/i;
// Looks like code or terminal output: never treat it as a message to a person.
const TECHY = /(npm |node |\$ |=>|const |function\(|\{ *id:|\.js\b|stack trace|error:|FAIL |PASS |console\.)/;
function chunkCheck(text) {
  if (!text || text.length > 900 || TECHY.test(text)) return null;
  const hits = [];
  SCAM_SIGNS.forEach(([re], i) => { if (i === 0 ? LINK_PUSH.test(text) : re.test(text)) hits.push(i); });
  if (!hits.some(i => ASK.has(i)) || !hits.some(i => PRESSURE.has(i))) return null;
  return hits;
}
function screenCheck(text) {
  const parts = String(text || '').split(/[\n\r\u2028\u2029]+/).map(x => x.trim()).filter(Boolean);
  let best = null;
  for (let i = 0; i < parts.length; i++) {
    for (let n = 1; n <= 12 && i + n <= parts.length; n++) { // a message (or a picture of one) is often split over many short lines
      const hits = chunkCheck(parts.slice(i, i + n).join(' '));
      if (hits && (!best || hits.length > best.length)) best = hits;
    }
  }
  if (!best) {
    // A login code you did not ask for: someone may be trying to get into your account.
    const all = parts.join(' ');
    if (/(your|the) (verification |security |one.time |login |otp )?(code|otp|pin) is/i.test(all) && /(didn'?t|did not|not) (request|ask|asked)/i.test(all) && !TECHY.test(all))
      return { reasons: ['Someone may be trying to sign in to your account.'], key: 'otp',
        say: 'Careful. A login code arrived that you may not have asked for. Someone may be trying to get into your account. Never share this code with anyone, even if they say they are from the company. If you did not ask for it, change your password.' };
    return null;
  }
  const reasons = best.map(i => SCAM_SIGNS[i][1]);
  return { reasons, key: best.join(','), say: `Careful. What is on your screen looks like a scam. ${reasons.join(' ')} Do not click, reply, or share any code.` };
}

module.exports = { GUIDES, match, command, norm, scamCheck, screenCheck, SCAM_TRIGGER };
