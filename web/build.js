const fs=require('fs');
const OUT=require('path').join(__dirname,'..','docs');const fs0=require('fs');fs0.mkdirSync(OUT,{recursive:true});process.chdir(__dirname);
let html=fs.readFileSync('src/app.html','utf8');
const rep=(tag,file)=>{const c=fs.readFileSync(file,'utf8');html=html.split('/*'+tag+'*/').join(()=>c);};
html=html.replace('/*PEERJS*/',()=>fs.readFileSync('node_modules/peerjs/dist/peerjs.min.js','utf8').replace(/\/\/# sourceMappingURL=.*$/m,''));
html=html.replace('/*QRCODE*/',()=>fs.readFileSync('node_modules/qrcode-generator/dist/qrcode.js','utf8'));
html=html.replace('/*WORDS*/',()=>fs.readFileSync('src/words.js','utf8'));
html=html.replace('</title>','</title>\n<link rel="manifest" href="manifest.webmanifest">\n<link rel="icon" href="icon.svg">\n<link rel="apple-touch-icon" href="icon-192.png">\n<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">\n<meta name="apple-mobile-web-app-title" content="Imposter+">');
html=html.replace('</body>','<script>if("serviceWorker" in navigator&&location.protocol==="https:")navigator.serviceWorker.register("sw.js");</script>\n</body>');
html=html.replace('/*PUBLIC_URL*/',process.env.PUBLIC_URL||'');
fs.writeFileSync(OUT+'/index.html',html);
for(const f of ['manifest.webmanifest','icon.svg','icon-192.png','icon-512.png','sw.js']) fs.copyFileSync('src/'+f,OUT+'/'+f);
console.log('built',html.length);

// Firebase guest page (opened from the Expo host app's QR code) -> docs/play/index.html
const esbuild=require('esbuild');
const bundle=esbuild.buildSync({entryPoints:['src/play.js'],bundle:true,minify:true,format:'iife',target:'es2019',write:false,legalComments:'none'}).outputFiles[0].text;
const css=fs.readFileSync('src/style.css.part','utf8');
const play=`<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<meta name="theme-color" content="#14102a"><title>Imposter+ · join the game</title>
<link rel="icon" href="../icon.svg">
${css}</head><body><main id="app"></main>
<script>${bundle.replace(/<\/script/gi,'<\\/script')}</script></body></html>`;
fs.mkdirSync(OUT+'/play',{recursive:true});
fs.writeFileSync(OUT+'/play/index.html',play);
console.log('built play',play.length);

// Static pages for the App Store listing -> docs/privacy/ and docs/support/
for(const p of ['privacy','support']){fs.mkdirSync(OUT+'/'+p,{recursive:true});fs.copyFileSync('src/pages/'+p+'.html',OUT+'/'+p+'/index.html');}
console.log('built privacy + support pages');
