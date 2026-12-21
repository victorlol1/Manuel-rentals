(function(){
"use strict";
if(window.__mrAstroExternalAgentHub)return;window.__mrAstroExternalAgentHub=true;
const $=(s,r=document)=>r.querySelector(s);
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const client=()=>{if(!window.supabaseClient)throw Error("Supabase client is not ready.");if(typeof window.isAuthorizedOwner==="function"&&!window.isAuthorizedOwner())throw Error("Owner access required.");return window.supabaseClient;};
let agents=[],busy=false,notice="";
function host(){return $("#aec-extra-content");}
function statusLabel(a){return a.status==="paused"?"PAUSED":a.status==="ready_for_test"?"READY FOR TEST":"DRAFT";}
function render(){
 const h=host();if(!h||!document.querySelector(".aec-shell"))return;
 const ready=agents.filter(a=>a.status==="ready_for_test").length;
 h.innerHTML='<div class="aec-grid" style="grid-template-columns:repeat(3,minmax(0,1fr))">'+
 '<article class="aec-card"><div class="aec-muted">REGISTERED AGENTS</div><div class="aec-stat">'+agents.length+'</div><div class="aec-muted">Owner-managed entries</div></article>'+
 '<article class="aec-card"><div class="aec-muted">READY FOR TEST</div><div class="aec-stat">'+ready+'</div><div class="aec-muted">Configured, not yet verified</div></article>'+
 '<article class="aec-card"><div class="aec-muted">VERIFIED CONNECTIONS</div><div class="aec-stat">'+agents.filter(a=>a.connection_status==="verified").length+'</div><div class="aec-muted">Only real handshake tests count</div></article></div>'+
 '<div class="aec-grid" style="grid-template-columns:minmax(0,1fr) minmax(0,1fr);margin-top:12px">'+
 '<article class="aec-card"><h3>Register an external agent</h3><p class="aec-muted">Add an agent from any compatible provider or one you build yourself. Registration does not connect to or execute the agent.</p>'+
 '<form id="aex-external-agent-form" class="aec-form">'+
 '<input name="name" required maxlength="120" placeholder="Agent name">'+
 '<input name="provider" maxlength="80" placeholder="Provider / builder (e.g. Custom, OpenAI, Anthropic)">'+
 '<select name="protocol"><option value="rest">REST API</option><option value="webhook">Webhook</option><option value="mcp">MCP</option><option value="a2a">Agent-to-Agent (A2A)</option><option value="custom">Other / custom adapter</option></select>'+
 '<input name="endpoint" type="url" placeholder="HTTPS endpoint (optional while drafting)">'+
 '<textarea name="description" maxlength="2000" placeholder="What is this agent responsible for?"></textarea>'+
 '<input name="capabilities" maxlength="800" placeholder="Capabilities, comma separated (research, forecasting, etc.)">'+
 '<select name="permission"><option value="read_only">Read-only</option><option value="draft_only">Draft creation only</option><option value="custom_minimal">Custom minimal permissions (review required)</option></select>'+
 '<button class="aec-btn" type="submit" '+(busy?"disabled":"")+'>REGISTER AGENT</button></form></article>'+
 '<article class="aec-card"><h3>Universal connection gateway</h3><p class="aec-muted">Designed for provider-neutral adapters, capability discovery, mission delegation, response validation, audit trails and usage tracking.</p>'+
 '<div class="aec-item"><b>Supported connection types</b><p class="aec-muted">REST · Webhooks · MCP · A2A · Custom adapters</p></div>'+
 '<div class="aec-item"><b>Credential handling</b><p class="aec-muted">No API keys or bearer tokens are stored in this browser registry. Credentials will be added later through a server-side secret vault.</p></div>'+
 '<div class="aec-item"><b>Current release boundary</b><p class="aec-muted">Registry and permission profiles are live. Handshake testing, capability discovery and external task execution are not enabled yet.</p></div></article></div>'+
 '<div class="aec-card" style="margin-top:12px"><div class="aec-row"><h3>External agent registry</h3><button type="button" class="aec-btn secondary" id="aex-external-refresh">REFRESH</button></div>'+
 (notice?'<div class="aec-notice">'+esc(notice)+'</div>':"")+
 (agents.length?agents.map(a=>'<div class="aec-item"><div class="aec-row"><div><b>'+esc(a.name)+'</b><div class="aec-muted">'+esc(a.provider||"Custom")+' · '+esc(String(a.protocol||"custom").toUpperCase())+'</div></div><span class="aec-pill">'+statusLabel(a)+'</span></div>'+
 '<p class="aec-muted">'+esc(a.description||"No description provided.")+'</p>'+
 '<p class="aec-muted">Endpoint: '+esc(a.endpoint_url||"Not added")+'</p>'+
 '<p class="aec-muted">Capabilities: '+esc((a.capabilities||[]).join(", ")||"Not defined")+'</p>'+
 '<p class="aec-muted">Permissions: '+esc(a.permission_profile||"read_only")+' · Connection: '+esc(a.connection_status||"not_tested")+'</p>'+
 '<div style="display:flex;gap:7px;flex-wrap:wrap">'+
 (a.status==="paused"?'<button class="aec-btn secondary" data-aex-ext-action="draft" data-id="'+esc(a.id)+'">UNPAUSE AS DRAFT</button>':'<button class="aec-btn secondary" data-aex-ext-action="pause" data-id="'+esc(a.id)+'">PAUSE</button>')+
 (a.status==="ready_for_test"?'<button class="aec-btn secondary" disabled>AWAITING GATEWAY TEST</button>':'<button class="aec-btn" data-aex-ext-action="ready" data-id="'+esc(a.id)+'" '+(!a.endpoint_url?"disabled":"")+'>MARK READY FOR TEST</button>')+
 '</div></div>').join(""):'<div class="aec-empty">No external agents registered yet. Add your first agent above.</div>')+
 '<div class="aec-note">Security: an external agent never receives direct database credentials. A future gateway will proxy only explicitly allowed capabilities, validate outbound destinations, apply timeouts and rate limits, and log every delegation. "Ready for test" is not the same as connected.</div></div>';
}
async function load(){
 const {data,error}=await client().from("astro_external_agents").select("*").order("created_at",{ascending:false}).limit(100);
 if(error)throw error;agents=data||[];render();
}
function inject(){
 const original=window.astroEcosystemPage;if(typeof original!=="function"||original.__externalHubWrapped)return;
 const wrapped=function(){let html=original();const tab='<button type="button" data-aec-extra="external" class="aec-extra-tab" style="flex:0 0 auto;border:1px solid #304154;background:#121c28;color:#aebdcb;border-radius:9px;padding:9px 12px;font-size:11px;font-weight:700">External Agent Hub</button>';
 html=html.replace('</div><div id="aec-extra-notice"',tab+'</div><div id="aec-extra-notice"');
 return html;};wrapped.__externalHubWrapped=true;window.astroEcosystemPage=wrapped;
}
document.addEventListener("click",async e=>{
 const tab=e.target.closest('[data-aec-extra="external"]');
 if(tab){notice="";try{await load();}catch(err){notice="Could not load external agent registry: "+err.message;render();}return;}
 if(e.target.closest("#aex-external-refresh")){try{await load();notice="Registry refreshed.";render();}catch(err){notice=err.message;render();}return;}
 const action=e.target.closest("[data-aex-ext-action]");if(action){action.disabled=true;const a=agents.find(x=>x.id===action.dataset.id);if(!a)return;
 try{
  const next=action.dataset.aexExtAction;
  const patch=next==="pause"?{status:"paused"}:next==="ready"?{status:"ready_for_test",connection_status:"not_tested"}:{status:"draft"};
  const {error}=await client().from("astro_external_agents").update({...patch,updated_at:new Date().toISOString()}).eq("id",a.id);
  if(error)throw error;notice=next==="ready"?"Marked ready for a future connection test. No endpoint was contacted.":"Agent status updated.";await load();
 }catch(err){notice="Update failed: "+err.message;render();}finally{action.disabled=false;}
 }
});
document.addEventListener("submit",async e=>{
 const f=e.target;if(f.id!=="aex-external-agent-form")return;e.preventDefault();const b=f.querySelector("button");b.disabled=true;
 try{
  const fd=new FormData(f),endpoint=String(fd.get("endpoint")||"").trim();
  if(endpoint){const u=new URL(endpoint);if(u.protocol!=="https:")throw Error("Use an HTTPS endpoint. HTTP endpoints are not accepted.");if(["localhost","127.0.0.1","0.0.0.0","::1"].includes(u.hostname.toLowerCase()))throw Error("Localhost endpoints are not accepted.");}
  const caps=String(fd.get("capabilities")||"").split(",").map(x=>x.trim()).filter(Boolean).slice(0,30);
  const {data:userData,error:userError}=await client().auth.getUser();if(userError||!userData?.user?.id)throw Error("Owner session unavailable.");
  const {error}=await client().from("astro_external_agents").insert({owner_id:userData.user.id,name:String(fd.get("name")).trim(),provider:String(fd.get("provider")||"custom").trim()||"custom",protocol:fd.get("protocol"),endpoint_url:endpoint||null,description:String(fd.get("description")||"").trim(),capabilities:caps,permission_profile:fd.get("permission"),status:"draft",connection_status:"not_tested"});
  if(error)throw error;f.reset();notice="Agent registered as a draft. No external connection or task execution has occurred.";await load();
 }catch(err){notice="Registration failed: "+err.message;render();}finally{b.disabled=false;}
});
const ready=()=>inject();
document.addEventListener("DOMContentLoaded",ready);
const priorGo=window.go;if(typeof priorGo==="function"&&!priorGo.__externalHubGo){const wrapped=function(p){const r=priorGo.apply(this,arguments);if(p==="astroecosystem"){inject();}return r;};wrapped.__externalHubGo=true;window.go=wrapped;}
setTimeout(inject,0);
})();