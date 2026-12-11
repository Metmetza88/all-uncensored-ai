'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),http=require('node:http');
const {config,validate,roleFor,createHandler}=require('../lib/engine');
const {createLocalServer}=require('../local-server');
const owner='owner-test-only-12345678901234567890',member='member-test-only-12345678901234567890';
const env={AI_OWNER_CODE:owner,AI_MEMBER_CODE:member,AI_STANDARD_MODEL:'standard-fixture',AI_LOCAL_MODEL:'local-fixture'};
async function listen(server){await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});return 'http://127.0.0.1:'+server.address().port;}
function close(server){return new Promise(resolve=>{server.close(resolve);server.closeAllConnections?.();});}
test('hosted fails closed and local requires configured roles and models',()=>{assert.equal(config({}).routes.local.configured,false);assert.equal(config(env).routes.standard.configured,false);assert.equal(config(env,{device:true}).routes.local.configured,true);assert.equal(config({...env,AI_OWNER_CODE:'short'},{device:true}).routes.local.configured,false);assert.equal(config({...env,AI_MEMBER_CODE:owner},{device:true}).member,null);});
test('hosted endpoints require HTTPS and tokens',()=>{const e={...env,AI_STANDARD_GATEWAY_TOKEN:'fixture',AI_STANDARD_GATEWAY_URL:'https://example.invalid/api/chat'};assert.equal(config(e).routes.standard.configured,true);for(const u of ['http://example.invalid/api/chat','https://x:y@example.invalid/api/chat','https://example.invalid/api/chat?x=1'])assert.equal(config({...e,AI_STANDARD_GATEWAY_URL:u}).routes.standard.configured,false);assert.equal(config(e).routes.local.configured,false);});
test('message validation rejects system injection, invalid lengths, and last assistant',()=>{const good=[{role:'user',content:'hello'}];assert.deepEqual(validate(good),good);for(const m of [[{role:'system',content:'x'}],[{role:'user',content:'x'.repeat(4001)}],[{role:'assistant',content:'x'}],[],Array(13).fill(good[0])])assert.equal(validate(m),null);});
test('role codes are separate',()=>{const c=config(env,{device:true});assert.equal(roleFor('Bearer '+owner,c),'owner');assert.equal(roleFor('Bearer '+member,c),'member');assert.equal(roleFor('Bearer wrong',c),null);});
test('real HTTP integration with Ollama-compatible fixture: separate routing, auth, probes, no fallback, errors',async t=>{
 const seen=[];let fail=false;
 const upstream=http.createServer(async(req,res)=>{const chunks=[];for await(const c of req)chunks.push(c);const body=JSON.parse(Buffer.concat(chunks));seen.push({path:req.url,body,auth:req.headers.authorization});res.setHeader('Content-Type','application/json');if(fail){res.statusCode=500;return res.end('{}');}res.end(JSON.stringify({done:true,message:{role:'assistant',content:'fixture response'}}));});
 const origin=await listen(upstream);t.after(()=>close(upstream));
 const server=createLocalServer({env,ollamaOrigin:origin,timeoutMs:1000});const url=await listen(server);t.after(()=>close(server));
 const api=url+'/api/chat';const get=await fetch(api);assert.equal((await get.json()).modes.local.location,'device');
 assert.equal((await fetch(url)).status,200);
 const post=(mode,key,body={action:'probe'},headers={})=>fetch(api,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+key,...headers},body:JSON.stringify({mode,...body})});
 assert.equal((await post('local','wrong')).status,401);
 assert.equal((await post('local',member)).status,403);
 assert.equal((await post('standard',member,{action:'probe'},{Origin:'https://untrusted.invalid'})).status,403);
 assert.equal((await post('standard',member,{action:'chat',messages:[{role:'system',content:'bad'}]})).status,400);
 assert.equal(seen.length,0);
 const standard=await post('standard',member);assert.equal(standard.status,200);assert.equal((await standard.json()).connected,true);
 const local=await post('local',owner,{action:'chat',messages:[{role:'user',content:'hello'}]});assert.equal(local.status,200);assert.equal((await local.json()).reply,'fixture response');
 assert.deepEqual(seen.map(x=>x.body.model),['standard-fixture','local-fixture']);
 assert.equal(seen[0].path,'/api/chat');assert.equal(seen[1].auth,undefined);assert.equal(seen[1].body.messages[0].role,'system');
 fail=true;assert.equal((await post('local',owner)).status,502);assert.equal(seen.at(-1).body.model,'local-fixture');
});
test('hosted gateway receives only server token and never falls back',async()=>{
 const calls=[];const handler=createHandler({env:{...env,AI_STANDARD_GATEWAY_URL:'https://standard.invalid/api/chat',AI_STANDARD_GATEWAY_TOKEN:'standard-service-fixture',AI_LOCAL_GATEWAY_URL:'https://local.invalid/api/chat',AI_LOCAL_GATEWAY_TOKEN:'local-service-fixture'},fetchImpl:async(url,opts)=>{calls.push({url,opts});return new Response(JSON.stringify({done:true,message:{content:'ok'}}),{status:200});}});
 async function call(mode,key){let code,body;const res={setHeader(){},status(n){code=n;return this;},json(x){body=x;}};await handler({method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+key},body:{mode,action:'probe'}},res);return {code,body};}
 assert.equal((await call('local',member)).code,403);
 assert.equal((await call('local',owner)).code,200);assert.equal(calls[0].url,'https://local.invalid/api/chat');assert.equal(calls[0].opts.headers.Authorization,'Bearer local-service-fixture');
 assert.equal((await call('standard',member)).code,200);assert.equal(calls[1].opts.headers.Authorization,'Bearer standard-service-fixture');
});