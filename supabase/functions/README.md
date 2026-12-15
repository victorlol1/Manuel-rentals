# Supabase Edge Function source map

These folders are the canonical source for the currently deployed production Edge Functions:

- `swift-endpoint/index.ts` → Supabase function `swift-endpoint` (Astro owner assistant).
- `astro-notifications/index.ts` → Supabase function `astro-notifications` (owner gate security events, SMS verification, push and scheduled notification dispatch).

The older `astro/index.ts` file is retained as historical source and is not the deployed `swift-endpoint` implementation. Do not deploy it over `swift-endpoint`.

Keep provider credentials in Supabase Edge Function secrets. Never commit API keys, service-role keys, VAPID private keys, Twilio credentials, or cron secrets.
