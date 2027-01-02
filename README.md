# Jhalak

## Setup
1. Supabase: create a project. In SQL Editor run `supabase/migrations/001_init.sql` and then `supabase/migrations/002_video_streaming.sql`. Optionally run `supabase/seed_demo.sql`.
2. Authentication: turn off public sign-ups, add your admin user, then run `update profiles set role='admin', display_name='Your name' where email='you@example.com';`
3. Cloudflare Pages: connect this repository, branch `main`, build `npm run build`, output `dist`.
4. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as build environment variables. The video unlock service runs as a Supabase Edge Function and uses Supabase's server-side service-role environment; do not place a service-role key in Cloudflare or browser variables.
5. Pushes to main deploy automatically. Add your custom domain and HTTPS.

## Video feature
Migration `002_video_streaming.sql` creates a separate videos table, a public metadata-only view, private `video-files` storage bucket, admin-only media policies and server-timed unlock RPCs. Existing public `thumbnails` bucket is reused.

The `video-unlock` Supabase Edge Function is deployed with JWT verification enabled. Cloudflare Pages routes `/api/video-unlock` to that function using the existing public Supabase key. The Edge Function uses Supabase's server-side `SUPABASE_SERVICE_ROLE_KEY` environment variable; no service-role key is exposed to the browser or stored in Cloudflare.

Admin: sign in at `/admin`, select Videos, upload a thumbnail and MP4/WebM/OGG file (maximum 500 MB), enter an individual HTTP(S) Adsterra Smart Link and publish. Public pages are `/videos` and `/watch/:slug`.

The gate opens the ad URL only after a user click, shows a 30-second countdown and best-effort detects closure of the opened tab. The server records session start time and refuses to mint a signed private video URL before 30 seconds. This is not proof that the ad was viewed or an impression was recorded; Smart Links do not expose a verifiable completion callback here. Refreshing loses the in-memory session and does not unlock the player.

## Ads
Existing Adsterra banner keys remain in `public/ad.html`, served from the `ads` branch. After changing them, push `main:ads`.

## Local development
`cp .env.example .env && npm install && npm run dev`.

## Monetization and discovery upgrade

See [docs/MONETIZATION_UPGRADE.md](docs/MONETIZATION_UPGRADE.md) for the optional additive migration, Adsterra Publisher API secret setup, CMS configuration, analytics definitions, limitations and rollback guidance. The feature branch preserves the current React + Vite architecture and existing public URLs; it does not perform the previously discussed Next.js migration.
