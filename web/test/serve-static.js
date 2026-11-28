const http=require('http'),fs=require('fs'),path=require('path');
const root=process.argv[2],port=+process.argv[3];
http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';let f=path.join(root,p);
if(!fs.existsSync(f))f=path.join(root,'index.html');
const ext=path.extname(f);r.writeHead(200,{'content-type':{'.html':'text/html','.js':'application/javascript','.svg':'image/svg+xml','.png':'image/png'}[ext]||'application/octet-stream'});fs.createReadStream(f).pipe(r)}).listen(port,'127.0.0.1');
