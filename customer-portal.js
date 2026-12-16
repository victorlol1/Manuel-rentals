/* MANUEL RENTALS — CUSTOMER PORTAL EXPANSION
   Customer-only presentation layer. Existing Supabase booking RPC and owner routes
   remain the source of truth; no customer-side owner data or payment credentials. */
(function(){
  "use strict";
  const portalPages = ["home","browse","mybookings","payments","documents","handoff","account","contact","faq","rentalinfo","policies"];
  const baseTabs = tabs;
  const baseRender = render;
  let mrSelectedPickup = "";
  let mrSelectedReturn = "";
  let mrAccount = {};
  try { mrAccount = JSON.parse(localStorage.getItem("mr_customer_account") || "{}") || {}; } catch (_) {}
  const safe = value => customerEscape(value == null ? "" : String(value));
  const todayISO = () => {
    const d = new Date(Date.now() - new Date().getTimezoneOffset()*60000);
    return d.toISOString().slice(0,10);
  };
  const customerNav = [
    ["home","⌂","Home"],["browse","⌕","Browse fleet"],["mybookings","▤","My rentals"],
    ["payments","$","Payments"],["documents","▧","Documents"],["handoff","↔","Pickup & return"],
    ["account","◉","My account"],["contact","✉","Support"],["faq","?","FAQs"],["policies","§","Policies"]
  ];
  tabs = function(){
    if(mode !== "customer"){ baseTabs(); return; }
    nav.innerHTML = customerNav.map(([id,icon,label]) =>
      '<button type="button" class="'+(page===id?"active":"")+'" data-page="'+id+'"><b>'+icon+'</b>'+label+'</button>'
    ).join("");
    nav.querySelectorAll("[data-page]").forEach(button => button.onclick = () => go(button.dataset.page));
  };
  function dashboard(){
    const requests = Array.isArray(customerBookings) ? customerBookings.slice().reverse() : [];
    const active = requests.find(x => ["confirmed","active"].includes(String(x.status).toLowerCase()));
    const featured = (customerFleet||[]).filter(x=>x.status==="Available").slice(0,3);
    return '<section class="mr-welcome"><div class="mr-welcome-copy"><div class="mr-overline"><span></span> YOUR MANUEL RENTALS ACCOUNT</div><h1>Your next drive<br><em>starts here.</em></h1><p>Explore the fleet, send a rental request, and keep your trip details together in one place.</p><button class="mr-primary-cta" data-go="browse">Explore the fleet ↗</button><div class="mr-trust-row"><span>✦ Private rentals</span><span>✦ Owner-confirmed bookings</span></div></div><div class="mr-welcome-art" aria-hidden="true"><div class="mr-art-glow"></div><div class="mr-art-ring"></div><div class="mr-art-word">MR<span>.</span></div><div class="mr-art-caption">YOUR DRIVE. YOUR WAY.</div><div class="mr-art-line"></div></div><div class="mr-hero-index"><span>01</span> / CUSTOMER PORTAL</div></section>'+
    '<section class="mr-promise-strip"><div><b>01</b><span>Choose a vehicle</span></div><div><b>02</b><span>Request your dates</span></div><div><b>03</b><span>Receive confirmation</span></div></section>'+
    '<section class="mr-portal-grid"><article class="mr-portal-card"><small>YOUR RENTAL ACTIVITY</small><strong>'+requests.length+'</strong><span>Requests saved on this device</span><button data-go="mybookings">View my rentals ↗</button></article><article class="mr-portal-card"><small>YOUR CURRENT TRIP</small><strong class="mr-portal-word">'+(active?safe(active.name):"No active rental")+'</strong><span>'+(active?"Check your request status and trip dates.":"Your confirmed rentals will appear in your request history.")+'</span><button data-go="mybookings">Manage requests ↗</button></article><article class="mr-portal-card"><small>NEED A HAND?</small><strong class="mr-portal-word">We're here.</strong><span>Ask about a vehicle, booking, pickup, or return.</span><button data-go="contact">Contact support ↗</button></article></section>'+
    '<section class="mr-fleet-section"><div class="mr-section-heading"><div><div class="mr-overline">THE COLLECTION</div><h2>Explore the <em>fleet.</em></h2><p>Vehicles currently listed as available to request.</p></div><button class="mr-text-btn" data-go="browse">View all ↗</button></div>'+
    (featured.length?'<div class="mr-car-grid">'+featured.map(c=>'<article class="mr-car-card"><div class="mr-car-photo">'+(c.photoUrl?'<img src="'+safe(c.photoUrl)+'" alt="'+safe(c.name)+'" loading="lazy">':'<div class="mr-car-placeholder"><span>✦</span><small>MANUEL RENTALS</small></div>')+'<span class="mr-available"><i></i> Available to request</span></div><div class="mr-car-info"><div class="mr-car-kicker">'+safe(c.year||"")+' '+safe(c.make||"")+'</div><h3>'+safe(c.name)+'</h3><div class="mr-car-bottom"><div class="mr-price"><strong>'+money(c.rate)+'</strong><span>/ day</span></div><div class="mr-car-actions"><button class="mr-details-btn" data-details="'+safe(c.id)+'">Details</button><button class="mr-book-btn" data-book="'+safe(c.id)+'">Request ↗</button></div></div></div></article>').join("")+'</div>':'<div class="mr-empty"><h3>Fleet listings are loading.</h3><p>Check back shortly for available vehicles.</p></div>')+'</section>'+
    '<section class="mr-portal-info"><div><div class="mr-overline">A CLEAR RENTAL PROCESS</div><h2>Good trips start with clear details.</h2><p>Every request is reviewed by the MANUEL RENTALS team. Your dates and vehicle are not confirmed until the owner approves the request and shares the final terms.</p><div class="actions"><button class="mr-details-btn" data-go="rentalinfo">How rentals work</button><button class="mr-details-btn" data-go="policies">Read policies</button></div></div></section>'+
    '<footer class="mr-footer"><div class="mr-footer-brand">MANUEL <span>RENTALS</span></div><p>Private vehicle rentals · Philadelphia, Pennsylvania</p><div class="mr-footer-nav"><button data-go="faq">FAQs</button><button data-go="policies">Terms & privacy</button><button data-go="contact">Support</button></div></footer>';
  }
  function paymentsPage(){
    return '<section class="mr-subpage-head"><div class="mr-overline">PAYMENTS & BILLING</div><h1>Clear terms.<br><em>No surprises.</em></h1><p>Review the payment process for your rental. This portal does not collect or store payment card details.</p></section>'+
    '<section class="mr-portal-info"><div class="mr-overline">BEFORE YOU PAY</div><h2>Wait for your approved quote.</h2><p>Submitting a vehicle request does not create a payment obligation. If your dates are approved, the owner will provide the final rental price, any applicable deposit or fees, accepted payment method, and due dates in writing.</p><ul><li>Daily prices shown on vehicle listings are base rates only.</li><li>Taxes, deposits, insurance, mileage terms, and additional fees must be disclosed before you agree.</li><li>Only use payment instructions confirmed directly by MANUEL RENTALS.</li><li>Never send full card numbers, security codes, passwords, or bank login details through this website.</li></ul></section>'+
    '<section class="mr-portal-info"><div class="mr-overline">PAYMENT STATUS</div><h2>Have a question about a charge?</h2><p>Contact the team with your request reference. A payment history or live balance will appear here only after secure customer billing access is implemented.</p><button class="mr-submit-btn" data-go="contact">Ask about a payment ↗</button></section>';
  }
  function documentsPage(){
    return '<section class="mr-subpage-head"><div class="mr-overline">YOUR RENTAL DOCUMENTS</div><h1>Everything<br><em>in writing.</em></h1><p>Rental agreements, receipts, and trip instructions should be easy to find and understand.</p></section>'+
    '<section class="mr-portal-info"><div class="mr-overline">AGREEMENTS & RECEIPTS</div><h2>Shared after approval.</h2><p>When a rental is approved, the owner will provide the agreement and any required documents through the confirmed rental process. Signed agreements and receipts are not currently available for self-service download in this public portal.</p><ul><li>Read the full agreement before accepting.</li><li>Keep a copy of your signed agreement and payment receipts.</li><li>Ask the team to resend a missing document using your request reference.</li></ul></section>'+
    '<section class="mr-note-card"><strong>Protect your identity.</strong><p>This public page does not accept driver's license images, identity documents, Social Security numbers, or other sensitive uploads. Use only a secure document-sharing method explicitly provided by the company.</p></section>'+
    '<button class="mr-submit-btn" data-go="contact">Request a document ↗</button>';
  }
  function handoffPage(){
    return '<section class="mr-subpage-head"><div class="mr-overline">PICKUP & RETURN</div><h1>Start right.<br><em>Return right.</em></h1><p>A clear handoff protects both you and the vehicle.</p></section>'+
    '<div class="mr-info-steps"><article><span>01 / BEFORE PICKUP</span><h2>Confirm the details</h2><p>Wait for the owner to confirm the pickup location, time, required documents, payment arrangements, and any vehicle-specific instructions.</p></article><article><span>02 / WALKAROUND</span><h2>Inspect together</h2><p>Review the vehicle exterior, interior, tires, fuel level, and mileage. Point out existing marks or damage and make sure they are recorded before leaving.</p></article><article><span>03 / DURING THE RENTAL</span><h2>Keep the team informed</h2><p>Contact MANUEL RENTALS promptly about a warning light, accident, damage, breakdown, or any change to your return plans.</p></article><article><span>04 / RETURN</span><h2>Complete the return check</h2><p>Return the vehicle at the agreed time and location. Review condition, fuel, mileage, keys, and personal belongings with the owner and request confirmation of return.</p></article></div>'+
    '<section class="mr-portal-info"><div class="mr-overline">NEED TO CHANGE YOUR RETURN?</div><h2>Contact the team before your return time.</h2><p>Extension requests are subject to availability and owner approval. Do not assume an extension is approved until you receive confirmation.</p><button class="mr-submit-btn" data-go="contact">Request a change ↗</button></section>';
  }
  function accountPage(){
    return '<section class="mr-subpage-head"><div class="mr-overline">YOUR DETAILS</div><h1>My <em>account.</em></h1><p>Keep your contact details ready for your next rental request.</p></section>'+
    '<section class="mr-contact-card"><form id="mrCustomerAccountForm" class="mr-contact-form"><label>Full name<input name="name" maxlength="120" autocomplete="name" value="'+safe(mrAccount.name)+'" placeholder="Your full name"></label><label>Phone number<input name="phone" type="tel" maxlength="24" autocomplete="tel" value="'+safe(mrAccount.phone)+'" placeholder="Best number to reach you"></label><label class="mr-contact-wide">Email address<input name="email" type="email" maxlength="254" autocomplete="email" value="'+safe(mrAccount.email)+'" placeholder="you@example.com"></label><div class="mr-form-note mr-contact-wide">These convenience details are saved only in this browser on this device. They are not a verified account and are not synced to other devices.</div><div id="mrAccountMessage" class="mr-form-message mr-contact-wide" role="status" aria-live="polite"></div><button class="mr-submit-btn mr-contact-wide" type="submit">Save my details ↗</button></form></section>'+
    '<section class="mr-note-card"><strong>Account security</strong><p>There is no customer password or sign-in account in this version. Request lookup is protected by the full request reference and matching phone number.</p></section>';
  }
  function addAvailabilitySearch(){
    const fleet = document.getElementById("mrFleet");
    if(!fleet || fleet.querySelector("#mrDateSearch")) return;
    const section=document.createElement("section");
    section.id="mrDateSearch";
    section.className="mr-date-search";
    section.innerHTML='<div><div class="mr-overline">PLAN YOUR TRIP</div><h2>When do you need a vehicle?</h2><p>Choose your dates before requesting. The team will confirm availability.</p></div><form id="mrDateSearchForm"><label>Pickup<input type="date" name="pickup" min="'+todayISO()+'" value="'+safe(mrSelectedPickup)+'" required></label><label>Return<input type="date" name="returned" min="'+todayISO()+'" value="'+safe(mrSelectedReturn)+'" required></label><button type="submit">Use these dates ↗</button></form><small>Dates are a request only and do not hold a vehicle or guarantee availability.</small>';
    const controls=fleet.querySelector(".mr-controls");
    if(controls) fleet.insertBefore(section,controls); else fleet.prepend(section);
    const form=section.querySelector("form");
    form.onsubmit=e=>{
      e.preventDefault();
      const p=form.elements.pickup.value,r=form.elements.returned.value;
      if(!p||!r||r<=p){section.querySelector("small").textContent="Choose a return date after your pickup date.";return;}
      mrSelectedPickup=p;mrSelectedReturn=r;
      section.querySelector("small").textContent="Dates saved for your next request. The owner will confirm availability.";
    };
    form.elements.pickup.onchange=()=>{form.elements.returned.min=form.elements.pickup.value||todayISO();};
  }
  function attachCustomerActions(){
    app.querySelectorAll("[data-go]").forEach(b=>b.onclick=()=>go(b.dataset.go));
    app.querySelectorAll("[data-details]").forEach(b=>b.onclick=()=>createVehicleDetails(b.dataset.details));
    app.querySelectorAll("[data-book]").forEach(b=>b.onclick=()=>createPreviewBooking(b.dataset.book));
    const form=document.getElementById("mrCustomerAccountForm");
    if(form) form.onsubmit=e=>{
      e.preventDefault();
      mrAccount={name:String(form.elements.name.value||"").trim(),phone:String(form.elements.phone.value||"").trim(),email:String(form.elements.email.value||"").trim()};
      try{localStorage.setItem("mr_customer_account",JSON.stringify(mrAccount));}catch(_){}
      const msg=document.getElementById("mrAccountMessage");
      if(msg){msg.textContent="Saved on this device.";msg.classList.add("visible");}
    };
  }
  render = function(){
    if(mode!=="customer" || !portalPages.includes(page)){baseRender();return;}
    document.body.classList.remove("owner-mode");
    document.body.classList.add("customer-mode");
    document.getElementById("modeLabel").textContent="CUSTOMER VIEW";
    tabs();
    if(page==="home") app.innerHTML=dashboard();
    else if(page==="payments") app.innerHTML=paymentsPage();
    else if(page==="documents") app.innerHTML=documentsPage();
    else if(page==="handoff") app.innerHTML=handoffPage();
    else if(page==="account") app.innerHTML=accountPage();
    else {baseRender(); if(page==="browse") addAvailabilitySearch(); attachCustomerActions(); return;}
    attachCustomerActions();
  };
  const originalBooking=createPreviewBooking;
  createPreviewBooking=function(id){
    originalBooking(id);
    const overlay=document.querySelector(".mr-modal-backdrop");
    const form=overlay?.querySelector("#mrCustomerBookingForm");
    if(!form)return;
    if(mrSelectedPickup){form.elements.pickup.value=mrSelectedPickup;form.elements.pickup.dispatchEvent(new Event("change",{bubbles:true}));}
    if(mrSelectedReturn){form.elements.return.value=mrSelectedReturn;form.elements.return.dispatchEvent(new Event("change",{bubbles:true}));}
    if(mrAccount.name)form.elements.name.value=mrAccount.name;
    if(mrAccount.phone)form.elements.phone.value=mrAccount.phone;
    if(mrAccount.email)form.elements.email.value=mrAccount.email;
  };
  const style=document.createElement("style");
  style.textContent='.mr-portal-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:22px 0}.mr-portal-card,.mr-portal-info{border:1px solid #44372f;border-radius:14px;background:linear-gradient(145deg,#191615,#101216);padding:19px;min-width:0}.mr-portal-card small,.mr-portal-card strong,.mr-portal-card span{display:block}.mr-portal-card small{font-size:9px;letter-spacing:.14em;color:#c9a27d}.mr-portal-card strong{font-size:26px;margin:12px 0 5px;overflow-wrap:anywhere}.mr-portal-card .mr-portal-word{font-size:17px}.mr-portal-card span{font-size:11px;color:#aaa1a0;min-height:32px}.mr-portal-card button{margin-top:12px;border:0;background:transparent;color:#e4bd96;padding:0;font-size:10px;font-weight:800}.mr-portal-info{margin:18px 0;color:#e9e3dc;line-height:1.7}.mr-portal-info h2{font-size:22px;margin:8px 0}.mr-portal-info p,.mr-portal-info li{font-size:12px;color:#b9b0aa}.mr-portal-info ul{padding-left:19px}.mr-date-search{display:grid;grid-template-columns:1fr 1.2fr;gap:14px;align-items:end;margin:14px 0 17px;padding:17px;border:1px solid #554333;border-radius:13px;background:linear-gradient(130deg,#1b1715,#111317)}.mr-date-search h2{font-size:18px;margin:5px 0}.mr-date-search p,.mr-date-search>small{font-size:10px;color:#a99d94}.mr-date-search form{display:grid;grid-template-columns:1fr 1fr auto;gap:8px;align-items:end}.mr-date-search label{display:grid;gap:5px;color:#d2c2b4;font-size:9px}.mr-date-search input{min-width:0;width:100%;min-height:42px;padding:9px;border:1px solid #55483e;border-radius:6px;background:#0b0d10;color:#f5f2ed}.mr-date-search form button{min-height:42px;border:0;border-radius:6px;padding:9px 12px;background:#d2a578;color:#17110c;font-size:10px;font-weight:850}.mr-date-search>small{grid-column:1/-1}.mr-portal-info .mr-submit-btn{display:inline-block;width:auto;text-decoration:none}@media(max-width:760px){.mr-portal-grid{grid-template-columns:1fr}.mr-date-search{grid-template-columns:1fr}.mr-date-search form{grid-template-columns:1fr 1fr}.mr-date-search form button{grid-column:1/-1}.mr-date-search>small{grid-column:auto}}';
  document.head.appendChild(style);
  if(mode==="customer" && page==="browse" && authReady) render();
})();