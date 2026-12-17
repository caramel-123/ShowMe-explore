// Scam Alert must warn on real scams and stay quiet on normal or technical text. Run: node test/scam.test.js
const { screenCheck } = require('../src/guides');
const ALERT = {
  gcash: 'URGENT: Your GCash account is locked. Click here to verify within 24 hours bit.ly/gc',
  prize: 'Congratulations! You won P50,000 in our raffle. Pay the processing fee to claim your prize.',
  family: 'Hi Ma this is my new number. I am in trouble, please send money via GCash now.',
  split: 'BDO Alert\nYour account has been suspended due to unusual activity.\nTap here to verify now: bdo-secure.xyz',
  parcel: 'Your parcel is held at customs. Pay the fee of P150 here: tinyurl.com/ph-post',
  // picture text (OCR) comes in many short lines
  fine: 'ATTENTION: You have\nbeen fined $85.22 for\nfailing to return Order\nNo. #23442314. Please\nlog in below within 48\nhours to pay this fine or\nto apply for a waive.\nhttps://shorturl.at/hlMNT',
  sgpost: 'Singapore Post Remindaer :\nDear customer, your parcel has arrived at\nour warehouse but cannot be delivered due\nto incomplete address information. Please\nconfirm and modify your address via the link\nfollowed:\nhttps://is.gd/mMmOqo?mUGW=nZE50D',
  usps: 'U.S. Post: You have a USPS parcel\nbeing cleared, due to the\ndetection of an invalid zip code\naddress, please confirm the zip\ncode address information in the\nlink within 24 hours.\nhttps://usps.com-bcamkozq.vip/i',
  job: 'Good morning. My name is\nAlicia Freeman from Landy\nResource Group. You have\nbeen shortlisted for a job\nbriefing with our company.\nThe role pays $75/hour and\nallows you to work from\nhome and choose your own\nhours. Are you interested?',
  ato: 'You have received an important\nmessage from the ATO. Please visit:\nhttps://myato-refunds.life/ret/\nsecure to view.',
  toll: 'SunPass Alert: You have an\nunpaid toll of $3.25. Pay now to\navoid additional fees:\n[suspicious link]',
};
const QUIET = {
  login: 'Sign in to Google\nEmail or phone\nPassword\nForgot password?\nhttps://accounts.google.com',
  bank: 'BDO Online Banking\nEnter your user ID and password.\nOne-time PIN will be sent.',
  otp: 'Your OTP is 482913. Do not share this code with anyone.',
  email: 'Meeting tomorrow at 3pm. Please bring the report. Thanks!',
  terminal: '> showme-desktop@0.1.0 check\n> node scripts/check-guides.js\nFAIL  Turn on a screen lock\n      step 2: NOT FOUND "Require password"\n13/17 guides passed. Problems: sec_lock, sec_2fa',
  code: "{ id: 'sec_bank', name: 'Lock down GCash or banking apps', kw: ['gcash', 'bank'], steps: [info('Never share your OTP code, not even with someone who says they are from the bank.')] },",
  grab: 'Your Grab ride is arriving in 2 minutes. Driver: Ahmad, SKX1234A',
  delivered: 'Amazon: Your package was delivered today at 3:14pm. Track at amazon.com/orders',
  paynow: 'DBS: You have received S$50.00 from JOHN TAN via PayNow on 12 Dec.',
  sale: 'Shopee 12.12 sale starts tonight! Up to 90% off. Open the app to shop.',
  netflix: 'Netflix: Your monthly payment of S$17.98 was successful. Thank you!',
  hiring: "We're hiring! Software Engineer, full-time, Singapore. Apply on LinkedIn.",
  bbc: 'Visit https://www.bbc.co.uk for the latest news',
  far: 'Inbox\nYour account settings were updated.\n' + 'Lorem ipsum dolor sit amet. '.repeat(40) + '\nClick here to read our newsletter.',
};
let bad = 0;
for (const [k, t] of Object.entries(ALERT)) if (!screenCheck(t)) { bad++; console.log('MISSED scam:', k); }
for (const [k, t] of Object.entries(QUIET)) if (screenCheck(t)) { bad++; console.log('FALSE alarm:', k, screenCheck(t).reasons); }
console.log(`${Object.keys(ALERT).length + Object.keys(QUIET).length - bad}/${Object.keys(ALERT).length + Object.keys(QUIET).length} scam alert checks passed`);
process.exit(bad ? 1 : 0);
