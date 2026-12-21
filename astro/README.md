# Astro Operating System

Astro is the owner-side operating intelligence for MANUEL RENTALS only.

## Runtime
- Browser command center and Astro voice UI.
- Supabase Edge Function astro-core for authentication, Gemini chat, specialist routing, memory retrieval, proposals, audit and agent runs.
- Supabase persistence for owner-scoped memories, approval requests, audit events, specialist runs and autonomy settings.
- astro-worker is a scheduled read-only monitor. It requires ASTRO_WORKER_SECRET and is not scheduled until the secret and scheduler are configured.
- Existing ElevenLabs astro-voice remains unchanged.

## Specialist roles
Astro Core, Sentinel (security), Atlas (research), Ledger (financial intelligence), Echo (communications drafts), Oracle (forecasting), Chronos (scheduling), Forge (technology), Nexus (integrations). These are role-routed capabilities sharing the configured model, not nine independent model processes.

## Permissions
The current action system is proposal-only. Approval records owner consent but does not execute a business action. No customer communication, booking mutation, payment, refund, contract signature, deletion or security unban is executed by this layer. Future executors must be separately registered, authorized, idempotent, verified and audited.

## Autonomy
Maximum initiative is the default target. Read-only monitoring is available. Low-risk automation remains off by default. Medium, high and critical actions require owner approval. The worker requires a server-side secret and is not scheduled automatically by this deployment.

## Activation checklist
1. Set the Supabase Edge Function secret ASTRO_WORKER_SECRET to a strong random value before invoking astro-worker.
2. Configure pg_cron and pg_net through Supabase Vault only after the worker secret is securely stored. Never place that secret in SQL source or browser code.
3. Test owner authentication, memory isolation, proposal review, chat and worker scan before enabling a schedule.
4. Run Supabase security advisors after schema changes.
