import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-astro-cron-secret",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json"
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: cors });
const env = (key: string) => Deno.env.get(key) || "";
const supabaseUrl = env("SUPABASE_URL");
const serviceKey = env("SUPABASE_SERVICE_ROLE_KEY");
const anonKey = env("SUPABASE_ANON_KEY");
const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
const ownerEmail = (env("ASTRO_OWNER_EMAIL") || "v.manuel512@yahoo.com").toLowerCase();

async function twilio(path: string, params: Record<string,string>) {
  const sid = env("TWILIO_ACCOUNT_SID");
  const token = env("TWILIO_AUTH_TOKEN");
  if (!sid || !token) throw new Error("SMS provider is not configured.");
  const response = await fetch("https://api.twilio.com" + path, {
    method: "POST",
    headers: {
      "Authorization": "Basic " + btoa(sid + ":" + token),
      "Content-Type": "application/x-www-form-urlencoded"
    },
    body: new URLSearchParams(params)
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.message || "SMS provider request failed.");
  return result;
}

async function ownerFromRequest(req: Request) {
  const auth = req.headers.get("Authorization") || "";
  if (!auth.startsWith("Bearer ")) return null;
  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: auth } },
    auth: { persistSession: false }
  });
  const { data, error } = await userClient.auth.getUser();
  if (error || !data.user || (data.user.email || "").toLowerCase() !== ownerEmail) return null;
  return data.user;
}

async function verifySend(req: Request) {
  const user = await ownerFromRequest(req);
  if (!user) return json({ error: "Owner authentication required." }, 401);
  const body = await req.json();
  const phone = String(body.phone || "").trim();
  if (!/^\+[1-9][0-9]{7,14}$/.test(phone)) return json({ error: "Enter a phone number in international format, e.g. +12125550123." }, 400);
  const service = env("TWILIO_VERIFY_SERVICE_SID");
  if (!service || !env("TWILIO_ACCOUNT_SID") || !env("TWILIO_AUTH_TOKEN")) return json({ error: "SMS verification is not configured yet." }, 503);
try {
    const sid = env("TWILIO_ACCOUNT_SID"), token = env("TWILIO_AUTH_TOKEN");
    const response = await fetch(`https://verify.twilio.com/v2/Services/${service}/Verifications`, {
      method: "POST",
      headers: { "Authorization": "Basic " + btoa(sid + ":" + token), "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ To: phone, Channel: "sms" })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Could not send verification code.");
    await admin.from("astro_notification_preferences").upsert({ user_id: user.id, phone_e164: phone, sms_verified_at: null, sms_enabled: false }, { onConflict: "user_id" });
    return json({ ok: true, message: "Verification code sent." });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Verification failed." }, 502);
  }
}

async function verifyCheck(req: Request) {
  const user = await ownerFromRequest(req);
  if (!user) return json({ error: "Owner authentication required." }, 401);
  const body = await req.json();
  const phone = String(body.phone || "").trim();
  const code = String(body.code || "").trim();
  const service = env("TWILIO_VERIFY_SERVICE_SID");
  if (!service || !env("TWILIO_ACCOUNT_SID") || !env("TWILIO_AUTH_TOKEN")) return json({ error: "SMS verification is not configured yet." }, 503);
  if (!/^\+[1-9][0-9]{7,14}$/.test(phone) || !/^\d{4,10}$/.test(code)) return json({ error: "Check the phone number and verification code." }, 400);
  try {
    const sid = env("TWILIO_ACCOUNT_SID"), token = env("TWILIO_AUTH_TOKEN");
    const response = await fetch(`https://verify.twilio.com/v2/Services/${service}/VerificationCheck`, {
      method: "POST",
      headers: { "Authorization": "Basic " + btoa(sid + ":" + token), "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ To: phone, Code: code })
    });
    const data = await response.json();
    if (!response.ok || data.status !== "approved") return json({ error: data.message || "That code was not approved." }, 400);
    const { error } = await admin.from("astro_notification_preferences").upsert({
      user_id: user.id, phone_e164: phone, sms_verified_at: new Date().toISOString(), sms_enabled: false
    }, { onConflict: "user_id" });
    if (error) throw error;
    return json({ ok: true, message: "Phone verified. Turn on SMS alerts in your owner settings." });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Verification failed." }, 502);
  }
}

function alertCandidates(reservations: any[], vehicles: any[]) {
  const now = Date.now(), soon = now + 48 * 60 * 60 * 1000;
  const out: Array<{event_key:string;severity:string;title:string;body:string}> = [];
  for (const r of reservations) {
    const status = String(r.status || "").toLowerCase();
    const pickup = r.pickup_date ? new Date(r.pickup_date).getTime() : NaN;
    const returned = r.return_date ? new Date(r.return_date).getTime() : NaN;
    const vehicle = vehicles.find(v => v.id === r.vehicle_id);
    const label = [vehicle?.year, vehicle?.make, vehicle?.model].filter(Boolean).join(" ") || "A fleet vehicle";
    if (["confirmed","active"].includes(status) && Number.isFinite(returned)) {
      if (returned < now) out.push({ event_key: "overdue-return:" + r.id, severity: "critical", title: "Return overdue", body: label + " has passed its scheduled return time. Review the reservation." });
      else if (returned <= soon) out.push({ event_key: "return-48h:" + r.id, severity: "warning", title: "Return due soon", body: label + " is scheduled to return within 48 hours." });
    }
    if (["confirmed","active"].includes(status) && Number.isFinite(pickup) && pickup >= now && pickup <= soon) {
      out.push({ event_key: "pickup-48h:" + r.id, severity: "info", title: "Pickup coming up", body: label + " has a pickup scheduled within 48 hours." });
    }
    if (status === "pending" && r.created_at && now - new Date(r.created_at).getTime() > 24 * 60 * 60 * 1000) {
      out.push({ event_key: "pending-24h:" + r.id, severity: "warning", title: "Reservation needs review", body: "A reservation request has been waiting more than 24 hours." });
    }
  }
  for (const v of vehicles.filter(v => String(v.status).toLowerCase() === "maintenance")) {
    out.push({ event_key: "maintenance:" + v.id + ":" + new Date().toISOString().slice(0,10), severity: "warning", title: "Vehicle in maintenance", body: [v.year,v.make,v.model].filter(Boolean).join(" ") + " is marked for maintenance." });
  }
  return out;
}

async function dispatch(req: Request) {
  const { data: secretBag, error: secretError } = await admin.rpc("astro_notification_secrets");
  if (secretError || !secretBag?.ASTRO_CRON_SECRET || req.headers.get("x-astro-cron-secret") !== secretBag.ASTRO_CRON_SECRET) return json({ error: "Not authorized." }, 401);
  const { data: prefs, error: prefError } = await admin.from("astro_notification_preferences")
    .select("user_id,push_enabled,sms_enabled,phone_e164,sms_verified_at,critical_only_sms,timezone");
  if (prefError) return json({ error: prefError.message }, 500);
  if (!prefs?.length) return json({ ok: true, created: 0, delivered: 0 });
  const [{data: reservations,error: reservationError},{data: vehicles,error: vehicleError},{data: tasks,error: taskError}] = await Promise.all([
    admin.from("reservations").select("id,vehicle_id,pickup_date,return_date,status,created_at,customer_name,vehicle_name_snapshot"),
    admin.from("vehicles").select("id,make,model,year,status"),
    admin.from("owner_tasks").select("id,owner_id,title,details,priority,status,due_at,completed_at,updated_at,reservation_id,vehicle_id")
  ]);
  if (reservationError || vehicleError || taskError) return json({ error: reservationError?.message || vehicleError?.message || taskError?.message }, 500);
  const reservationsList = reservations || [], vehiclesList = vehicles || [], tasksList = tasks || [];
  const candidates = alertCandidates(reservationsList, vehiclesList);
  const nowMs = Date.now(), dayMs = 24 * 60 * 60 * 1000;
  // Newly submitted bookings: one alert per reservation, deduplicated by event key.
  for (const r of reservationsList.filter(x => String(x.status).toLowerCase() === "pending" && x.created_at && nowMs - new Date(x.created_at).getTime() <= dayMs)) {
    const v = vehiclesList.find(x => x.id === r.vehicle_id);
    const vehicleName = [v?.year,v?.make,v?.model].filter(Boolean).join(" ") || r.vehicle_name_snapshot || "A vehicle";
    candidates.push({event_key:"new-booking:"+r.id,severity:"info",title:"New reservation request",body:(r.customer_name || "A customer")+" requested "+vehicleName+". Review the booking when you can."});
  }
  // Task reminders and completion confirmations, scoped to each owner below.
  let created = 0, delivered = 0;
  const publicKey = secretBag.ASTRO_VAPID_PUBLIC_KEY, privateKey = secretBag.ASTRO_VAPID_PRIVATE_KEY;
  if (publicKey && privateKey) webpush.setVapidDetails("mailto:owner@manuelrentals.com", publicKey, privateKey);
  for (const pref of prefs) {
    // Proactive task generation must run even when the owner pauses push/SMS delivery.
    const ownerTasks = tasksList.filter(t => String(t.owner_id) === String(pref.user_id));
    const taskAlerts = [];
    const autonomousTasks: Array<{marker:string;title:string;details:string;priority:string;due_at:string;reservation_id?:string|null;vehicle_id?:string|null}> = [];
    const addAutonomousTask = (task: typeof autonomousTasks[number]) => {
      if (!ownerTasks.some(t => String(t.details || "").includes("[ASTRO_AUTO:" + task.marker + "]"))) autonomousTasks.push(task);
    };

    // Astro proactively prepares the owner for upcoming rental milestones.
    for (const r of reservationsList) {
      const status = String(r.status || "").toLowerCase();
      const pickup = r.pickup_date ? new Date(r.pickup_date).getTime() : NaN;
      const returned = r.return_date ? new Date(r.return_date).getTime() : NaN;
      const createdAt = r.created_at ? new Date(r.created_at).getTime() : NaN;
      const vehicle = vehiclesList.find(v => v.id === r.vehicle_id);
      const vehicleLabel = [vehicle?.year, vehicle?.make, vehicle?.model].filter(Boolean).join(" ") || r.vehicle_name_snapshot || "rental vehicle";
      if (status === "pending" && Number.isFinite(createdAt) && nowMs - createdAt >= 2 * 60 * 60 * 1000) {
        const marker = "booking-review:" + r.id;
        addAutonomousTask({marker,title:"Review pending reservation",details:"Astro noticed this request has been waiting at least two hours. Review the request and decide whether to approve or decline it. " + vehicleLabel + ".\n[ASTRO_AUTO:" + marker + "]",priority:"high",due_at:new Date(nowMs).toISOString(),reservation_id:r.id,vehicle_id:r.vehicle_id});
      }
      if (["confirmed","active"].includes(status) && Number.isFinite(pickup) && pickup >= nowMs && pickup <= nowMs + dayMs) {
        const marker = "pickup-prep:" + r.id;
        addAutonomousTask({marker,title:"Prepare upcoming vehicle pickup",details:"Confirm the vehicle is ready, clean, documented, and that the pickup handoff details are set. " + vehicleLabel + ".\n[ASTRO_AUTO:" + marker + "]",priority:"high",due_at:new Date(Math.max(nowMs,pickup - 2 * 60 * 60 * 1000)).toISOString(),reservation_id:r.id,vehicle_id:r.vehicle_id});
      }
      if (["confirmed","active"].includes(status) && Number.isFinite(returned) && returned <= nowMs + dayMs) {
        const marker = (returned < nowMs ? "overdue-followup:" : "return-inspection:") + r.id;
        addAutonomousTask({marker,title:returned < nowMs ? "Review overdue rental" : "Prepare rental return inspection",details:returned < nowMs ? "The scheduled return time has passed. Review the reservation and decide on the appropriate customer follow-up. Astro will not contact the customer." : "Prepare a return inspection and record the vehicle condition when it comes back. " + vehicleLabel + ".",priority:returned < nowMs ? "urgent" : "normal",due_at:new Date(returned < nowMs ? nowMs : returned).toISOString(),reservation_id:r.id,vehicle_id:r.vehicle_id});
        if (!autonomousTasks[autonomousTasks.length-1]?.details.includes("[ASTRO_AUTO:")) {
          const last = autonomousTasks[autonomousTasks.length-1];
          if (last?.marker === marker) last.details += "\n[ASTRO_AUTO:" + marker + "]";
        }
      }
    }

    // Vehicle document expiry alerts: 30-day heads-up, 7-day warning, and expired notice.
    const { data: documents, error: documentsError } = await admin.from("vehicle_documents")
      .select("id,vehicle_id,document_type,expires_on")
      .eq("owner_id", pref.user_id).not("expires_on", "is", null);
    if (documentsError) return json({ error: documentsError.message }, 500);
    const documentAlerts = [];
    const todayUtc = new Date().toISOString().slice(0, 10);
    const todayMs = Date.parse(todayUtc + "T00:00:00Z");
    for (const doc of documents || []) {
      const expiryMs = Date.parse(String(doc.expires_on) + "T00:00:00Z");
      if (!Number.isFinite(expiryMs)) continue;
      const daysLeft = Math.ceil((expiryMs - todayMs) / dayMs);
      const vehicle = vehiclesList.find(v => v.id === doc.vehicle_id);
      const vehicleLabel = [vehicle?.year, vehicle?.make, vehicle?.model].filter(Boolean).join(" ") || "A fleet vehicle";
      const type = String(doc.document_type || "Vehicle document");
      const expiryKey = String(doc.expires_on);
      if (daysLeft < 0) documentAlerts.push({ event_key: "document-expired:" + doc.id + ":" + expiryKey, severity: "critical", title: "Vehicle document expired", body: type + " for " + vehicleLabel + " expired on " + expiryKey + ". Renew or review it." });
      else if (daysLeft <= 7) documentAlerts.push({ event_key: "document-7day:" + doc.id + ":" + expiryKey, severity: "warning", title: "Vehicle document expires soon", body: type + " for " + vehicleLabel + " expires in " + daysLeft + " day" + (daysLeft === 1 ? "" : "s") + "." });
      else if (daysLeft <= 30) documentAlerts.push({ event_key: "document-30day:" + doc.id + ":" + expiryKey, severity: "info", title: "Vehicle document renewal coming up", body: type + " for " + vehicleLabel + " expires in " + daysLeft + " days." });
    }

    // Maintenance due dates become owner tasks before service is overdue.
    const { data: maintenanceRows, error: maintenanceError } = await admin.from("maintenance_records")
      .select("id,vehicle_id,service_type,next_service_date")
      .eq("owner_id", pref.user_id).not("next_service_date","is",null);
    if (maintenanceError) return json({ error: maintenanceError.message }, 500);
    for (const maintenance of maintenanceRows || []) {
      const due = Date.parse(String(maintenance.next_service_date) + "T00:00:00Z");
      const daysLeft = Math.ceil((due - Date.parse(new Date().toISOString().slice(0,10) + "T00:00:00Z")) / dayMs);
      if (daysLeft > 14) continue;
      const marker = "maintenance-due:" + maintenance.id + ":" + maintenance.next_service_date;
      const vehicle = vehiclesList.find(v => v.id === maintenance.vehicle_id);
      const label = [vehicle?.year,vehicle?.make,vehicle?.model].filter(Boolean).join(" ") || "Fleet vehicle";
      addAutonomousTask({marker,title:"Schedule vehicle maintenance",details:(maintenance.service_type || "Scheduled service") + " for " + label + " is due " + maintenance.next_service_date + ". Arrange service and update the maintenance record.\n[ASTRO_AUTO:" + marker + "]",priority:daysLeft < 0 ? "high" : "normal",due_at:new Date(Math.max(nowMs,due)).toISOString(),vehicle_id:maintenance.vehicle_id});
    }

    // Inspection alerts are created only for inspections with a recorded damage/condition concern.
    const { data: inspections, error: inspectionsError } = await admin.from("vehicle_inspections")
      .select("id,vehicle_id,inspection_type,condition,damage_report,inspection_date")
      .eq("owner_id", pref.user_id);
    if (inspectionsError) return json({ error: inspectionsError.message }, 500);
    const inspectionAlerts = [];
    for (const inspection of inspections || []) {
      const damage = String(inspection.damage_report || "").trim();
      const condition = String(inspection.condition || "").trim();
      const concern = /damage|poor|unsafe|repair|issue|fail|crack|dent/i.test(condition);
      if (!damage && !concern) continue;
      const vehicle = vehiclesList.find(v => v.id === inspection.vehicle_id);
      const vehicleLabel = [vehicle?.year, vehicle?.make, vehicle?.model].filter(Boolean).join(" ") || "A fleet vehicle";
      const detail = damage || condition || "A condition concern was recorded.";
      inspectionAlerts.push({
        event_key: "inspection-concern:" + inspection.id,
        severity: /unsafe|fail|serious|major/i.test(condition) ? "critical" : "warning",
        title: "Vehicle inspection needs review",
        body: vehicleLabel + " has an inspection concern (" + String(inspection.inspection_type || "inspection") + "): " + detail.slice(0, 220)
      });
    }

    // Recovery Review remains review-only: notify about repeat overdue patterns, never send vehicle commands.
    const { data: recoveryCases, error: recoveryError } = await admin.from("vehicle_recovery_cases")
      .select("id,vehicle_id,late_rental_count,status,reason,last_overdue_at")
      .eq("owner_id", pref.user_id).gte("late_rental_count", 2);
    if (recoveryError) return json({ error: recoveryError.message }, 500);
    const recoveryAlerts = [];
    for (const recovery of recoveryCases || []) {
      if (["resolved", "closed"].includes(String(recovery.status || "").toLowerCase())) continue;
      const vehicle = vehiclesList.find(v => v.id === recovery.vehicle_id);
      const vehicleLabel = [vehicle?.year, vehicle?.make, vehicle?.model].filter(Boolean).join(" ") || "A fleet vehicle";
      recoveryAlerts.push({
        event_key: "recovery-repeat-overdue:" + recovery.id + ":" + recovery.late_rental_count,
        severity: "critical",
        title: "Repeat overdue rental pattern",
        body: vehicleLabel + " is associated with " + recovery.late_rental_count + " late rental(s). Review the Recovery case; this is an alert only."
      });
    }
    // Create each generated task once. Existing completed tasks also suppress recreation.
    for (const task of autonomousTasks) {
      const { data: createdTask, error: createTaskError } = await admin.from("owner_tasks").insert({
        owner_id: pref.user_id, title: task.title, details: task.details, priority: task.priority,
        status: "open", due_at: task.due_at, reservation_id: task.reservation_id || null, vehicle_id: task.vehicle_id || null
      }).select("id").maybeSingle();
      if (!createTaskError && createdTask) {
        taskAlerts.push({event_key:"astro-task-created:" + task.marker,severity:task.priority === "urgent" || task.priority === "high" ? "warning" : "info",title:"Astro created an owner task",body:task.title + ". Open your task list for the next step."});
      }
    }

    for (const t of ownerTasks) {
      const status = String(t.status || "").toLowerCase();
      if (status !== "completed" && t.due_at) {
        const due = new Date(t.due_at).getTime();
        if (Number.isFinite(due) && due < nowMs) taskAlerts.push({event_key:"task-overdue:"+t.id,severity:"warning",title:"Task overdue",body:'"'+String(t.title || "Owner task").slice(0,100)+'" is past its due date.'});
        else if (Number.isFinite(due) && due <= nowMs + dayMs) taskAlerts.push({event_key:"task-due:"+t.id,severity:"info",title:"Task due soon",body:'"'+String(t.title || "Owner task").slice(0,100)+'" is due within 24 hours.'});
      }
      if (["done","completed"].includes(status) && t.completed_at && nowMs - new Date(t.completed_at).getTime() <= 15 * 60 * 1000) {
        taskAlerts.push({event_key:"task-completed:"+t.id,severity:"info",title:"Task completed",body:'"'+String(t.title || "Your task").slice(0,100)+'" has been marked complete.'});
      }
    }
    const myReservations = reservationsList;
    const pendingCount = myReservations.filter(r => String(r.status).toLowerCase() === "pending").length;
    const upcomingCount = myReservations.filter(r => ["confirmed","active"].includes(String(r.status).toLowerCase()) && r.pickup_date && new Date(r.pickup_date).getTime() >= nowMs && new Date(r.pickup_date).getTime() <= nowMs + dayMs).length;
    const overdueCount = candidates.filter(c => c.severity === "critical").length;
    const maintenanceCount = vehiclesList.filter(v => String(v.status).toLowerCase() === "maintenance").length;
    const briefingParts = [];
    if (pendingCount) briefingParts.push(pendingCount+" reservation request"+(pendingCount===1?"":"s")+" awaiting review");
    if (upcomingCount) briefingParts.push(upcomingCount+" pickup"+(upcomingCount===1?"":"s")+" in the next 24 hours");
    if (overdueCount) briefingParts.push(overdueCount+" overdue return"+(overdueCount===1?"":"s"));
    if (maintenanceCount) briefingParts.push(maintenanceCount+" vehicle"+(maintenanceCount===1?"":"s")+" in maintenance");
    if (!briefingParts.length) briefingParts.push("No urgent fleet or reservation issues detected");
    const zone = pref.timezone || "America/New_York";
    const localParts = new Intl.DateTimeFormat("en-CA",{timeZone:zone,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(new Date());
    const local = Object.fromEntries(localParts.map(p => [p.type,p.value]));
    const localDay = local.year+"-"+local.month+"-"+local.day;
    const dailyBrief = Number(local.hour) === 8 && Number(local.minute) < 5
      ? [{event_key:"daily-briefing:"+localDay,severity:"info",title:"Your daily fleet briefing",body:"Good morning. "+briefingParts.join("; ")+". Open Astro for the details."}]
      : [];
    const ownerCandidates = [...candidates,...taskAlerts,...documentAlerts,...inspectionAlerts,...recoveryAlerts,...dailyBrief];
    const inserts = ownerCandidates.map(c => ({ user_id: pref.user_id, ...c }));
    if (!inserts.length) continue;
    const {data: inserted,error: insertError} = await admin.from("astro_notification_events")
      .upsert(inserts, { onConflict: "user_id,event_key", ignoreDuplicates: true }).select("id");
    if (insertError) continue;
    created += inserted?.length || 0;

    // Retry unsent channels for current alerts on every scheduled run.
    const candidateKeys = ownerCandidates.map(c => c.event_key);
    if (!candidateKeys.length) continue;
    const {data: pending,error: pendingError} = await admin.from("astro_notification_events")
      .select("id,event_key,severity,title,body,push_sent_at,sms_sent_at")
      .eq("user_id",pref.user_id).in("event_key",candidateKeys)
      .order("created_at",{ascending:true}).limit(100);
    if (pendingError) continue;

    const {data: subs} = pref.push_enabled
      ? await admin.from("astro_push_subscriptions").select("id,endpoint,p256dh,auth_secret").eq("user_id",pref.user_id)
      : {data:[]};

    for (const event of pending || []) {
      if (pref.push_enabled && !event.push_sent_at && publicKey && privateKey && (subs || []).length) {
        let anyPushSucceeded = false;
        for (const sub of subs || []) {
          try {
            await webpush.sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth_secret } },
              JSON.stringify({ title: "Astro · " + event.title, body: event.body, tag: event.event_key, url: "./#owner-access" }));
            await admin.from("astro_push_subscriptions").update({last_success_at:new Date().toISOString()}).eq("id",sub.id);
            anyPushSucceeded = true;
            delivered++;
          } catch (err) {
            const status = (err as any)?.statusCode;
            if (status === 404 || status === 410) await admin.from("astro_push_subscriptions").delete().eq("id",sub.id);
            await admin.from("astro_notification_events").update({last_error:String(err).slice(0,500)}).eq("id",event.id);
          }
        }
        if (anyPushSucceeded) await admin.from("astro_notification_events").update({push_sent_at:new Date().toISOString(),last_error:null}).eq("id",event.id);
      }

      const canSms = pref.sms_enabled && pref.sms_verified_at && pref.phone_e164 &&
        (!pref.critical_only_sms || event.severity === "critical");
      if (canSms && !event.sms_sent_at && env("TWILIO_MESSAGING_SERVICE_SID") && env("TWILIO_ACCOUNT_SID") && env("TWILIO_AUTH_TOKEN")) {
        try {
          await twilio(`/2010-04-01/Accounts/${env("TWILIO_ACCOUNT_SID")}/Messages.json`, {
            To: pref.phone_e164, MessagingServiceSid: env("TWILIO_MESSAGING_SERVICE_SID"),
            Body: "MANUEL RENTALS · " + event.title + ": " + event.body
          });
          await admin.from("astro_notification_events").update({sms_sent_at:new Date().toISOString(),last_error:null}).eq("id",event.id);
          delivered++;
        } catch (err) {
          await admin.from("astro_notification_events").update({last_error:String(err).slice(0,500)}).eq("id",event.id);
        }
      }
    }
  }
  return json({ ok: true, created, delivered });
}



async function ownerGateSourceHash(req: Request) {
  const ip = req.headers.get("cf-connecting-ip") ||
    (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "unknown";
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(ip + "|manuel-rentals-owner-gate-v1"));
  return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2,"0")).join("");
}
async function checkOwnerGateBlock(req: Request) {
  const sourceHash = await ownerGateSourceHash(req);
  const { data, error } = await admin.rpc("get_owner_login_block", { p_source_hash: sourceHash });
  if (error) return json({ error: "Security check unavailable." }, 500);
  const block = Array.isArray(data) ? data[0] : data;
  if (block?.is_banned) return json({ blocked: true, permanent: true, banned_at: block.banned_at, message: "This IP address has been permanently banned from the owner gate." });
  return json({ blocked: false });
}

async function reportFailedOwnerLogin(req: Request) {
  const body = await req.json().catch(() => ({}));
  const suppliedEmail = String(body.email || "").trim().toLowerCase();
  if (suppliedEmail !== ownerEmail) return json({ ok: true });
  const sourceHash = await ownerGateSourceHash(req);
  const { data: windowRows, error: windowError } = await admin.rpc("record_owner_login_failure", { p_source_hash: sourceHash });
  if (windowError) return json({ error: "Could not record security event." }, 500);
  const row = Array.isArray(windowRows) ? windowRows[0] : null;
  if (!row?.should_alert) return json({ ok: true, attempts: row?.attempt_count || 0, permanent_ban: !!row?.permanently_banned_at });
  const { data: users, error: usersError } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
  const owner = users?.users?.find((u: any) => (u.email || "").toLowerCase() === ownerEmail);
  if (usersError || !owner) return json({ error: "Owner notification target unavailable." }, 500);

  const title = "SECURITY ALERT · Owner gate";
  const message = "An IP address has been permanently banned from the owner gate after three failed owner login attempts within 15 minutes. If this was not you, secure your account.";
  const { data: event, error: eventError } = await admin.from("astro_notification_events").insert({
    user_id: owner.id, event_key: "owner-login-failures:" + sourceHash.slice(0,16) + ":" + new Date().toISOString().slice(0,16),
    severity: "critical", title, body: message
  }).select("id").single();
  if (eventError) return json({ error: "Could not create security alert." }, 500);

  let pushDelivered = false, smsDelivered = false;
  const { data: pref } = await admin.from("astro_notification_preferences")
    .select("push_enabled,sms_enabled,phone_e164,sms_verified_at").eq("user_id", owner.id).maybeSingle();

  const { data: subs } = await admin.from("astro_push_subscriptions")
    .select("id,endpoint,p256dh,auth_secret").eq("user_id", owner.id);
  const vapidPublic = (await admin.rpc("astro_notification_secrets")).data?.ASTRO_VAPID_PUBLIC_KEY;
  const vapidPrivate = (await admin.rpc("astro_notification_secrets")).data?.ASTRO_VAPID_PRIVATE_KEY;
  if (pref?.push_enabled && subs?.length && vapidPublic && vapidPrivate) {
    try {
      webpush.setVapidDetails("mailto:owner@manuelrentals.com", vapidPublic, vapidPrivate);
      for (const sub of subs) {
        try {
          await webpush.sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth_secret } },
            JSON.stringify({ title, body: message, tag: "manuel-rentals-security", url: "./#owner-access", requireInteraction: true }));
          pushDelivered = true;
          await admin.from("astro_push_subscriptions").update({ last_success_at: new Date().toISOString() }).eq("id", sub.id);
        } catch (err) {
          const status = (err as any)?.statusCode;
          if (status === 404 || status === 410) await admin.from("astro_push_subscriptions").delete().eq("id", sub.id);
        }
      }
    } catch (_) { /* preserve the security event even if push delivery is unavailable */ }
  }

  if (pref?.sms_enabled && pref.sms_verified_at && pref.phone_e164 &&
      env("TWILIO_MESSAGING_SERVICE_SID") && env("TWILIO_ACCOUNT_SID") && env("TWILIO_AUTH_TOKEN")) {
    try {
      await twilio(`/2010-04-01/Accounts/${env("TWILIO_ACCOUNT_SID")}/Messages.json`, {
        To: pref.phone_e164, MessagingServiceSid: env("TWILIO_MESSAGING_SERVICE_SID"),
        Body: "MANUEL RENTALS SECURITY ALERT: 3+ failed owner login attempts in 15 minutes. If this was not you, secure your account immediately."
      });
      smsDelivered = true;
    } catch (_) { /* keep event for owner review */ }
  }

  await admin.from("astro_notification_events").update({
    push_sent_at: pushDelivered ? new Date().toISOString() : null,
    sms_sent_at: smsDelivered ? new Date().toISOString() : null,
    last_error: (!pushDelivered && !smsDelivered) ? "Alert recorded; no configured delivery channel was available." : null
  }).eq("id", event.id);

  return json({ ok: true, alerted: true, pushDelivered, smsDelivered, message: "Security alert recorded." });
}


async function securitySnapshot(req: Request) {
  const owner = await ownerFromRequest(req);
  if (!owner) return json({ error: "Owner authentication required." }, 401);
  const [{ data: windows, error: windowsError }, { data: events, error: eventsError }] = await Promise.all([
    admin.from("owner_login_attempt_windows")
      .select("source_hash,attempt_count,window_started_at,last_attempt_at,alerted_at,permanently_banned_at,created_at")
      .order("last_attempt_at", { ascending: false }).limit(100),
    admin.from("security_admin_events")
      .select("id,event_type,source_hash,summary,created_at")
      .eq("owner_id", owner.id).order("created_at", { ascending: false }).limit(50)
  ]);
  if (windowsError || eventsError) return json({ error: "Could not load security activity." }, 500);
  return json({
    ok: true,
    attempts: (windows || []).map((row: any) => ({
      fingerprint: String(row.source_hash || "").slice(0, 12),
      source_hash: row.source_hash,
      attempt_count: row.attempt_count,
      window_started_at: row.window_started_at,
      last_attempt_at: row.last_attempt_at,
      alerted_at: row.alerted_at,
      permanently_banned_at: row.permanently_banned_at,
      created_at: row.created_at
    })),
    events: events || []
  });
}

async function unbanOwnerIp(req: Request) {
  const owner = await ownerFromRequest(req);
  if (!owner) return json({ error: "Owner authentication required." }, 401);
  const body = await req.json().catch(() => ({}));
  const sourceHash = String(body.source_hash || "");
  if (!/^[a-f0-9]{64}$/.test(sourceHash)) return json({ error: "Invalid IP fingerprint." }, 400);
  const { data: row, error: lookupError } = await admin.from("owner_login_attempt_windows")
    .select("source_hash,permanently_banned_at").eq("source_hash", sourceHash).maybeSingle();
  if (lookupError) return json({ error: "Could not locate that security record." }, 500);
  if (!row) return json({ error: "Security record not found." }, 404);
  const { error: updateError } = await admin.from("owner_login_attempt_windows")
    .update({ permanently_banned_at: null, attempt_count: 0, window_started_at: new Date().toISOString(), last_attempt_at: new Date().toISOString(), alerted_at: null })
    .eq("source_hash", sourceHash);
  if (updateError) return json({ error: "Could not lift the owner-gate ban." }, 500);
  const { error: auditError } = await admin.from("security_admin_events").insert({
    owner_id: owner.id, event_type: "ip_unbanned", source_hash: sourceHash,
    summary: "Owner-gate IP fingerprint " + sourceHash.slice(0, 12) + " was manually unbanned."
  });
  if (auditError) return json({ error: "Ban lifted, but the security audit entry could not be recorded." }, 500);
  return json({ ok: true, message: "Owner-gate ban lifted." });
}

async function sendTestPush(req: Request) {
  const owner = await ownerFromRequest(req);
  if (!owner) return json({ error: "Owner authentication required." }, 401);
  const { data: pref, error: prefError } = await admin.from("astro_notification_preferences").select("push_enabled").eq("user_id", owner.id).maybeSingle();
  if (prefError) return json({ error: prefError.message }, 500);
  if (!pref?.push_enabled) return json({ error: "Enable push notifications first." }, 409);
  const { data: subs, error: subError } = await admin.from("astro_push_subscriptions").select("id,endpoint,p256dh,auth_secret").eq("user_id", owner.id);
  if (subError) return json({ error: subError.message }, 500);
  if (!subs?.length) return json({ error: "No push subscription found. Re-enable push on this device." }, 404);
  const { data: keys, error: keyError } = await admin.rpc("astro_notification_secrets");
  if (keyError || !keys?.ASTRO_VAPID_PUBLIC_KEY || !keys?.ASTRO_VAPID_PRIVATE_KEY) return json({ error: "Push keys are not configured." }, 503);
  webpush.setVapidDetails("mailto:owner@manuelrentals.com", keys.ASTRO_VAPID_PUBLIC_KEY, keys.ASTRO_VAPID_PRIVATE_KEY);
  let delivered = 0; const failures: string[] = [];
  for (const sub of subs) {
    try {
      await webpush.sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth_secret } }, JSON.stringify({ title: "Astro", body: "Your fleet alerts are online. You’re all set.", tag: "astro-push-test", url: "./#owner-access" }));
      await admin.from("astro_push_subscriptions").update({ last_success_at: new Date().toISOString() }).eq("id", sub.id); delivered++;
    } catch (err) {
      const status = (err as any)?.statusCode;
      if (status === 404 || status === 410) await admin.from("astro_push_subscriptions").delete().eq("id", sub.id);
      failures.push(String(err).slice(0, 240));
    }
  }
  if (!delivered) return json({ error: failures[0] || "Push provider rejected the notification." }, 502);
  return json({ ok: true, delivered });
}

Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "POST required." }, 405);
  try {
    const body = await req.clone().json().catch(() => ({}));
    if (body.action === "check_owner_gate_block") return await checkOwnerGateBlock(req);
    if (body.action === "security_snapshot") return await securitySnapshot(req);
    if (body.action === "unban_owner_ip") return await unbanOwnerIp(req);
    if (body.action === "report_failed_owner_login") return await reportFailedOwnerLogin(req);
    if (body.action === "send_sms_verification") return await verifySend(req);
    if (body.action === "check_sms_verification") return await verifyCheck(req);
    if (body.action === "dispatch") return await dispatch(req);
    if (body.action === "send_test_push") return await sendTestPush(req);
    return json({ error: "Unknown action." }, 400);
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Notification request failed." }, 500);
  }
});