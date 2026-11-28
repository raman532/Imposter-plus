// End-to-end test: Expo host app (web export) + 4 guest pages on the Firebase emulator.
// Setup: database emulator on :9001 with database.rules.json loaded, auth emulator on :9099,
// `EXPO_PUBLIC_FB_EMULATOR=127.0.0.1 npx expo export --platform web --output-dir /tmp/appweb` in app/,
// then `node test/serve-static.js /tmp/appweb 8082` and `node test/serve-static.js ../docs 8083`.
const puppeteer=require('puppeteer-core');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--proxy-bypass-list=<-loopback>','--no-proxy-server']});
const errs=[];
const mk=async(tag)=>{const c=await b.createBrowserContext();const p=await c.newPage();await p.setViewport({width:390,height:844});p.on('pageerror',e=>errs.push(tag+': '+e.message));p.on('console',m=>{if(m.type()==='error')errs.push(tag+' console: '+m.text().slice(0,200))});return p};
const clickText=async(p,t)=>{const ok=await p.evaluate(t=>{const els=[...document.querySelectorAll('div,button,span')].filter(e=>e.textContent.trim()===t&&e.offsetParent);const el=els[els.length-1];if(!el)return false;el.click();return true},t);if(!ok)throw new Error('no element: '+t);await sleep(500)};
const host=await mk('host');
await host.goto('http://127.0.0.1:8082/');
await host.waitForFunction(()=>document.body.innerText.includes('Host a new game'),{timeout:20000});
await clickText(host,'Host a new game');
await host.waitForFunction(()=>document.body.innerText.includes("Who's playing?"),{timeout:15000});
await host.type('textarea','Asha\nBen\nChitra\nDev\nEla\nFaiz');
await clickText(host,'Save names');
await host.waitForFunction(()=>document.body.innerText.includes('Scan to join'),{timeout:10000});
const code=await host.evaluate(()=>document.body.innerText.match(/\?r=([A-Z]{5})/)[1]);
console.log('room',code);
await clickText(host,'Asha'); // host plays as Asha (chip in "I'm playing too")
await sleep(800);
await host.screenshot({path:'/tmp/t2/host-lobby.png',fullPage:true});
const names=['Ben','Chitra','Dev','Ela'];const gs=[];
for(const n of names){const g=await mk(n);await g.goto(`http://127.0.0.1:8083/play/?r=${code}&emu=127.0.0.1`);gs.push(g)}
for(let i=0;i<gs.length;i++){const g=gs[i];await g.waitForFunction(()=>document.body.innerText.includes('Tap your name'),{timeout:20000});
 if(i==0){const asha=await g.evaluate(()=>[...document.querySelectorAll('button.name')].find(x=>x.textContent.startsWith('Asha')).disabled);console.log('host name locked for guests:',asha);await g.screenshot({path:'/tmp/t2/guest-pick.png'})}
 await g.evaluate(n=>[...document.querySelectorAll('button.name')].find(x=>x.textContent.startsWith(n)).click(),names[i]);
 await g.waitForFunction(()=>document.body.innerText.includes("You're in"),{timeout:10000});}
// double tap on your own name must not show an error
const dbl=await gs[0].evaluate(async()=>{const id=__S.mine[0];await window.claim(id);return document.querySelector('.banner')?document.querySelector('.banner').textContent:'no error'});
console.log('re-tap own name ->',dbl);
// Ben's phone also plays for Faiz (no phone)
await gs[0].evaluate(()=>window.addMode(true));await sleep(300);
await gs[0].evaluate(()=>[...document.querySelectorAll('button.name')].find(x=>x.textContent.startsWith('Faiz')).click());
await gs[0].waitForFunction(()=>__S.mine.length===2,{timeout:10000});
console.log('Ben phone plays for:',await gs[0].evaluate(()=>__S.mine.map(id=>__S.players[id].name).join(',')));
// steal: Chitra's phone tries to claim Ben via direct write
const steal=await gs[1].evaluate(async()=>{try{await window.claim(Object.entries(__S.players).find(([k,v])=>v.name==='Ben')[0]);}catch(e){} return [document.querySelector('.banner')&&document.querySelector('.banner').textContent, Object.values(__S.players).find(p=>p.uid===__S.uid).name]});
console.log('steal attempt ->',JSON.stringify(steal));
await sleep(800);
console.log('host sees:',await host.evaluate(()=>document.body.innerText.match(/Players · \d+\/\d+ joined/)[0]));
await clickText(host,'Start round 1');
await sleep(1500);
for(const g of gs){await g.waitForFunction(()=>!!document.querySelector('[data-pid]'),{timeout:10000})}
const secrets=[];for(const g of gs)secrets.push(await g.evaluate(()=>__S.mine.map(id=>[__S.players[id].name,__S.secrets[id]])));
console.log('secrets',JSON.stringify(secrets.map(l=>l.map(([n,s])=>n+'='+(s.imposter?'IMP:'+s.hint:s.word)))));
console.log('shared phone shows cards:',await gs[0].evaluate(()=>document.querySelectorAll('.reveal').length), 'pass prompt:', await gs[0].evaluate(()=>document.body.innerText.includes('Pass the phone to Faiz')));
await gs[0].screenshot({path:'/tmp/t2/guest-shared.png',fullPage:true});
// can a guest read someone else's secret? try reading whole secrets node
const leak=await gs[0].evaluate(async()=>{const r=await fetch(`http://127.0.0.1:9001/rooms/${new URLSearchParams(location.search).get('r')}/secrets.json?ns=demo-imposter`);return r.status});
console.log('unauthenticated read of all secrets status',leak);
const box=await (await gs[0].$('[data-pid]')).boundingBox();
await gs[0].mouse.move(box.x+50,box.y+50);await gs[0].mouse.down();await sleep(300);
const vis=await gs[0].evaluate(()=>!document.querySelector('.reveal .back').classList.contains('hide'));
await gs[0].screenshot({path:'/tmp/t2/guest-reveal.png'});
await gs[0].mouse.up();
console.log('reveal while held',vis);
await sleep(800);
console.log('host peek count:',await host.evaluate(()=>document.body.innerText.match(/\d+ of \d+ have peeked/)[0]));
await host.screenshot({path:'/tmp/t2/host-play.png',fullPage:true});
// reload a guest: should keep name + secret
await gs[2].reload();await gs[2].waitForFunction(()=>!!document.querySelector('[data-pid]'),{timeout:15000});
console.log('Dev after reload:',await gs[2].evaluate(()=>document.body.innerText.includes('Hi Dev')));
await clickText(host,'Start voting');
await sleep(1000);
// try voting for self (should be rejected by rules) then vote for someone else
for(let i=0;i<gs.length;i++){const g=gs[i];await g.waitForFunction(()=>document.body.innerText.includes("Who's the imposter?"),{timeout:10000});
 const target=i===0?'Chitra':'Ben';await g.evaluate(t=>[...document.querySelectorAll('button.name')].find(x=>x.textContent===t).click(),target);}
// Faiz votes on Ben's phone (second grid)
await gs[0].evaluate(()=>{const fid=__S.mine[1];window.vote(fid,Object.keys(__S.players).find(k=>__S.players[k].name==='Dev'))});await sleep(600);
console.log('Faiz vote saved on Ben phone:',await gs[0].evaluate(()=>__S.players[__S.votes[__S.mine[1]]].name));
await sleep(1000);
console.log('vote count:',await host.evaluate(()=>document.body.innerText.match(/\d+\s+of \d+ players on phones voted/)[0]));
await gs[0].screenshot({path:'/tmp/t2/guest-vote.png'});
await clickText(host,'Reveal the imposter');
await sleep(1200);
const res=await gs[0].evaluate(()=>__S.pub.result&&{imp:__S.pub.result.imposters,caught:__S.pub.result.caught,word:__S.pub.result.word});
console.log('result',JSON.stringify(res));
const txt=await host.evaluate(()=>document.body.innerText);
if(txt.includes('Guessed it')) await clickText(host,'Missed'); else await clickText(host,'Count the points');
await sleep(1200);
console.log('guest scores',JSON.stringify(await gs[1].evaluate(()=>__S.pub.result.scores)));
await host.screenshot({path:'/tmp/t2/host-result.png',fullPage:true});
await clickText(host,'Next round');await sleep(1500);
console.log('round2 guests have new secret:',JSON.stringify(await Promise.all(gs.map(g=>g.evaluate(()=>__S.mine.map(id=>__S.secrets[id]&&__S.secrets[id].round).join('+'))))));
// host app reload resumes room
await host.reload();await host.waitForFunction(()=>document.body.innerText.includes('Continue game'),{timeout:20000});
await clickText(host,'Continue game '+code);await host.waitForFunction(()=>document.body.innerText.includes('gives the first clue'),{timeout:15000});
console.log('host resumed round 2 OK');
console.log('errors',errs);
await b.close();
})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
