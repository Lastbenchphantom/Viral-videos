# Jhalak

This repository contains two frontend applications that share the existing Supabase backend.

- **Public website:** Next.js App Router in the repository root, deployed to Cloudflare Workers using OpenNext.
- **Admin CMS:** React + Vite in `admin/`, retaining the existing article/video management interface and direct Supabase uploads.
- **Backend:** existing Supabase project, PostgreSQL schema, Storage buckets, RLS policies, RPCs and `video-unlock` Edge Function. This migration does not change them.

## Public website

1. Copy `.env.example` to `.env.local`.
2. Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `NEXT_PUBLIC_SITE_URL`.
3. Run `npm install` and `npm run dev`.
4. Run `npm test` and `npm run build`.
5. For Cloudflare Workers, configure the same public variables in Worker settings and run `npm run deploy`.

The public site uses server-rendered Next.js routes for articles and video pages. `/api/video-unlock` forwards the existing start/cancel/complete requests to the current Supabase Edge Function. The private video bucket and server-timed unlock flow are unchanged.

## Admin CMS

1. Copy `admin/.env.example` to `admin/.env`.
2. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
3. Run `npm install --prefix admin` and `npm run dev --prefix admin`.
4. Build with `npm run build --prefix admin`.

Deploy `admin/dist` as a separate static Vite site, preferably on an admin-only subdomain. Keep Supabase authentication and the existing `is_admin` authorization check. Set `VITE_PUBLIC_SITE_URL` to the public Next.js site URL so video preview links open on the public domain.

## Backend and security

No Supabase migration, table, Storage bucket, Edge Function, RPC or secret is changed. Browser-facing code uses only the existing publishable/anon key. Never expose the Supabase service-role key in either frontend.

## CI validation

GitHub Actions installs both applications, runs the Node test suite, builds the Next.js public site, validates the OpenNext Cloudflare bundle and builds the Vite admin CMS.
