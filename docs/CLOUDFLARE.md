# Moving the website to Cloudflare Workers (branch `cloudflare`)

Status (8 December 2026): up to date with `main` (security headers + optional Turnstile bot check merged in); `npx opennextjs-cloudflare build` succeeds locally; 114 page/order checks passed on the Vercel build against stand-ins for the Google Sheet and Razorpay.
**Not yet deployed to Cloudflare.** `main` (Vercel) is untouched and stays the live site until the domain is switched.

## What changed on this branch
- `@opennextjs/cloudflare` + `wrangler`; `wrangler.jsonc`, `open-next.config.ts`, `public/_headers`, `.nvmrc` (Node 22).
- Visitor IP for rate limits comes from `cf-connecting-ip` on Cloudflare (`src/lib/server/guard.ts`).
- `*.workers.dev` addresses are sent `noindex` (`next.config.ts`).

## Trial deployed (8 December 2026)
Deployed from a PC with `opennextjs-cloudflare deploy` (Node 22): https://misal-hub-website.misalhub1204.workers.dev (Worker `misal-hub-website`, KV namespace `misalhub-cache` id in `wrangler.jsonc`).
Checked live: 14 pages and assets 200; security headers present; `x-robots-tag: noindex` on workers.dev; 40 page loads and 30 API calls without a single 5xx; checkout and franchise correctly answer "being set up" (no secrets set on this copy, so nothing reaches the real Sheet).
**Found:** the in-memory rate limit does NOT hold on Cloudflare (7 bad franchise posts in a row, none got 429: requests land on different instances). Use a Cloudflare rate-limiting rule on the domain (dashboard, needs the domain on Cloudflare) and the Turnstile bot check; see below.

## Bug found and fixed (12 December 2026)
The home page returned error 1101 four days after the trial deploy. Cause: Next.js Cache Components cannot re-render a page on a Cloudflare Worker (the request hangs: "Next.js cannot guarantee that Cache Components will run as expected due to the current runtime's implementation of setTimeout()"). Only `/` had a timed cache (Google reviews, 1 hour / 1 day), so only `/` broke once its saved copy expired.
Fix: `src/lib/server/reviews.ts` now uses a 30-day / 1-year cache, so the page never has to be re-rendered between deploys. **Google reviews therefore refresh on each deploy** (redeploy to refresh). Never add a short `cacheLife` to a page on this branch.

## Known limits
- The adapter warns "Cache Components are not fully supported on Cloudflare yet". Pages worked locally; **timed refresh of cached data (Google reviews) is not verified** until deployed.
- Local runs cannot enforce the free plan's 10 ms CPU limit. If the deployed trial shows "Error 1102 / exceeded resource limits", use the Workers Paid plan.
- Building on Windows works but the adapter does not fully support it: deploy from GitHub (Cloudflare builds on Linux).
- Worker size: about 1.5 MB gzipped.

## Deploy the trial
1. Cloudflare dashboard -> Storage & Databases -> KV -> create a namespace `misalhub-cache`. Put its ID (not a secret) in `wrangler.jsonc`: `{ "binding": "NEXT_INC_CACHE_KV", "id": "..." }`.
2. Workers & Pages -> Create -> import the GitHub repository, branch `cloudflare`.
   Build command `npx opennextjs-cloudflare build`, deploy command `npx opennextjs-cloudflare deploy`.
3. **Build** variables: `NEXT_PUBLIC_GOOGLE_CLIENT_ID` (baked in at build time), `GOOGLE_MAPS_API_KEY`, `GOOGLE_PLACE_ID`, and optionally `NEXT_PUBLIC_TURNSTILE_SITE_KEY` (the bot check on the franchise and bulk forms; also set the secret `TURNSTILE_SECRET_KEY` at runtime; both unset = off).
4. **Runtime** variables and secrets (Worker -> Settings): every name in `.env.example` that is set in Vercel. For the trial use Razorpay **test** keys.
5. Test on the `*.workers.dev` address. Google sign-in works there only after adding that address to the OAuth client; e-mail sign-in works at once.

## Switch the domain (only after the trial passes)
1. Add `misalhub.com` to Cloudflare, copy every existing DNS record (including any MX/TXT), then change the nameservers at GoDaddy.
2. Worker -> Settings -> Domains: add `www.misalhub.com`; add a redirect rule from `misalhub.com` to `https://www.misalhub.com`.
3. Put the live Razorpay keys in. The webhook address does not change.
4. Keep the Vercel project for two weeks as a fallback.

_Nameservers moved to Cloudflare on 12 December 2026 (GoDaddy now points to itzel/mike.ns.cloudflare.com). Build settings saved by the owner; this line is a test push to start an automatic build._
