(function(){
"use strict";
if(window.__astro2Installed)return;window.__astro2Installed=true;
const KEY="mrAstro2Prefs",defaults={personality:"professional",securityWatch:true,proactiveBriefing:true,autonomousInitiative:true};let prefs={...defaults};
try{prefs={...prefs,...JSON.parse(localStorage.getItem(KEY)||"{}")};}catch(_){}
const legacyModes={jarvis:"professional",tactical:"military",witty:"friendly",concise:"stealth"};if(legacyModes[prefs.personality])prefs.personality=legacyModes[prefs.personality];
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(prefs));}catch(_){}};
const owner=()=>{try{return typeof isAuthorizedOwner==="function"&&isAuthorizedOwner()&&mode==="owner";}catch(_){return false;}};
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const personas={
professional:"Speak like a composed, highly capable executive AI: calm, intelligent, precise, warm, and subtly witty. Lead with the useful answer; call the owner boss. Never claim an action succeeded unless the system confirms it.",
military:"Use a disciplined tactical operations tone: direct, serious, structured, and decisive. Lead with status, risk, and recommended next action; call the owner boss. Never invent facts or claim unconfirmed actions.",
friendly:"Be personable, humorous, conversational, and encouraging while remaining useful and accurate. Call the owner boss naturally; never invent facts or claim unconfirmed actions.",
stealth:"Be minimal, quiet, discreet, and exceptionally concise. Avoid unnecessary chatter; surface only important information and the next action. Never invent facts or claim unconfirmed actions."
};
const pages={dashboard:"overview",overview:"overview","command center":"overview","home dashboard":"overview",fleet:"fleet","vehicle fleet":"fleet",vehicles:"fleet",bookings:"bookings",reservations:"bookings",operations:"operations","operations hq":"operations","task board":"operations",tasks:"operations",security:"security","security hq":"security","security audit":"security",customers:"customers","client hq":"customers",clients:"customers",maintenance:"maintenance","fleet ops":"maintenance",settings:"settings",communications:"communications",messages:"communications",analytics:"profit",financials:"profit",profit:"profit"};
function getPage(){try{return String(page||"unknown");}catch(_){return "unknown";}}
function getTasks(){try{return Array.isArray(mrTasks)?mrTasks:[];}catch(_){return [];}}
function getAlerts(){try{return typeof astroGetOperationalAlerts==="function"?astroGetOperationalAlerts():[];}catch(_){return [];}}
function getMemories(){try{return typeof astroGetMemory==="function"?astroGetMemory():[];}catch(_){return [];}}
function getSecurity(){try{return mrSecurityData||null;}catch(_){return null;}}
function snapshot(){
 const security=getSecurity(),attempts=security?.attempts||[],openTasks=getTasks().filter(t=>["open","in_progress"].includes(String(t.status||"open")));
 let currentMode="unknown",db="unknown";try{currentMode=mode;db=databaseLoaded?"synced":"syncing";}catch(_){}
 return {workspace:getPage(),mode:currentMode,network:navigator.onLine?"online":"offline",database:db,
 alerts:getAlerts().slice(0,8).map(a=>({level:a.level,title:a.title,detail:a.detail})),
 openTasks:openTasks.slice(0,8).map(t=>({title:t.title,priority:t.priority,dueAt:t.due_at||null,status:t.status})),
 savedOwnerNotes:getMemories().slice(0,15).map(x=>x.text),
 security:{feedLoaded:!!security,monitoredFingerprints:attempts.length,permanentBans:attempts.filter(x=>!!x.permanently_banned_at).length,repeatedAttempts:attempts.filter(x=>!x.permanently_banned_at&&Number(x.attempt_count)>=2).length},
 personality:prefs.personality};
}
window.astroEnvironmentSnapshot=snapshot;
window.astro2PromptContext=()=>({environment:snapshot(),personalityInstruction:personas[prefs.personality]||personas.jarvis,interactionRules:"You may explain or navigate the owner workspace, summarize available data, and create owner tasks when explicitly requested. Never approve/decline bookings, charge/refund customers, change security bans, or modify financial records from a conversational guess. Ask for confirmation before consequential changes."});
function addStyles(){
 if(document.getElementById("astro2-css"))return;
 const s=document.createElement("style");s.id="astro2-css";
 s.textContent="#mrAstroFloat .astro2-tools{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin:9px 0}"+
 "#mrAstroFloat .astro2-tools button{min-width:0;border:1px solid var(--astro-edge,#368bd2);background:var(--astro-input,#06182e);color:#eaf6ff;border-radius:8px;padding:8px 5px;font-size:9px;font-weight:800;letter-spacing:.02em}"+
 "#mrAstroFloat .astro2-tools button:active{transform:scale(.98)}"+
 "#mrAstroFloat .astro2-context{margin:7px 0;padding:9px;border:1px solid var(--astro-edge,#368bd2);border-radius:9px;background:#020b16d9;color:var(--astro-muted,#9bcdf3);font-size:9px;line-height:1.55}"+
 "#mrAstroFloat .astro2-context b{color:#e9f7ff}#mrAstroFloat .astro2-context .ok{color:#8fe0b4}#mrAstroFloat .astro2-context .warn{color:#ffd18a}"+
 "#mrAstroFloat .astro2-personality{grid-column:1/-1;display:grid;gap:5px}#mrAstroFloat .astro2-personality label{font-size:9px;color:var(--astro-muted)}"+
 "#mrAstroFloat .astro2-personality select{width:100%;background:var(--astro-input);color:#fff;border:1px solid var(--astro-edge);border-radius:8px;padding:9px;font-size:10px}"+
 "#mrAstroFloat .maf-avatar.sentinel{filter:hue-rotate(145deg) saturate(1.35) drop-shadow(0 0 8px #36e6bb)}#mrAstroFloat .maf-avatar.specter{filter:grayscale(.9) brightness(.75) contrast(1.3)}#mrAstroFloat .maf-avatar.prism{filter:hue-rotate(235deg) saturate(1.5) drop-shadow(0 0 8px #b78cff)}"+
 "@media(max-width:360px){#mrAstroFloat .astro2-tools{grid-template-columns:repeat(2,minmax(0,1fr))}}";
 document.head.appendChild(s);
}
function contextPanel(){
 const root=document.getElementById("mrAstroFloat"),body=root?.querySelector(".maf-body");if(!body)return;
 let panel=body.querySelector(".astro2-context");
 if(!panel){panel=document.createElement("div");panel.className="astro2-context";panel.setAttribute("aria-live","polite");const log=body.querySelector(".maf-log");if(log)log.insertAdjacentElement("afterend",panel);else body.prepend(panel);}
 const c=snapshot(),sec=c.security;
 const html="<b>LIVE SYSTEM AWARENESS</b><div>Workspace: <b>"+esc(c.workspace)+"</b> · Network: <span class='"+(c.network==="online"?"ok":"warn")+"'>"+esc(c.network)+"</span> · Database: <b>"+esc(c.database)+"</b></div><div>Operational alerts: <b>"+c.alerts.length+"</b> · Open tasks: <b>"+c.openTasks.length+"</b> · Security feed: <b>"+(sec.feedLoaded?"connected":"not loaded")+"</b> · Permanent bans: <b>"+sec.permanentBans+"</b></div>";
 if(panel.innerHTML!==html)panel.innerHTML=html;
}
function injectControls(){
 if(!owner())return;addStyles();
 const root=document.getElementById("mrAstroFloat");if(!root)return;
 const settings=root.querySelector(".maf-settings");
 if(settings&&!settings.querySelector(".astro2-personality")){
  const block=document.createElement("div");block.className="astro2-personality maf-setting";
  block.innerHTML='<label for="astro2-persona">Astro personality / mode</label><select id="astro2-persona"><option value="professional">Professional · calm & intelligent</option><option value="military">Military · direct & tactical</option><option value="friendly">Friendly · humorous & conversational</option><option value="stealth">Stealth · minimal & discreet</option></select>';
  const anchor=settings.querySelector(".maf-design")?.closest(".maf-setting");if(anchor)anchor.insertAdjacentElement("afterend",block);else settings.appendChild(block);
  const select=block.querySelector("select");select.value=prefs.personality;select.onchange=e=>{prefs.personality=e.target.value;save();};
  const design=settings.querySelector(".maf-design");
  if(design)[["sentinel","Sentinel · Guardian"],["specter","Specter · Stealth"],["prism","Prism · Holographic"]].forEach(([v,l])=>{if(!design.querySelector('option[value="'+v+'"]'))design.add(new Option(l,v));});
 }
 const body=root.querySelector(".maf-body");
 if(body&&!body.querySelector(".astro2-tools")){
  const tools=document.createElement("div");tools.className="astro2-tools";
  tools.innerHTML='<button type="button" data-a2="listen">🎙 LISTEN</button><button type="button" data-a2="stop">■ INTERRUPT</button><button type="button" data-a2="brief">DAILY BRIEF</button><button type="button" data-a2="security">SECURITY</button><button type="button" data-a2="alerts">ENABLE ALERTS</button><button type="button" data-a2="memory">MEMORY</button>';
  const form=body.querySelector(".maf-form");if(form)form.insertAdjacentElement("beforebegin",tools);else body.appendChild(tools);
  tools.addEventListener("click",async e=>{
   const b=e.target.closest("[data-a2]");if(!b)return;
   try{
    if(b.dataset.a2==="listen")astroStartListening();
    if(b.dataset.a2==="stop")stopSpeech();
    if(b.dataset.a2==="brief"){if(typeof mrLoadTasks==="function"&&!mrTasksLoaded)await mrLoadTasks();askAstro("Give me my executive daily briefing: fleet status, pending reservations, operational alerts, open tasks, upcoming deadlines and security status. Be clear about anything you cannot verify.");}
    if(b.dataset.a2==="security"){if(typeof mrLoadSecurity==="function")await mrLoadSecurity();if(typeof go==="function")go("security");}
    if(b.dataset.a2==="alerts"){if(typeof astroEnablePush==="function")astroEnablePush();else askAstro("How can I enable notifications for this command center?");}
    if(b.dataset.a2==="memory")askAstro("What do you remember about my preferences and saved owner notes?");
   }catch(err){console.warn("Astro control failed",err);}
  });
 }
 contextPanel();
}
function parseDue(text){
 const q=text.toLowerCase(),d=new Date();
 if(/\bday after tomorrow\b/.test(q))d.setDate(d.getDate()+2);else if(/\btomorrow\b/.test(q))d.setDate(d.getDate()+1);else if(/\bnext week\b/.test(q))d.setDate(d.getDate()+7);else if(/\btoday\b/.test(q)){}else return null;
 const t=q.match(/\b(?:at\s*)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/);
 if(t){let h=Number(t[1])%12;if(t[3]==="pm")h+=12;d.setHours(h,Number(t[2]||0),0,0);}else d.setHours(9,0,0,0);
 return d.toISOString();
}
async function createAstroTask(question){
 if(!owner()||!currentSession?.user?.id)return false;
 const m=question.match(/^(?:astro[, ]*)?(?:remind me to|remind me|create (?:a )?task(?: to)?|add (?:a )?task(?: to)?|schedule a reminder(?: to)?)\s+(.+)$/i);if(!m)return false;
 const raw=m[1].trim(),due=parseDue(raw);
 const title=raw.replace(/\b(?:today|tomorrow|day after tomorrow|next week)\b/ig,"").replace(/\b(?:at\s*)?\d{1,2}(?::\d{2})?\s*(?:am|pm)\b/ig,"").replace(/\s+/g," ").trim().replace(/[,.]+$/,"");
 if(!title)return false;
 if(typeof mrLoadTasks==="function"&&!mrTasksLoaded)await mrLoadTasks();
 const {data,error}=await supabaseClient.from("owner_tasks").insert({owner_id:currentSession.user.id,title:title.slice(0,160),details:"Created through Astro. "+(due?"Reminder due "+new Date(due).toLocaleString():""),priority:/urgent|asap|immediately/i.test(raw)?"urgent":"normal",due_at:due,reservation_id:null,vehicle_id:null}).select().single();
 if(error){console.error("Astro task creation failed",error);astroMessages.push({role:"astro",text:"I couldn't save that reminder, boss. "+error.message});}
 else{try{mrTasks.unshift(data);mrTasksLoaded=true;if(typeof mrAuditAdd==="function")mrAuditAdd("astro_reminder_created","owner_task","Astro created reminder: "+title,data.id);}catch(_){}astroMessages.push({role:"astro",text:"Added to Operations HQ, boss: "+title+(due?" — due "+new Date(due).toLocaleString():" — no due date set")+". It's saved to your task board. I'll surface it in briefings; push notifications depend on your notification service being configured for task reminders."});}
 astroMessages=astroMessages.slice(-20);render();if(astroVoiceEnabled&&astroMessages.length)astroSpeak(astroMessages[astroMessages.length-1].text);return true;
}
function stopSpeech(){try{if(astroElevenAudio){astroElevenAudio.pause();astroElevenAudio.currentTime=0;}if("speechSynthesis"in window)window.speechSynthesis.cancel();astroVoiceRequestId++;}catch(_){}}
function routeCommand(q){
 const m=q.match(/^(?:astro[, ]*)?(?:open|go to|navigate to|show me|switch to)\s+(.+?)\s*[.!?]*$/i);if(!m)return null;
 const target=m[1].toLowerCase().replace(/\b(page|section|tab|workspace)\b/g,"").trim();return pages[target]||null;
}
function voiceCommand(q){
 const low=q.toLowerCase().replace(/^astro[, ]*/,"").trim();
 if(/^(stop talking|be quiet|interrupt|stop speaking)$/.test(low)){stopSpeech();return "Speech stopped, boss.";}
 if(/^(turn on|enable|activate) (astro )?voice$/.test(low)){astroVoiceEnabled=true;return "Voice output enabled, boss.";}
 if(/^(turn off|disable|mute) (astro )?voice$/.test(low)){astroVoiceEnabled=false;stopSpeech();return "Voice output disabled, boss.";}
 const p=low.match(/^(?:switch|change|set) (?:your )?(?:personality|mode) to (professional|military|friendly|stealth|jarvis|witty|tactical|concise)$/);
 if(p){prefs.personality=legacyModes[p[1]]||p[1];save();return "Personality changed to "+prefs.personality+", boss.";}
 if(/^(open|launch|show) (astro )?(operating system|command deck|os console)$/.test(low)){if(window.AstroCore?.openConsole)window.AstroCore.openConsole();requestAnimationFrame(()=>requestAnimationFrame(()=>document.querySelector('#astro-os-panel [data-tab="command-deck"]')?.click()));return "Astro Operating System opening now, boss.";}
 const osCommands=[[/^(show|run) (the )?(live situation|operational overview)$/.test(low),"overview"],[/^(show|check) (the )?(fleet status|fleet)$/.test(low),"fleet_status"],[/^(show|check) (the )?(upcoming returns|return radar)$/.test(low),"upcoming_returns"],[/^(show|check) (the )?(maintenance watch|upcoming maintenance)$/.test(low),"maintenance_watch"],[/^(show|check) (the )?(autonomous signals|active alerts)$/.test(low),"signals"],[/^(run|show) (the )?(digital twin|business digital twin)$/.test(low),"digital_twin"],[/^(run|show) (the )?(threat intelligence|security intelligence)$/.test(low),"threat_intel"],[/^(run|show) (the )?(engineering health|system diagnostics)$/.test(low),"engineering_health"],[/^(show|open) (the )?(device hub|integration registry)$/.test(low),"integration_registry"]];
 const selected=osCommands.find(x=>x[0]);if(selected){if(window.AstroCore?.openConsole)window.AstroCore.openConsole();requestAnimationFrame(()=>requestAnimationFrame(()=>{document.querySelector('#astro-os-panel [data-tab="command-deck"]')?.click();window.AstroOSEngine?.run(selected[1]);}));return "On it. Pulling "+selected[1].replaceAll("_"," ")+", boss.";}
 const emergency=low.match(/^(?:run|start|show) (?:the )?(accident|breakdown|late return|theft concern|security|damage) (?:protocol|response)$/);
 if(emergency){const kind=emergency[1].replaceAll(" ","_");if(window.AstroCore?.openConsole)window.AstroCore.openConsole();requestAnimationFrame(()=>requestAnimationFrame(()=>{document.querySelector('#astro-os-panel [data-tab="command-deck"]')?.click();window.AstroFieldSystems?.run("emergency_protocol",{incident_type:kind});}));return "Preparing the "+emergency[1]+" response protocol, boss.";}
 return null;
}
if(typeof askAstro==="function"&&!window.__astro2AskWrapped){
 const original=askAstro;
 askAstro=async function(question){
  const q=String(question||"").trim();if(!q)return;
  const route=routeCommand(q);
  if(route&&owner()){astroMessages.push({role:"you",text:q},{role:"astro",text:"Opening "+route.replace(/^\w/,c=>c.toUpperCase())+", boss."});astroMessages=astroMessages.slice(-20);go(route);render();return;}
  const vc=voiceCommand(q);
  if(vc&&owner()){astroMessages.push({role:"you",text:q},{role:"astro",text:vc});astroMessages=astroMessages.slice(-20);render();if(astroVoiceEnabled)astroSpeak(vc);return;}
  if(/^(?:astro[, ]*)?(?:remind me to|remind me|create (?:a )?task(?: to)?|add (?:a )?task(?: to)?|schedule a reminder(?: to)?)\s+/i.test(q)){
   astroMessages.push({role:"you",text:q});astroMessages=astroMessages.slice(-20);render();if(await createAstroTask(q))return;
  }
  return original.apply(this,arguments);
 };window.__astro2AskWrapped=true;
}
let initiativeLastAt=0;
try{initiativeLastAt=Number(localStorage.getItem("mrAstro2LastWelcome")||0);}catch(_){}
function autonomousInitiative(reason){
 if(!owner()||prefs.autonomousInitiative!==true||typeof astroMessages==="undefined")return;
 const now=Date.now();
 if(now-initiativeLastAt<15*60*1000)return;
 initiativeLastAt=now;try{localStorage.setItem("mrAstro2LastWelcome",String(now));}catch(_){}
 const c=snapshot(),parts=["Welcome back, boss. Astro is online."];
 parts.push("Your "+c.workspace+" workspace is active; network is "+c.network+" and database status is "+c.database+".");
 if(c.alerts.length)parts.push("I can see "+c.alerts.length+" operational alert(s): "+c.alerts.slice(0,3).map(a=>a.title||a.detail||"Alert").join("; ")+".");
 if(c.openTasks.length)parts.push("You have "+c.openTasks.length+" open task(s)."+(c.openTasks[0]?.title?" Your next listed task is "+c.openTasks[0].title+".":""));
 if(c.security.feedLoaded&&(c.security.permanentBans||c.security.repeatedAttempts))parts.push("Security watch has "+c.security.permanentBans+" permanent ban record(s) and "+c.security.repeatedAttempts+" repeated-attempt fingerprint(s) to review.");
 if(!c.alerts.length&&!c.openTasks.length)parts.push("No operational alerts or open tasks are currently visible in the data I can access.");
 const message=parts.join(" ");
 astroMessages.push({role:"astro",text:message});astroMessages=astroMessages.slice(-20);
 try{render();if(astroVoiceEnabled&&typeof astroSpeak==="function")astroSpeak(message);}catch(e){console.warn("Astro initiative display failed",e);}
}
let securitySignature="",securityBaselineReady=false,securityBusy=false;
async function securityWatch(){
 if(!owner()||prefs.securityWatch!==true||securityBusy||typeof mrLoadSecurity!=="function")return;
 securityBusy=true;
 try{
  mrSecurityData=null;await mrLoadSecurity();const data=getSecurity();if(!data)return;
  const attempts=data.attempts||[],events=data.events||[];
  const signature=JSON.stringify({attempts:attempts.map(x=>[x.source_hash,x.attempt_count,x.permanently_banned_at]),events:events.slice(0,5).map(x=>[x.event_type,x.created_at])});
  if(securityBaselineReady&&signature!==securitySignature){
   const bans=attempts.filter(x=>!!x.permanently_banned_at),repeated=attempts.filter(x=>!x.permanently_banned_at&&Number(x.attempt_count)>=2);
   const msg=bans.length?"Security alert: the owner gate currently has "+bans.length+" permanent IP-fingerprint ban record(s). Review Security & Audit HQ, boss.":repeated.length?"Security watch: repeated failed-login activity is being recorded against "+repeated.length+" fingerprint(s). Review Security & Audit HQ, boss.":"";
   if(msg&&!astroMessages.some(x=>x.text===msg)){astroMessages.push({role:"astro",text:msg});astroMessages=astroMessages.slice(-20);render();if(astroVoiceEnabled)astroSpeak(msg);}
  }
  securitySignature=signature;securityBaselineReady=true;
 }catch(e){console.warn("Astro security monitor unavailable",e);}
 finally{securityBusy=false;contextPanel();}
}
let timer=null,refreshQueued=false;
function scheduleEnhance(){if(refreshQueued)return;refreshQueued=true;requestAnimationFrame(()=>{refreshQueued=false;if(owner())injectControls();});}
function start(){
 if(!owner())return;injectControls();autonomousInitiative("return");securityWatch();
 if(timer)clearInterval(timer);
 timer=setInterval(()=>{if(!owner()){clearInterval(timer);timer=null;return;}injectControls();securityWatch();},60000);
}
const observer=new MutationObserver(()=>scheduleEnhance());
function boot(){
 observer.observe(document.body,{childList:true,subtree:true});start();
 window.addEventListener("online",contextPanel);window.addEventListener("offline",contextPanel);
 window.addEventListener("hashchange",()=>{if(owner())start();});
 document.addEventListener("visibilitychange",()=>{if(document.hidden){window.__astro2HiddenAt=Date.now();}else if(owner()){if(Date.now()-(window.__astro2HiddenAt||0)>5*60*1000)autonomousInitiative("return");start();}});
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot,{once:true});else boot();
})();