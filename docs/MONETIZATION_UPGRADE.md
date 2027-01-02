# Jhalak monetization and discovery upgrade

This branch keeps the existing React + Vite public site, React + Vite CMS, Supabase backend, Cloudflare Pages deployment and existing public routes. It intentionally does not migrate the public site to Next.js.

## Changes in this branch

- CMS Ad Manager for placement HTML, activation, page/device/country targeting, scheduling, priority and per-placement frequency limits.
- Global emergency ad switch and global/per-page/per-session/mobile frequency caps.
- A/B experiment setup with stable per-session assignment and privacy-preserving daily assignment/impression aggregates.
- Public ad delivery through isolated sandboxed iframes for CMS-managed placements; existing legacy Adsterra scripts remain in place and respect the global emergency switch.
- Cloudflare Pages `/api/geo` function reads only `request.cf.country` for country targeting.
- Trending video ranking uses daily aggregated video views, total views and publication recency. Video pages increment aggregate view counts and show related videos.
- Article pages show up to five same-category/popular related stories.
- Revenue dashboard supports date filters, CSV imports, pageviews, Page RPM, impressions, clicks and CTR. Imported provider revenue is labelled separately; unique visitors and pages/session are not claimed.
- Authenticated server-side Adsterra Publisher API proxy at `/api/adsterra-stats`. The publisher token is never sent to the browser.
- Dynamic article/video metadata, canonical URLs, Open Graph/Twitter cards, Article/WebPage JSON-LD, Organization/WebSite JSON-LD, large-image preview directive, and category/article/video sitemap entries.

## Database migration

Apply `supabase/migrations/004_monetization_discovery.sql` once in the Supabase SQL editor after the existing migrations. It is additive and does not delete existing records, tables, columns or storage buckets.

New tables: `ad_placements`, `ad_experiments`, `ad_revenue_daily`, `video_daily_views`, and `ad_experiment_daily`.

New functions: `add_video_view`, `get_trending_videos`, and `record_ad_experiment_event`.

The existing `public_videos` view is replaced with an additive extension of its existing columns: `category_id`, `view_count`, and `updated_at`. The existing video storage path and unlock RPCs are unchanged.

## Adsterra Publisher API setup

Adsterra documents a free Publisher API for publisher domains, placements and statistics (impressions, clicks, CTR, CPM and revenue). It uses an API token in the `X-API-Key` header and supports GET requests. See the official [Publisher API guide](https://adsterra.com/blog/how-to-use-adsterra-publishers-api/) and [API documentation](https://docs.adsterratools.com/public/v3/publishers-api/operations/get-statistics).

1. In Adsterra Publisher dashboard, open Settings → API and generate a Publisher API token.
2. Add the token as a **server-side Cloudflare Pages secret** named `ADSTERRA_API_TOKEN`. Do not use a `VITE_` prefix and do not expose it to the browser.
3. Ensure the Pages Functions runtime has `SUPABASE_URL` and `SUPABASE_ANON_KEY` available. The existing functions also accept `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` if already bound at runtime.
4. Sign in to the CMS as an administrator, open Revenue, select the Adsterra domain, choose dates and fetch the live report.
5. If the API token is not configured or the provider is unavailable, import a CSV export instead.

The API endpoint validates the Supabase session and checks `is_admin()` before calling Adsterra. It only proxies a fixed publisher API host and fixed domains/stats endpoints.

## Placement setup

Create placement records using keys that correspond to existing public `AdSlot` anchors (for example `header`, `homepage`, `below-title`, `below-video`, `article-middle`, `below-description`, `sidebar-tall`, `sidebar-short`). Creating an arbitrary new key does not automatically create a new visual position; a matching `AdSlot` anchor must exist in the public React page. This avoids inserting unknown ads at arbitrary locations.

Paste the Adsterra publisher embed code into the placement editor. The public site renders this content inside a sandboxed iframe. Some provider formats that require top-level page access may not work inside a sandboxed iframe; keep the existing page-level Social Bar/Popunder integration for those formats unless separately verified with Adsterra. The legacy page-level scripts are preserved and obey the emergency on/off switch, but they do not yet use the per-placement country/device rules or per-placement frequency counters.

Country targeting relies on Cloudflare Pages Functions exposing `request.cf.country`. If the site is served outside Cloudflare or that value is unavailable, country-targeted placements are not shown.

## Analytics semantics and limitations

- Adsterra API figures are provider-reported values. CSV rows are imported provider reports.
- Pageviews are article view events plus aggregated video views for the selected date range.
- Page RPM uses imported CSV revenue divided by site pageviews. It is not an Adsterra-reported metric unless calculated independently from matching provider data.
- Unique visitors and pages per session are not available because this upgrade does not introduce visitor fingerprinting or persistent visitor identifiers.
- A/B reporting records aggregate assignments and iframe impressions. Clicks and variant-attributed revenue are not measured by the current implementation; do not treat assignment/impression counts as conversion results or statistical significance. The live Publisher API panel normalizes daily rows when the provider returns date, placement, country, device, impressions, clicks and revenue fields, then upserts them into the date-filtered revenue table. It retains the raw response for inspection when row fields differ. If API and CSV reports overlap, dashboard KPI totals prefer API rows to avoid double counting; both source records remain stored and visible.
- A/B assignment uses a first-party sessionStorage identifier only; no fingerprinting or cross-site identifier is created.

## Deployment and rollback

- Do not merge or deploy automatically. Review this branch first.
- Before enabling CMS placements, apply migration 004 and verify the public site still loads with no placements configured. Legacy Adsterra placements remain the fallback.
- Add `ADSTERRA_API_TOKEN` only as a server-side Pages secret when ready to use the live API.
- Roll back application changes by reverting commits on this feature branch or deploying the previous production commit. Do not delete the additive migration's tables until any imported reports or experiment aggregates are no longer needed. If database rollback is required, take a backup and remove only the new objects from migration 004; preserve `videos`, `public_videos` and all pre-existing schema objects.
