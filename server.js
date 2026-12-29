'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=__dirname,port=Number(process.env.PORT)||8080;
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'application/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml'};
const security={'X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin','X-Frame-Options':'DENY','Permissions-Policy':'camera=(), microphone=(), geolocation=()','Content-Security-Policy':"default-src 'self'; img-src 'self' data: https://images.unsplash.com; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'"};
function send(res,status,data,type='application/json; charset=utf-8'){res.writeHead(status,{...security,'Content-Type':type,'Cache-Control':'no-store'});res.end(data)}
const products=()=>{try{return JSON.parse(fs.readFileSync(path.join(root,'products.json'),'utf8'))}catch{return []}};
http.createServer((req,res)=>{const url=new URL(req.url,'http://localhost');
 if(url.pathname==='/api/config'&&req.method==='GET'){return send(res,200,JSON.stringify({whatsapp:process.env.NATIVA_WHATSAPP||'',instagram:process.env.NATIVA_INSTAGRAM||''}))}
 if(url.pathname==='/api/products'&&req.method==='GET'){return send(res,200,JSON.stringify(products().filter(p=>p.active!==false)))}
 if(req.method!=='GET'&&req.method!=='HEAD'){return send(res,405,JSON.stringify({error:'Método não permitido'}))}
 let pathname=decodeURIComponent(url.pathname);if(pathname==='/')pathname='/index.html';
 if(!/^\/(index\.html|styles\.css|app\.js|products\.json|assets\/[A-Za-z0-9_./-]+)$/.test(pathname)||pathname.includes('..'))return send(res,404,'Não encontrado','text/plain; charset=utf-8');
 const file=path.resolve(root,'.'+pathname);if(!file.startsWith(root+path.sep))return send(res,403,'Proibido','text/plain; charset=utf-8');
 fs.readFile(file,(err,buf)=>{if(err)return send(res,404,'Não encontrado','text/plain; charset=utf-8');res.writeHead(200,{...security,'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':path.extname(file)==='.webp'?'public,max-age=604800':'no-cache'});res.end(req.method==='HEAD'?undefined:buf)});
}).listen(port,'0.0.0.0',()=>console.log('Nativa online na porta '+port));
