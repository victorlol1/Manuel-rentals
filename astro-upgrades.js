(function(){
"use strict";
if(window.__astro2Installed)return;window.__astro2Installed=true;
const KEY="mrAstro2Prefs",defaults={personality:"jarvis",securityWatch:true};let prefs={...defaults};
try{prefs={...prefs,...JSON.parse(localStorage.getItem(KEY)||"{}")};}catch(_){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(prefs));}catch(_){}};
const owner=()=>{try{return typeof isAuthorizedOwner==="function"&&isAuthorizedOwner()&&mode==="owner";}catch(_){return false;}};
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const personas={
jarvis:"Speak like a composed, highly capable JARVIS-style executive assistant: confident, precise, warm, subtly witty, and call the owner boss. Never claim an action succeeded unless the database confirms it.",
witty:"Use dry, clever humor while staying useful and accurate. Keep answers concise and call the owner boss. Never invent facts or claim unconfirmed actions.",
tactical:"Use a focused operations tone. Lead with status, risk, and next action. Be direct and calm. Call the owner boss. Never invent facts or claim unconfirmed actions.",
concise:"Be exceptionally concise. Give the answer and next useful action, with understated humor. Call the owner boss. Never invent facts or claim unconfirmed actions."
};
function snapshot(){
let p="unknown",m="unknown",db="not checked";
try{p=String(page||"unknown");m=String(mode||"unknown");db=typeof databaseLoaded!=="undefined"?(databaseLoaded?"synced":"syncing"):"unknown";}catch(_){}
let alerts=[],tasks=[],memory=[];
try{alerts=typeof astroGetOperationalAlerts==="function"?astroGetOperationalAlerts().slice(0,5).map(a=>a.title+": "+a.detail):[];}catch(_){}
try{tasks=Array.isArray(mrTasks)?mrTasks.filter(t=>["open","in_progress"].includes(t.status)).slice(0,5).map(t=>({title:t.title,priority:t.priority,due:t.due_at||null})):[];}catch(_){}
try{memory=typeof astroGetMemory==="function"?astroGetMemory().slice(0,12).map(x=>x.text):[];}catch(_){}
return {page:p,mode:m,network:navigator.onLine?"online":"offline",database:db,alerts,tasks,memory,personality:prefs.personality};
}
window.astroEnvironmentSnapshot=snapshot;
function styles(){
if(document.getElementById("astro2-css"))return;
const s=document.createElement("style");s.id="astro2-css";
s.textContent="#mrAstroFloat .astro2-tools{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}"+
"#mrAstroFloat .astro2-tools button{flex:1;min-width:0;border:1px solid var(--astro-edge,#368bd2);background:var(--astro-input,#06182e);color:#eaf6ff;border-radius:8px;padding:8px 7px;font-size:9px;font-weight:800}"+
"#mrAstroFloat .astro2-context{margin:7px 0;padding:9px;border:1px solid var(--astro-edge,#368bd2);border-radius:9px;background:#020b16a8;color:var(--astro-muted,#9bcdf3);font-size:9px;line-height:1.5}"+
"#mrAstroFloat .astro2-context b{color:#e9f7ff}#mrAstroFloat .astro2-context .ok{color:#8fe0b4}#mrAstroFloat .astro2-context .warn{color:#ffd18a}"+
"#mrAstroFloat .astro2-personality{grid-column:1/-1;display:grid;gap:5px}#mrAstroFloat .astro2-personality label{font-size:9px;color:var(--astro-muted)}"+
"#mrAstroFloat .astro2-personality select{width:100%;background:var(--astro-input);color:#fff;border:1px solid var(--astro-edge);border-radius:8px;padding:9px;font-size:10px}"+
"#mrAstroFloat .maf-avatar.sentinel{filter:hue-rotate(145deg) saturate(1.35)}#mrAstroFloat .maf-avatar.specter{filter:grayscale(.9) brightness(.75) contrast(1.3)}#mrAstroFloat .maf-avatar.prism{filter:hue-rotate(235deg) saturate(1.5) drop-shadow(0 0 8px #b78cff)}";
document.head.appendChild(s);
}
function contextPanel(){
const root=document.getElementById("mrAstroFloat"),body=root?.querySelector(".maf-body");if(!body)return;
if(!body.querySelector(".astro2-context")){const p=document.createElement("div");p.className="astro2-context";p.setAttribute("aria-live","polite");const html="<b>ENVIRONMENTAL AWARENESS</b><div>Workspace: <b>"+esc(c.page)+"</b> · Network: <span class='"+(c.network==="online"?"ok":"warn")+"'>"+esc(c.network)+"</span> · Database: <b>"+esc(c.database)+"</b></div><div>Alerts: <b>"+c.alerts.length+"</b> · Open tasks: <b>"+c.tasks.length+"</b> · Failed-login fingerprints: <b>"+security+"</b></div>";if(p.innerHTML!==html)p.innerHTML=html;const log=body.querySelector(".maf-log");if(log)log.insertAdjacentElement("afterend",p);else body.prepend(p);}
const p=body.querySelector(".astro2-context"),c=snapshot();
let security=0;try{security=(mrSecurityData?.attempts||[]).filter(x=>!x.permanently_banned_at&&Number(x.attempt_count)>0).length;}catch(_){}
p.innerHTML="<b>ENVIRONMENTAL AWARENESS</b><div>Workspace: <b>"+esc(c.page)+"</b> · Network: <span class='"+(c.network==="online"?"ok":"warn")+"'>"+esc(c.network)+"</span> · Database: <b>"+esc(c.database)+"</b></div><div>Alerts: <b>"+c.alerts.length+"</b> · Open tasks: <b>"+c.tasks.length+"</b> · Failed-login fingerprints: <b>"+security+"</b></div>";
}
function enhance(){
if(!owner())return;styles();const root=document.getElementById("mrAstroFloat");if(!root)return;
const settings=root.querySelector(".maf-settings");
if(settings&&!settings.querySelector(".astro2-personality")){
const block=document.createElement("div");block.className="astro2-personality maf-setting";
block.innerHTML='<label for="astro2-persona">Conversation personality</label><select id="astro2-persona"><option value="jarvis">JARVIS · polished & witty</option><option value="witty">Dry humor · playful</option><option value="tactical">Tactical · focused</option><option value="concise">Minimal · efficient</option></select>';
const anchor=settings.querySelector(".maf-design")?.closest(".maf-setting");if(anchor)anchor.insertAdjacentElement("afterend",block);else settings.appendChild(block);
block.querySelector("select").value=prefs.personality;block.querySelector("select").onchange=e=>{prefs.personality=e.target.value;save();};
const design=settings.querySelector(".maf-design");if(design&&!design.querySelector('[value="sentinel"]'))design.insertAdjacentHTML("beforeend",'<option value="sentinel">Sentinel · guardian</option><option value="specter">Specter · stealth</option><option value="prism">Prism · holographic</option>');
}
contextPanel();
const body=root.querySelector(".maf-body");
if(body&&!body.querySelector(".astro2-tools")){
const tools=document.createElement("div");tools.className="astro2-tools";
tools.innerHTML='<button type="button" data-a2="listen">🎙 LISTEN</button><button type="button" data-a2="stop">■ INTERRUPT</button><button type="button" data-a2="brief">DAILY BRIEF</button><button type="button" data-a2="security">SECURITY</button>';
const form=body.querySelector(".maf-form");if(form)form.insertAdjacentElement("beforebegin",tools);else body.appendChild(tools);
tools.onclick=e=>{const b=e.target.closest("[data-a2]");if(!b)return;try{
if(b.dataset.a2==="listen")astroStartListening();
if(b.dataset.a2==="stop"){if(astroElevenAudio){astroElevenAudio.pause();astroElevenAudio.currentTime=0;}if("speechSynthesis"in window)window.speechSynthesis.cancel();astroVoiceRequestId++;}
if(b.dataset.a2==="brief")askAstro("Give me my executive daily briefing: current operational alerts, fleet status, pending reservations, open tasks and upcoming deadlines.");
if(b.dataset.a2==="security"){mrLoadSecurity();go("security");}
}catch(err){console.warn("Astro control:",err);}};
}
}
function dueDate(text){
const now=new Date(),d=new Date(now),q=text.toLowerCase();
if(/\bday after tomorrow\b/.test(q))d.setDate(d.getDate()+2);else if(/\btomorrow\b/.test(q))d.setDate(d.getDate()+1);else if(/\bnext week\b/.test(q))d.setDate(d.getDate()+7);else if(!/\btoday\b/.test(q))return null;
const t=q.match(/\b(?:at\s*)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/);if(t){let h=Number(t[1])%12;if(t[3]==="pm")h+=12;d.setHours(h,Number(t[2]||0),0,0);}else d.setHours(9,0,0,0);
return d.toISOString();
}
async function makeReminder(q){
if(!owner()||!currentSession?.user?.id)return false;
const m=q.match(/^(?:astro[, ]*)?(?:remind me to|remind me|create (?:a )?task(?: to)?|add (?:a )?task(?: to)?|schedule a reminder(?: to)?)\s+(.+)$/i);if(!m)return false;
const raw=m[1].trim(),due=dueDate(raw);
const title=raw.replace(/\b(?:today|tomorrow|day after tomorrow|next week)\b/ig,"").replace(/\b(?:at\s*)?\d{1,2}(?::\d{2})?\s*(?:am|pm)\b/ig,"").replace(/\s+/g," ").trim().replace(/[,.]+$/,"");
if(!title)return false;
const {data,error}=await supabaseClient.from("owner_tasks").insert({owner_id:currentSession.user.id,title:title.slice(0,160),details:"Created through Astro. "+(due?"Reminder due "+new Date(due).toLocaleString():""),priority:/urgent|asap|immediately/i.test(q)?"urgent":"normal",due_at:due,reservation_id:null,vehicle_id:null}).select().single();
if(error){console.error("Astro reminder failed",error);astroMessages.push({role:"astro",text:"I couldn't save that reminder, boss. "+error.message});}
else{try{mrTasks.unshift(data);mrTasksLoaded=true;mrAuditAdd("astro_reminder_created","owner_task","Astro created reminder: "+title,data.id);}catch(_){}astroMessages.push({role:"astro",text:"Reminder added to Operations HQ, boss: "+title+(due?" — "+new Date(due).toLocaleString():" — no due date set")+". It's saved to your task board; no notification was sent."});}
astroMessages=astroMessages.slice(-20);render();return true;
}
if(typeof askAstro==="function"&&!window.__astro2AskWrapped){
const original=askAstro;askAstro=async function(question){const q=String(question||"").trim();
if(/^(?:astro[, ]*)?(?:remind me to|remind me|create (?:a )?task(?: to)?|add (?:a )?task(?: to)?|schedule a reminder(?: to)?)\s+/i.test(q)){astroMessages.push({role:"you",text:q});astroMessages=astroMessages.slice(-20);render();if(await makeReminder(q))return;}
return original.apply(this,arguments);};window.__astro2AskWrapped=true;
}
let lastSecuritySignature="";
async function securityWatch(){if(!owner()||prefs.securityWatch!==true||typeof mrLoadSecurity!=="function")return;
try{if(!mrSecurityData)await mrLoadSecurity();const ev=mrSecurityData?.events||[],attempts=mrSecurityData?.attempts||[],repeated=attempts.filter(x=>!x.permanently_banned_at&&Number(x.attempt_count)>=2);
const sig=JSON.stringify({events:ev.slice(0,3).map(x=>[x.event_type,x.created_at]),repeated:repeated.map(x=>[x.source_hash,x.attempt_count])});
if(lastSecuritySignature&&sig!==lastSecuritySignature&&repeated.length){const msg="Security watch: repeated failed-login activity detected against the owner gate. Review Security & Audit HQ, boss.";if(!astroMessages.some(x=>x.text===msg)){astroMessages.push({role:"astro",text:msg});astroMessages=astroMessages.slice(-20);render();if(astroVoiceEnabled)astroSpeak(msg);}}
lastSecuritySignature=sig;}catch(e){console.warn("Astro security watch unavailable",e);}contextPanel();
}
let timer=null;
function start(){if(!owner())return;enhance();securityWatch();if(timer)clearInterval(timer);timer=setInterval(()=>{if(!owner()){clearInterval(timer);timer=null;return;}enhance();mrSecurityData=null;securityWatch();},60000);}
const observer=new MutationObserver(()=>{if(owner()){enhance();if(!timer)start();}});
function boot(){observer.observe(document.body,{childList:true,subtree:true});start();window.addEventListener("online",contextPanel);window.addEventListener("offline",contextPanel);document.addEventListener("visibilitychange",()=>{if(!document.hidden)start();});}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot,{once:true});else boot();
window.astro2PromptContext=()=>({environment:snapshot(),personalityInstruction:personas[prefs.personality]||personas.jarvis});
})();