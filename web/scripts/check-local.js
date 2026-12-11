'use strict';
const {config}=require('../lib/engine');
async function main(){
 const cfg=config(process.env,{device:true});
 if(!cfg.routes.standard.configured||!cfg.routes.local.configured)throw Error('Both local models and owner code must be configured in .env.local.');
 const tags=await fetch('http://127.0.0.1:11434/api/tags',{signal:AbortSignal.timeout(5000)}).then(r=>{if(!r.ok)throw Error('Ollama model list unavailable');return r.json();});
 const models=(tags.models||[]).flatMap(m=>[m.name,m.model]);
 for(const mode of ['standard','local'])if(!models.includes(cfg.routes[mode].model))throw Error(mode+': configured model not installed in Ollama.');
 console.log('PASS: Ollama /api/tags; both configured models installed.');
 const url='http://127.0.0.1:8787/api/chat';
 const state=await fetch(url,{signal:AbortSignal.timeout(5000)}).then(r=>r.json());
 if(!state.modes?.standard?.configured||!state.modes?.local?.configured||state.modes.local.location!=='device')throw Error('Local web server not configured; start npm run local.');
 async function probe(mode,code){return fetch(url,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+code},body:JSON.stringify({mode,action:'probe'}),signal:AbortSignal.timeout(130000)});}
 let r=await probe('local','invalid-code');if(r.status!==401)throw Error('Access test failed');console.log('PASS: invalid access rejected.');
 if(cfg.member){r=await probe('local',cfg.member);if(r.status!==403)throw Error('Local role isolation failed');console.log('PASS: member blocked from Local AI.');}
 for(const mode of ['standard','local']){const response=await probe(mode,mode==='standard'&&cfg.member?cfg.member:cfg.owner);const body=await response.json();if(!response.ok||body.connected!==true||body.location!=='device')throw Error(mode+': actual inference failed (HTTP '+response.status+')');console.log('PASS: '+mode+' returned real model response ('+body.latencyMs+' ms).');}
}
main().catch(e=>{console.error('FAIL:',e.message);process.exitCode=1;});