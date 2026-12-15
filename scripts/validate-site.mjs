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
