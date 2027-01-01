# Jhalak

## Setup (works from a phone browser)
1. Supabase: create a project. In SQL Editor run `supabase/migrations/001_init.sql` (optionally `supabase/seed_demo.sql`).
2. Authentication: turn off new sign-ups, add your user, then run `update profiles set role='admin', display_name='Your name' where email='you@example.com';`
3. Cloudflare: Workers & Pages > Create > Pages > connect this GitHub repo. Branch `main`, build `npm run build`, output `dist`.
4. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as environment variables, then redeploy. Never use the service_role key.
5. Add a domain under the project's Custom domains (HTTPS is automatic). Pushes to `main` deploy automatically.
6. Test: log in at `/admin`, publish, refresh the post URL, open `/sitemap.xml`.

Local: `cp .env.example .env && npm install && npm run dev`. CLI deploy: `npx wrangler pages deploy dist`.

## Ads
Adsterra banner keys are in `public/ad.html`, served from the `ads` branch. After changing them, run `git push origin main:ads`.

## Not built yet
Bengali interface, tags UI, ad and category screens in admin, sidebar and mobile-only ad slots, analytics (GA4, Cloudflare), upload percentage, newsletter, logo artwork, automated tests, full legal text.
