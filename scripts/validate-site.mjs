import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";

const root = process.cwd();
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
const fail = (message) => { console.error("FAIL:", message); process.exitCode = 1; };
const pass = (message) => console.log("PASS:", message);

const html = read("index.html");
const manifest = JSON.parse(read("manifest.webmanifest"));
const worker = read("sw.js");
const notificationFunction = read("supabase/functions/astro-notifications/index.ts");


for (const marker of ['id="mrCommandSearchTrigger"', 'id="mrCommandSearchTriggerResults"', 'renderSearchResults(event.target.value)']) {
  if (!html.includes(marker)) fail("Global search integration missing: " + marker);
  else pass("Global search integration present: " + marker);
}
if (html.includes('action:"send_test_push"') && notificationFunction.includes('body.action === "send_test_push"')) {
  pass("Astro test-push frontend action has a matching authenticated backend handler.");
} else {
  fail("Astro test-push frontend action is missing its backend handler.");
}
const notificationMigration = read("supabase/migrations/202612180001_owner_notifications.sql");
for (const marker of ["notifications:mrNotifications", "mrLoadNotifications", "mrNotificationReadAll", "mrNotificationRead(", "mrNotificationLoaded"]) {
  if (!html.includes(marker)) fail("Notification Center integration missing: " + marker);
  else pass("Notification Center integration present: " + marker);
}
for (const marker of ["create table if not exists public.owner_notifications", "enable row level security", "Owner manages own notifications", "unique(owner_id, source_key)"]) {
  if (!notificationMigration.includes(marker)) fail("Notification Center database migration missing: " + marker);
  else pass("Notification Center database protection present: " + marker);
}
if (html.includes('if(page==="notifications"&&!mrNotificationBusy&&!mrNotificationLoaded)')) pass("Empty Notification Center has a one-time load guard.");
else fail("Notification Center load guard missing; empty history could trigger repeated requests.");

for (const rpc of ["submit_customer_booking", "lookup_customer_request", "submit_customer_inquiry"]) {
  if (!html.includes(rpc)) fail("Customer RPC missing from index.html: " + rpc);
  else pass("Customer endpoint present: " + rpc);
}
for (const marker of ["signInWithPassword", "report_failed_owner_login", "check_owner_gate_block", "serviceWorker.register"]) {
  if (!html.includes(marker)) fail("Owner/PWA integration missing from index.html: " + marker);
  else pass("Owner/PWA integration present: " + marker);
}
if (!manifest.start_url || !manifest.scope || manifest.scope !== "./") fail("PWA manifest start_url/scope is invalid.");
else pass("PWA manifest parses and has a project-relative scope.");
if (!worker.includes('addEventListener("push"') || !worker.includes('addEventListener("notificationclick"')) fail("Push service worker handlers are missing.");
else pass("Push and notification-click handlers are present.");
if (/service_role|SUPABASE_SERVICE_ROLE_KEY/i.test(html)) fail("A privileged service-role credential appears in the public frontend.");
else pass("No service-role credential marker in the public frontend.");

const blocks = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)]
  .map((match) => match[1].trim())
  .filter(Boolean);
if (!blocks.length) fail("No inline JavaScript blocks found.");
else {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "manuel-rentals-check-"));
  try {
    for (let i = 0; i < blocks.length; i++) {
      const file = path.join(temp, `inline-${i + 1}.cjs`);
      fs.writeFileSync(file, blocks[i]);
      const result = spawnSync(process.execPath, ["--check", file], { encoding: "utf8" });
      if (result.status !== 0) {
        fail(`Inline script ${i + 1} has a JavaScript syntax error:\n${result.stderr || result.stdout}`);
      } else pass(`Inline script ${i + 1} syntax valid.`);
    }
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
}

for (const file of [
  "supabase/functions/swift-endpoint/index.ts",
  "supabase/functions/astro-notifications/index.ts"
]) {
  if (!fs.existsSync(path.join(root, file))) fail("Canonical deployed function source missing: " + file);
  else pass("Canonical deployed function source tracked: " + file);
}

const floatingNavMarkers = ['id="mr-apple-floating-navigation-v1"', 'body.owner-mode .nav{', 'backdrop-filter:blur(24px)', 'body.owner-mode .navinner', 'body.owner-mode .nav button.active'];
for (const marker of floatingNavMarkers) {
  if (!html.includes(marker)) fail("Apple floating navigation integration missing: " + marker);
  else pass("Apple floating navigation integration present: " + marker);
}

if (html.includes('mr-spotlight-controller-v2') && html.includes('mrSpotlightInput') && html.includes('mrSpotlightResults') && html.includes('e.metaKey||e.ctrlKey')) pass("Apple Spotlight overlay and keyboard shortcut integration are present.");
else fail("Spotlight overlay or keyboard shortcut integration is missing.");

const scrollRevealMarkers = ['id="mr-apple-scroll-reveal-v1"', 'id="mr-apple-scroll-reveal-v1-script"', 'IntersectionObserver', 'MutationObserver', 'prefers-reduced-motion:reduce', 'body.owner-mode'];
for (const marker of scrollRevealMarkers) {
  if (!html.includes(marker)) fail("Apple scroll reveal integration missing: " + marker);
  else pass("Apple scroll reveal integration present: " + marker);
}

if (html.includes('if(!document.body.classList.contains("owner-mode"))return;')) pass("Scroll reveal DOM observer is restricted to the owner workspace.");
else fail("Scroll reveal DOM observer is not restricted to the owner workspace.");
