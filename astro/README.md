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
- Atlas can use owner-reviewed research notes curated through the Astro Evolution search workspace; Atlas does not silently run a live search from ordinary chat.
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


## Astro Field Systems (2026-12-21)

- Astro Core Edge Function v12 adds authenticated owner-only read commands for the operational Digital Twin, forensic reservation timeline, AI-assisted handoff photo review, emergency response protocols, security/audit intelligence, application-level engineering health and integration registry.
- Digital Twin composes owner-scoped vehicle, reservation, maintenance, task, handoff, recovery, incident and financial ledger records. Financial values are labeled as recorded ledger totals, not bank reconciliation or recognized accounting revenue.
- Forensic Timeline reconstructs a reservation from pickup/return handoffs, recovery-case events and owner incident reports. It does not determine liability.
- Visual Evidence Review accepts a reservation ID, retrieves only handoff photo paths belonging to the authenticated owner's reservation prefix, limits the image payload, and sends the photos to the configured Gemini endpoint for a cautious visual comparison. It must not identify people or determine fault. Provider/model compatibility and browser end-to-end behavior remain unverified; a failed model request is reported as unavailable rather than represented as success.
- Emergency Protocols provide owner-guided checklists for accidents, breakdowns, late returns, theft concerns, security incidents and damage. They do not call emergency services, contact customers, file claims or alter reservations.
- Threat Intelligence currently reviews Astro audit entries, owner incident reports and recorded OS signals. It is not a live Auth/WAF/network IDS feed.
- Engineering Health checks application-level authenticated data availability only. It does not claim source-code tests, infrastructure scanning or edge-log inspection.
- Incident Log writes owner-authenticated incident reports through Astro Core; incident rows are readable only by the owner.
- Integration Registry records real connection states and planned integrations. Supabase database and Astro Core are marked connected; GPS/OBD-II, cameras/vision, computer control, AR, outbound messaging, payment processor, live market research and multi-device live session sync remain unconnected or planned.
- Device Presence registers the current authenticated browser in `astro_device_registry` and lists the owner's registered browsers. It does not provide remote device control or shared real-time voice sessions.
- Voice commands now include opening Astro OS, live situation, fleet status, upcoming returns, maintenance watch, active signals, Digital Twin, Threat Intelligence, Engineering Health, Device Hub, and emergency response protocols.
- Background situational-awareness jobs run every 15 minutes for owner tasks, scheduled maintenance, expiring vehicle documents and open recovery cases. They create owner-readable signals; they do not contact anyone or modify operational records.
- All operational reads use the owner's authenticated JWT and existing RLS. Incident creation is owner-authenticated and audited. No payment, customer-contact, booking, contract, destructive or security-changing executor was added.

## Launch verification still required

- Open the deployed owner console, open Astro OS, and verify Command Deck and Field Systems render on desktop and mobile.
- Test a known reservation's Forensic Timeline and Visual Evidence Review with actual pickup and return images. Confirm the configured Gemini model accepts inline image input and check photo path ownership.
- Test owner incident creation, Digital Twin data availability, Device Presence registration, and voice commands in a real authenticated browser session.
- Confirm cron execution history after the first scheduled interval and inspect generated signals against actual owner records.
- Configure and test actual GPS/OBD-II hardware, camera/vision, computer-use runtime, outbound messaging, payment provider, live research, push notifications and cross-device synchronization before marking those integrations connected.
- Do not enable independent background AI workers until the worker secret, queue processor, retry policy, observability and authorization checks are securely configured and tested.


## Astro Evolution & Research Network (2026-12-21)

- The Astro OS console includes an Evolution tab backed by a dedicated owner-authenticated Edge Function, `astro-research` (JWT verification enabled).
- Multi-engine search adapters: DuckDuckGo HTML results and Wikipedia search are available without API keys. Optional adapters support Brave Search, Bing Web Search, Google Programmable Search / Custom Search JSON API, Tavily, and SerpAPI.
- Optional Edge Function secrets: `BRAVE_SEARCH_API_KEY`, `BING_SEARCH_API_KEY`, `GOOGLE_CSE_API_KEY`, `GOOGLE_CSE_CX`, `TAVILY_API_KEY`, and `SERPAPI_API_KEY`. Set these in Supabase Edge Function Secrets; never place them in browser code or GitHub. Provider status reports configured/not configured only and never returns secret values.
- Research runs and source metadata are persisted in owner-scoped tables. Search snippets are untrusted leads, not verified facts; Astro does not crawl arbitrary pages or treat search snippets as authoritative.
- The owner can review a result and explicitly save a learning note. Owner-reviewed notes are added to the Learning Vault and to Atlas/all-agent contextual memory. This is an explicit curation step; research is not silently promoted to truth.
- Evolution Scan uses the configured Gemini model to inspect the integration registry, recent specialist runs, learning notes and operational signals, then creates up to five testable upgrade proposals.
- Evolution proposals can be approved for build, rejected or deferred by the owner. `approved_for_build` is a review state only; it does not authorize self-modification, production deployment, permission changes or business actions.
- New tables: `astro_research_runs`, `astro_research_sources`, `astro_learning_notes`, and `astro_evolution_proposals`. RLS is enabled with owner-only policies.
- No search API credentials were provisioned by this deployment. Until optional provider secrets are added, only DuckDuckGo and Wikipedia are reported available. Actual browser testing and an authenticated search test remain required.


## Universal External Agent Integration Hub

- Astro Ecosystem includes an External Agent Hub for registering custom and third-party agents.
- Registry metadata includes provider, protocol (REST, webhook, MCP, A2A or custom), optional HTTPS endpoint, capability labels, description, and an owner-selected permission profile.
- Agent entries begin in `draft`; the owner may mark a configured endpoint `ready_for_test` or pause it. This state is not a verified connection.
- Tables: `astro_external_agents` and `astro_external_agent_runs`, both protected by owner-scoped RLS. Run-history storage is reserved for the future delegation gateway.
- The browser registry deliberately does not store API keys, bearer tokens, or other credentials. Do not paste secrets into the registry or website code.
- This release does not probe arbitrary endpoints, discover capabilities, dispatch external tasks, or claim that an agent is connected. A server-side gateway is still required for credential vaulting, endpoint allowlisting/SSRF protection, timeouts, rate limits, protocol adapters, response validation, audit logging, and owner-controlled task delegation.
- External agents must never receive direct Supabase service-role access. Future delegation must expose only explicitly permitted operations and keep sensitive business actions owner-approved.
