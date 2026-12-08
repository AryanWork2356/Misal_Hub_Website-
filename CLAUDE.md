# Misal Hub — handoff for the next Claude

Read this first. It says what the project is, what is already built, how it is built, the owner's rules, and what is still open.
Details of the external accounts are in `docs/SETUP.md`; the run/architecture notes are in `README.md`; env var names are in `.env.example`.

## The business

- **Misal Hub**: Maharashtrian misal pav shop, Shop 2/3, Silver Cassia Apartment, Pleasant Park Road, Mira Road East, Thane 401107. Open **8 AM – 8 PM** daily (IST), running since **2015**.
- Phone **+91 90041 67448** (WhatsApp 919004167448). Founders: **Vinay Jadhav and Sonam Jadhav**. Legal name is probably "AK Misal Hub" (not confirmed, do not put it on the site until the owner gives exact spelling and address).
- The site does two jobs: **sells food online** (home delivery and pickup, online payment only, no cash on delivery) and **sells franchises**.
- Live at **https://www.misalhub.com** (GoDaddy domain, hosted on Vercel). Repo: **https://github.com/AryanWork2356/Misal_Hub_Website-** (repo may stay public).
- The folder `D:\Data\misalhub` is the OLD static site. The real project is **`D:\Data\misalhub-next`** (this repo). Work only here.

## Owner's working rules (follow these)

1. The owner (Aryan) wants things fast, attractive and professional. They sometimes write Hinglish and sometimes English. **Reply in the language their latest message is written in**; do not switch language on your own. Keep replies short and plain.
2. **Commit and push to GitHub after every change**, without being asked. Only this repo. Commit message ends with the Co-Authored-By line the harness gives.
3. **Never put secrets in the repo** (no API keys, tokens, passwords, `.env.local`). The owner once pasted a GitHub token in chat; it should be deleted/revoked on GitHub.
4. **Ask before changing** anything the owner said is better handled on their side (accounts, KYC, legal wording, pricing decisions).
5. Franchise page standing rules: **no emojis**. (The earlier "no price on the page" rule was replaced on the owner's request: the page now shows the fee and deposit, see below.)
6. Do not promise things to customers or franchisees that the owner has not decided (for example "lifetime" royalty-free).
7. Test before saying "done". Say plainly what failed or was skipped.

## Stack

- **Next.js 16.4 (App Router, Turbopack, `cacheComponents` on)**, React 19, TypeScript, GSAP + Lenis for effects. Read `AGENTS.md`: this Next version differs from older ones; check `node_modules/next/dist/docs/` before using unfamiliar APIs.
  - With cacheComponents: no `new Date()` / random during prerender in client components (use effects or `connection()`); route handlers that read live data call `connection()`.
- Backend is **Google Sheet + Google Apps Script** (`apps-script/Code.gs`, deployed as a Web app). Orders, franchise applications, shop status, menu stock, accounts/offers live in the Sheet. Emails go out through the script.
- **Razorpay** for payments (checkout + signature verify + webhook as safety net). **Google Maps Platform** (Geocoding, Routes, Places New) for delivery distance, address search and real Google reviews. **Google sign-in** + email login for customer accounts (HMAC-signed session cookie, `SESSION_SECRET`).
- Tests: `npm test` (vitest, pricing/hours/signatures), `npm run build`, `npm run test:integration` (real server vs stand-ins for Razorpay and Google). Browser tests were done with puppeteer-core driving Edge (headless) against `next start -p 3100`.

## How the code is organised

- `src/app/**/page.tsx` pages: `/` home, `/our-menu` (browse menu), `/jain-menu`, `/menu` (ordering: menu + cart + checkout), `/about`, `/franchise`, `/bulk-orders`, `/offer`, `/my-orders`, `/credits`, and legal pages (`privacy-policy`, `terms`, `refund-policy`, `delivery-policy`). `src/app/api/**` holds the route handlers (auth, bulk, checkout create/verify, delivery quote, franchise, orders, promo, razorpay webhook, status, track).
- `src/data/menu.ts` — menu, prices, Jain prices, config. `src/data/reviews.ts` — fallback sample reviews. `src/data/legal.ts` — policy text.
- `src/lib/pricing.ts` — **single source for prices, delivery rules and opening hours**; the server re-prices every cart, the browser only previews. Never trust a price from the browser.
- `src/lib/server/*` — server-only code: `sheet.ts` (Apps Script calls), `razorpay.ts`, `session.ts`, `guard.ts` (rate limits), `status.ts` (owner's pause switch and out-of-stock list), `geo.ts`, `reviews.ts`, `login.ts`, `orderView.ts`, `env.ts`.
- `src/lib/seo.ts` — page metadata helper, JSON-LD, and all FAQ text (`FAQ`, `FRANCHISE_FAQ`).
- `src/components/` — `PageShell`, `Topbar`, `Navbar`, `Footer`, `FloatButtons` (WhatsApp widget), `MenuApp` (menu, cart, checkout), `OrderTracker`, `MyOrders`, `ApplyForm`, `BulkForm`, `FaqSection`, etc.

### CSS (important gotcha)

The CSS is **legacy CSS auto-scoped per page**. Do not edit `src/styles/*.css` by hand.
Edit `legacy/premium.css` (shared premium styles, also used by all pages), `legacy/franchise.css`, `legacy/order.css`, etc., then run:

```
node scripts/scope-css.mjs
```

That regenerates `src/styles/<page>.css`, scoped under `.pg-home`, `.pg-menu`, `.pg-about`, `.pg-franchise`, and renames keyframes. Every page is wrapped in `<PageShell page="home|menu|about|franchise">`. Add `?nofx` to a URL to switch animations off for screenshots. Brand colours: dark brown background, orange (`#FF8A1F`) accents, Playfair Display headings, Poppins body.

## What is already built and working

**Ordering**
- Menu with regular/Jain prices, cart, checkout, delivery or pickup, Razorpay payment, order saved to the Sheet, emails to shop and customer.
- Delivery fee by road distance from the shop pin: **free when the food total is ₹500 or more** (before any offer discount); otherwise **₹50 up to 1 km, ₹80 up to 5 km**; **no delivery beyond 5 km**. Rules in `DELIVERY` / `deliveryQuote()` (`src/lib/pricing.ts`). The cart and cart bar always show `FreeDeliveryBar` ("Order ₹X more for FREE delivery") while delivery is open. Open hours 8–8 IST are enforced on the server too.
- **Direct-order promise (owner's main selling point):** shop prices, no delivery-app markup, no platform or packaging fee. Shown by `DirectPerks` on the home page, `DirectStrip` on the menu, the cart footer, offer page, FAQ and policies. If any fee is ever added, change all of these. Competitor apps are deliberately not named.
- Owner switches (Sheet "Settings" tab): pause delivery, pause pickup, with a message. Menu tab: mark a dish **out of stock** with a note; server refuses it (409), cart blocks checkout.
- Accounts: Google sign-in (profile picture) and email login; **My Orders** in the profile menu; live multi-order tracker with ETA per order; finished orders stay visible for 10 minutes; cancelled orders show correctly.
- Offer system: QR + creative `/offer` page, **MISAL10** = 10% off first order, one use per phone number, per account e-mail and **per device**. A "device" is a browser: a random ID signed by the server (`src/lib/server/device.ts`), kept in the `mh_device` cookie with a local-storage backup, recorded in the Orders tab "Device" column. Marked used when the payment verifies. Clearing browser data or using another browser gives a new ID; phone and e-mail checks still apply. The Sheet-side check needs the updated `Code.gs` deployed.
- Bulk / party orders form. Real Google reviews via Places API (falls back to sample reviews until the key works).
- Security basics: HMAC session cookie, rate limits, server-side re-pricing, Razorpay signature checks.

**Site and SEO**
- Brown/orange theme, hero video on home, real shop photo, favicon and app icons, OG share image (`public/images/og-share.jpg`), sitemap/robots, JSON-LD, FAQ sections, breadcrumb schema. SEO notes are in `docs/SEO.md`.
- Phone-menu bug (header backdrop-filter trapping the menu), WhatsApp widget covering the page, default Next favicon, contact-us scroll bug: all fixed.

**Franchise page (`/franchise`, rebuilt last)**
- Hero with shop photo and a "0% monthly royalty, first 10 partners" seal; orange royalty band; 6 "what you get" cards; 5 steps; 5 standards; FAQ (6 items); dark apply form (`ApplyForm`, posts to `/api/franchise` → Sheet + email). CSS classes are `fr2-*` at the end of `legacy/premium.css`.
- Business decisions reflected on the page: no monthly royalty for the first 10 partners (without promising lifetime); **exclusive Misal Masala** supplied only by Misal Hub; outside board/banner; **no expensive cook needed** (we give the exclusive masala and full recipe, so a minimal low-salary helper can run the kitchen; "Simple to run" section plus FAQ, no salary figures promised); shop setup plan based on shop size; billing software and Excel/sales sheets; **each franchise must have its own delivery boys** in Misal Hub uniform (website orders are delivered by the outlet; Misal Hub does not supply riders), Zomato/Swiggy onboarding help; franchisee suggests the location and Misal Hub gives final approval; only Misal Hub boards, packaging and menu, no competing brands in the shop; hygiene, FSSAI and quality first; **3 missed online deliveries → online orders paused for that outlet**.
- **Investment section (owner decided)**: one-time franchise fee **₹6,00,000**, refundable security deposit **₹1,00,000** (returned as set out in the agreement), shop setup paid separately, priced by shop size and quoted after location approval, before commitment. **Owner's rule: never describe on the site who supplies setup items, where they come from, or at what rate.** Keep that kind of internal business detail out of this public repo too. Shown on the page and in the FAQ (`FRANCHISE_FAQ`, now 9 items). Exit terms and penalties stay in the agreement, not on the page. If the owner changes the numbers, update `INVEST` in `src/app/franchise/page.tsx` and the cost/deposit answers in `src/lib/seo.ts`.

## QR menu card (`/menu-card`)
- Page: `src/app/menu-card/` (noindex): `QrMenu.tsx` + `qrmenu.module.css`. Rebuilt 2026-12-04 at the owner's request, because on a phone customers saw one picture per screen: it is now a compact list built from `src/data/menu.ts` (never the `test` category), with a Regular / Jain switch and sticky section buttons. Keep it dense: many dishes per screen.
- **Owner's rule (2026-12-04): this page is for dine-in customers to look at dishes and prices, nothing else.** No cart, no ordering, no link to `/menu` or any other page: so no site header or footer, floating WhatsApp, order tracker, Call or Download buttons. The logo is not a link.
- The old picture card is still there behind "Show the picture menu card" (`public/images/menucard/p1..p10.webp`, `const PICTURES = 10` in `QrMenu.tsx`) with `public/Misal-Hub-Menu.pdf`. Price changes in `menu.ts` update the list by themselves, but not these pictures or the PDF.
- The printed QR never changes: it encodes `https://www.misalhub.com/menu-card?src=qr`. To change the picture card, replace the p*.webp files and the PDF, then bump the `?v=N` cache number in `QrMenu.tsx` (images), commit and push.
- Update pipeline: PyMuPDF renders each PDF page -> Pillow resize to 1200 px -> WebP q78 -> light PDF built from JPEG pages. `scripts/update-menu.py` is an unfinished, untested helper (untracked): do not rely on it.
- QR artwork in `brand/qr/` (`qr-menu-brown.png` brown/orange gradient with round logo in the middle, `qr-menu-brown-poster.png`). Made with python `qrcode` (error correction H), drawn with Pillow (rounded squares scan; fully round dots did not), verified by decoding with OpenCV `QRCodeDetectorAruco`.
- The online `/menu` data (`src/data/menu.ts`) was synced to "Misal hub new menu (6).pdf" on 2026-11-22. Open question for the owner: PDF says "Aloo Paratha with Curd (4 Pc) Rs 100" but the site still has 2 Pc Rs 150; Jain combo text says "1ML Mineral Water" (typo for 1 Ltr).

## Jain menu page (`/jain-menu`)
- Page `src/app/jain-menu/` (CSS module, line art in `art.tsx`). Content follows the owner's printed Jain menu (21 dishes); prices come from the `j` prices in `src/data/menu.ts` via `src/data/jainMenu.ts`, and a unit test pins the printed prices. "Order Online" opens `/menu?jain=1` (Jain mode). Linked from `/our-menu`, `/menu`, the footer and the sitemap.
- Photos in `public/images/jain/` (hero, usal, sabudana, poha) are AI-generated in the owner's Canva account, made without onion/garlic/potato. Upma, Chole Puri and Sandwiches use line drawings because the Canva credit quota ran out; do not substitute photos showing onion, potato or meat.
- Open questions: spelling "Nikahara" (as printed); the online Jain menu also has 3 thalis and 3 combos that are not on this printed card.
- Removed the Veg Grill and Tandoori Mayo sandwich photos: they showed meat (brisket) on a vegetarian menu. Check any stock photo before adding it.

## Main menu, ordering look and printed menus (2026-12-04)
- `/our-menu` is the browse menu the "Menu" links open (built from `menu.ts`, never shows the `test` category). `/menu` stays the ordering page; "Deliver Now" goes there.
- Ordering page look lives in `src/app/menu/order-theme.css` (scoped to `.pg-menu.order-page`, loaded on top of the generated CSS). Cart, checkout and payment code were not changed.
- Dish pictures are chosen in `src/lib/dishPhoto.ts` from `img` in `menu.ts`. The shop's own camera photos (2026-12-04) are `public/images/menu/shop/<id>.jpg` (840 px) with a square copy in `shop/thumb/` (240 px; other menu photos keep theirs in `images/menu/thumb/`); `misal-thali-round.jpg` is the opening picture of `/our-menu` and `/menu`. Chulha misal and sabudana vada are still cut-outs in `public/images/dishes/`. Jain mode has an explicit safe list: the shop's misal photos show onion, so they are not used there. The owner's originals in `Dishes_Img/` are not committed.
- **Owner's rule: do not change the QR-linked page `/menu-card` as a side effect of other work** (they objected when a Jain link was added unasked). They asked for the compact phone list on 2026-12-04.
- Phones (640px and under): `/menu` shows dishes as rows and `/our-menu` uses side-by-side cards, so several dishes fit on a screen.
- Printed menus: `print-menus/` (see its README). Content is `print-menus/source/menu-data.mjs`, typed from the owner's two source PDFs; run `check.py` after any rebuild. They are separate from `menu.ts`.
- Waiting on the owner: Aloo Paratha (printed 4 Pc Rs 100, online 2 Pc Rs 150); "Nikahara"/"Nikhara" spelling; the Jain "no onion, garlic or root vegetables" line on the printed Jain menu (not in the source PDF); seasonal Aamras prices; a real photo for Fry Misal Thali.

## Changes on 2026-11-22
- Franchise fee is now Rs 6,00,000 (deposit Rs 1,00,000 refundable). Next.js upgraded to 16.4.6 (build no longer shows the security error). Hero video re-encoded (16 MB -> 4.9 MB, 720p, no audio). Checkout now re-geocodes the typed address and rejects a pin more than 2 km from it (fails open if the map lookup is down). ESLint is clean (two React-19 rules turned off on purpose, see `eslint.config.mjs`).

## Order e-mails (Apps Script)
- Paid orders (delivery and pickup) are e-mailed to the Script property `ORDER_EMAILS` (comma separated), else `NOTIFY_EMAIL`. `testOrderEmail` sends a sample. `CUSTOMER_EMAILS=NO` stops customer confirmations. Never commit real addresses for these.
- Free Gmail script limit is about 100 recipients a day, shared with sign-in codes; failures are written as a note on the order's Status cell. After any `Code.gs` change the owner must deploy a new version.

## How to run and ship

```
cd D:\Data\misalhub-next
npm install
npm run dev                       # http://localhost:3000
npm run build && npx next start -p 3100
npx tsc --noEmit
```

- A build takes about 3–4 minutes on the owner's PC. Do not start a second `next build` while one runs ("Another next build process is already running"); stop stray node processes and delete `.next/lock` if needed.
- `next build` currently compiles and generates all pages, then prints a **SecurityFatalError** advisory saying Next 16.4.0 has a known vulnerability, and exits with code 1. If Vercel deploys fail with this, upgrading Next is the fix; confirm with the owner first.
- Push to `main` on GitHub; Vercel deploys automatically.
- Windows shell: heredocs with quotes get mangled. Prefer writing a file and running it. Use the Edge executable at `C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe` for puppeteer-core.
- Test lessons: use separate servers for rate-limit tests; freeze the clock when testing open/closed hours; the shared WhatsApp widget contains emojis, so an "emoji check" on a whole page always trips on it.

## Environment variables (names only; values live in Vercel, never in the repo)

`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `APPS_SCRIPT_URL`, `APPS_SCRIPT_SECRET`, `GOOGLE_MAPS_API_KEY`, `GOOGLE_PLACE_ID`, `SHOP_LATLNG`, `NEXT_PUBLIC_GOOGLE_CLIENT_ID`, `NEXT_PUBLIC_SITE_URL`, `SESSION_SECRET`, and test-only flags `ORDERS_IGNORE_HOURS`, `ORDERS_TEST_MODE`, `ORDERS_DELIVERY_PAUSED`, `ORDERS_PICKUP_PAUSED`. Production must leave the test flags empty. Optional bot check on the franchise and bulk forms: `NEXT_PUBLIC_TURNSTILE_SITE_KEY` (build time) and `TURNSTILE_SECRET_KEY` (server); both unset = check is off. Browser-protection headers are in `next.config.ts` (no CSP on purpose: Razorpay and Google load their own scripts).

## Still open (waiting on the owner, not on code)

1. **Redeploy the Apps Script** (`apps-script/Code.gs`) after every change to it; the new web-app version must be deployed or the site keeps using the old one.
2. **Razorpay**: test keys, one test payment, webhook, then KYC. KYC address proof is a problem because the shop is rented.
3. **Google Cloud**: add a billing card, enable Maps/Places/OAuth. After that, disable the sample reviews.
4. Transfer **Google Business Profile** ownership. The phone number Google shows (086918 96366) differs from the site's +91 90041 67448; make them consistent.
5. Give the **exact legal name and address** for footer and policies; review the policy pages (privacy, terms, refund, delivery).
6. **Vercel Pro** is needed for commercial use. Delete the pasted GitHub token.
7. Write the franchise agreement itself (royalty after the first 10 partners, deposit refund conditions, exit, penalties). The page only promises what the agreement will say, so have a lawyer check it.

## Ideas offered but not built

- ₹200 service-recovery credit for a bad delivery.
- One-offer-per-address check (MISAL10 is currently one per phone number).
- Real dish photos in `public/images/menu/<dish-id>.jpg` (missing files are skipped).
- Legal name "AK Misal Hub (proprietor Vinay Jadhav)" in footer and policies once confirmed.
