const puppeteer=require('puppeteer-core');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-fake-ui-for-media-stream']});
const errs=[];
const mk=async()=>{const c=await b.createBrowserContext();const p=await c.newPage();await p.setViewport({width:390,height:844});p.on('pageerror',e=>errs.push(e.message));return p};
const host=await mk();
await host.goto('http://127.0.0.1:8080/?sig=127.0.0.1:9000');
await host.evaluate(()=>startHost(true));
await host.waitForFunction(()=>H.net==='online',{timeout:10000});
await host.evaluate(()=>{document.querySelector('#names').value='Asha\nBen\nChitra\nDev\nEla\nFaiz';applyNames();setMe(H.players[0].id)});
const room=await host.evaluate(()=>H.room);
await host.screenshot({path:'host-lobby.png',fullPage:true});
const names=['Ben','Chitra','Dev','Ela'];const gs=[];
for(const n of names){const g=await mk();await g.goto(`http://127.0.0.1:8080/?join=${room}&sig=127.0.0.1:9000`);gs.push(g)}
for(let i=0;i<gs.length;i++){const g=gs[i];await g.waitForFunction(()=>G.view&&G.view.roster.length,{timeout:15000});
 if(i===0) await g.screenshot({path:'guest-pick.png',fullPage:true});
 await g.evaluate(n=>{[...document.querySelectorAll('button.name')].find(x=>x.textContent.startsWith(n)).click()},names[i]);}
await sleep(800);
// steal test: guest 1 tries to claim Ben (taken)
const steal=await gs[1].evaluate(()=>{const id=G.view.roster.find(p=>p.name==='Ben').id;gsend({t:'claim',id});return id});
await sleep(500);
console.log('steal blocked:',await gs[1].evaluate(()=>G.err), 'gs1 me still Chitra:', await gs[1].evaluate(()=>G.view.roster.find(p=>p.id===G.view.me).name));
console.log('claimed:',await host.evaluate(()=>H.players.map(p=>p.name+':'+!!p.token+':'+p.online).join(' ')));
await host.evaluate(()=>{H.settings.imposters=1;startRound()});
await sleep(800);
const secrets=[];for(const g of gs)secrets.push(await g.evaluate(()=>G.view.secret));
console.log('host secret',JSON.stringify(await host.evaluate(()=>secretFor(H.me))));
console.log('guest secrets',JSON.stringify(secrets));
// hold to reveal on guest 0
const box=await (await gs[0].$('#reveal')).boundingBox();
await gs[0].mouse.move(box.x+50,box.y+50);await gs[0].mouse.down();await sleep(200);
await gs[0].screenshot({path:'guest-reveal.png'});
const vis=await gs[0].evaluate(()=>!document.querySelector('#reveal .back').classList.contains('hide'));
await gs[0].mouse.up();
const hid=await gs[0].evaluate(()=>document.querySelector('#reveal .back').classList.contains('hide'));
console.log('reveal while held',vis,'hidden after release',hid);
await sleep(300);console.log('seen',await host.evaluate(()=>JSON.stringify(H.round.seen)));
await host.screenshot({path:'host-play.png',fullPage:true});
// rejoin after reload
await gs[2].reload();await gs[2].waitForFunction(()=>G.view&&G.view.secret,{timeout:15000});
console.log('after reload Dev sees',JSON.stringify(await gs[2].evaluate(()=>[G.view.roster.find(p=>p.id===G.view.me).name,G.view.secret])));
// voting: everyone votes for the imposter
await host.evaluate(()=>openVote());await sleep(600);
const impId=await host.evaluate(()=>H.round.imps[0]);
for(const g of gs) await g.evaluate(t=>{const me=G.view.me; const tgt=t===me?G.view.roster.find(p=>p.id!==me).id:t; gsend({t:'vote',target:tgt})},impId);
await sleep(600);await gs[0].screenshot({path:'guest-vote.png',fullPage:true});
await host.evaluate(t=>{if(H.me!==t)H.round.votes[H.me]=t;H.phase='result';refresh()},impId);await sleep(500);
console.log('result',JSON.stringify(await gs[0].evaluate(()=>G.view.result&&[G.view.result.imposters,G.view.result.caught,G.view.result.word])));
await host.screenshot({path:'host-result.png',fullPage:true});
// host reload resilience
await host.reload();await host.waitForFunction(()=>H&&H.net==='online',{timeout:30000});await sleep(4000);
console.log('after host reload links:',await host.evaluate(()=>conns.size), 'phase', await host.evaluate(()=>H.phase));
console.log('errors',errs);
await b.close();
})().catch(e=>{console.error(e);process.exit(1)});
