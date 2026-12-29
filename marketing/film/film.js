'use strict';
// The ShowMe film. One orange dot that never leaves the picture: a typing dot, an eye, a finger, a slider, a full stop, and an eye again.
const fs = require('fs'), path = require('path'); const { rot } = require('./gl.js');
const TAU=Math.PI*2, clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x, lerp=(a,b,t)=>a+(b-a)*t, inv=(t,a,b)=>clamp((t-a)/(b-a));
const E={ lin:x=>x, inQ:x=>x*x, outQ:x=>1-(1-x)**2, inC:x=>x**3, outC:x=>1-(1-x)**3, out5:x=>1-(1-x)**5, io:x=>x<.5?4*x**3:1-(-2*x+2)**3/2, ioQ:x=>x<.5?2*x*x:1-(-2*x+2)**2/2, sine:x=>.5-.5*Math.cos(Math.PI*x), back:x=>1+2.9*(x-1)**3+1.9*(x-1)**2, inBack:x=>2.7*x**3-1.7*x*x };
const seg=(t,a,b,e=E.io)=>e(inv(t,a,b));
const spr=(t,f=2.4,z=.45)=>{ if(t<=0) return 0; const w=TAU*f,q=Math.sqrt(1-z*z); return 1-Math.exp(-z*w*t)*(Math.cos(w*q*t)+z/q*Math.sin(w*q*t)); };
const ring=(t,f=5,z=.16)=>t<=0?0:Math.exp(-z*TAU*f*t)*Math.sin(TAU*f*t); // a knock that dies out
const keys=(t,k)=>{ if(t<=k[0][0]) return k[0][1]; for(let i=1;i<k.length;i++) if(t<k[i][0]){ const a=k[i-1],b=k[i],q=(b[2]||E.io)((t-a[0])/(b[0]-a[0])); return Array.isArray(a[1])?a[1].map((v,j)=>lerp(v,b[1][j],q)):lerp(a[1],b[1],q); } return k[k.length-1][1]; };
const mix=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t)), rgb=(c,a=1)=>`rgba(${c.map(v=>Math.round(clamp(v,0,255))).join(',')},${a})`;
const INK=[17,17,17], SUN=[255,214,10], ORANGE=[255,138,0];
const START=-3, LEN=38; // the first chat starts before zero, so everything after it keeps its place on the beat
const Q='How do I make my screen brighter?', TAG='Show the step, learn by doing';

class Film {
  constructor(W,H,sting){ this.sting=sting; this.sun=sting==='sun'; // 'sun': the white logo on yellow and orange
    this.W=W; this.H=H; this.P=H>W; const mk=(w,h)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; return c; };
    this.U=mk(W,H); this.O=mk(W,H); this.UI=mk(780,1690); this.u=this.U.getContext('2d'); this.o=this.O.getContext('2d'); this.i=this.UI.getContext('2d'); this.ms={};
    const A=JSON.parse(fs.readFileSync(path.join(__dirname,'assets.json'))); this.letters=A.letters.map(d=>new Path2D(d)); this.icons={}; for(const k in A.icons) this.icons[k]=A.icons[k].map(p=>({...p,p:new Path2D(p.d)}));
    this.logoText();
    this.chat1=this.chatLayout([['m',-2.6,Q],['c',-.25,'Tap Settings.'],['m',1,'Where is that?'],['c',2.4,'It’s the gear.'],['m',3.75,'What gear?'],['c',5,null]],W/2,this.P?H*.62:H*.735);
  }
  static async fonts(){ const f=(n,w,p)=>new FontFace(n,fs.readFileSync(path.join(__dirname,'fonts',p)).buffer,{weight:w}).load().then(x=>document.fonts.add(x)); await Promise.all([f('In','800','Inter-ExtraBold.ttf'),f('In','700','Inter-Bold.ttf'),f('In','600','Inter-SemiBold.woff2'),f('Qs','300 700','Quicksand.ttf')]); }
  font(c,s,w=800,track=-.028){ c.font=`${w} ${s}px In`; c.letterSpacing=(s*track).toFixed(2)+'px'; c.fontKerning='normal'; }
  /** The name beside the ring, in the units of the logo drawing (the ring is 196 wide, its middle at 128,128). */
  logoText(){ const c=this.o, s=128, tr=0, x0=278.8, W=txt=>{ this.qs(c,s,tr); return c.measureText(txt).width; }; const L=[...'Showme'].map((ch,i,a)=>({ch,x:x0+W(a.slice(0,i+1).join(''))-W(ch),w:W(ch)})); this.qs(c,s,0); const end=L[5].x+c.measureText('e').actualBoundingBoxRight; this.N={s,tr,x0,base:174,L,end,mid:(30+end)/2}; } // measured from the logo picture: letter size 128, standing on 174
  qs(c,s,tr=-.012){ c.font=`700 ${s}px Qs`; c.letterSpacing=(s*tr).toFixed(2)+'px'; c.fontKerning='normal'; }
  width(c,s,w,txt,track=-.028){ const k=s+'|'+w+'|'+track+'|'+txt; if(this.ms[k]===undefined){ this.font(c,s,w,track); this.ms[k]=c.measureText(txt).width; } return this.ms[k]; }
  /** Where each letter of a word goes, kerning included. */
  word(txt,s,w=800,track=-.035){ const c=this.o; return [...txt].map((ch,i)=>({ch,x:this.width(c,s,w,txt.slice(0,i+1),track)-this.width(c,s,w,ch,track),w:this.width(c,s,w,ch,track)})); }
  rr(c,x,y,w,h,r){ c.beginPath(); c.roundRect(x,y,w,h,Math.min(r,w/2,h/2)); }
  icon(c,n,x,y,s,col,sw){ c.save(); c.translate(x-s/2,y-s/2); c.scale(s/24,s/24); c.lineCap=c.lineJoin='round'; for(const p of this.icons[n]){ if(p.f){ c.fillStyle=col; c.fill(p.p,'evenodd'); } if(p.w){ c.strokeStyle=col; c.lineWidth=sw||p.w; c.stroke(p.p); } } c.restore(); }

  /* ---------- the two chats ---------- */
  chatLayout(list,cx,bottom,col0){ const P=this.P, s=P?68:88, col=P?this.W-96:(col0||1580), max=col*(P?.82:1), c=this.o; const m=list.map(([who,t,txt])=>{ let lines=[]; if(txt){ let l=''; for(const w of txt.split(' ')){ const n=l?l+' '+w:w; if(this.width(c,s,600,n,-.02)>max-96){ lines.push(l); l=w; } else l=n; } lines.push(l); }
      const w=txt?Math.max(...lines.map(l=>this.width(c,s,600,l,-.02)))+96:236, h=(txt?lines.length:1)*s*1.2+58; return {who,t,txt,lines,w,h}; }); return {m,s,col,cx,bottom}; }
  /** Position of bubble i: newer ones push it up. */
  bub(L,i,t){ let y=L.bottom-L.m[i].h; for(let j=i+1;j<L.m.length;j++) y-=(L.m[j].h+(L.m[j].who===L.m[j-1].who?16:30))*spr(t-L.m[j].t+.04,2.1,.62); const b=L.m[i]; return {x:b.who==='m'?L.cx-L.col/2:L.cx+L.col/2-b.w,y,w:b.w,h:b.h}; }
  bubble(c,L,i,t,style,out){ const b=L.m[i], g=spr(t-b.t,2.7,.52); if(t<b.t) return; const p=this.bub(L,i,t), left=b.who==='m'; c.save();
    if(out){ c.translate(p.x+p.w/2+out.x,p.y+p.h/2+out.y); c.rotate(out.r); c.translate(-p.x-p.w/2,-p.y-p.h/2); }
    const ox=left?p.x+30:p.x+p.w-30, oy=p.y+p.h; c.translate(ox,oy); c.scale(lerp(.5,1,g),lerp(.4,1,g)); c.translate(-ox,-oy); c.globalAlpha=inv(t,b.t,b.t+.07)*(out?out.a:1);
    c.fillStyle=left?style.mb:style.cb; c.beginPath(); const r=Math.min(58,p.h/2); c.roundRect(p.x,p.y,p.w,p.h,left?[r,r,r,16]:[r,r,16,r]); c.fill();
    if(b.txt){ this.font(c,L.s,600,-.02); c.fillStyle=left?style.mt:style.ct; c.textBaseline='alphabetic'; b.lines.forEach((l,k)=>c.fillText(l,p.x+48,p.y+29+L.s*(.96+1.2*k))); }
    c.restore(); return p; }
  typing(c,p,t,skip,style){ for(let k=0;k<3;k++){ if(k===skip) continue; const a=Math.max(0,Math.sin((t*1.25-k*.16)*TAU))*style.jump; c.fillStyle=style.dot; c.beginPath(); c.arc(p.x+p.w/2+(k-1)*50,p.y+p.h/2-a*17,14.5,0,TAU); c.fill(); } }

  /* ---------- the phone ---------- */
  phone(t){ const P=this.P,H=this.H,W=this.W; if(t<12.2||t>23.9||this.sting) return null;
    const far=P?[W/2,H*.60,640]:[W*.665,H*.505,505], near=P?[W/2,1220,720]:[W*.685,822,752], slide=P?[W/2,1190,800]:[W*.63,760,900], end=P?[W/2,1100,1000]:[W*.5,700,1180];
    const p=keys(t,[[12.4,[far[0],H+far[2]*1.25,far[2]],E.lin],[13.6,far,E.out5],[14.1,far],[15.2,near],[20.6,near],[21.7,slide],[22.7,slide],[23.7,end,E.inC]]);
    const knock=[13.75,14.25,16,17.25,18.25,19.5,20.25].reduce((s,k)=>s+ring(t-k,3.2,.2),0);
    const yaw=keys(t,[[12.4,1.15],[13.9,-.30,E.out5],[16,-.16,E.sine],[18.4,-.24,E.sine],[20.6,-.08,E.sine],[22.8,0,E.sine]]), pitch=keys(t,[[12.4,-.75],[13.8,.10,E.out5],[16,.05,E.sine],[20.6,.07,E.sine],[22.8,0,E.sine]])+knock*.022, roll=keys(t,[[12.4,.35],[13.9,-.035,E.out5],[17,.012,E.sine],[20.6,-.012,E.sine],[22.6,0,E.sine]]);
    return {pos:[p[0],p[1]+Math.sin(t*1.7)*3,p[2]],R:rot(yaw,pitch,roll),bright:keys(t,[[20.9,.68],[22.75,1.04,E.sine]]),env:seg(t,21.9,23.2,E.sine),wash:seg(t,22.7,23.45,E.inQ),alpha:1-seg(t,23.18,23.5,E.sine)}; }
  /** A place on the phone's screen, as a place in the picture. */
  at2(ph,u,v){ const p=[(u/780-.5)*.898,(.5-v/1690)*1.948,.036],R=ph.R, w=[0,1,2].map(i=>R[i*3]*p[0]+R[i*3+1]*p[1]+R[i*3+2]*p[2]), f=6/(6-w[2]); return [ph.pos[0]+w[0]*f*ph.pos[2], ph.pos[1]-w[1]*f*ph.pos[2], ph.pos[2]*f*.898/780]; }

  tile(c,x,y,n,a,b,label){ const s=134; const g=c.createLinearGradient(x-s/2,y-s/2,x+s/2,y+s/2); g.addColorStop(0,a); g.addColorStop(1,b); c.fillStyle='rgba(0,0,0,.18)'; this.rr(c,x-s/2,y-s/2+7,s,s,38); c.fill(); c.fillStyle=g; this.rr(c,x-s/2,y-s/2,s,s,38); c.fill(); this.icon(c,n,x,y,74,'#fff',2); this.font(c,27,600,-.01); c.fillStyle='#fff'; c.textAlign='center'; c.fillText(label,x,y+s/2+38); c.textAlign='left'; }
  home(c){ const g=c.createLinearGradient(0,0,560,1690); g.addColorStop(0,'#12324A'); g.addColorStop(.5,'#2F6E8F'); g.addColorStop(1,'#8FC3C4'); c.fillStyle=g; c.fillRect(0,0,780,1690); c.fillStyle='rgba(255,255,255,.06)'; c.beginPath(); c.arc(640,300,420,0,TAU); c.fill(); c.beginPath(); c.arc(120,1350,520,0,TAU); c.fill();
    c.textAlign='center'; this.font(c,150,700,-.05); c.fillStyle='#fff'; c.fillText('9:41',390,290); this.font(c,34,600,-.01); c.globalAlpha=.85; c.fillText('Sunday',390,345); c.globalAlpha=1; c.textAlign='left';
    const X=[111,297,483,669]; [['phone','#3FBF7F','#1E9A63','Phone'],['chat','#5B8DEF','#3B66D6','Chat'],['pic','#A678E2','#7C4FC4','Photos'],['clock','#3A3F4B','#22252E','Clock'],['find','#52B6C9','#2F8FA6','Search'],['gear','#9AA3AF','#69727F','Settings'],['globe','#4C9BE8','#2F74C4','Internet'],['text','#E0708A','#BF4C68','Notes'],['video','#4FB08F','#2F8A6C','Video'],['bell','#C06BB9','#97468F','Alarm'],['lock','#5A6B8C','#3C4A68','Bank'],['mic','#6C7BE0','#4957BD','Voice']].forEach((a,i)=>this.tile(c,X[i%4],500+Math.floor(i/4)*232,...a)); }
  row(c,y,n,a,b,label,press){ c.save(); if(press){ c.fillStyle='rgba(0,0,0,'+press*.07+')'; c.fillRect(24,y,732,122); } const g=c.createLinearGradient(56,y+27,124,y+95); g.addColorStop(0,a); g.addColorStop(1,b); c.fillStyle=g; this.rr(c,56,y+27,68,68,20); c.fill(); this.icon(c,n,90,y+61,40,'#fff',2.2); this.font(c,38,600,-.015); c.fillStyle='#161618'; c.fillText(label,156,y+74); c.strokeStyle='#C4C4CA'; c.lineWidth=5; c.lineCap='round'; c.beginPath(); c.moveTo(706,y+48); c.lineTo(718,y+61); c.lineTo(706,y+74); c.stroke(); c.restore(); }
  paper(c,title,back){ c.fillStyle='#F1F1F5'; c.fillRect(0,0,780,1690); if(back){ c.strokeStyle='#161618'; c.lineWidth=7; c.lineCap=c.lineJoin='round'; c.beginPath(); c.moveTo(96,372); c.lineTo(52,372); c.moveTo(70,353); c.lineTo(51,372); c.lineTo(70,391); c.stroke(); } this.font(c,56,800,-.035); c.fillStyle='#161618'; c.fillText(title,back?132:44,392); }
  settings(c,pr){ this.paper(c,'Settings',false); c.fillStyle='#fff'; this.rr(c,24,440,732,1220,44); c.fill(); [['wifi','#4C9BE8','#2F74C4','Wi-Fi'],['bt','#5B8DEF','#3B66D6','Bluetooth'],['say','#C06BB9','#97468F','Sound'],['sun','#52B6C9','#2F8FA6','Display'],['battery','#3FBF7F','#1E9A63','Battery'],['bell','#E0708A','#BF4C68','Notifications'],['box','#A678E2','#7C4FC4','Storage'],['lock','#5A6B8C','#3C4A68','Security'],['globe','#4FB08F','#2F8A6C','Language']].forEach((r,i)=>this.row(c,456+i*124,...r,i===2?pr[0]:i===3?pr[1]:0)); }
  sound(c){ this.paper(c,'Sound',true); [['Ringtone',.7],['Media',.35],['Alarm',.55]].forEach(([n,v],i)=>{ const y=440+i*216; c.fillStyle='#fff'; this.rr(c,24,y,732,190,44); c.fill(); this.font(c,36,600,-.015); c.fillStyle='#161618'; c.fillText(n,64,y+70); c.fillStyle='#DEDEE4'; this.rr(c,64,y+112,652,20,10); c.fill(); c.fillStyle='#8A8A93'; this.rr(c,64,y+112,652*v,20,10); c.fill(); c.beginPath(); c.arc(64+652*v,y+122,25,0,TAU); c.fill(); }); }
  display(c,lv){ this.paper(c,'Display',true); c.fillStyle='#fff'; this.rr(c,24,440,732,250,44); c.fill(); this.font(c,38,600,-.015); c.fillStyle='#161618'; c.fillText('Brightness',64,514); this.icon(c,'sun',88,604,46,'#A3A3AC',2.4); this.icon(c,'sun',692,604,66,'#161618',2.2); c.fillStyle='#E1E1E7'; this.rr(c,146,590,476,28,14); c.fill(); c.fillStyle=rgb(SUN); this.rr(c,146,590,476*lv,28,14); c.fill();
    c.fillStyle='#fff'; this.rr(c,24,716,732,264,44); c.fill(); this.row(c,726,'moon','#5A6B8C','#3C4A68','Dark mode'); this.row(c,850,'text','#E0708A','#BF4C68','Text size'); }
  /** A page slides in over the last one. */
  over2(c,k,under,above){ if(k<=0) return under(); if(k>=1) return above(); c.save(); c.translate(-230*k,0); under(); c.fillStyle='rgba(0,0,0,'+k*.35+')'; c.fillRect(0,0,1100,1690); c.restore(); c.save(); c.translate(780*(1-k),0); c.shadowColor='rgba(0,0,0,.4)'; c.shadowBlur=60; c.fillRect(0,0,780,1690); c.shadowBlur=0; c.beginPath(); c.rect(0,0,780,1690); c.clip(); above(); c.restore(); }
  level(t){ return keys(t,[[21,.16],[22.75,1,E.ioQ]]); }
  drawUI(t){ const c=this.i; c.setTransform(1,0,0,1,0,0); c.globalAlpha=1; c.textAlign='left'; c.textBaseline='alphabetic';
    const open=seg(t,17.28,17.62,E.out5), list=()=>{ const wrong=seg(t,18.3,18.6,E.out5)*(1-seg(t,19.52,19.82,E.out5)), disp=seg(t,20.28,20.58,E.out5); const base=()=>this.settings(c,[seg(t,18.18,18.26)*(1-seg(t,18.4,18.7)),seg(t,20.18,20.26)]); if(disp>0) this.over2(c,disp,base,()=>this.display(c,this.level(t))); else this.over2(c,wrong,base,()=>this.sound(c)); };
    if(open<1) this.home(c); if(open>0){ if(open<1){ const x=lerp(230,0,open),y=lerp(665,0,open),w=lerp(134,780,open),h=lerp(134,1690,open); c.save(); this.rr(c,x,y,w,h,lerp(38,90,open)); c.clip(); c.globalAlpha=inv(open,0,.35); c.translate(x,y); c.scale(w/780,h/1690); list(); c.restore(); } else list(); }
    // the help bar opens out of the logo, listens, and folds up again
    const bo=seg(t,14.3,14.62,E.back)*(1-seg(t,16.02,16.26,E.inC)); if(bo>.01){ const x0=700,w=lerp(96,732,bo),x=lerp(652,24,bo); c.save(); c.globalAlpha=inv(bo,.02,.25); c.fillStyle='rgba(24,24,27,.94)'; this.rr(c,x,1012,w,112,56); c.fill(); c.beginPath(); c.roundRect(x,1012,w,112,56); c.clip();
      c.fillStyle='rgba(70,70,76,.75)'; this.rr(c,132,1026,452,84,42); c.fill(); this.font(c,31,600,-.015); const say='Make my screen brighter', n=Math.floor(clamp((t-14.62)/1.3)*say.length); c.fillStyle=n?'#fff':'#9A9AA2'; c.fillText(n?say.slice(0,n):'What do you need?',162,1079);
      const pr=ring(t-15.98,4,.3); const g=c.createLinearGradient(600,1026,740,1110); g.addColorStop(0,rgb(SUN)); g.addColorStop(1,rgb(ORANGE)); c.fillStyle=g; c.save(); c.translate(670,1068); c.scale(1-pr*.12,1-pr*.12); this.rr(c,-70,-42,140,84,42); c.fill(); this.font(c,34,800,-.02); c.fillStyle='#111'; c.textAlign='center'; c.fillText('Help',0,12); c.restore(); c.restore(); c.textAlign='left'; }
    // the step card
    const S=[[16.3,1,'Tap ','Settings','.'],[17.55,2,'Tap ','Display','.'],[18.62,2,'Not this page. ','Go back','.'],[19.78,2,'Tap ','Display','.'],[20.5,3,'Drag it to the ','right','.']]; let i=-1; S.forEach((s,k)=>{ if(t>=s[0]) i=k; });
    if(i>=0&&t<22.9){ const inn=spr(t-S[0][0],2.3,.6), a=seg(t,S[i][0],S[i][0]+.16,E.outC), bump=ring(t-S[i][0],3.4,.32)*(i?1:0); c.save(); c.globalAlpha=1-seg(t,22.6,22.9); c.translate(390,205+(1-inn)*-330); c.scale(1+bump*.02,1+bump*.02); c.shadowColor='rgba(0,0,0,.35)'; c.shadowBlur=44; c.shadowOffsetY=14; c.fillStyle='rgba(34,34,37,.97)'; this.rr(c,-366,-74,732,148,46); c.fill(); c.shadowColor='transparent';
      c.fillStyle=rgb(SUN); c.beginPath(); c.arc(-296,0,36,0,TAU); c.fill(); this.font(c,40,800,-.02); c.fillStyle='#111'; c.textAlign='center'; c.fillText(S[i][1],-296,14); c.textAlign='left'; let x=-232; const y=15+(1-a)*26; c.globalAlpha*=a; for(let k=2;k<5;k++){ this.font(c,43,700,-.025); c.fillStyle=k===3?rgb(SUN):'#fff'; c.fillText(S[i][k],x,y); x+=this.width(c,43,700,S[i][k],-.025); }
      // it reads the step aloud
      c.globalAlpha/=a||1; const sp=clamp(1-(t-S[i][0]-.1)/1.0); this.icon(c,'say',306,0,50,'#fff',2.2); if(sp>0&&sp<1) for(let k=0;k<2;k++){ const w=((t*1.9+k*.5)%1); c.strokeStyle='rgba(255,255,255,'+(1-w)*.5*sp+')'; c.lineWidth=5; c.beginPath(); c.arc(312,0,30+w*34,-.75,.75); c.stroke(); } c.restore(); }
    c.fillStyle='#050506'; c.beginPath(); c.arc(390,46,17,0,TAU); c.fill();
    // a finger
    for(const [k,u,v,u2] of [[14.25,700,1068],[17.25,297,732],[18.25,300,765],[19.5,74,372],[20.25,330,889],[21,222,604,622]]){ const drag=u2!==undefined, a=drag?seg(t,20.86,21,E.outQ)*(1-seg(t,22.8,23)):seg(t,k-.16,k,E.outQ)*(1-seg(t,k+.1,k+.38,E.outQ)); if(a>0){ const x=drag?146+476*this.level(t):u, dn=drag?1:seg(t,k-.16,k,E.inQ); c.save(); c.globalAlpha=a; c.fillStyle='rgba(120,120,130,.30)'; c.beginPath(); c.arc(x,v,lerp(86,58,dn),0,TAU); c.fill(); if(!drag&&t>k){ const w=seg(t,k,k+.38,E.outC); c.strokeStyle='rgba(120,120,130,'+(1-w)*.55+')'; c.lineWidth=9*(1-w)+1; c.beginPath(); c.arc(x,v,58+w*64,0,TAU); c.stroke(); } c.restore(); } } }

  /* ---------- the dot ---------- */
  /** Settled places, one after the other: when it leaves, when it lands, where, how big, how high it jumps. */
  dotBase(t){ const s=this.stops||(this.stops=this.route()); let i=0; while(i<s.length-1&&t>=s[i+1].go) i++; const b=s[i], pb=b.at(t); if(i===0||t>=b.land) return {...pb,since:t-b.land,i}; const a=s[i-1].at(t), k=inv(t,b.go,b.land), e=(b.e||E.sine)(k); return {x:lerp(a.x,pb.x,e),y:lerp(a.y,pb.y,e)-b.h*4*k*(1-k),r:lerp(a.r,pb.r,E.sine(k)),since:-1,k,i}; }
  route(){ const W=this.W,H=this.H,P=this.P,cx=W/2,cy=H/2, ph=(u,v,r)=>t=>{ const p=this.phone(Math.min(t,23.85))||{pos:[0,0,1],R:rot(0,0,0)}; const q=this.at2(p,typeof u==='function'?u(t):u,v); return {x:q[0],y:q[1],r:r*q[2]}; };
    const s=[]; const add=(go,land,at,h,e)=>s.push({go,land,at,h,e});
    if(this.sting){ add(0,0,()=>({x:cx,y:-90,r:44}),0); add(7.25,8,t=>this.eye(t),0,E.inQ); return s; } // the logo alone: the dot falls in from above
    add(0,0,t=>{ const p=this.bub(this.chat1,5,t); return {x:p.x+p.w/2,y:p.y+p.h/2,r:14.5}; },0);
    add(7.25,8,t=>this.eye(t),P?430:330,E.sine);
    add(16.22,16.72,ph(297,732,30),150);           // the gear
    add(17.55,17.95,ph(622,889,30),110);           // Display
    add(18.72,19.08,ph(74,372,30),90);             // back
    add(19.64,20,ph(622,889,30),110);            // Display again
    add(20.42,20.8,ph(t=>146+476*this.level(t),604,34),70); // the slider's own knob
    for(const w of this.words()) add(w.t-.3,w.t,t=>w.dot(t),w.hop);
    add(28.16,28.5,t=>this.did(t),P?170:210);
    add(29.72,30,t=>{ const p=this.bub(this.chat2,1,t); return {x:p.x+p.w/2,y:p.y+p.h/2-Math.max(0,Math.sin((t*1.25-.16)*TAU))*17*(1-seg(t,30.4,30.6)),r:14.5}; },150);
    add(30.75,31,t=>this.bang(t),60);
    add(31.5,31.86,t=>{ const m=this.mark(t),k=m.s/1; const N=this.N,M=N.L[4]; return {x:m.x+(M.x+M.w/2-128)*k,y:m.y+(N.base-N.s*.50-22-128)*k,r:22*k}; },130);
    add(31.94,32.5,t=>this.eye(t),P?260:300);
    return s; }
  /** The logo: where it is, how big, where it looks. x and y are the middle of the ring; s is the size of one unit of the logo drawing. */
  mark(t){ const W=this.W,H=this.H,P=this.P,cx=W/2,cy=H/2, big=P?2.5:2.35, lk=P?1.15:1.52, mid=this.N.mid; // the whole logo is centred, not the ring
    if(t<20){ const a=keys(t,[[10.4,[cx,cy,big]],[11.15,[cx-(this.N.mid-128)*lk,cy-(P?20:34),lk]],[12.45,[cx-(this.N.mid-128)*lk,cy-(P?20:34),lk]]]); if(t<12.45) return {x:a[0],y:a[1],s:a[2]}; const ph=this.phone(t), q=ph?this.at2(ph,700,1068):[cx,cy,1], k=seg(t,12.5,13.75,E.io), b=lerp(700,80,seg(t,14.3,14.62,E.back)), q2=ph?this.at2(ph,b,1068):q, s2=q2[2]*.42; return {x:lerp(a[0],q2[0],k),y:lerp(a[1],q2[1],k)-Math.sin(k*Math.PI)*90,s:Math.exp(lerp(Math.log(a[2]),Math.log(s2),k)),fold:seg(t,16.0,16.2,E.inC)}; }
    const e=P?1.15:1.52, y=cy-(P?20:34); return {x:cx-(this.N.mid-128)*e,y:lerp(y,y-6,0),s:e}; }
  look(t){ return keys(t,[[8.9,[0,0]],[9.3,[14,-14],E.back],[9.55,[14,-14]],[9.72,[-20,12],E.out5],[10.05,[-20,12]],[10.2,[22,4],E.out5],[10.5,[22,4]],[10.72,[14,-14],E.out5],[11.3,[14,-14]],[11.45,[23,2],E.out5],[12.2,[23,2]],[12.4,[14,-14],E.out5],[14.7,[14,-14]],[14.85,[22,0],E.out5],[15.9,[22,2]],[16.1,[0,-20],E.out5],[32,[14,-14]],[32.9,[14,-14]],[33.05,[23,2],E.out5],[34.2,[23,2]],[34.4,[6,22],E.out5],[35.3,[8,22]],[35.5,[14,-14],E.out5]]); }
  wipeR(t){ return keys(t,[[33.5,0],[34.15,Math.hypot(this.W,this.H)*1.05,E.inC]]); }
  blink(t){ let b=1; for(const k of [10.36,12.05,15.3,33.6,35.88]) b*=1-.94*Math.max(0,1-Math.abs(t-k)/.085); return Math.max(.05,b); }
  eye(t){ const m=this.mark(t), l=this.look(t), b=t>31?this.blink(t):this.blink(t); return {x:m.x+l[0]*m.s,y:m.y+l[1]*m.s*b,r:22*m.s,flat:b}; }
  // the words after the light comes on; the dot is always the full stop
  words(){ if(this.W_) return this.W_; const W=this.W,H=this.H,P=this.P; const k=P?W/1080:1; const big=(txt,s)=>{ s*=k; const L=this.word(txt,s), last=L[L.length-1], w=last.x+last.w, r=s*.088, gap=s*(txt==='Connected'?.43:.03), full=w+gap+2*r+(gap>s*.1?s*.30:0), x0=(W-full)/2, y0=H/2+s*.36; return {txt,s,L,w,r,x0,y0,dx:x0+w+gap+r,dy:y0-r}; };
    const S=P?{b:205,g:250,l:250,c:150,o:240}:{b:330,g:390,l:390,c:268,o:380}; const mk=(t,txt,s,hop)=>{ const o=big(txt,s); o.t=t; o.hop=hop; o.dot=()=>({x:o.dx,y:o.dy,r:o.r}); return o; };
    const a=[mk(23.5,'Brighter',S.b,0),mk(24.5,'Bigger',S.g,190),mk(25.5,'Louder',S.l,230),mk(26.5,'Connected',S.c,210),mk(27.5,'Closer',S.o,230)]; a.forEach((w,i)=>w.end=i<4?a[i+1].t:28.5);
    const g=a[1]; g.zoom=t=>lerp(.34,1,spr(t-g.t+.02,1.9,.38)); g.dot=t=>{ const z=t<g.t?.34:g.zoom(t); return {x:W/2+(g.dx-W/2)*z,y:H/2+(g.dy-H/2)*z,r:g.r*z}; };
    const c=a[4]; c.gap=t=>1-spr(t-c.t+.02,1.7,.62); c.dot=t=>{ const q=t<c.t?1:c.gap(t); return {x:c.dx+q*W*.10,y:c.dy,r:c.r}; };
    return this.W_=a; }
  drawWords(c,t){ for(const w of this.words()){ const go=w.end-.24; if(t<w.t-.02||t>w.end) continue; const d=this.dotBase(t), n=w.L.length; this.font(c,w.s,800,0); c.fillStyle=rgb(INK); c.textAlign='left'; c.textBaseline='alphabetic';
      w.L.forEach((l,i)=>{ let x=w.x0+l.x,y=w.y0,sx=1,sy=1,a=1,rz=0; const q=t-w.t; const mid=i-(n-1)/2;
        if(w.txt==='Brighter'){ const k=seg(t,w.t-.02+(n-1-i)*.035,w.t+.30+(n-1-i)*.035,E.outC); a=k; y+=(1-k)*w.s*.10; }
        if(w.txt==='Bigger'){ const z=w.zoom(t), e=spr(q-i*.035,2.2,.4); x=this.W/2+(x-this.W/2)*z; y=this.H/2+(y-this.H/2)*z; sx=sy=z*lerp(.6,1,e); a=inv(q,0,.05); }
        if(w.txt==='Louder'){ const e=spr(q-i*.02,3.2,.42), am=Math.exp(-q*1.6)*.42+.06; sy=lerp(.2,1,e)*(1+am*Math.abs(Math.sin(q*TAU*2+i*1.15))); sx=lerp(1.12,1,e); a=inv(q,0,.04); }
        if(w.txt==='Connected'){ const side=i<4?-1:1, k=seg(q,-.02,.34,E.out5), kn=ring(q-.2,4.5,.22)*.035; x+=side*(1-k)*this.W*.62+(i<4?-1:1)*kn*w.s; a=1; }
        if(w.txt==='Closer'){ const g=w.gap(t); x+=mid*g*w.s*.62; a=inv(q,0,.12); }
        const out=seg(t,go+(i%3)*.012,w.end-.02,E.inBack); if(out!==0){ const px=d.x,py=d.y-w.r; x=lerp(x,px,out); y=lerp(y,py+w.s*.3,out); sx*=1-out; sy*=1-out; }
        if(sx<=.002||sy<=.002) return; c.save(); c.globalAlpha=clamp(a); c.translate(x+l.w/2*(w.txt==='Bigger'?w.zoom(t):1),y); c.scale(Math.abs(sx),Math.abs(sy)); c.fillText(l.ch,-l.w/2,0); c.restore(); });
      // what each word is about grows out of the dot
      if(w.txt==='Louder'&&t<go+.1) for(let k=0;k<4;k++){ const q=(t-w.t-k*.25); if(q<0) continue; const f=q/.75; if(f>1) continue; c.strokeStyle=rgb(mix(SUN,ORANGE,.4+.6*f),(1-f)**1.5*.9); c.lineWidth=w.s*.05*(1-f*.6); c.lineCap='round'; c.beginPath(); c.arc(d.x,d.y,w.r*1.6+f*w.s*1.25,0,TAU); c.stroke(); }
      if(w.txt==='Connected') for(let k=0;k<3;k++){ const e=spr(t-w.t-.16-k*.09,2.8,.45)*(1-seg(t,go,w.end-.04,E.inC)); if(e<=0) continue; c.strokeStyle=rgb(mix(SUN,ORANGE,.35+k*.3)); c.lineWidth=w.s*.075*Math.min(1,e); c.lineCap='round'; c.beginPath(); c.arc(d.x,d.y,(w.s*(.21+k*.16))*e,-Math.PI/2-.72,-Math.PI/2+.72); c.stroke(); } } }
  /* the second chat, and "Show me!" becoming the name */
  get chat2(){ return this.C2||(this.C2=this.chatLayout([['m',28.5,'I did it. All by myself!'],['c',29.72,null]],this.W/2,this.P?this.H*.565:this.H*.625,1400)); }
  did(t){ const L=this.chat2,p=this.bub(L,0,t),x=p.x+48+this.width(this.o,L.s,600,'I did it',-.02); return {x:x+L.s*.115,y:p.y+29+L.s*.96-L.s*.075,r:L.s*.082}; }
  get say(){ if(this.S_) return this.S_; const L=this.chat2,s=L.s,k=s/this.N.s, I=this.word('Show me!',s,600,-.02); return this.S_={k,I,w:I[7].x+I[7].w+96}; }
  /** The bubble that says "Show me!", growing into the name. q: 0 = message, 1 = logo. */
  sayPos(t){ const L=this.chat2,N=this.N,p=this.bub(L,1,t),S=this.say,q=seg(t,31.5,32.25,E.io),m=this.mark(33), bx=L.cx+L.col/2-S.w, tx=bx+48, base=p.y+29+L.s*.96; const k=lerp(S.k,m.s,q); return {q,bx,tx,base,p,k,x:lerp(tx-N.x0*S.k,m.x-128*m.s,q),y:lerp(base-N.base*S.k,m.y-128*m.s,q),S}; }
  bang(t){ const a=this.sayPos(t),I=a.S.I[7],s=this.chat2.s; return {x:a.tx+I.x+I.w/2-s*.01,y:a.base-s*.066,r:s*.076}; }

  /* ---------- everything at one moment ---------- */
  at(t){ const W=this.W,H=this.H,P=this.P,u=this.u,o=this.o; for(const c of [u,o]){ c.setTransform(1,0,0,1,0,0); c.globalAlpha=1; c.clearRect(0,0,W,H); c.textAlign='left'; c.textBaseline='alphabetic'; }
    const cx=W/2, cy=H/2, ph=this.phone(t), out={bg:{flood:[cx,cy,-1e4,1],wipe:[0,0,this.sun?1e5:-1,0],lamp:[cx,cy,1,0],inkUp:1},phone:ph,rings:[],under:false,over:true}; const m=this.mark(t);
    // 1 — nobody is getting anywhere
    if(t<9&&!this.sting){ out.under=true; const st={mb:'#29292D',mt:'#F4F4F6',cb:'#F1F1F4',ct:'#141416',dot:'#B4B4BC',jump:keys(t,[[6.35,1],[6.6,0]])}; const L=this.chat1; const lab=this.bub(L,0,t);
      const fall=i=>{ const d=t-7.32-(5-i)*.045-(i===5?.02:0); if(d<=0){ const j=ring(t-7.25,3,.3); return {x:0,y:i===5?j*14:0,r:0,a:1}; } return {x:(i%2?1:-1)*40*d,y:2700*d*d*(1+i*.05),r:(i%2?1:-1)*(.10+.05*(i%3))*d*2.2,a:1}; };
      if(t<9){ const f=fall(0); u.save(); u.globalAlpha=inv(t,-2.65,-2.35)*.95*(1-seg(t,7.3,7.5)); this.font(u,36,600,-.01); u.fillStyle='#86868E'; u.fillText('Mom',lab.x+48,lab.y-26); u.restore(); }
      for(let i=0;i<6;i++){ const p=this.bubble(u,L,i,t,st,fall(i)); if(i===5&&p&&t<8.6){ const f=fall(5),g=spr(t-5,2.7,.52); u.save(); u.translate(p.x+p.w/2+f.x,p.y+p.h/2+f.y); u.rotate(f.r); u.scale(g,g); u.translate(-p.x-p.w/2,-p.y-p.h/2); this.typing(u,p,t,1,st); u.restore(); } } }
    // 2 — the logo
    if(t>=8&&t<16.3){ const g=t-8.0, yaw=keys(t,[[8,Math.PI*2.5],[9.35,0,E.out5]]), sc=keys(t,[[8,.10],[8.55,1.07,E.outC],[9.1,1,E.sine]]), tl=ring(t-8.05,1.6,.35)*.22; const drift=t<12.4?Math.sin((t-9.3)*1.15)*.16*seg(t,9.3,10.2)*(1-seg(t,11.9,12.4)):0; const fl=seg(t,8.9,9.5,E.sine)*(1-Math.abs(drift)*1.6), kn=ring(t-12.42,2.6,.3)*.0;
      const fly=t>12.45&&t<13.9?seg(t,12.5,13.75,E.io):t>=13.9?1:0, sq=1+ring(t-13.75,4.5,.24)*.16; if(sc>0&&(m.fold||0)<1) out.rings.push({pos:[m.x,m.y,m.s*sc*sq*(1-(m.fold||0))],R:rot(yaw+drift+Math.sin(fly*Math.PI)*0+fly*TAU,tl+(fly>0&&fly<1?Math.sin(fly*Math.PI)*.35:0),0),look:[fly>0&&fly<1?lerp(1,.25,Math.sin(fly*Math.PI)):clamp(fl),this.sun?1:0,this.blink(t),58],alpha:1,depth:20}); 
      // light on the floor of the picture when it lands
      out.bg.lamp=[cx,cy,Math.max(W,H)*.42,keys(t,[[7.95,0],[8.05,.34,E.outQ],[9.2,.10,E.outC],[12.3,.10],[13,.0]])]; }
    // the name, and what it does
    if(t>10.6&&t<13.1){ this.name(u,m0=>m0,t,{x:cx-this.N.mid*(P?1.15:1.52),y:cy-(P?20:34)-128*(P?1.15:1.52),k:P?1.15:1.52},10.72,12.42,'#fff'); out.under=true; this.qs(u,100,-.005); const line=this.sting?TAG:'Shows you exactly where to tap.', s=this.sting?(this.N.end-30)*(P?1.15:1.52)/u.measureText(line).width*100:P?58:68; const a=seg(t,11.25,11.7,E.outC)*(1-seg(t,12.38,12.6)); this.qs(u,s,-.005); u.globalAlpha=a; u.fillStyle=this.sting?'#fff':'#C4C4CC'; u.textAlign='center'; u.fillText(line,cx,cy+(P?200:222)+(1-seg(t,11.25,11.7,E.outC))*24); u.globalAlpha=1; u.textAlign='left'; }
    // 3 — on a real phone
    if(ph){ this.drawUI(t); out.phone={pos:ph.pos,R:ph.R,bright:ph.bright,env:ph.env,wash:ph.wash,alpha:ph.alpha}; const k=seg(t,12.8,14,E.sine); if(t>12.9) out.bg.lamp=[ph.pos[0],ph.pos[1]-ph.pos[2]*.25,ph.pos[2]*1.55,.105*k*(1+(this.level(t)-.16)*2.2)]; }
    if(t>21&&t<34.6){ const q=this.phone(Math.min(t,23.8)), c0=q?this.at2(q,146+476*this.level(t),604):[cx,cy]; const D=Math.hypot(W,H); out.bg.flood=[c0[0],c0[1],keys(t,[[21,-D*.42],[22.75,D*.62,E.ioQ],[23.4,D*1.7,E.lin]]),D*.34]; }
    this.captions(o,t);
    // 4 — what it is good for
    if(t>=23.4&&t<28.6) this.drawWords(o,t);
    // 5 — the call back
    if(t>28.3&&t<32.6){ const L=this.chat2, st={mb:'#EDEDF1',mt:'#141416',cb:'#141416',ct:'#fff',dot:'#7D7D86',jump:1-seg(t,30.5,30.7)}; const go=seg(t,31.42,31.75,E.inC); o.save(); const lb=this.bub(L,0,t); 
      o.save(); o.translate(-go*W*.9,0); o.globalAlpha=inv(t,28.45,28.75)*(1-go); this.font(o,36,600,-.01); o.fillStyle='#8B8B93'; o.fillText('Mom',lb.x+48,lb.y-26); o.restore(); o.save(); o.translate(-go*W*.9,0); this.did_(o,L,t,st); o.restore();
      const a=this.sayPos(t), p=this.bub(L,1,t), w=lerp(236,a.S.w,spr(t-30.72,2.4,.55)); if(t>29.72){ const x1=L.cx+L.col/2, g=spr(t-29.72,2.7,.52), fade=1-seg(t,31.45,31.8,E.outC); o.save(); o.translate(x1-30,p.y+p.h); o.scale(lerp(.5,1,g),lerp(.4,1,g)); o.translate(-x1+30,-p.y-p.h); o.globalAlpha=fade; o.fillStyle=st.cb; o.beginPath(); const r=Math.min(58,p.h/2); o.roundRect(x1-w,p.y,w,p.h,[r,r,16,r]); o.fill(); o.restore();
        if(t<30.8) this.typing(o,{x:x1-w,y:p.y,w,h:p.h},t,1,{...st,dot:rgb([125,125,134],1-seg(t,30.68,30.8))}); } o.restore(); }
    if(t>30.72){ const a=this.sayPos(t); const col=rgb(mix([255,255,255],INK,seg(t,31.5,31.72))); 
      if(t<33.5) this.name2(o,a,t,col); else { const e=this.eye(t), wr=this.wipeR(t), cut=(inside)=>{ o.save(); o.beginPath(); if(!inside) o.rect(0,0,W,H); o.arc(e.x,e.y,Math.max(0,wr),0,TAU); o.clip('evenodd'); this.name2(o,a,t,inside?'#fff':col); o.restore(); }; if(t<34.2) cut(false); cut(true); } } // white wherever the orange has reached
    // 6 — the logo again, and the end
    if(t>32.0){ const g=keys(t,[[32.05,.06],[32.5,1.08,E.outC],[32.85,1,E.sine]]), yaw=keys(t,[[32.05,Math.PI*1.5],[33.0,0,E.out5]]); const wh=t>33.5?1:0; const D=Math.hypot(W,H), e=this.eye(t), wr=this.wipeR(t); const inside=wr>150*m.s?1:0; if(t>33.5) out.bg.wipe=[e.x,e.y,Math.max(0,wr),0];
      const white=seg(t,33.73,33.87,E.sine); const dr=Math.sin((t-34)*1.1)*.13*seg(t,34.2,35)*(1-seg(t,36.6,37.4)); out.rings.push({pos:[m.x,m.y,m.s*g*(1+ring(t-33.5,3.6,.26)*.09)],R:rot(yaw+dr,ring(t-32.1,1.5,.35)*.2,0),look:[seg(t,32.7,33.1,E.sine)*(1-Math.abs(dr)*1.3),white,this.blink(t),58],alpha:1,depth:20});
      if(t>34.1){ this.qs(o,100,-.005); const s=(this.N.end-30)*(P?1.15:1.52)/o.measureText(TAG).width*100, at=[34.32,34.56,34.68,35.17,35.36,35.50]; this.qs(o,s,-.005); let x=cx-o.measureText(TAG).width/2; TAG.split(' ').forEach((q,i)=>{ const k=spr(t-at[i],2.4,.6); this.qs(o,s,-.005); o.globalAlpha=clamp((t-at[i])/.12); o.fillStyle='#fff'; o.fillText(q,x,cy+(P?212:232)+(1-k)*34); x+=o.measureText(q+' ').width; }); o.globalAlpha=1; } }
    this.drawDot(o,t); out.over=true; return out; }
  /** The name rises out of nothing, letter after letter. */
  name(c,_,t,b,a,z,col){ const N=this.N; N.L.forEach((p,i)=>{ const k=t<z-.02?spr(t-a-i*.045,2.3,.62):1-seg(t,z+(5-i)*.022,z+.26+(5-i)*.022,E.inC); if(k<=0) return; c.save(); c.beginPath(); c.rect(0,b.y+(N.base-N.s*.86)*b.k,this.W,N.s*.92*b.k); c.clip(); c.translate(b.x,b.y+(1-k)*N.s*.92*b.k); c.scale(b.k,b.k); c.fillStyle=col; this.qs(c,N.s,0); c.fillText(p.ch,p.x,N.base); c.restore(); }); }
  /** "Show me!" closes up into the name, and the m bounces when the dot lands on it. */
  name2(c,a,t,col){ const N=this.N,S=a.S,hit=31.86,g=seg(t,31.44,31.72,E.sine),sz=this.chat2.s*(a.k/S.k); c.fillStyle=col; N.L.forEach((p,i)=>{ const I=S.I[i<4?i:i+1], e=spr(t-30.78-i*.03,2.8,.55); if(e<=0) return; const x=lerp(a.tx+I.x,a.x+p.x*a.k,g), y=lerp(a.base,a.y+N.base*a.k,g), kn=ring(t-hit,4.2,.24), sq=i===4?1-kn*.32:1, dy=(i===3||i===5)?-kn*N.s*.035*a.k:0; const al=clamp((t-30.78-i*.03)/.08);
      c.save(); c.translate(x,y+dy+(1-e)*40*a.k); if(i===4){ c.translate(p.w*a.k/2,0); c.scale(1/Math.sqrt(sq),sq); c.translate(-p.w*a.k/2,0); } if(g<1){ c.globalAlpha=al*(1-g); this.font(c,sz,600,0); c.fillText(I.ch,0,0); } if(g>0){ c.globalAlpha=al*g; c.scale(a.k,a.k); this.qs(c,N.s,0); c.fillText(p.ch,0,0); } c.restore(); });
    const ex=1-seg(t,31.45,31.62,E.inC); if(ex>0&&t>31){ const s=this.chat2.s,I=S.I[7]; c.save(); c.globalAlpha=clamp((t-31)/.08)*ex; c.translate(a.tx+I.x+I.w/2-s*.01,a.base); c.scale(ex,ex); c.beginPath(); c.moveTo(-s*.066,-s*.727); c.lineTo(s*.066,-s*.727); c.lineTo(s*.045,-s*.215); c.lineTo(-s*.045,-s*.215); c.closePath(); c.fill(); c.restore(); } }
  did_(c,L,t,st){ const b=L.m[0], keep=b.lines; b.lines=['I did it  All by myself!']; const s=L.s; // the full stop is the dot itself
    const p=this.bub(L,0,t), g=spr(t-b.t,2.7,.52); if(t>=b.t){ c.save(); c.translate(p.x+30,p.y+p.h); c.scale(lerp(.5,1,g),lerp(.4,1,g)); c.translate(-p.x-30,-p.y-p.h); c.globalAlpha=inv(t,b.t,b.t+.07)*(1-seg(t,31.42,31.75)); c.fillStyle=st.mb; c.beginPath(); const r=Math.min(58,p.h/2); c.roundRect(p.x,p.y,p.w,p.h,[r,r,r,16]); c.fill(); this.font(c,s,600,-.02); c.fillStyle=st.mt; if(t>29.72){ c.beginPath(); c.arc(p.x+48+this.width(c,s,600,'I did it',-.02)+s*.115,p.y+29+s*.96-s*.066,s*.066*spr(t-29.74,3,.5),0,TAU); c.fill(); this.font(c,s,600,-.02); } if(keep.length===1){ c.fillText('I did it',p.x+48,p.y+29+s*.96); c.fillText('All by myself!',p.x+48+this.width(c,s,600,'I did it. ',-.02),p.y+29+s*.96); } else { const f=keep[0]; c.fillText('I did it',p.x+48,p.y+29+s*.96); if(f.length>9) c.fillText(f.slice(10),p.x+48+this.width(c,s,600,'I did it. ',-.02),p.y+29+s*.96); keep.slice(1).forEach((l,k)=>c.fillText(l,p.x+48,p.y+29+s*(.96+1.2*(k+1)))); } c.restore(); } b.lines=keep; }
  captions(c,t){ const P=this.P,W=this.W,H=this.H; const L=[[14.0,15.98,['Just ask.']],[16.4,18.35,P?['Follow the dot.']:['Follow','the dot.']],[18.75,20.25,P?['Wrong turn?','It helps you back.']:['Wrong turn?','It helps','you back.']],[20.55,22.1,P?['Learn by doing.']:['Learn','by doing.']]]; const s=P?112:130;
    for(const [a,z,ls] of L){ if(t<a||t>z+.4) continue; const f=P?Math.min(s,(W-120)/Math.max(...ls.map(l=>this.width(c,s,800,l,-.04)))*s):s; const lh=f*1.04, y0=P?(ls.length>1?190:235):H/2-(ls.length-1)*lh/2+f*.36; ls.forEach((l,i)=>{ const k=t<z?seg(t,a+i*.09,a+.55+i*.09,E.out5):1, q=seg(t,z+i*.04,z+.3+i*.04,E.inC); const w=this.width(c,f,800,l,-.04), x=P?(W-w)/2:118, y=y0+i*lh; c.save(); c.beginPath(); c.rect(0,y-f*.92,W,f*1.22); c.clip(); this.font(c,f,800,-.04); c.fillStyle='#fff'; c.fillText(l,x,y+(1-k)*f*1.15-q*f*1.2); c.restore(); }); } }
  drawDot(c,t){ if(t<5) return; const d=this.dotBase(t), e=.004; let {x,y,r}=d, sx=1, sy=1, rz=0; const g5=spr(t-5,2.7,.52);
    if(d.since<0){ const a=this.dotBase(t-e),b=this.dotBase(t+e), vx=(b.x-a.x)/(2*e),vy=(b.y-a.y)/(2*e), v=Math.hypot(vx,vy), k=clamp(v/5200,0,.42); rz=Math.atan2(vy,vx); sx=1+k; sy=1/(1+k*.8); }
    else if(d.i>0){ const hard=d.i===1?1.5:1, q=ring(d.since,4.2,.26)*.34*hard; if(!this.inEye(t)||d.since<.6){ sx=1+Math.max(-.3,q); sy=1/Math.max(.55,sx); y+=r*(1-sy)*.9; } }
    if(t<7.25&&!this.sting){ const j=1-seg(t,6.35,6.6); y-=Math.max(0,Math.sin((t*1.25-.16)*TAU))*17*j; r*=g5*lerp(1,1.28,spr(t-6.45,3,.4)); const an=seg(t,6.95,7.2,E.sine); sx=1+an*.42; sy=1-an*.42; y+=r*an*.42; }
    if(d.flat!==undefined) sy*=d.flat;
    // while it points, it breathes, as in the app
    const point=(t>16.72&&t<17.25)||(t>17.95&&t<18.2)||(t>19.08&&t<19.5)||(t>20&&t<20.25); if(point){ const q=((t-d.since)*0+d.since*1.6)%1; c.fillStyle=rgb(ORANGE,(1-q)*.42); c.beginPath(); c.arc(x,y,r*(1+q*1.7),0,TAU); c.fill(); }
    const warm=t<7.25&&!this.sting?seg(t,5.9,6.4,E.sine):1, inEye=this.inEye(t)?1:0, white=this.sun?1:seg(t,33.73,33.87,E.sine);
    c.save(); c.translate(x,y); c.rotate(rz); c.scale(sx,sy); c.rotate(-rz); if(point||(t>20.8&&t<23.3)){ c.shadowColor='rgba(0,0,0,.35)'; c.shadowBlur=18; c.shadowOffsetY=5; }
    const g=c.createLinearGradient(-r*.72,-r*.8,r*.72,r*.8); const own=1-inEye, a=mix(SUN,ORANGE,.42*(1-own)), b=mix(SUN,ORANGE,lerp(1,.62,1-own)); const gray=[180,180,188]; g.addColorStop(0,rgb(mix(mix(gray,a,warm),[255,255,255],white))); g.addColorStop(1,rgb(mix(mix(gray,b,warm),[255,255,255],white))); c.fillStyle=g; c.beginPath(); c.arc(0,0,r,0,TAU); c.fill(); c.restore(); }
  inEye(t){ return (t>8&&t<16.22)||t>32.5; }
}
module.exports={Film,START,LEN,util:{TAU,clamp,lerp,inv,E,seg,spr,ring,keys,mix,rgb,INK,SUN,ORANGE,TAG}};
