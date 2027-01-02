> **Superseded decision (2027-01-02):** The user chose to skip the Next.js migration. The public site remains React + Vite, the admin CMS remains React + Vite, and existing Supabase/Cloudflare deployments and public URLs stay unchanged. This document is retained only as historical planning context; do not execute its Next.js migration steps.

# Jhalak monetization upgrade and public URL preservation plan

## Confirmed baseline

- Repository: `Lastbenchphantom/Viral-videos`
- Base branch at inspection: `main`
- Working branch: `feature/jhalak-monetization-upgrade`
- Current public Pages hostname in source: `jhalak-5y8.pages.dev`
- Separate admin hostname hardcoded in the current client: `jhalak-admin.mdzakaria-engineer.workers.dev`
- Current app is a single Vite/React bundle. The public routes and the admin route are currently composed in `src/main.jsx`; the public host redirects `/admin` to the separate admin Worker.
- Existing backend is Supabase. Existing article and video schemas, private video storage, unlock Edge Function, Pages Functions, SEO handlers, and Adsterra integration must remain compatible.

## Target architecture

1. Public website: Next.js App Router, deployed on Cloudflare Workers using the Cloudflare-supported Next.js runtime (prefer the currently recommended vinext path if it supports the required application features; otherwise use the documented OpenNext adapter).
2. Admin CMS: remain a separate React + Vite application deployed to the existing admin Worker hostname. Do not bundle the admin into Next.js.
3. Backend: retain the existing Supabase project, database, authentication, storage buckets, RPCs, and Edge Functions.
4. Public routes: preserve existing paths and semantics, including `/`, `/video/:slug`, `/videos`, `/watch/:slug`, `/latest`, `/trending`, `/category/:cat`, `/search`, and legal pages.
5. Keep existing Cloudflare Pages project and hostname `jhalak-5y8.pages.dev` as the stable public entry point during migration. A Pages Function reverse-proxy/compatibility layer may front the Next.js Worker so the browser-visible origin remains unchanged. Do not assume that a Pages-generated `pages.dev` hostname can be attached directly to a Worker; Cloudflare's documented Pages-to-Workers migration gives Workers a `workers.dev` hostname, while custom-domain migration has separate DNS steps. Validate the proxy approach in a preview/staging environment before any production cutover.
6. No DNS edits, Pages project deletion, Worker rename, production environment-variable changes, production deployment, or public URL change as part of this branch work.

## Required feature groups from the supplied PDF

- Centralized Ad Manager in the existing CMS: placement CRUD, enable/disable, page and device targeting, country targeting using trusted Cloudflare request metadata where available, campaign schedule/priority, frequency rules, safe script loading and no duplicate script execution.
- Trending videos and related article/video recommendations: use existing content, category and view data; avoid expensive per-card queries and keep deterministic fallback behavior.
- Revenue analytics in the CMS: clearly distinguish actual provider-reported revenue from estimates or manually imported CSV data. Do not invent or imply an Adsterra reporting API. Restrict analytics access to authorized admins.
- Smart ad frequency and A/B testing: configurable caps and stable variant assignment; avoid deceptive clicks, forced redirects, or blocking video playback.
- SEO and Google Discover: server-rendered metadata, canonical URLs, Open Graph/Twitter cards, appropriate Article/VideoObject structured data, sitemap/robots correctness, image metadata, internal links, and performance/mobile checks.

## Safety and compatibility constraints

- No destructive migrations. Any required schema work must be additive and backward-compatible.
- Preserve current RLS policies, admin authorization checks, article/video records, thumbnails, private video files, signed URL flow, and 30-second server-enforced unlock behavior.
- Never expose Supabase service-role credentials or arbitrary executable ad scripts to unauthorized users.
- Preserve the existing ad and video behavior unless the PDF explicitly calls for a safe improvement.
- Do not claim a test passed unless it is actually run.
- Do not merge or deploy until the owner explicitly approves.

## Validation and release gates

- Add tests for ad targeting/frequency/variant assignment, recommendation ranking, revenue import parsing and authorization, metadata/structured-data generation, and public route compatibility.
- Run dependency install, lint/type checks where configured, unit tests, production builds for public Next.js and admin Vite separately, and integration checks against a safe test environment.
- Smoke-test article publishing/editing, video publishing/playback/unlock, admin login/RLS, sitemap, robots, social metadata, and mobile/desktop layouts.
- Verify the public hostname remains exactly `jhalak-5y8.pages.dev` through the compatibility proxy before proposing any production cutover.
- Keep rollback available by retaining the existing Pages deployment and reverting the proxy/Worker target. No destructive cleanup.
