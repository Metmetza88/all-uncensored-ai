'use strict';
const fs=require('node:fs/promises'),crypto=require('node:crypto'),path=require('node:path');
const {createInterface}=require('node:readline/promises');
async function main(){
 const file=path.resolve(__dirname,'..','.env.local');
 try{await fs.access(file);console.log('.env.local already exists; not overwritten. Edit locally if necessary.');return;}catch(e){if(e.code!=='ENOENT')throw e;}
 let tags;try{const r=await fetch('http://127.0.0.1:11434/api/tags',{signal:AbortSignal.timeout(5000)});if(!r.ok)throw Error();tags=await r.json();}catch{throw Error('Ollama is not reachable at 127.0.0.1:11434. Start Ollama first.');}
 const models=(tags.models||[]).map(m=>m.name||m.model).filter(m=>typeof m==='string'&&m.trim()&&m.length<=256);
 if(models.length<2)throw Error('Install at least two distinct licensed text models in Ollama first. No model will be downloaded automatically.');
 console.log('Installed Ollama models:');models.forEach((m,i)=>console.log((i+1)+'. '+JSON.stringify(m)));
 const rl=createInterface({input:process.stdin,output:process.stdout});let standard,local;try{standard=models[Number(await rl.question('Standard model number (original model): '))-1];local=models[Number(await rl.question('Local owner-selected model number: '))-1];}finally{rl.close();}
 if(!standard||!local||standard===local)throw Error('Choose two different installed models.');
 const vars={AI_STANDARD_MODEL:standard,AI_LOCAL_MODEL:local,AI_OWNER_CODE:crypto.randomBytes(32).toString('base64url'),AI_MEMBER_CODE:crypto.randomBytes(32).toString('base64url')};
 await fs.writeFile(file,Object.entries(vars).map(([k,v])=>k+'='+JSON.stringify(v)).join('\n')+'\n',{mode:0o600,flag:'wx'});
 console.log('Created private web/.env.local. Read your own access code from this file locally. Never upload or share it. Start: npm run local');
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});