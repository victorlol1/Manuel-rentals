# Astro Launch Readiness

## Built into MANUEL RENTALS

- Astro OS Command Deck with authenticated read-only operational commands.
- Digital Twin snapshot for fleet, reservations, maintenance, tasks, handoffs, recovery cases, incidents and recorded financial ledgers.
- Forensic reservation timeline from handoff and recovery evidence.
- AI-assisted pickup/return photo comparison endpoint using owner-scoped handoff image paths.
- Owner-guided emergency response protocols.
- Owner incident report creation and audit trail.
- Threat intelligence from recorded Astro audit events and incident reports.
- Application-level engineering health checks.
- Integration registry with explicit connection states.
- Owner browser device registration and device inventory.
- Voice shortcuts for OS launch, operational summaries and emergency protocols.
- Scheduled 15-minute situational awareness for owner tasks, scheduled maintenance, expiring vehicle documents and open recovery cases.
- Owner-only RLS and authenticated owner reads.

## Connected now

- MANUEL RENTALS Supabase database, through authenticated Astro Core reads.
- Astro Core runtime, Edge Function version 12.
- PostgreSQL scheduled situational-awareness functions.
- Gemini API key is configured for text generation; multimodal photo-review compatibility still needs an end-to-end test.

## Not connected yet

| System | Needed before it can be marked live |
|---|---|
| GPS / telematics | Compatible hardware, provider account, API credentials and vehicle installation |
| OBD-II diagnostics | Supported adapters and secure provider integration |
| Live cameras | Camera source, consent/privacy rules and vision runtime |
| Desktop/browser control | Approved computer-use runtime and scoped authorization |
| AR/spatial interface | Compatible AR device and dedicated client |
| Customer SMS/email | Messaging provider, verified sender and delivery webhooks |
| Payments | Payment processor, reconciliation, approval-gated action executor |
| Live market research | Search connector and source attribution |
| Multi-device continuity | Secure device session sync, push delivery and voice handoff |
| Independent AI workforce | Secret-protected worker endpoint, durable queue, scheduler, retries and monitoring |

## Launch gates

1. Test the owner console on desktop and mobile.
2. Verify Command Deck and Field Systems are visible and functional.
3. Test Digital Twin and all read-only commands against live owner records.
4. Test forensic timeline with a real reservation ID.
5. Test photo comparison with pickup and return images; verify Gemini multimodal support.
6. Create and review an incident report.
7. Confirm device registration from two separate browsers.
8. Verify scheduled job execution history and resulting signals.
9. Run voice command tests, including emergency protocol shortcuts.
10. Complete integration-specific privacy, security, permissions and failure-mode testing.

No integration should be labeled connected until a real account/device is connected and a successful test has been recorded. Astro must never autonomously contact emergency services, customers, insurers or law enforcement, move money, sign contracts, alter bookings, delete records or change access controls.


## Astro Evolution / Research Network

- [x] Deploy `astro-research` Edge Function v2 with JWT verification enabled.
- [x] Add multi-engine adapters for DuckDuckGo, Wikipedia, Brave, Bing, Google CSE, Tavily and SerpAPI.
- [x] Add owner-scoped research run/source storage, reviewed learning notes and evolution proposals.
- [x] Enable RLS and owner-only policies on all four new tables.
- [x] Add Evolution tab to Astro OS with provider availability, search, source review, Learning Vault curation and Evolution Scan.
- [ ] Add optional provider API secrets in Supabase to activate Brave, Bing, Google CSE, Tavily and SerpAPI.
- [ ] Test multi-engine search from an authenticated owner browser and verify stored source records.
- [ ] Test saving a reviewed learning note and confirm Atlas receives it in its next chat context.
- [ ] Run Evolution Scan in the owner console and review generated proposals.
- [ ] Verify browser rendering on desktop and mobile after GitHub Pages refresh.
