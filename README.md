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
Add rows to `website_settings`: key `ad_header`, `ad_homepage`, `ad_below-title`, `ad_below-video`, `ad_article-middle` or `ad_below-description`; value is the Adsterra banner code. Ads run in a sandbox that blocks forced redirects. Check that your ad units fill.

## Not built yet
Bengali interface, tags UI, ad and category screens in admin, sidebar and mobile-only ad slots, analytics (GA4, Cloudflare), upload percentage, newsletter, logo artwork, automated tests, full legal text.
