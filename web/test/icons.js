// Renders the SVG app icon to the PNG sizes phones want.
const puppeteer=require('puppeteer-core'),fs=require('fs'),path=require('path');
(async()=>{const b=await puppeteer.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox']});
const svg=fs.readFileSync(path.join(__dirname,'..','src','icon.svg'),'utf8');
for(const s of [192,512]){const p=await b.newPage();await p.setViewport({width:s,height:s});
await p.setContent(`<style>html,body{margin:0;background:#14102a}</style>${svg.replace('<svg ',`<svg width="${s}" height="${s}" `)}`);
await p.screenshot({path:path.join(__dirname,'..','src',`icon-${s}.png`)});}
await b.close();})();
