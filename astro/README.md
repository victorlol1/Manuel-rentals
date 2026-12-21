# Astro — MANUEL RENTALS Intelligence System

Astro is the owner-side intelligence coordinator for MANUEL RENTALS. Its current architecture uses one authenticated Supabase Edge Function and one configured Gemini model, with nine separately instructed specialist roles. The specialists are independent in role definition, mission, data scope, guardrails, and run logging; they are not nine separate model deployments.

## The nine roles

| Agent | Responsibility | Current authority |
|---|---|---|
| Astro | Chief Intelligence Officer; routes and synthesizes work | Read, analyze, coordinate |
| Sentinel | Defensive security analysis | Read security summaries; recommend only |
| Atlas | Market, competitor, vendor and research analysis | Analyze supplied sources; no live web search in this version |
| Ledger | Revenue, rates, expenses and scenarios | Analyze only; no payment execution |
| Echo | Customer/vendor communications | Draft only; never send |
| Oracle | Forecasting, trends and risk | Estimate with assumptions and confidence |
| Chronos | Fleet, reservations, deadlines and owner tasks | Read and identify conflicts; never modify |
| Forge | Website, database, API and technical diagnosis | Diagnose and recommend; no deploy authority |
| Nexus | Integrations, sync and webhook health | Diagnose and recommend; no credential or integration changes |

## Orchestration

- A normal question is routed to the best-fit specialist.
- Multi-domain requests can dispatch up to four specialist runs in parallel.
- Astro synthesizes the reports, calls out disagreements, and distinguishes evidence from estimates.
- Each specialist run is written to `astro_agent_runs`; orchestration is recorded in `astro_action_audit`.
- Owner-scoped operational context is fetched through the authenticated user's JWT so database RLS applies.
- The owner console reads the specialist registry from `window.AstroCore.agents`.

## Memory

Owner memories are persisted in `astro_memories`. Agent tags can target a specialist key (for example `ledger`) or `all_agents`. Memory is context, not a substitute for live records.

## Permissions and safety

- Current tools are read-only data retrieval, analysis, and draft/proposal creation.
- Customer contact, booking mutation, vehicle status changes, charges, refunds, deletion, contract signing, access changes, and security changes are not executable.
- Approval records owner consent only; they do not execute an action.
- The background worker reads only `owner_tasks`, filtered by `owner_id`. It deliberately does not read `reservations` or `vehicles` with a service-role key because those tables have no owner_id column and service-role access bypasses RLS.
- The worker requires a separately configured secret and is not scheduled by this deployment.

## Current limitations

- The nine roles share one Gemini model and one Edge Function; they are distinct specialist configurations and logged runs, not nine separate AI model deployments.
- Atlas has no live search connector in this version.
- No business action executor is registered.
- The `astro-worker` HTTP endpoint remains unscheduled and its secret is not configured. A separate Postgres-native situational-awareness job runs every 15 minutes for owner tasks and scheduled maintenance.
- Browser testing and authenticated end-to-end testing are still required.

## Deployment

- Edge Function: `astro-core` (JWT verification enabled).
- Edge Function: `astro-worker` (JWT verification disabled; requires `x-astro-worker-secret`).
- Browser bridge: `astro-core.js`.
- Owner UI: OS button in Astro's floating header, when the existing `#mrAstroFloat .maf-head` selector is present.

## Astro Ecosystem expansion

The owner-side Ecosystem section now includes additional modules backed by owner-scoped tables with RLS:

- Agent Workspaces: focused assignments routed through the existing Astro Core chat service.
- Training Lab: stores coaching examples by agent or for all agents. These records are not yet injected into deployed system prompts.
- Multi-Agent Missions: stores team, objective, priority and result; orchestration uses the current Astro Core router and may dispatch up to four relevant specialist runs.
- Automation Studio: stores workflow definitions and supports manual read-only/draft launches. Scheduled and event triggers are configuration only until a scheduler/event bridge is connected.
- Knowledge Vault: stores approved text knowledge and can add it to agent workspace context. File uploads, OCR and vector retrieval are not connected.
- Intelligence Lab: runs scenario analysis through Astro Core.
- Simulation Lab: saves test scenarios and results; owner assigns the score.
- Astro Evolution: stores prompt/configuration snapshots for review. Saving or selecting a reference version does not deploy it to the live runtime.

New owner-scoped tables: `astro_agent_training`, `astro_missions`, `astro_workflows`, `astro_knowledge`, `astro_simulations`, and `astro_agent_versions`. RLS is enabled with owner-only policies.

These features are implemented as browser UI plus authenticated Supabase reads/writes. They do not add independent model instances, file ingestion, live web research, external messaging, payment processing, or unrestricted business-action execution. The separate Postgres-native monitor covers task and maintenance signals only. Those require separate backend integrations and runtime testing.


## Astro OS command deck (v1)

- The Command Deck is loaded by `astro-os-engine.js` inside the existing owner-side Astro Operating System panel.
- Authenticated owner-only command tools: operational overview, upcoming returns (14-day window), fleet status, maintenance watch, owner task board, reservation pipeline, autonomous signals, and search.
- Commands call the authenticated `astro-core` Edge Function and use the owner's JWT for operational reads so table RLS remains in force.
- Reservation pipeline totals are explicitly labeled listed contract value, not verified cash received or recognized revenue.
- The OS diagnostics card checks browser/network/client/owner-session/Core health; it does not claim to inspect server infrastructure or the GitHub deployment.
- `astro_os_signals` stores owner-readable monitoring signals. A private Postgres function scans owner-scoped `owner_tasks` every 15 minutes via pg_cron, when the owner's autonomy setting enables read-only monitoring. It creates overdue and due-soon task signals plus maintenance-due signals from owner-scoped maintenance records, and resolves signals when tasks are completed/cancelled or maintenance dates move outside the alert window.
- Current autonomy defaults for the owner are maximum initiative, read-only monitoring enabled, draft creation enabled, low-risk automation disabled, and approval required for medium/high/critical actions.
- The scheduled monitor currently covers owner tasks only. It does not inspect reservations or vehicles using service-role access, send messages, change bookings, process money, or control hardware.
- The scheduler is active. A manual scan was executed successfully; there were no active signals at verification time.
- Browser interaction and authenticated end-to-end testing still need to be performed in the owner's logged-in command center.
