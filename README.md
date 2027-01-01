# Jhalak

## Setup
1. Supabase: create a project. In SQL Editor run `supabase/migrations/001_init.sql` and then `supabase/migrations/002_video_streaming.sql`. Optionally run `supabase/seed_demo.sql`.
2. Authentication: turn off public sign-ups, add your admin user, then run `update profiles set role='admin', display_name='Your name' where email='you@example.com';`
3. Cloudflare Pages: connect this repository, branch `main`, build `npm run build`, output `dist`.
4. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as build environment variables. Add `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` as server-side Pages variables. Never expose the service role key in client code.
5. Pushes to main deploy automatically. Add your custom domain and HTTPS.

## Video feature
Run migration `002_video_streaming.sql` after migration 001. It creates a separate videos table, a public metadata-only view, private `video-files` storage bucket, admin-only media policies and server-timed unlock RPCs. Existing public `thumbnails` bucket is reused.

In Cloudflare Pages > Settings > Variables and Secrets, configure `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` for production and preview environments as appropriate, then redeploy. Keep the service-role key secret and never set it as a VITE variable.

Admin: sign in at `/admin`, select Videos, upload a thumbnail and MP4/WebM/OGG file (maximum 500 MB), enter an individual HTTP(S) Adsterra Smart Link and publish. Public pages are `/videos` and `/watch/:slug`.

The gate opens the ad URL only after a user click, shows a 30-second countdown and best-effort detects closure of the opened tab. The server records session start time and refuses to mint a signed private video URL before 30 seconds. This is not proof that the ad was viewed or an impression was recorded; Smart Links do not expose a verifiable completion callback here. Refreshing loses the in-memory session and does not unlock the player.

## Ads
Existing Adsterra banner keys remain in `public/ad.html`, served from the `ads` branch. After changing them, push `main:ads`.

## Local development
`cp .env.example .env && npm install && npm run dev`.
