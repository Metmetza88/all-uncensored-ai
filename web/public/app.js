'use strict';
const $=id=>document.getElementById(id);
const templates=[
 {title:'สร้างเนื้อหา',sub:'บทความ • โพสต์ • สคริปต์',prompt:'ช่วยร่างโพสต์ประชาสัมพันธ์ภาษาไทยสำหรับร้านค้าท้องถิ่น'},
 {title:'ผู้ช่วยธุรกิจ',sub:'วางแผน • การขาย • บริการ',prompt:'ช่วยวางแผนงานร้านค้าประจำวันและจัดลำดับความสำคัญ'},
 {title:'เขียนโปรแกรม',sub:'โค้ด • วิเคราะห์ • อธิบาย',prompt:'ช่วยอธิบายแนวทางสร้างเว็บไซต์สำหรับร้านค้า'},
 {title:'เรียนรู้และสรุป',sub:'อธิบาย • สรุป • คิดไอเดีย',prompt:'ช่วยอธิบายเรื่อง AI สำหรับผู้เริ่มต้นเป็นภาษาไทย'}
];
const modes={standard:{configured:false,location:'unknown'},local:{configured:false,location:'unknown'}};
let history=[],busy=false,epoch=0,probeFailed=false;
const conversation=$('conversation'),welcome=$('welcome');
function label(mode){return mode==='standard'?'Standard AI':mode==='local'?'Local Uncensored AI':'โหมดทดลอง';}
function setStatus(){
 const mode=$('mode').value,real=mode!=='demo';
 $('keyWrap').hidden=!real;$('testWrap').hidden=!real;
 $('status').textContent=!real?'โหมดทดลอง':modes[mode].configured?'ตั้งค่าแล้ว • ยังไม่ทดสอบ':'ยังไม่เชื่อม AI';
 for(const m of ['standard','local'])$(m+'State').textContent=probeFailed?'ตรวจ API ไม่สำเร็จ':modes[m].configured?(modes[m].location==='device'?'ตั้งค่าแล้ว • เครื่องนี้':'ตั้งค่าแล้ว • เซิร์ฟเวอร์ส่วนตัว'):'ยังไม่ตั้งค่า';
 $('modeDetail').textContent=mode==='local'?'สำหรับผู้ดูแลเท่านั้น • ใช้โมเดลที่เลือกบน Ollama ไม่รับประกันว่าจะตอบทุกคำถาม':mode==='standard'?'สำหรับผู้ดูแลหรือสมาชิกที่ได้รับอนุญาต • โมเดลที่ตั้งค่าไว้เท่านั้น':'ไม่มีการเรียกโมเดล AI ในโหมดทดลอง';
 $('hint').textContent=real?'ข้อความจะถูกส่งไปยังเครื่องประมวลผลที่ระบุ • ไม่ส่งข้อมูลอ่อนไหว':'ทดลองได้โดยไม่ต้องเข้าสู่ระบบ • ข้อความไม่ถูกส่งไปยัง AI';
}
function fill(t){$('message').value=t.prompt;$('message').focus();}
for(const t of templates){const card=document.createElement('button');card.type='button';card.className='card';const b=document.createElement('b');b.textContent=t.title;const s=document.createElement('small');s.textContent=t.sub;card.append(b,s);card.addEventListener('click',()=>fill(t));$('cards').append(card);const side=document.createElement('button');side.type='button';side.className='tool';side.textContent=t.title;side.addEventListener('click',()=>fill(t));$('tools').append(side);}
function clear(){epoch++;history=[];conversation.querySelectorAll('.msg').forEach(el=>el.remove());welcome.hidden=false;$('message').value='';}
$('newChat').addEventListener('click',clear);
$('mode').addEventListener('change',()=>{clear();$('access').value='';setStatus();});
$('access').addEventListener('input',()=>{if($('mode').value!=='demo')$('status').textContent='ยังไม่ทดสอบรหัสนี้';});
function add(role,text,error=false){welcome.hidden=true;const item=document.createElement('div');item.className='msg '+role+(error?' error':'');const title=document.createElement('strong');title.textContent=role==='user'?'คุณ':($('mode').value==='demo'?'ตัวอย่าง • ไม่ใช่ AI':label($('mode').value));const content=document.createElement('div');content.textContent=text;item.append(title,content);conversation.append(item);item.scrollIntoView({block:'nearest',behavior:'smooth'});return item;}
function setBusy(value){busy=value;$('send').disabled=value;$('check').disabled=value;$('mode').disabled=value;$('access').disabled=value;$('newChat').disabled=value;$('send').textContent=value?'กำลังตอบ…':'ส่ง ↑';}
async function request(mode,access,data){const r=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+access},body:JSON.stringify({mode,...data})});let j;try{j=await r.json();}catch{throw new Error('API ไม่ตอบกลับในรูปแบบที่รองรับ');}if(!r.ok)throw new Error(j.error||'เชื่อมต่อไม่สำเร็จ');return j;}
async function probeConfig(){try{const r=await fetch('/api/chat',{cache:'no-store'});if(!r.ok)throw new Error();const j=await r.json();for(const m of ['standard','local'])if(j.modes?.[m])modes[m]=j.modes[m];}catch{probeFailed=true;}setStatus();}
function ready(mode){if(!modes[mode].configured){$('status').textContent='ยังไม่ตั้งค่าโมเดล';return false;}if(!$('access').value){$('status').textContent='กรุณากรอกรหัสการเข้าถึง';$('access').focus();return false;}return true;}
$('check').addEventListener('click',async()=>{if(busy)return;const mode=$('mode').value;if(mode==='demo'||!ready(mode))return;setBusy(true);$('status').textContent='กำลังทดสอบจริง…';try{const j=await request(mode,$('access').value,{action:'probe'});if(j.connected!==true)throw new Error('ยังไม่ยืนยันการตอบจากโมเดล');$('status').textContent='เชื่อมต่อสำเร็จ';$(mode+'State').textContent='ตอบจากโมเดลแล้ว • '+j.latencyMs+' ms';$('modeDetail').textContent='ทดสอบคำถามทั่วไปสำเร็จสำหรับรหัสนี้ ไม่ได้ยืนยันความถูกต้องของทุกคำตอบ';}catch(e){$('status').textContent='ทดสอบไม่สำเร็จ';$('modeDetail').textContent=e.message;}finally{setBusy(false);}});
$('chatForm').addEventListener('submit',async e=>{e.preventDefault();if(busy)return;const msg=$('message').value.trim();if(!msg)return;const mode=$('mode').value;if(mode==='demo'){add('user',msg);$('message').value='';add('assistant','นี่เป็นข้อความตัวอย่างเพื่อทดสอบหน้าสนทนา ไม่ได้ประมวลผลด้วย AI จริง');return;}if(!ready(mode))return;const run=epoch;add('user',msg);$('message').value='';setBusy(true);const pending=add('assistant','กำลังประมวลผล…');try{const messages=[...history,{role:'user',content:msg}].slice(-12);while(messages.reduce((n,m)=>n+m.content.length,0)>16000)messages.shift();const j=await request(mode,$('access').value,{action:'chat',messages});if(typeof j.reply!=='string')throw new Error('ไม่ได้รับข้อความจากโมเดล');if(epoch===run){pending.remove();add('assistant',j.reply);history=[...messages,{role:'assistant',content:j.reply}].slice(-12);$('status').textContent='เชื่อมต่อสำเร็จ';}}catch(err){if(epoch===run){pending.remove();add('assistant',err.message,true);$('status').textContent='เชื่อมต่อไม่สำเร็จ';}}finally{setBusy(false);}});
probeConfig();