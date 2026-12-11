'use strict';
const http=require('node:http'),fs=require('node:fs/promises'),path=require('node:path');
const {createHandler,MAX_BODY}=require('./lib/engine');
const STATIC={'/':['index.html','text/html; charset=utf-8'],'/styles.css':['styles.css','text/css; charset=utf-8'],'/app.js':['app.js','text/javascript; charset=utf-8']};
function createLocalServer({env=process.env,ollamaOrigin='http://127.0.0.1:11434',timeoutMs=120000}={}){
 const handler=createHandler({env,device:true,ollamaOrigin,timeoutMs});
 const server=http.createServer(async(req,res)=>{
  res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'");
  res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('X-Frame-Options','DENY');res.setHeader('Referrer-Policy','no-referrer');
  res.status=function(code){this.statusCode=code;return this;};
  res.json=function(data){this.setHeader('Content-Type','application/json; charset=utf-8');this.setHeader('Cache-Control','no-store');this.end(JSON.stringify(data));};
  const address=server.address(),host='127.0.0.1:'+address?.port,origin='http://'+host;
  if(req.headers.host!==host||(req.headers.origin&&req.headers.origin!==origin)){return res.status(403).json({error:'Localhost only'});}
  if(req.url==='/api/chat'){
   if(req.method==='POST'){let size=0;const chunks=[];try{for await(const chunk of req){size+=chunk.length;if(size>MAX_BODY){return res.status(413).json({error:'ข้อความยาวเกินกำหนด'});}chunks.push(chunk);}req.body=Buffer.concat(chunks).toString('utf8');}catch{if(!res.writableEnded)res.status(400).json({error:'Invalid request'});return;}}
   return handler(req,res);
  }
  if(!Object.hasOwn(STATIC,req.url)||!['GET','HEAD'].includes(req.method))return res.status(404).json({error:'Not found'});
  const [name,type]=STATIC[req.url];try{const data=await fs.readFile(path.join(__dirname,'public',name));res.setHeader('Content-Type',type);res.setHeader('Cache-Control','no-store');res.end(req.method==='HEAD'?undefined:data);}catch{return res.status(500).json({error:'Static asset unavailable'});}
 });
 server.requestTimeout=15000;return server;
}
if(require.main===module){const server=createLocalServer();server.listen(8787,'127.0.0.1',()=>console.log('WORAMET AI CENTER: http://127.0.0.1:8787 (local only)'));server.on('error',e=>{console.error('Local server error:',e.code);process.exitCode=1;});}
module.exports={createLocalServer};