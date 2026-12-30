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
// act: how to do it when it is not a plain click. ShowMe then shows a moving hint instead of the dot.
//   kind: 'slide' (hold and drag) | 'swipe' (two fingers) | 'hold' (press and hold) | 'double' (double-click) | 'move' (just move the pointer)
//   dir:  'right' | 'left' | 'up' | 'down'   (for slide, swipe and move)
//   other: { when, dir, say } = use this direction instead if the question matches "when" (e.g. "too loud")
//   label: words shown next to the moving dot, if not the usual ones
const act = (st, kind, dir, other, label) => Object.assign(st, { act: { kind, dir, other, label } });
// goal: how ShowMe can see that this step is finished (or was already set before you started).
//   { on: true } the switch is on | { is: /text/ } the menu shows this | { dark: true } the Mac is in dark mode
//   say: what ShowMe says when it is finished;  already: when it was set like that from the start
const goal = (st, g) => Object.assign(st, { goal: g });
// ctrl: true means circle the slider / switch / menu on that row, not the label text.
const content = (find, say, ctrl) => ({ app: 'settings', find: [].concat(find), area: 'content', say, ctrl: !!ctrl });

const GUIDES = [
  { id: 'wifi', name: 'Connect to Wi-Fi', kw: ['wifi', 'wireless', 'internet', 'online', 'get online', 'offline', 'router', 'wayfay', 'hotel wifi', 'network'],
    steps: [OPEN, side('Wi-Fi'), content(['Other Networks', 'Known Networks', 'Wi-Fi'], 'Find your Wi-Fi name in the list and click Connect next to it. Then type the password.')] },
  { id: 'bt', name: 'Connect earphones or a speaker', kw: ['bluetooth', 'earphones', 'earbuds', 'headset', 'headphones', 'speaker', 'pair', 'airpods', 'mouse', 'keyboard', 'wireless mouse', 'wireless keyboard', 'connect a speaker', 'trackpad'],
    steps: [OPEN, side('Bluetooth'), content(['Nearby Devices', 'My Devices', 'Bluetooth'], 'Put your device in pairing mode. When its name shows here, click Connect next to it.')] },
  { id: 'battery', name: 'Make the battery last longer', kw: ['battery', 'battery saver', 'low power', 'power saving', 'dies fast', 'drains', 'drain', 'low battery', 'lowbat', 'charge', 'charging', 'dies', 'dies quickly', 'battery life'],
    steps: [OPEN, side('Battery'), goal(content(['Low Power Mode'], 'Next to Low Power Mode, pick Only on Battery. Your battery will last longer.', true),
      { is: /battery|always/i, already: 'Low Power Mode is already on. You are all set!' })] },
  { id: 'bright', name: 'Make the screen brighter', kw: ['brightness', 'bright', 'brighter', 'dim', 'dimmer', 'screen too dark', 'too dark', 'cant see screen', 'glare'],
    steps: [OPEN, side('Displays'), act(content(['Brightness'], 'Drag the Brightness slider to the right to make it brighter, or left to make it dimmer.', true), 'slide', 'right',
      { when: /dimmer|darker|too bright|less bright|glare|brightness down/i, dir: 'left', say: 'Drag the Brightness slider to the left to make it dimmer, or right to make it brighter.' })] },
  { id: 'text', name: 'Make the letters bigger', kw: ['font', 'font size', 'text size', 'letters', 'bigger letters', 'small letters', 'big text', 'cant read', 'hard to read', 'bigger text', 'text too small', 'small text', 'bigger words', 'words', 'small words'],
    steps: [OPEN, side('Accessibility'), content(['Display'], 'Click Display.'), content(['Text size', 'Text Size'], 'Click Text size.'),
      act({ app: 'info', find: [], area: 'any', say: 'Now drag the slider to the right. The letters get bigger.' }, 'slide', 'right')] },
  { id: 'zoom', name: 'Zoom in on the screen', kw: ['zoom', 'magnify', 'magnifier', 'zoom in', 'make everything bigger', 'enlarge', 'screen bigger', 'make the screen bigger'],
    steps: [OPEN, side('Accessibility'), content(['Zoom'], 'Click Zoom.'), goal(content(['Use keyboard shortcuts to zoom', 'Use scroll gesture with modifier keys to zoom'], 'Turn this on. Then press Option, Command and the equals key together to zoom in.', true),
      { on: true, say: 'Zoom is on! Now press Option, Command and the equals key together to zoom in.', already: 'Zoom is already on. Press Option, Command and the equals key together to zoom in.' })] },
  { id: 'volume', name: 'Make the sound louder', kw: ['volume', 'louder', 'loud', 'sound', 'cant hear', 'cannot hear', 'hear', 'quiet', 'mute', 'speaker volume'],
    steps: [OPEN, side('Sound'), act(content(['Output volume', 'Output Volume'], 'Drag the Output volume slider to the right to make it louder.', true), 'slide', 'right',
      { when: /too loud|quieter|softer|less loud|(volume|sound) down|lower the (volume|sound)/i, dir: 'left', say: 'Drag the Output volume slider to the left to make it quieter.' })] },
  { id: 'notif', name: 'Stop annoying alerts', kw: ['notification', 'notifications', 'alerts', 'pop up', 'popups', 'too many messages', 'annoying', 'spam', 'pop ups', 'popping', 'banners', 'banner'],
    steps: [OPEN, side('Notifications'), content(['Application Notifications', 'Show previews'], 'Click the app that bothers you below, then switch off Allow notifications.')] },
  { id: 'dark', name: 'Turn on dark mode', kw: ['dark mode', 'dark theme', 'night mode', 'black background', 'appearance'],
    steps: [OPEN, side('Appearance'), goal(content(['Dark'], 'Click Dark. The screen turns dark and is easier on the eyes at night.'), { dark: true, already: 'Dark mode is already on. You are all set!' })] },
  { id: 'storage', name: 'Free up space', kw: ['storage', 'space', 'full', 'disk full', 'memory', 'not enough space', 'laptop is full', 'computer is full', 'slow', 'delete files'],
    steps: [OPEN, side('General'), content(['Storage'], 'Click Storage.'), content(['Recommendations', 'Documents', 'Applications'], 'Look at Recommendations, or click the i button next to a category to see what is big and remove what you do not need.')] },
  { id: 'update', name: 'Update your Mac', kw: ['update', 'software update', 'system update', 'upgrade', 'new version', 'latest', 'up to date', 'out of date'],
    steps: [OPEN, side('General'), content(['Software Update'], 'Click Software Update.'), content(['Update Now', 'Upgrade Now', 'Restart Now', 'Automatic updates'], 'If you see Update Now, click it. Keep your laptop plugged in.')] },
  { id: 'time', name: 'Fix the date and time', kw: ['time', 'date', 'clock', 'wrong time', 'time zone', 'timezone'],
    steps: [OPEN, side('General'), content(['Date & Time'], 'Click Date and Time.'), goal(content(['Set time and date automatically', 'Set time zone automatically using your current location'], 'Turn on Set time and date automatically.', true),
      { on: true, already: 'Your Mac already sets the time by itself. You are all set!' })] },
  { id: 'lang', name: 'Change the language', kw: ['language', 'english', 'change language', 'translate', 'region'],
    steps: [OPEN, side('General'), content(['Language & Region'], 'Click Language and Region.'), content(['Preferred Languages'], 'Under Preferred Languages, click the plus button and pick your language.')] },
  { id: 'lock', name: 'Change your password', kw: ['password', 'change password', 'passcode', 'login password', 'new password'],
    steps: [OPEN, side('Touch ID & Password', 'On the left, click Touch ID and Password. If you do not see it, click Users and Groups.'), content(['Change...', 'Change…', 'Password'], 'Click Change next to Password, then type your old and new password.')] },
  { id: 'loc', name: 'Turn on location', kw: ['location', 'gps', 'map', 'maps', 'where am i'],
    steps: [OPEN, side('Privacy & Security'), content(['Location Services'], 'Click Location Services, then turn it on at the top. Apps like Maps need this.')] },
  { id: 'wall', name: 'Change the wallpaper', kw: ['wallpaper', 'background', 'desktop picture', 'picture'],
    steps: [OPEN, side('Wallpaper'), content(['Add Photo...', 'Add Photo…', 'Add Folder or Album', 'Wallpaper'], 'Click any picture you like. It becomes your new background.')] },
  { id: 'mouse', name: 'Make the pointer bigger', kw: ['pointer', 'cursor', 'mouse pointer', 'cant find mouse', 'arrow too small', 'bigger cursor', 'arrow', 'bigger arrow'],
    steps: [OPEN, side('Accessibility'), content(['Display'], 'Click Display.'), act(content(['Pointer size', 'Pointer'], 'Drag the Pointer size slider to the right. The arrow gets bigger.', true), 'slide', 'right')] },
];

// A step with no button to find: ShowMe just shows and reads the instruction (used for phone-only tips).
const info = say => ({ app: 'info', find: [], area: 'any', say });
const APPLE_ACCT = side('Apple Account', 'On the left, click your name at the top (Apple Account).');

/* ---------- Security and Protection: scams target older people most ---------- */
const SECURITY = [
  { id: 'sec_lock', name: 'Turn on a screen lock or fingerprint', kw: ['screen lock', 'lock my screen', 'lock the screen', 'auto lock', 'lock automatically', 'require password'],
    steps: [OPEN, side('Lock Screen'), goal(content(['Require password after screen saver begins or display is turned off', 'Require password'], 'Next to Require password, pick Immediately. Now nobody can use your Mac when you walk away.', true),
      { is: /immediately/i, already: 'Your screen already locks right away. You are all set!' })] },
  { id: 'sec_finger', hidden: true, name: 'Add your fingerprint (Touch ID)', kw: ['fingerprint', 'touch id', 'finger print', 'thumbprint', 'finger'],
    steps: [OPEN, side('Touch ID & Password', 'On the left, click Touch ID and Password.'), content(['Add Fingerprint', 'Add Fingerprint…', 'Add Fingerprint...'], 'Click Add Fingerprint, then rest your finger on the top-right key again and again until it is done.')] },
  { id: 'sec_2fa', name: 'Turn on 2FA (a code sent to your phone when you log in)', kw: ['2fa', 'two factor', 'two-factor', 'verification code', 'two step', 'otp', 'security code', 'code when i log in', 'login code'],
    steps: [OPEN, APPLE_ACCT, content(['Sign-In & Security', 'Password & Security'], 'Click Sign-In and Security.'), content(['Two-Factor Authentication', 'Two-factor authentication'], 'Check that Two-Factor Authentication says On. If it does not, click it and follow the steps. Now a code goes to your phone when someone logs in.')] },
  { id: 'sec_calls', name: 'Block unknown callers and report spam', kw: ['block', 'unknown caller', 'unknown number', 'spam call', 'scam call', 'block number', 'report spam', 'robocall', 'scam calls', 'spam calls'],
    steps: [info('This one is on your phone. On iPhone: open Settings, then Apps, then Phone, and turn on Silence Unknown Callers. On Android: open the Phone app, tap the three dots, then Settings, then Blocked numbers, and turn on Unknown. To report a spam text, forward it to your phone company.')] },
  { id: 'sec_apps', name: 'Turn off install from unknown sources', kw: ['unknown sources', 'unknown apps', 'fake apps', 'unknown developer', 'install apps safely', 'app store only', 'virus', 'malware'],
    steps: [OPEN, side('Privacy & Security'), goal(content(['Allow applications from', 'Allow applications downloaded from'], 'Next to Allow applications from, pick App Store. This stops fake apps from getting in.', true),
      { is: /^\s*app store\s*$/i, already: 'It is already set to App Store only. You are all set!' })] },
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

/* ---------- Websites: Messenger, Facebook, YouTube, Gmail, Shopee, GrabFood ----------
   The basic guides are here, the long lists are in guides-web.js. To add one: list the steps with the helpers below. The names are what the website calls its buttons (English).
   A name ending in * may have more words after it. Not seeing a button is fine: the card then shows Next. */
const SITES = {
  messenger: { name: 'Messenger', address: 'facebook.com/messages', url: /facebook\.com\/(messages|groupcall)|messenger\.com/i, title: /messenger/i, byTitle: /^(https?:\/\/)?(www\.)?facebook\.com\/?$/i },
  facebook: { name: 'Facebook', address: 'facebook.com', url: /facebook\.com/i, title: /facebook/i, notUrl: /facebook\.com\/(messages|groupcall)|messenger\.com/i, notTitle: /messenger/i },
  youtube: { name: 'YouTube', address: 'youtube.com', url: /(^|\/|\.)youtube\.com/i, title: /youtube$|youtube -/i },
  gmail: { name: 'Gmail', address: 'mail.google.com', url: /mail\.google\.com/i, title: /gmail/i },
  shopee: { name: 'Shopee', address: 'shopee.ph', url: /shopee\.ph/i, title: /shopee/i },
  grab: { name: 'GrabFood', address: 'food.grab.com/ph', url: /food\.grab\.com/i, title: /grabfood|grab food/i },
};
const onWeb = (go, find, say, more) => ({ app: 'browser', find: [].concat(find), area: 'any', say, web: { go, ...more } });
const click = (find, say, more) => onWeb('click', find, say, more);
const type = (find, say, more) => onWeb('type', find, say, { text: true, ...more }); // a box you type in
const press = (key, say) => onWeb(key, [], say);                                     // 'enter', 'esc', 'left' or 'right'
const look = (say, find, more) => onWeb('look', find || [], say, more);              // check something, then press Next
const area = (where, say, more) => onWeb('area', [], say, { area: where, ...more }); // click the right one yourself: 'left', 'right' or 'page'
const hover = (find, say, dir, more) => act(onWeb('hover', find, say, { icon: true, ...more }), 'move', dir || 'up', undefined, 'Move the pointer here');
// The first steps of every website guide. ShowMe leaves out the ones you do not need.
function openSite(site) {
  return [
    { ...DOCK_BROWSER, web: { go: 'front' } },
    click(ADDRESS_BAR, 'Click the address bar at the top of the window.', { text: true, top: true }),
    Object.assign(type(ADDRESS_BAR, `Type ${site.address}`, { top: true }), { prompt: site.address }),
    press('enter', `Press Return on your keyboard to open ${site.name}.`),
  ];
}
openSite.BAR = ADDRESS_BAR;

const PERSON = area('left', 'On the left, click the name of the person. Already open? Press Next.');
const ALLOW = say => click(['Allow while visiting the site', 'Allow this time', 'Allow'], say, { optional: true, next: true });
const HANG_UP = click(['End call*', 'Leave call*', 'Hang up*', 'Leave', 'End'], 'You are in the call. When you want to stop, click the red button.', { quiet: true, icon: true });
const MSG_BOX = ['Message', 'Message*', 'Aa', 'Write a message*', 'Type a message*'];
const MSG_SEND = click(['Press Enter to send', 'Press Enter to send*', 'Send'], 'Click Send, the blue arrow. Pressing Return also works.', { enterToo: true, icon: true });
const OPEN_PHOTO = click(['Open', 'Upload'], 'Click your photo, then click Open.');
const MESSENGER = [
  { id: 'ms_video', name: 'Video call my family', kw: ['video call', 'video call my', 'video call my family', 'videocall', 'video chat', 'facetime', 'see my family', 'call with video'],
    steps: [PERSON, click(['Start a video call*', 'Video call*', 'Start video call*'], 'Click the video camera at the top right.', { icon: true }), ALLOW('If it asks for your camera and microphone, click Allow. If not, press Next.'), HANG_UP] },
  { id: 'ms_voice', name: 'Make a voice call', kw: ['voice call', 'phone call', 'audio call', 'call my son', 'call my daughter', 'call my friend', 'call someone', 'make a call', 'messenger call'],
    steps: [PERSON, click(['Start a voice call*', 'Start an audio call*', 'Voice call*', 'Audio call*', 'Start audio call*'], 'Click the phone at the top right.', { icon: true }), ALLOW('If it asks for your microphone, click Allow. If not, press Next.'), HANG_UP] },
  { id: 'ms_answer', name: 'Answer a call', kw: ['answer a call', 'answer call', 'accept a call', 'accept the call', 'pick up the call', 'someone is calling', 'incoming call'],
    steps: [click(['Accept', 'Accept*', 'Answer', 'Answer*', 'Join call*'], 'Wait until the call box appears. Then click Accept.', { quiet: true }), ALLOW('If it asks for your camera or microphone, click Allow. If not, press Next.')], done: 'You are in the call. Say hello!' },
  { id: 'ms_send', name: 'Send a message', kw: ['messenger', 'how to use messenger', 'message my', 'want to message', 'send a message', 'send message', 'message my friend', 'message someone', 'chat with', 'write a message', 'messenger message', 'text my'],
    steps: [PERSON, type(MSG_BOX, 'Click the message box at the bottom and type your message.', { near: 'low' }), MSG_SEND] },
  { id: 'ms_photo', name: 'Send a photo', kw: ['send pic', 'send a pic', 'pic in messenger', 'send a photo', 'send photo', 'send a picture', 'send picture', 'send photos', 'send pictures', 'send an image', 'photo to my', 'picture to my'],
    steps: [PERSON, click(['Attach a photo or video*', 'Attach a file*', 'Attach a photo*', 'Attach photo*', 'Choose a file*', 'Open more actions*'], 'Click the picture button beside the message box.', { icon: true, near: 'low' }), OPEN_PHOTO, MSG_SEND] },
  { id: 'ms_find', name: 'Find a person', kw: ['find a person', 'find someone', 'search for a person', 'search messenger', 'look for a person', 'find my friend', 'find a friend'],
    steps: [type(['Search Messenger*', 'Search', 'Search chats*'], 'Click Search at the top left and type the name.'), area('left', 'Click the name in the list.')] },
  { id: 'ms_reply', name: 'Reply to one message', kw: ['reply to one message', 'reply to a message', 'reply to message', 'answer one message', 'reply to a chat', 'reply messenger'],
    steps: [PERSON, look('Move the pointer over the message you want to answer.', [], { until: true }), click(['Reply', 'Reply to*'], 'Click the reply arrow next to the message.', { icon: true, near: 'cursor' }), type(MSG_BOX, 'Type your reply in the box at the bottom.', { near: 'low' }), MSG_SEND] },
  { id: 'ms_group', name: 'Make a family group chat', kw: ['group chat', 'family group', 'create a group chat', 'create group', 'family group chat', 'group message', 'make a group', 'gc'],
    steps: [click(['New message', 'New message*', 'Write a new message*', 'Compose', 'Create a new message*'], 'Click the new message button at the top left. It looks like a pencil.', { icon: true }),
      look('Type a name, then click the person. Do this for each person in your family. Then press Next.'), type(MSG_BOX, 'Click the message box at the bottom and type a message.', { near: 'low' }), MSG_SEND], done: 'Your group chat is ready. Everyone you chose can see it.' },
  { id: 'ms_media', name: 'See photos someone sent', kw: ['photos someone sent', 'see photos', 'pictures someone sent', 'see pictures', 'old photos in chat', 'photos they sent', 'photos sent to me', 'media and files'],
    steps: [PERSON, click(['Conversation information*', 'Conversation info*', 'Chat info*'], 'Click the i button at the top right.', { icon: true }), click(['Media and files', 'Media, files and links', 'Media & files', 'Media, files & links', 'Media', 'Media*'], 'Click Media and files.'), area('right', 'Click a photo to make it bigger.')] },
  { id: 'ms_smiley', name: 'Send a smiley', kw: ['smiley', 'send a smiley', 'emoji', 'send an emoji', 'smiley face', 'happy face', 'sticker'],
    steps: [PERSON, click(['Choose an emoji*', 'Emoji*'], 'Click the smiley in the message box at the bottom.', { icon: true, near: 'low' }), look('Click the face you like. Then press Next.'), MSG_SEND] },
  { id: 'ms_react', name: 'Put a heart on a message', kw: ['heart on a message', 'put a heart', 'send a heart', 'react to a message', 'react', 'like a message'],
    steps: [PERSON, look('Move the pointer over the message you like.', [], { until: true }), click(['React', 'React*'], 'Click the small smiley next to the message.', { icon: true, near: 'cursor' }), look('Click the heart.')], done: 'They can see your heart on the message.' },
  { id: 'ms_unsend', name: 'Take back a message', kw: ['take back a message', 'unsend', 'unsend a message', 'delete a message', 'remove a message', 'wrong message', 'sent by mistake'],
    steps: [PERSON, look('Move the pointer over your message.', [], { until: true }), click(['More', 'More actions*'], 'Click the three dots next to your message.', { icon: true, near: 'cursor' }), click(['Unsend', 'Unsend*', 'Remove'], 'Click Unsend.'),
      click(['Remove', 'Unsend'], 'Choose Unsend for everyone. Then click Remove.')], done: 'Your message is gone. They may have read it already.' },
];

const FB_HOME = { find: ['Home', 'Facebook'], say: 'First go to the main page: click Home at the top.' };
const FB_WHO = look('Check who can see it. It says Friends, Public or Only me, under your name. Press Next when it is right.', ['Edit privacy*', 'Edit audience*'], { icon: true });
const FB_POST = click(['Post'], 'Click Post. If you only see Next, click Next first.', { alt: { find: ['Next'], say: 'Click Next first. Then Post appears.' } });
const FB_SEARCH = [type(['Search Facebook*'], 'Click Search Facebook at the top and type the person\'s name.'), press('enter', 'Press Return on your keyboard.')];
const FB_ME = [click(['Your profile', 'Your profile*', 'Account controls and settings*', 'Account'], 'Click your small round picture at the top right.', { icon: true }), area('right', 'Click your name at the top of the list to open your page.')];
const FACEBOOK = [
  { id: 'fb_photo', name: 'Post a photo', kw: ['post a photo', 'post photo', 'post a picture', 'post picture', 'upload a photo', 'upload photo', 'put a photo on facebook', 'share my photo', 'facebook photo'],
    steps: [click(['Photo/video', 'Photo/Video', 'Photo'], 'Click Photo/video near the top.', { alt: FB_HOME }), look('Click Add photos. Choose your photo, then click Open. Press Next when you see your photo.', ['Add photos/videos*', 'Add photos*']), FB_WHO, FB_POST] },
  { id: 'fb_write', name: 'Write a post', kw: ['write a post', 'make a post', 'write on facebook', 'post on facebook', 'post something', 'facebook post', 'status', 'update my status'],
    steps: [click(['What\'s on your mind*'], 'Click the box that says: What\'s on your mind?', { alt: FB_HOME }), type(['What\'s on your mind*', 'Create a public post*', 'Write something*'], 'Type what you want to say.'), FB_WHO, FB_POST] },
  { id: 'fb_like', name: 'Like a post', kw: ['like a post', 'like post', 'like a photo', 'like a picture', 'thumbs up', 'press like', 'facebook like', 'unlike'],
    steps: [look('Slide two fingers up to find the post you like. Then press Next.'), click(['Like'], 'Click Like below the post.', { near: 'middle' })], done: 'You liked it! Click Like again if you change your mind.' },
  { id: 'fb_comment', name: 'Comment on a post', kw: ['comment on a post', 'comment', 'write a comment', 'leave a comment', 'facebook comment'],
    steps: [look('Slide two fingers up to find the post. Then press Next.'), click(['Leave a comment*', 'Comment'], 'Click Comment below the post.', { near: 'middle' }), type(['Write a comment*', 'Comment as*', 'Write a public comment*', 'Write an answer*'], 'Type your comment.', { near: 'middle' }), press('enter', 'Press Return to send your comment.')] },
  { id: 'fb_share', name: 'Share a post', kw: ['share a post', 'share post', 'share this post', 'facebook share', 'share on facebook', 'share something'],
    steps: [look('Slide two fingers up to find the post. Then press Next.'), click(['Send this to friends or post it on your profile*', 'Share'], 'Click Share below the post.', { near: 'middle' }), FB_WHO, click(['Share now', 'Share now*'], 'Click Share now.')] },
  { id: 'fb_bday', name: 'Wish someone a happy birthday', kw: ['happy birthday', 'birthday', 'greet someone', 'birthday greeting', 'bday'],
    steps: [...FB_SEARCH, area('page', 'Click the person\'s name to open their page.'), click(['Write something*', 'Write something to*', 'What\'s on your mind*'], 'Click the box to write on their page.'), type(['Write something*', 'Write something to*', 'What\'s on your mind*'], 'Type your birthday greeting.'), FB_POST] },
  { id: 'fb_add', name: 'Add a friend', kw: ['add a friend', 'add friend', 'add someone', 'friend someone', 'send a friend request', 'new friend'],
    steps: [...FB_SEARCH, look('Look at the photo. Is it really them? Press Next when you are sure.'), click(['Add friend', 'Add friend*'], 'Click Add friend next to the right person.', { single: true, many: 'There is more than one person. Click Add friend next to the right one.' })] },
  { id: 'fb_accept', name: 'Accept a friend request', kw: ['accept a friend request', 'friend request', 'friend requests', 'accept friend', 'confirm friend', 'someone added me'],
    steps: [click(['Friends', 'Friends*'], 'Click Friends.'), look('Find a person you really know. If you do not know them, leave it. Press Next.'), click(['Confirm', 'Confirm*'], 'Click Confirm next to that person.', { single: true, many: 'Only click Confirm next to the person you know.' })] },
  { id: 'fb_pic', name: 'Change my profile picture', kw: ['profile picture', 'change my profile picture', 'profile photo', 'change my picture on facebook', 'new profile picture', 'dp'],
    steps: [...FB_ME, click(['Update profile picture*', 'Profile picture actions*'], 'Click the small camera on your photo.', { icon: true }), click(['Choose profile picture*'], 'If you see Choose profile picture, click it.', { optional: true, next: true }),
      click(['Upload photo', 'Upload photo*'], 'Click Upload photo to use a picture from your Mac.'), OPEN_PHOTO, click(['Save'], 'Click Save.')] },
  { id: 'fb_delete', name: 'Delete my post', kw: ['delete my post', 'delete a post', 'delete post on facebook', 'remove my post', 'delete post', 'take down my post', 'erase my post'],
    steps: [...FB_ME, look('Slide two fingers up to find your post. Then press Next.'), click(['Actions for this post*'], 'Click the three dots at the top right of your post.', { icon: true, single: true, many: 'Click the three dots on the post you want to delete.' }),
      click(['Move to trash*', 'Move to bin*', 'Move to recycle bin*', 'Delete post*'], 'Click Move to trash.'), click(['Move', 'Delete'], 'Click Move to confirm.')] },
];

const PLAYER = ['YouTube Video Player'];
const VIDEO = area('page', 'Click the video you want to watch.', { until: true });
const OVER = hover(PLAYER, 'Move the pointer over the video. Buttons appear at the bottom.', 'up', { minW: 400 });
const YT_MENU = { find: ['Guide'], say: 'Click the three lines at the top left first. Then the list opens.' };
const YOUTUBE = [
  { id: 'yt_find', name: 'Find a video', kw: ['want to watch a video', 'find music', 'find songs', 'find a video', 'search youtube', 'search for a video', 'look for a video', 'watch a video', 'youtube', 'watch youtube', 'find a song', 'watch something'],
    steps: [type(['Search'], 'Click the Search box at the top and type what you want to watch.'), press('enter', 'Press Return on your keyboard.'), area('page', 'Click the video you want to watch.')], done: 'Enjoy your video!' },
  { id: 'yt_pause', name: 'Pause and play', kw: ['pause', 'pause the video', 'pause and play', 'stop the video', 'play the video', 'pause video', 'pause youtube'],
    steps: [VIDEO, click(PLAYER, 'Click the middle of the video to pause it.', { minW: 400 }), click(PLAYER, 'Click the middle again to play it.', { minW: 400 })] },
  { id: 'yt_full', name: 'Make it full screen', kw: ['full screen', 'fullscreen', 'make the video bigger', 'video bigger', 'bigger video', 'whole screen', 'video too small', 'exit full screen'],
    steps: [VIDEO, OVER, click(['Full screen*', 'Fullscreen*'], 'Click the square at the bottom right corner of the video.', { icon: true }), press('esc', 'The video fills the screen. To go back, press the Esc key at the top left of your keyboard.')] },
  { id: 'yt_cc', name: 'Turn on captions', kw: ['captions', 'caption', 'subtitles', 'subtitle', 'words on the video', 'cc', 'read what they say', 'closed captions'],
    steps: [VIDEO, OVER, click(['Subtitles/closed captions*', 'Subtitles*', 'Closed captions*', 'Captions*'], 'Click CC at the bottom of the video.', { icon: true })], done: 'Captions are on. Click CC again to turn them off.' },
  { id: 'yt_loud', name: 'Make the video louder', kw: ['video louder', 'youtube too quiet', 'youtube quiet', 'youtube louder', 'youtube volume', 'video volume', 'video sound', 'video too quiet', 'cant hear the video', 'cannot hear the video', 'make the video louder'],
    steps: [VIDEO, OVER, hover(['Mute*', 'Unmute*'], 'Move the pointer onto the speaker at the bottom of the video.', 'down'), act(onWeb('slide', ['Volume', 'Volume*'], 'Drag the small slider to the right to make it louder.', { icon: true }), 'slide', 'right')] },
  { id: 'yt_back', name: 'Go back a little', kw: ['go back a little', 'rewind', 'rewind the video', 'go back in the video', 'replay the last part', 'missed what they said', 'back 5 seconds', 'go back a few seconds'],
    steps: [VIDEO, press('left', 'Press the left arrow key. The video goes back 5 seconds.')], done: 'Press the left arrow key again to go back more.' },
  { id: 'yt_slow', name: 'Slow the video down', kw: ['slow the video down', 'slow down the video', 'video too fast', 'talking too fast', 'playback speed', 'slower video', 'video slower', 'talk too fast', 'video speed'],
    steps: [VIDEO, OVER, click(['Settings'], 'Click the gear at the bottom of the video.', { icon: true, near: 'low' }), click(['Playback speed', 'Playback speed*'], 'Click Playback speed.'), click(['0.75', '0.75*'], 'Click 0.75. If you see a slider, move it left to 0.75.')], done: 'The video is slower now. Pick Normal in the same place to change it back.' },
  { id: 'yt_skip', name: 'Skip an ad', kw: ['skip an ad', 'skip ad', 'skip the ad', 'skip ads', 'advertisement', 'commercial', 'stop the ads', 'youtube ads'],
    steps: [click(['Skip', 'Skip ad*'], 'Wait a few seconds. When Skip appears at the bottom right of the video, click it. Some ads cannot be skipped.', { quiet: true })] },
  { id: 'yt_sub', name: 'Follow a channel', kw: ['follow a channel', 'subscribe', 'subscribe to a channel', 'follow channel', 'subscription', 'subscriptions', 'youtube channel'],
    steps: [area('page', 'Open a video from that channel. Already open? Press Next.'), click(['Subscribe', 'Subscribe to*'], 'Click Subscribe below the video.'), click(['Subscriptions'], 'Click Subscriptions on the left to see its videos.', { alt: YT_MENU })] },
  { id: 'yt_again', name: 'Watch a video again', kw: ['watch a video again', 'watch again', 'watch history', 'video i watched', 'videos i watched', 'last video', 'youtube history', 'watched before'],
    steps: [click(['History'], 'Click History on the left.', { alt: YT_MENU }), area('page', 'Find the video and click it.')], done: 'Enjoy your video!' },
  { id: 'yt_share', name: 'Send a video to someone', kw: ['share a video', 'send a video', 'send this video', 'share this video', 'share the video', 'send the video', 'video to my friend'],
    steps: [VIDEO, click(['Share'], 'Click Share below the video.'), click(['Copy'], 'Click Copy.')], done: 'Copied! Now go to your message, and press Command and V to paste it.' },
];

const EMAIL = say => area('page', say || 'Click the email to open it. Already open? Press Next.');
const TO = type(['To recipients', 'To recipients*', 'To'], 'Type the person\'s email in the To box.');
const BODY = ['Message Body', 'Message Body*'];
const GM_SEND = click(['Send', 'Send (*'], 'Check the name and the message. Then click the blue Send button.', { near: 'low' });
const GM_NEW = [click(['Compose'], 'Click Compose at the top left.'), TO, type(['Subject'], 'Type a short title in the Subject box.'), type(BODY, 'Type your message in the big box.')];
const GMAIL = [
  { id: 'gm_read', name: 'Read an email', kw: ['read an email', 'read my email', 'check my email', 'open my email', 'read email', 'open an email', 'email', 'gmail', 'inbox', 'check email', 'read my mail'],
    steps: [click(['Inbox', 'Inbox*'], 'Click Inbox on the left.'), EMAIL('Click the email you want to read.'), click(['Back to Inbox', 'Back to*'], 'When you finish reading, click the back arrow at the top.', { icon: true })] },
  { id: 'gm_reply', name: 'Reply to an email', kw: ['reply to an email', 'reply email', 'answer an email', 'reply to email', 'write back', 'respond to an email', 'answer email'],
    steps: [EMAIL(), click(['Reply'], 'Click Reply at the bottom.', { near: 'low' }), type(BODY, 'Type your answer.'), GM_SEND] },
  { id: 'gm_new', name: 'Write a new email', kw: ['write an email', 'write a new email', 'send an email', 'send email', 'new email', 'compose', 'email my', 'email someone', 'make an email'],
    steps: [...GM_NEW, GM_SEND] },
  { id: 'gm_open', name: 'Open an attachment', kw: ['open an attachment', 'open attachment', 'attachment', 'see the file in my email', 'open the file in my email', 'view attachment'],
    steps: [EMAIL(), click(['Preview attachment*'], 'Click the file at the bottom of the email.'), click(['Close', 'Back', 'Close*'], 'When you finish, click the back arrow at the top left.', { icon: true, quiet: true })] },
  { id: 'gm_save', name: 'Save an attachment', kw: ['save a photo from an email', 'photo from an email', 'save the photo in my email', 'save an attachment', 'save attachment', 'download attachment', 'download an attachment', 'download the file in my email', 'save the file in my email', 'download the photo in my email'],
    steps: [EMAIL(), hover(['Preview attachment*', 'Download attachment*'], 'Move the pointer over the file at the bottom of the email.', 'up', { icon: false }), click(['Download attachment*', 'Download*'], 'Click the download arrow on the file.', { icon: true })], done: 'Saved! You can find it in your Downloads folder.' },
  { id: 'gm_photo', name: 'Attach a photo', kw: ['email a picture to my', 'picture by email', 'attach a photo', 'attach photo', 'attach a picture', 'attach a file', 'email a photo', 'email a picture', 'send a photo by email', 'photo in an email', 'paperclip'],
    steps: [...GM_NEW, click(['Attach files*'], 'Click the paperclip at the bottom.', { icon: true }), OPEN_PHOTO, look('Wait until your photo has loaded. Then press Next.'), GM_SEND] },
  { id: 'gm_find', name: 'Find an old email', kw: ['find an old email', 'find an email', 'search my email', 'old email', 'search email', 'look for an email', 'find email', 'lost email'],
    steps: [type(['Search mail*', 'Search in mail*', 'Search in emails*'], 'Click Search mail at the top. Type a name or a word.'), press('enter', 'Press Return on your keyboard.'), area('page', 'Click the email you want.')] },
  { id: 'gm_fwd', name: 'Forward an email', kw: ['forward an email', 'forward email', 'forward', 'send this email to someone', 'pass on an email'],
    steps: [EMAIL(), click(['Forward'], 'Click Forward at the bottom.', { near: 'low' }), TO, GM_SEND] },
  { id: 'gm_del', name: 'Delete an email', kw: ['delete an email', 'delete email', 'delete emails', 'remove an email', 'throw away an email', 'erase an email', 'delete my email'],
    steps: [EMAIL('Click the email you want to delete.'), click(['Delete'], 'Click the trash can at the top.', { icon: true })], done: 'Deleted. You can still get it back from Trash for 30 days.' },
  { id: 'gm_undel', name: 'Get back a deleted email', kw: ['get back a deleted email', 'deleted email', 'recover email', 'recover an email', 'restore an email', 'undelete', 'deleted an email by mistake', 'email trash', 'get back email'],
    steps: [click(['Trash', 'Bin'], 'Click Trash on the left.', { alt: { find: ['More labels', 'More'], say: 'Click More on the left first. Then Trash appears.' } }), EMAIL('Click the email you want back.'), click(['Move to', 'Move to*'], 'Click the folder button at the top.', { icon: true }), click(['Inbox'], 'Click Inbox in the small list.', { near: 'middle' })], done: 'Your email is back in your Inbox.' },
];
// The section of each basic guide. The long lists already say theirs.
const PART = { Messages: 'ms_send ms_reply ms_smiley ms_react ms_unsend', Calls: 'ms_video ms_voice ms_answer', 'Photos and files': 'ms_photo ms_media', 'Group chats': 'ms_group', People: 'ms_find',
  Posting: 'fb_photo fb_write fb_delete', 'Likes and comments': 'fb_like fb_comment fb_share', Friends: 'fb_add fb_accept fb_bday', 'My account': 'fb_pic',
  Watching: 'yt_find yt_pause yt_full yt_cc yt_loud yt_back yt_slow yt_skip yt_again', 'Save and share': 'yt_share', Channels: 'yt_sub',
  Reading: 'gm_read gm_open gm_save gm_find', Writing: 'gm_new gm_reply gm_photo gm_fwd', 'Tidy up': 'gm_del gm_undel' };
const MORE = require('./guides-web')({ click, type, press, look, area, hover, info, PERSON, ALLOW, HANG_UP, MSG_BOX, MSG_SEND, OPEN_PHOTO, FB_WHO, FB_POST, FB_HOME, FB_SEARCH, FB_ME, PLAYER, VIDEO, OVER, YT_MENU, EMAIL, TO, BODY, GM_SEND, GM_NEW });
const BASE = { messenger: MESSENGER, facebook: FACEBOOK, youtube: YOUTUBE, gmail: GMAIL, shopee: [], grab: [] }, WEB = [];
Object.entries(BASE).forEach(([site, base]) => {
  Object.entries(PART).forEach(([part, ids]) => ids.split(' ').forEach(id => { const g = base.find(x => x.id === id); if (g) g.part = part; }));
  const parts = [...new Set(MORE[site].map(g => g.part))]; // sections in this order, the basic guides first in each
  const all = [...base, ...MORE[site]].sort((a, b) => parts.indexOf(a.part) - parts.indexOf(b.part));
  all.forEach(g => { g.group = site; if (g.steps.some(s => s.web)) g.site = site; WEB.push(g); });
});

GUIDES.push(...SECURITY, ...VIBE, ...WEB);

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
const norm = s => (' ' + String(s).toLowerCase().replace(/['’]/g, '').replace(/wi[\s-]?fi/g, 'wifi').replace(/blue tooth/g, 'bluetooth').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim() + ' ');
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
// The whole name of a guide counts most. "Block someone" is in many apps. If you say the name of the app, its guides win.
const APP_NAMES = [['messenger', / messenger /], ['facebook', / (facebook|fb) /], ['youtube', / (youtube|you tube|yt) /], ['gmail', / (gmail|e ?mails?) /], ['shopee', / shopee /], ['grab', / (grab|grabfood) /]];
function match(text) {
  let best = null, bs = 0;
  const said = norm(text), app = (APP_NAMES.find(([, re]) => re.test(said)) || [])[0];
  for (const g of GUIDES) { let s = score(text, g); const name = norm(g.name); if (said.includes(name)) s += 2 * name.trim().split(' ').length; if (s && g.group === app) s += 4; if (s > bs) { bs = s; best = g; } }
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

module.exports = { GUIDES, SITES, openSite, match, command, norm, scamCheck, screenCheck, SCAM_TRIGGER };
