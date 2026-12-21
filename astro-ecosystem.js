(function(){
"use strict";
if(window.__astroEcosystemInstalled)return;window.__astroEcosystemInstalled=true;
const STORE="mrAstroEcosystemV1",ACT="mrAstroActivityV1",APPROVALS="mrAstroApprovalsV1";
const read=(k,f)=>{try{return JSON.parse(localStorage.getItem(k)||"null")??f}catch(_){return f}};
const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch(_){return false}};
const state=read(STORE,{agent:"astro",desktopHint:false,lastInsightDay:"",notifications:false});
let activity=read(ACT,[]),approvals=read(APPROVALS,[]);
const owner=()=>{try{return typeof isAuthorizedOwner==="function"&&isAuthorizedOwner()&&mode==="owner"}catch(_){return false}};
const safe=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const log=(kind,detail)=>{activity.unshift({id:Date.now()+"-"+Math.random().toString(36).slice(2,7),at:new Date().toISOString(),kind,detail:String(detail).slice(0,400)});activity=activity.slice(0,80);write(ACT,activity)};
const data=()=>{let v=[],b=[],t=[],p=[],e=[],m=[],d=[];try{v=cars||[]}catch(_){}try{b=bookings||[]}catch(_){}try{t=mrTasks||[]}catch(_){}try{p=reservationPayments||[]}catch(_){}try{e=expenses||[]}catch(_){}try{m=maintenanceRecords||[]}catch(_){}try{d=vehicleDocuments||[]}catch(_){}return {v,b,t,p,e,m,d}};
const money=n=>"$"+Number(n||0).toLocaleString("en-US",{maximumFractionDigits:2});
const insights=()=>{
 const x=data(),now=new Date(),items=[];
 x.b.filter(b=>["confirmed","active"].includes(String(b.status).toLowerCase())&&b.returnISO&&new Date(b.returnISO)<now).forEach(b=>items.push({level:"critical",title:"Overdue return",detail:(b.name||"Vehicle")+" · scheduled return "+new Date(b.returnISO).toLocaleString(),target:"bookings"}));
 x.b.filter(b=>String(b.status).toLowerCase()==="pending"&&b.createdAt&&now-new Date(b.createdAt)>86400000).forEach(b=>items.push({level:"warning",title:"Reservation awaiting review",detail:(b.customer||"Customer")+" · pending over 24 hours",target:"bookings"}));
 x.v.filter(v=>String(v.status).toLowerCase()==="maintenance").forEach(v=>items.push({level:"warning",title:"Vehicle unavailable",detail:v.name+" · marked in maintenance",target:"fleet"}));
 x.t.filter(t=>["open","in_progress"].includes(String(t.status||"open"))&&t.due_at&&new Date(t.due_at)<now).forEach(t=>items.push({level:"critical",title:"Overdue owner task",detail:t.title,target:"operations"}));
 x.d.filter(q=>q.expires_on&&new Date(q.expires_on+"T23:59:59")<new Date(now.getTime()+30*86400000)).forEach(q=>items.push({level:"warning",title:"Document expiry approaching",detail:(q.document_type||"Vehicle document")+" · "+q.expires_on,target:"maintenance"}));
 x.m.filter(q=>q.next_service_date&&new Date(q.next_service_date+"T00:00:00")<new Date(now.getTime()+14*86400000)).forEach(q=>items.push({level:"warning",title:"Service due soon",detail:(q.service_type||"Vehicle service")+" · "+q.next_service_date,target:"maintenance"}));
 const rank={critical:0,warning:1,info:2};return items.sort((a,b)=>rank[a.level]-rank[b.level]).slice(0,30);
};
const fleetReport=()=>{const x=data(),total=x.v.length,available=x.v.filter(v=>v.status==="Available").length,rented=x.v.filter(v=>v.status==="Rented").length,service=x.v.filter(v=>v.status==="Maintenance").length;return {total,available,rented,service,utilization:total?Math.round(rented/total*100):0,vehicles:x.v.map(v=>({name:v.name,status:v.status,miles:v.miles,rate:v.rate}))}};
const financeReport=()=>{const x=data(),received=x.p.filter(p=>p.payment_status==="received"),rent=received.filter(p=>p.payment_kind==="rental").reduce((n,p)=>n+Number(p.amount||0),0),deposit=received.filter(p=>p.payment_kind==="deposit").reduce((n,p)=>n+Number(p.amount||0),0),refund=received.filter(p=>p.payment_kind==="refund").reduce((n,p)=>n+Number(p.amount||0),0),cost=x.e.reduce((n,e)=>n+Number(e.amount||0),0),month=new Date().toISOString().slice(0,7),monthRent=received.filter(p=>p.payment_kind==="rental"&&String(p.payment_date||p.received_at||"").slice(0,7)===month).reduce((n,p)=>n+Number(p.amount||0),0),monthCost=x.e.filter(e=>String(e.expense_date||"").slice(0,7)===month).reduce((n,e)=>n+Number(e.amount||0),0);return {rentalReceipts:rent,deposits:deposit,refunds:refund,expenses:cost,receiptsLessExpenses:rent-cost,monthRent,monthCost,monthReceiptsLessExpenses:monthRent-monthCost,note:"Based only on recorded received payments and saved expenses; not accounting profit or a forecast."}};
const agents={
astro:"You are Astro, the coordinating executive assistant. Combine verified business context, identify uncertainty, and recommend the next action.",
sentinel:"You are Sentinel, the security and risk analyst. Review only supplied security/operational evidence. Separate confirmed events from hypotheses. Never alter bans or access controls.",
atlas:"You are Atlas, the fleet operations analyst. Review availability, utilization, maintenance and vehicle readiness. Do not imply GPS/telematics exist.",
ledger:"You are Ledger, the financial analyst. Use only recorded payment and expense data. Distinguish receipts from profit; never fabricate forecasts.",
echo:"You are Echo, the customer communications specialist. Draft courteous customer messages for owner review; never send without approval.",
oracle:"You are Oracle, the business intelligence analyst. Find trends in supplied business data, state sample limitations, and propose measurable experiments."
};
function ask(text){if(typeof askAstro==="function")askAstro(text);else alert("Astro chat is not ready yet.");}
function cardButton(label,cmd){return '<button type="button" data-eco="'+safe(cmd)+'">'+safe(label)+'</button>'}
function render(){
 if(!owner())return;const root=document.getElementById("mrAstroFloat"),body=root?.querySelector(".maf-body");if(!body)return;
 let panel=body.querySelector(".astro-ecosystem");if(!panel){panel=document.createElement("section");panel.className="astro-ecosystem";const tools=body.querySelector(".astro2-tools");(tools||body).insertAdjacentElement("afterend",panel);}
 const f=fleetReport(),fin=financeReport(),ins=insights(),x=data();
 const agentOptions=Object.keys(agents).map(k=>'<option value="'+k+'" '+(state.agent===k?"selected":"")+'>'+k.charAt(0).toUpperCase()+k.slice(1)+'</option>').join("");
 panel.innerHTML='<div class="eco-head"><b>ASTRO ECOSYSTEM</b><span>OWNER SYSTEMS</span></div>'+
 '<div class="eco-tabs"><button data-tab="overview" class="active">OVERVIEW</button><button data-tab="agents">AI TEAM</button><button data-tab="activity">ACTIVITY</button><button data-tab="approvals">APPROVALS ('+approvals.filter(a=>a.status==="pending").length+')</button></div>'+
 '<div class="eco-view" data-view="overview"><div class="eco-grid"><div><small>FLEET</small><strong>'+f.total+'</strong><em>'+f.available+' ready · '+f.rented+' rented · '+f.service+' service</em></div><div><small>UTILIZATION</small><strong>'+f.utilization+'%</strong><em>Based on status labels</em></div><div><small>RENTAL RECEIPTS</small><strong>'+money(fin.rentalReceipts)+'</strong><em>Recorded received entries</em></div><div><small>RECEIPTS LESS COSTS</small><strong>'+money(fin.receiptsLessExpenses)+'</strong><em>Not accounting profit</em></div></div>'+
 '<h4>PREDICTIVE WATCHLIST · '+ins.length+'</h4>'+(ins.length?ins.slice(0,6).map(i=>'<div class="eco-item"><b>'+safe(i.title)+'</b><span>'+safe(i.detail)+'</span><button data-open="'+safe(i.target)+'">OPEN</button></div>').join(""):'<p class="eco-muted">No matching issues found in the currently loaded records.</p>')+
 '<h4>EXECUTIVE DESK</h4><div class="eco-actions">'+cardButton("DAILY AGENDA","agenda")+cardButton("FLEET REPORT","fleet")+cardButton("FINANCIAL REPORT","finance")+cardButton("PREPARE ACTION","prepare")+'</div>'+
 '<h4>DESKTOP COMPANION</h4><p class="eco-muted">Keyboard shortcut: Ctrl/⌘ + Shift + A to show or hide Astro. Install this website from your the browser install menu when supported.</p>'+cardButton("ENABLE DESKTOP NOTIFICATIONS","notify")+
 '</div>'+
 '<div class="eco-view hidden" data-view="agents"><p class="eco-muted">Choose a specialist. Each agent receives a defined role and only the relevant live business snapshot.</p><select data-agent>'+agentOptions+'</select><div class="eco-actions">'+cardButton("RUN SPECIALIST BRIEF","agent-run")+cardButton("ASK ASTRO TO COORDINATE","agent-coord")+'</div><p class="eco-muted">Sentinel · Atlas · Ledger · Echo · Oracle are specialist modes coordinated by Astro. These are prompt-based roles, not independent background services.</p></div>'+
 '<div class="eco-view hidden" data-view="activity"><p class="eco-muted">Local activity timeline on this device.</p>'+(activity.length?activity.slice(0,20).map(a=>'<div class="eco-item"><b>'+safe(a.kind)+'</b><span>'+safe(a.detail)+'</span><small>'+new Date(a.at).toLocaleString()+'</small></div>').join(""):'<p class="eco-muted">No recorded activity yet.</p>')+'</div>'+
 '<div class="eco-view hidden" data-view="approvals"><p class="eco-muted">Astro can prepare an action proposal here. You review it before any supported action is run. No automatic booking, payment, security or customer action is enabled.</p>'+(approvals.length?approvals.slice(0,15).map(a=>'<div class="eco-item"><b>'+safe(a.title)+'</b><span>'+safe(a.detail)+'</span><small>'+safe(a.status)+' · '+new Date(a.at).toLocaleString()+'</small>'+(a.status==="pending"?'<button data-approve="'+safe(a.id)+'">MARK REVIEWED</button>':'')+'</div>').join(""):'<p class="eco-muted">No pending proposals.</p>')+cardButton("CREATE ACTION PROPOSAL","prepare")+'</div>';
 panel.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>{panel.querySelectorAll("[data-tab]").forEach(x=>x.classList.toggle("active",x===b));panel.querySelectorAll("[data-view]").forEach(x=>x.classList.toggle("hidden",x.dataset.view!==b.dataset.tab));});
 panel.querySelector("[data-agent]")?.addEventListener("change",e=>{state.agent=e.target.value;write(STORE,state);});
 panel.querySelectorAll("[data-open]").forEach(b=>b.onclick=()=>{if(typeof go==="function")go(b.dataset.open);log("Navigation","Opened "+b.dataset.open+" from predictive watchlist.");});
 panel.querySelectorAll("[data-approve]").forEach(b=>b.onclick=()=>{const a=approvals.find(x=>x.id===b.dataset.approve);if(a){a.status="reviewed";a.reviewedAt=new Date().toISOString();write(APPROVALS,approvals);log("Proposal reviewed",a.title);render();}});
 panel.querySelectorAll("[data-eco]").forEach(b=>b.onclick=()=>handle(b.dataset.eco));
}
function handle(cmd){
 const x=data(),f=fleetReport(),fin=financeReport();
 if(cmd==="agenda"){if(typeof mrLoadTasks==="function"&&!mrTasksLoaded)mrLoadTasks().then(()=>ask("Prepare my executive agenda for today using the currently loaded reservations, fleet alerts, maintenance records, document expiries and owner tasks. Identify deadlines and uncertainty."));else ask("Prepare my executive agenda for today using current reservations, fleet alerts, maintenance records, document expiries and owner tasks.");log("Executive agenda","Requested daily agenda.");}
 if(cmd==="fleet"){ask("Prepare a fleet intelligence report from these live status figures: "+JSON.stringify(f)+". Include availability, utilization, maintenance risks and data limitations. No GPS is connected.");log("Fleet intelligence","Generated fleet report.");}
 if(cmd==="finance"){ask("Prepare a financial intelligence report using these recorded figures: "+JSON.stringify(fin)+". Explain receipts, deposits, refunds, expenses and month-to-date receipts less expenses. Do not call this net profit or invent a forecast.");log("Financial intelligence","Generated financial report.");}
 if(cmd==="agent-run"){const role=state.agent||"astro",snap=role==="atlas"?f:role==="ledger"?fin:role==="oracle"?{fleet:f,finance:fin,alerts:insights()}:role==="sentinel"?{alerts:insights(),security:window.astroEnvironmentSnapshot?.().security||{}}:{tasks:x.t.slice(0,20),reservations:x.b.slice(0,20)};ask(agents[role]+"\\n\\nAnalyze this current business snapshot:\\n"+JSON.stringify(snap)+"\\nGive a concise report, distinguish verified data from unknowns, and suggest next steps. Do not execute actions.");log("Specialist agent",role+" generated a report.");}
 if(cmd==="agent-coord"){ask("Act as the lead coordinator. Delegate conceptually to Sentinel (security), Atlas (fleet), Ledger (financials), Echo (customer drafts), and Oracle (business intelligence). Use this snapshot: "+JSON.stringify({fleet:f,finance:fin,alerts:insights(),tasks:x.t.slice(0,15)})+". Return one prioritized executive report. These are specialist reasoning roles, not independent agents.");log("AI team","Requested coordinated report.");}
 if(cmd==="prepare"){const title=prompt("What action should Astro prepare for your review?");if(!title)return;const detail=prompt("Add context or intended outcome (optional):")||"No extra details.";approvals.unshift({id:Date.now().toString(36),title:title.slice(0,140),detail:detail.slice(0,500),status:"pending",at:new Date().toISOString()});approvals=approvals.slice(0,50);write(APPROVALS,approvals);log("Action proposed",title);render();}
 if(cmd==="notify"){if(!("Notification"in window)){alert("This browser does not support desktop notifications.");return;}Notification.requestPermission().then(p=>{state.notifications=p==="granted";write(STORE,state);if(state.notifications)new Notification("Astro is online",{body:"Desktop notifications are enabled for this browser."});log("Notifications",p==="granted"?"Permission granted":"Permission "+p);});}
}
function proactive(){
 if(!owner())return;try{if(typeof databaseLoaded!=="undefined"&&!databaseLoaded)return}catch(_){}const day=new Date().toISOString().slice(0,10);if(state.lastInsightDay===day)return;
 const list=insights();if(!list.length){state.lastInsightDay=day;write(STORE,state);return;}
 state.lastInsightDay=day;write(STORE,state);
 const critical=list.filter(x=>x.level==="critical"),warn=list.filter(x=>x.level==="warning");
 const msg="Autonomous operations scan, boss: I found "+critical.length+" critical and "+warn.length+" warning item(s) in the loaded records. "+list.slice(0,4).map(x=>x.title+": "+x.detail).join("; ")+". I've added them to the Astro watchlist; no operational changes were made.";
 log("Autonomous scan",msg);
 if(state.notifications&&"Notification"in window&&Notification.permission==="granted"){try{new Notification("Astro operations watch",{body:msg.slice(0,220)})}catch(_){}}if(typeof astroMessages!=="undefined"){astroMessages.push({role:"astro",text:msg});astroMessages=astroMessages.slice(-20);if(typeof render==="function")render();if(typeof astroVoiceEnabled!=="undefined"&&astroVoiceEnabled&&typeof astroSpeak==="function")astroSpeak(msg);}
}
function injectCss(){if(document.getElementById("astro-eco-css"))return;const s=document.createElement("style");s.id="astro-eco-css";s.textContent=
"#mrAstroFloat .astro-ecosystem{margin:10px 0;border:1px solid #355a7c;border-radius:12px;background:linear-gradient(145deg,#071728f5,#050c16f5);color:#e8f5ff;padding:10px;font-size:10px;max-height:390px;overflow:auto}"+
"#mrAstroFloat .eco-head{display:flex;justify-content:space-between;letter-spacing:.13em;color:#a9d8ff;font-size:10px;margin-bottom:9px}#mrAstroFloat .eco-head span{color:#6799bd;font-size:8px}"+
"#mrAstroFloat .eco-tabs{display:flex;gap:4px;overflow:auto;margin-bottom:9px}#mrAstroFloat .eco-tabs button,#mrAstroFloat .eco-actions button,#mrAstroFloat .eco-item button{background:#0d2740;border:1px solid #315d82;border-radius:6px;color:#d8efff;padding:7px;font-size:8px;font-weight:800;white-space:nowrap}#mrAstroFloat .eco-tabs button.active{background:#17456b;border-color:#70baff}"+
"#mrAstroFloat .eco-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px}#mrAstroFloat .eco-grid>div{background:#0a1b2c;border:1px solid #23415d;border-radius:7px;padding:8px;min-width:0}#mrAstroFloat .eco-grid small,#mrAstroFloat .eco-grid em{display:block;color:#87aeca;font-size:8px;font-style:normal}#mrAstroFloat .eco-grid strong{display:block;font-size:18px;margin:3px 0}"+
"#mrAstroFloat .eco-ecosystem h4,#mrAstroFloat .astro-ecosystem h4{font-size:9px;letter-spacing:.12em;color:#9bcdf3;margin:12px 0 6px}#mrAstroFloat .eco-item{display:grid;grid-template-columns:1fr auto;gap:3px 7px;padding:7px 0;border-bottom:1px solid #19334a}#mrAstroFloat .eco-item b{font-size:9px}#mrAstroFloat .eco-item span,#mrAstroFloat .eco-item small{grid-column:1;color:#8daec8;font-size:8px}#mrAstroFloat .eco-item button{grid-column:2;grid-row:1/3}#mrAstroFloat .eco-muted{color:#8daec8;font-size:9px;line-height:1.5}#mrAstroFloat .eco-actions{display:flex;gap:5px;flex-wrap:wrap}#mrAstroFloat .eco-view select{width:100%;background:#081a2b;color:white;border:1px solid #315d82;border-radius:7px;padding:9px}#mrAstroFloat .eco-view.hidden{display:none!important}";
 document.head.appendChild(s);
}
function boot(){injectCss();const root=document.getElementById("mrAstroFloat");if(root){render();new MutationObserver(()=>{if(owner()&&!root.querySelector(".astro-ecosystem"))render()}).observe(root,{childList:true,subtree:true});}if(owner()){render();proactive();}}
window.astroEcosystemSnapshot=()=>({fleet:fleetReport(),finance:financeReport(),insights:insights(),activity:activity.slice(0,30),pendingApprovals:approvals.filter(a=>a.status==="pending")});
window.astroEcosystemLog=log;
document.addEventListener("keydown",e=>{if(!owner()||!(e.ctrlKey||e.metaKey)||!e.shiftKey||e.key.toLowerCase()!=="a")return;e.preventDefault();const root=document.getElementById("mrAstroFloat");if(root){root.classList.toggle("eco-shortcut-open");const trigger=root.querySelector(".maf-launch,.maf-min");if(trigger)trigger.click();else root.scrollIntoView({behavior:"smooth",block:"center"});}});
window.addEventListener("online",()=>{if(owner())log("Connectivity","Browser came online.");});
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot,{once:true});else boot();
const observer=new MutationObserver(()=>{if(owner()&&!document.querySelector("#mrAstroFloat .astro-ecosystem")){injectCss();render();}});
if(document.body)observer.observe(document.body,{childList:true,subtree:true});
setInterval(()=>{if(owner()){render();proactive();}},60000);
})();
