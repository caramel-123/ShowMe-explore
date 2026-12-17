// Everyday ways people ask for help. Run: node test/phrases.test.js
const { match } = require('../src/guides');
const C = {
  wifi: ['i want to connect to the internet','where do i fix my wifi','no internet','internet not working','how do i join a network','wifi password','cant get online','where is the wifi','set up wi-fi','the internet is slow','connect to wireless','my wifi keeps disconnecting','i want to look for my wifi','where to fix internet'],
  bt: ['connect my airpods','pair my headphones','where do i connect a speaker','bluetooth not working','i want to use my earbuds','connect wireless mouse','connect my keyboard','how to pair a device','where to fix bluetooth'],
  battery: ['battery drains fast','make my battery last longer','battery saver','low power mode','my laptop dies quickly','save battery','where do i check battery','battery percentage'],
  bright: ['screen is too dark','make the screen brighter','turn up brightness','screen too bright','dim the screen','adjust the brightness','i cant see the screen it is dim','where do i change brightness','lower the brightness'],
  text: ['make the letters bigger','text too small','increase font size','bigger words','i cant read the small text','change text size','larger font','where to fix font size'],
  zoom: ['zoom in','magnify the screen','make the screen bigger','use the magnifier','i want to zoom','enlarge screen'],
  volume: ['i cannot hear anything','make it louder','turn up the volume','sound is too low','no sound','where is the volume','adjust the sound','speaker volume','sound too loud'],
  notif: ['stop the notifications','too many pop ups','turn off alerts','stop annoying messages popping','where do i turn off notifications','mute notifications','disable banners'],
  dark: ['turn on dark mode','make the screen dark theme','night mode','black background','change to light mode','where is dark mode','appearance settings'],
  storage: ['my laptop is full','free up space','not enough storage','disk is full','where do i check storage','delete big files','go me to storage in the setting','how much space do i have'],
  update: ['update my mac','software update','install updates','is my mac up to date','upgrade macos','where to update'],
  time: ['the time is wrong','fix the clock','change the date','wrong time zone','set the time','where to fix time'],
  lang: ['change language','switch to english','change the language to filipino','where do i change language','region settings'],
  lock: ['change my password','forgot how to change password','set a new password','where to change login password'],
  sec_lock: ['lock my screen','turn on a screen lock','make it lock automatically','require password when i leave'],
  sec_finger: ['touch id','add my fingerprint','use my finger to unlock'],
  sec_2fa: ['turn on 2fa','two factor authentication','send me a code when i log in','verification code'],
  sec_calls: ['block unknown callers','stop scam calls','block this number','report spam texts','robocalls'],
  sec_apps: ['stop fake apps','turn off unknown sources','only allow app store apps','protect from malware'],
  sec_perm: ['who can use my camera','is someone spying on me','turn off microphone access','app permissions'],
  sec_pass: ['make a strong password','password manager','i think i got hacked'],
  sec_update: ['security update','fix security holes','protect from hackers'],
  sec_find: ['find my mac','turn on find my phone','in case my laptop is stolen','if i lose my laptop'],
  sec_bank: ['lock down gcash','secure my bank app','protect my e wallet','maya security'],
  loc: ['turn on location','location services','maps cant find me','gps','where is location'],
  wall: ['change wallpaper','change the background picture','new desktop background','set a photo as background','where do i change wallpaper'],
  mouse: ['make the mouse pointer bigger','cursor too small','i cant find the mouse','bigger arrow','pointer size','where to fix cursor'],
};
let ok = 0, n = 0; const bad = [];
for (const [id, list] of Object.entries(C)) for (const t of list) { n++; const g = match(t); if (g && g.id === id) ok++; else bad.push(`${t}  -> ${g ? g.id : 'none'} (want ${id})`); }
bad.forEach(b => console.log('MISS', b));
console.log(`${ok}/${n} everyday phrases understood`);
process.exit(bad.length ? 1 : 0);
