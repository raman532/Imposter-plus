const {PeerServer}=require('peer');
PeerServer({port:9000,host:'127.0.0.1',path:'/'});
const http=require('http'),fs=require('fs'),path=require('path');
http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(require('path').join(__dirname,'..','..','docs'),p);
fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':f.endsWith('.html')?'text/html':f.endsWith('.svg')?'image/svg+xml':'application/octet-stream'});r.end(d)})}).listen(8080,'127.0.0.1');
