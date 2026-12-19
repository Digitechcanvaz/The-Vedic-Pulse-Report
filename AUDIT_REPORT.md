# Independent Master Audit — The Vedic Pulse (`https://www.thevedicpulse.in`)

- **Audit Date:** 2026-12-18
- **Scope:** Read-only full-stack audit across Areas **A–K** (astrology engine, payments/pricing, security, privacy/legal, frontend/UX/i18n, performance, SEO, tracking, config/infra, code quality/licence, failure handling).
- **Mode:** AUDIT ONLY. No existing project files were modified; only this file (`AUDIT_REPORT.md`) was created.
- **Secrets Policy:** No secret values are printed anywhere in this report.

---

## 1. Verdict

# **NO-GO** *(Updated after P0 re-test on 2026-12-18)*

**3 of 5 P0 findings are now `FIXED` (`PAY-01`, `PAY-02`, `SEC-01`).** Launch remains blocked by **`LEG-01` (`STILL OPEN` — missing production env vars)** and **`PERF-01` (`NOT VERIFIED` — timeout guard added, default Gemini models unverified live)**.

### P0 Re-test Results (2026-12-18)

| Finding | Status | Evidence |
| :--- | :--- | :--- |
| **`PAY-01`** | **FIXED** | `server/payments.ts:29-31` now returns `false` when `RAZORPAY_KEY_SECRET` or `signature` is empty. Re-test (`tsx`): `empty secret + forged HMAC: false`, `empty secret + empty sig: false`, `valid secret + empty sig: false`, `valid secret + valid sig: true`, `valid secret + tampered sig: false`. |
| **`PAY-02`** | **FIXED** | `server/app.ts:55-57` adds `payOk()` and enforces it in `/api/payments/webhook` (line 105), `GET /api/reports/:id` (line 205), and `POST /api/reports/recover` (line 227). Live Express webhook test with valid HMAC: underpaid (`100` vs `9900`) → `created`; wrong currency (`USD`) → `created`; `authorized` (not `captured`) → `created`; exact `captured` INR `9900` → `paid`. |
| **`PERF-01`** | **NOT VERIFIED** | Timeout safeguards are implemented (`server/report/generate.ts:168`: `Date.now() - started > 150000`, line 170: `abortSignal: AbortSignal.timeout(70000)`), but default model IDs `gemini-3.8-flash` / `gemini-3.5-flash-lite` (line 162) were unchanged and live Gemini generation could not be verified end-to-end in this environment. |
| **`LEG-01`** | **STILL OPEN** | Live `GET /api/health` returned `launchReady: false` with `missingSettings: ["SUPPORT_EMAIL","SUPPORT_PHONE","WHATSAPP_NUMBER","GRIEVANCE_OFFICER_NAME","BUSINESS_ADDRESS","SOURCE_CODE_URL","SITE_URL","ADMIN_PASSWORD","RESEND_API_KEY","RAZORPAY_WEBHOOK_SECRET"]`. Live `GET /api/public-config` still returns empty `email: ""`, `phone: ""`, `whatsapp: ""`, `grievanceOfficer: ""`, and `sourceCodeUrl: ""`. |
| **`SEC-01`** | **FIXED** | `.gitignore` exists (10 lines, ignores `node_modules/`, `dist/`, `.env`, `.env.*`, `!.env.example`, `*.log`, `.vercel/`, `*.json.key`, `service-account*.json`, `firebase-adminsdk*.json`). `firestore.rules` exists (`rules_version = '2'`, `allow read, write: if false;` on `/{document=**}`). *(Note: deploying `firestore.rules` to the live Firebase project remains a launch step.)* |

**Re-test build & astro checks (2026-12-18):**
- `npm run selftest` → Exit 0, **`ALL ASTRO TESTS PASSED`**.
- `npm run build` → Exit 0, `vite build` 834ms; `[prerender] Wrote 23 static routes, robots.txt, and sitemap.xml for https://www.thevedicpulse.in`.

---

## 2. Summary Table by Area (A–K) — Original Baseline + Current Open Count

| Area | Domain | P0 | P1 | P2 | Total |
| :--- | :--- | :---: | :---: | :---: | :---: |
| **A** | Calculation Accuracy | 0 | 3 | 2 | 5 |
| **B** | Payments & Pricing | 0 *(2 fixed)* | 5 | 1 | 8 |
| **C** | Security | 0 *(1 fixed)* | 5 | 2 | 8 |
| **D** | Privacy & Legal | 1 *(open)* | 2 | 1 | 4 |
| **E** | Frontend & UX | 0 | 3 | 3 | 6 |
| **F** | Performance | 1 *(not verified)* | 2 | 1 | 4 |
| **G** | SEO | 0 | 1 | 1 | 2 |
| **H** | Tracking | 0 | 2 | 1 | 3 |
| **I** | Configuration & Infrastructure | 0 | 2 | 1 | 3 |
| **J** | Code Quality & Licence | 0 | 1 | 2 | 3 |
| **K** | Failure Handling | 0 | 2 | 1 | 3 |
| **TOTAL** | | **2** *(3 fixed, 1 open, 1 not verified)* | **28** | **16** | **49** |

---

## 3. Detailed Findings

### Area A — Calculation Accuracy

Core astronomical and Ashtakoot tables passed all runtime checks (`npm run selftest` ended with `ALL ASTRO TESTS PASSED`, 10/10 Muhurat JSON spot checks matched live engine output, `VASHYA_PTS` and `YONI_PTS` verified symmetric, Kharmas ingresses verified exact, 1943 wartime India IST `+06:30` and 1900 Kolkata LMT `+05:21:10` verified). Remaining defects:

- **`AST-01` | P1 | Area A | `server/astro/year.ts:44-46`**
  - **Evidence:** `const natalLagnaSign = chart.lagna.signIndex; const munthaSignIdx = (natalLagnaSign + ageCompleted) % 12;` — while `varshaLagna` (line 41) is properly `null` when `chart.meta.timeKnown === false`, `munthaSign` is still computed from the noon Lagna.
  - **Why it matters:** Users who select "birth time unknown" receive a misleading Muntha sign derived from an arbitrary 12:00 PM Lagna.
  - **Exact fix:** Guard `munthaSign` and `munthaHouseFromVarshaLagna` on `chart.meta.timeKnown`; return `null` when birth time is unknown and update `ReportView.tsx` / `prompts.ts` accordingly.

- **`AST-02` | P1 | Area A | `server/astro/core.ts:323-325`**
  - **Evidence:** `LAGNA_NEAR_CHANGE` checks only Lagna **sign** change within ±10 min. On reference chart `1995-12-12 13:00 IST Mumbai` (Lagna Pisces `1°03'21"`, sub-lord Mars), a 1-minute sweep showed **Mars sub-lord holds only `12:59–13:00` (~1–2 min window)**.
  - **Why it matters:** In KP astrology, sub-lord changes alter house significations completely; users with approximate birth times receive no warning when the Lagna sub-lord is minutes from flipping.
  - **Exact fix:** Add a `stableWindow` check on `describeLongitude(asc).subLord` (e.g., ±5 min) in `computeChart()` and emit a `LAGNA_SUBLORD_NEAR_CHANGE` warning when the sub-lord flips within a few minutes.

- **`AST-03` | P1 | Area A | `server/astro/year.ts:73-78`**
  - **Evidence:** `satPhases.set(phase, { phase, note: ... })` keys a `Map` by phase string. If Saturn retrogrades across a sign boundary and returns to the same house from natal Moon twice in one year, the earlier entry is overwritten.
  - **Why it matters:** Transit phase timeline loses the first occurrence date during retrograde years (such as 2027, when Saturn moves Pisces → Aries on 2 Jun 2027 and back → Pisces on 21 Oct 2027).
  - **Exact fix:** Store `saturnFromMoon` as an array (appending each transition with start date) instead of deduplicating via `Map.set(phase, ...)`.

- **`AST-04` | P2 | Area A | `server/astro/muhurat.ts:133-146`**
  - **Evidence:** `if (!rule.weekdays.includes(wd)) continue;` executes before `avoidAdhik`, `avoidChaturmas`, and `avoidCombust`. Verified on Marriage Jul–Sep 2027: `blockedPeriods` returned 2 contiguous ranges (`Shukra Asta 2027-07-07..2027-07-13`, `Chaturmas 2027-07-14..2027-09-30`), so `block()` merged weekdays inside the period, but a start/end boundary landing on a disallowed weekday is skipped and never recorded.
  - **Why it matters:** Blocked period start/end dates can be off by 1–6 days on events with restricted weekdays.
  - **Exact fix:** Move the `avoidAdhik`, `avoidChaturmas`, and `avoidCombust` checks above `if (!rule.weekdays.includes(wd)) continue;`.

- **`AST-05` | P2 | Area A | `server/astro/matching.ts:146`, `server/astro/core.ts` (high-latitude)**
  - **Evidence:** Comment on `matching.ts:146` says `"only Varna, Vashya and Gana are direction-dependent"`, yet programmatic check confirmed `VASHYA_PTS` (lines 31–37) has `0` asymmetries (only `GANA_PTS` has `[0,1]=6/5` and Varna uses `vb >= vg`). Separately, Tromsø 69.6°N June solstice chart returned 12 Placidus cusps with no high-latitude warning (while panchang/muhurat cleanly threw `Sunrise/sunset not found` → caught as HTTP 400).
  - **Why it matters:** Misleading comment for future maintainers; Placidus houses mathematically degenerate above the Arctic Circle (~66.5°).
  - **Exact fix:** Update comment on `matching.ts:146`; add a `HIGH_LATITUDE` warning in `computeChart()` when `Math.abs(place.lat) > 66`.

---

### Area B — Payments & Pricing

- **`PAY-01` | P0 | Area B | `server/payments.ts:28-31`**
  - **Evidence:**
    ```ts
    export function verifyCheckoutSignature(razorpayOrderId: string, paymentId: string, signature: string): boolean {
      const expected = createHmac('sha256', env('RAZORPAY_KEY_SECRET')).update(`${razorpayOrderId}|${paymentId}`).digest('hex');
      return safeEqualHex(expected, signature);
    }
    ```
    Verified live via `/tmp/audit_b.mts`: with `RAZORPAY_KEY_SECRET=""`, a forged HMAC signed with `""` returned **`true`**. (`verifyWebhookSignature` on line 35 correctly checks `if (!secret) return false;`.)
  - **Why it matters:** If `RAZORPAY_KEY_SECRET` is ever empty or misconfigured, anyone can forge valid checkout callbacks and obtain paid reports for free.
  - **Exact fix:** Add `const secret = env('RAZORPAY_KEY_SECRET'); if (!secret || !signature) return false;` at the top of `verifyCheckoutSignature`.

- **`PAY-02` | P0 | Area B | `server/app.ts:96-107`**
  - **Evidence:** `/api/payments/webhook` parses `evt.payload?.payment?.entity` and calls `markPaid(o, pay.id)` whenever `evt.event === 'payment.captured' || evt.event === 'order.paid'`, without checking `pay.amount === o.amountPaise`, `pay.currency === 'INR'`, or `pay.status === 'captured'`.
  - **Why it matters:** Underpayment, wrong currency, or non-captured payloads could unlock a paid report.
  - **Exact fix:** Extend the webhook entity type with `amount?: number; currency?: string; status?: string` and require `pay.amount === o.amountPaise && (!pay.currency || pay.currency === 'INR') && (evt.event === 'order.paid' || pay.status === 'captured')` before calling `markPaid()`.

- **`PAY-03` | P1 | Area B | `server/app.ts:151`**
  - **Evidence:** `if (!b.addonOf && b.shownPrice !== undefined && b.shownPrice !== amountPaise / 100) return res.status(409).json({ error: 'PRICE_CHANGED', price: amountPaise / 100 });`
    Verified live with `curl`: submitting `shownPrice: 49` with an invalid `addonOf` (`VPFAKE`) returned **HTTP 200** creating a **₹99 (`9900` paise)** order instead of `409 PRICE_CHANGED`.
  - **Why it matters:** If a customer's add-on link expires or fails validation, the server silently charges full price (`₹99`/`₹149` or `₹495`/`₹745` post-offer) instead of rejecting the price mismatch.
  - **Exact fix:** Remove the `!b.addonOf` guard so `b.shownPrice !== undefined && b.shownPrice !== amountPaise / 100` always returns `409 PRICE_CHANGED`.

- **`PAY-04` | P1 | Area B | `server/app.ts:205,227`**
  - **Evidence:** Recovery checks in `GET /api/reports/:id` (line 205) and `POST /api/reports/recover` (line 227) call `markPaid()` after checking `status === 'captured' || status === 'authorized'`, without verifying `amount === order.amountPaise`.
  - **Why it matters:** Same amount-mismatch risk as `PAY-02` on secondary recovery paths.
  - **Exact fix:** Require `ok.amount === order.amountPaise` (and `pay.amount === order.amountPaise`) in both recovery handlers before calling `markPaid()`.

- **`PAY-05` | P1 | Area B | `server/app.ts:55-64`**
  - **Evidence:** `markPaid()` reads `fresh = await store.getOrder(o.id)`, checks `fresh.status !== 'created'`, then calls `store.updateOrder(...)` outside a Firestore transaction.
  - **Why it matters:** When Razorpay checkout callback and webhook arrive simultaneously, both can observe `status === 'created'` and send duplicate customer emails and duplicate Meta CAPI `Purchase` events.
  - **Exact fix:** Add a transactional `claimPayment(id, paymentId)` method to `Store` (matching `claimGeneration`) so only the single winning transition `created -> paid` triggers email and CAPI.

- **`PAY-06` | P1 | Area B | `server/payments.ts:18,42,48,55`**
  - **Evidence:** All four `fetch()` calls to `https://api.razorpay.com/v1/*` have no `signal: AbortSignal.timeout(...)`.
  - **Why it matters:** A stalled Razorpay upstream response hangs the Express handler until platform timeout.
  - **Exact fix:** Pass `signal: AbortSignal.timeout(15000)` to every Razorpay `fetch()` call.

- **`PAY-07` | P1 | Area B | `server/config.ts:36`, `server/db.ts:114`**
  - **Evidence:** Both guards check `env('VERCEL_ENV') === 'production'` instead of `IS_PROD`. Verified via `/tmp/audit_b.mts`: with `NODE_ENV=production` and no `VERCEL_ENV`, `paymentMode()` silently returned **`demo`**.
  - **Why it matters:** Deploying via Docker/VPS/Node (`npm start`) without `VERCEL_ENV` silently runs fake demo payments and volatile in-memory storage.
  - **Exact fix:** Replace `env('VERCEL_ENV') === 'production'` with `IS_PROD` in both files (or require explicit `ALLOW_DEMO=1` for local dev).

- **`PAY-08` | P2 | Area B | `server/app.ts:294-301`**
  - **Evidence:** `/api/admin/orders/:id/refund` does not check `if (o.status === 'refunded')` first and does not record `refundedAt` or Razorpay refund ID.
  - **Why it matters:** Duplicate clicks trigger avoidable API calls and leave no audit trail of when/how the refund happened.
  - **Exact fix:** Return `409` if already refunded, and store `refundedAt: new Date().toISOString()` and `refundId: r.message` when `r.ok`.

---

### Area C — Security

- **`SEC-01` | P0 | Area C | `/` (repository root)**
  - **Evidence:** `ls -la` confirmed neither `.gitignore` nor `firestore.rules` exists in the repo root.
  - **Why it matters:** Without `firestore.rules` denying all client reads/writes (`allow read, write: if false;`), client SDK access to customer orders/PII depends solely on manual Firebase Console defaults. Without `.gitignore`, `.env` or service account keys risk being committed to git.
  - **Exact fix:** Create `.gitignore` ignoring `node_modules/`, `dist/`, `.env*` (except `.env.example`), and `*.pem`/`*service-account*.json`. Create `firestore.rules` with `rules_version = '2'; service cloud.firestore { match /databases/{database}/documents { match /{document=**} { allow read, write: if false; } } }`.

- **`SEC-02` | P1 | Area C | `server/app.ts:256-260`**
  - **Evidence:** The `admin` middleware checks `ADMIN_PASSWORD` with `timingSafeEqual` and returns `404` on mismatch, but calls no `limited(...)` rate limiter.
  - **Why it matters:** Unlimited online brute-force attempts against `/api/admin/*`.
  - **Exact fix:** Add strict rate limiting (e.g., max 5 failed attempts per 15 minutes per IP) inside the `admin` middleware before checking the password.

- **`SEC-03` | P1 | Area C | `server/app.ts:37-45,92`**
  - **Evidence:** `hits` is an in-memory `Map` with `if (hits.size > 5000) hits.clear();`, and `ipOf()` takes the first entry of `x-forwarded-for` with `app.set('trust proxy', true)`.
  - **Why it matters:** In-memory rate limits reset across Vercel serverless cold starts and instances; anyone can spoof `X-Forwarded-For` to bypass limits or flood 5001 keys to globally wipe all counters.
  - **Exact fix:** Set `trust proxy` to `1` (or read `x-real-ip` / Vercel's trusted edge header), evict oldest expired keys instead of `hits.clear()`, and back critical limits (`orders`, `recover`, `admin`) with Firestore or Upstash Redis.

- **`SEC-04` | P1 | Area C | `server/report/prompts.ts:68`, `server/app.ts:17-18`**
  - **Evidence:** `person.name` and `partner.name` accept any characters (`z.string().trim().min(2).max(60)`) and are interpolated raw into `userPrompt` (`"report for ${firstName}"`) and JSON sent to Gemini.
  - **Why it matters:** Prompt injection via names containing instruction overrides, markdown, or role delimiters.
  - **Exact fix:** Restrict names to letters/spaces/dots/apostrophes/hyphens (Unicode `\p{L}`) in Zod and delimit untrusted user fields cleanly in `prompts.ts`.

- **`SEC-05` | P1 | Area C | `server/app.ts:51`**
  - **Evidence:** `const baseUrl = (req?: Request): string => (env('SITE_URL') || !req ? SITE_URL : `${req.protocol}://${req.get('host')}`);`
  - **Why it matters:** If `SITE_URL` is unset, an attacker can send a forged `Host` header to poison Razorpay `callback_url` and customer email links.
  - **Exact fix:** Always return `SITE_URL` when `IS_PROD` is true, and default `SITE_URL` in `server/config.ts` to `'https://www.thevedicpulse.in'`.

- **`SEC-06` | P1 | Area C | `server/app.ts`, `server.ts`**
  - **Evidence:** `curl -sSI http://localhost:3000/api/public-config` returned only `Cache-Control: public, max-age=30` — none of `X-Content-Type-Options`, `X-Frame-Options`, or `Referrer-Policy` are set by Express (they only exist in `vercel.json`).
  - **Why it matters:** Any non-Vercel host (or dev/local Express server) serves API/HTML without baseline clickjacking and MIME-sniffing protections.
  - **Exact fix:** Add Express middleware in `server/app.ts` setting `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and `X-Frame-Options: SAMEORIGIN`.

- **`SEC-07` | P2 | Area C | `server/integrations.ts:47`**
  - **Evidence:** `href="${link}"` in `reportEmailHtml()` does not pass `link` through `esc()`.
  - **Why it matters:** Defense-in-depth; safe today only because `link` is constructed from `SITE_URL`, `id`, and base64url `k` (but ties into `SEC-05`).
  - **Exact fix:** Change to `href="${esc(link)}"`.

- **`SEC-08` | P2 | Area C | `src/pages/AdminPage.tsx:74-78`, `server/app.ts:52`**
  - **Evidence:** Raw `ADMIN_PASSWORD` is stored in `sessionStorage` (`vp_admin_pw`). Customer `accessKey` travels in URL query string `?k=...` (also shared via WhatsApp button in `ReportPage.tsx:311`).
  - **Why it matters:** Any XSS or shared screenshot/server log reveals raw query-string access keys or admin credentials.
  - **Exact fix:** Do not persist raw admin password in `sessionStorage` (use HttpOnly session cookie or short-lived token). Keep `?k=...` documented as a bearer link or swap for a hash fragment `#k=...` on client read.

---

### Area D — Privacy & Legal

- **`LEG-01` | P0 | Area D | `src/pages/InfoPages.tsx:33-38`, `src/components/PolicyModal.tsx:10-14`, live `/api/public-config`**
  - **Evidence:** Live `/api/public-config` returned: `"email":"","phone":"","whatsapp":"","grievanceOfficer":""` and `"sourceCodeUrl":""`. `PolicyModal.tsx` renders literal fallback text `'our support email'`, `'our support phone'`, `'Grievance Officer'`; `InfoPages.tsx` renders `'phone (not configured)'` and `'Grievance Officer'`.
  - **Why it matters:** Violates India's DPDP Act 2023 (named Grievance Officer with reachable contact), Consumer Protection (E-Commerce) Rules, 2020, and Razorpay website verification requirements.
  - **Exact fix:** Set real values for `SUPPORT_EMAIL`, `SUPPORT_PHONE`, `WHATSAPP_NUMBER`, `GRIEVANCE_OFFICER_NAME`, `BUSINESS_LEGAL_NAME`, `BUSINESS_ADDRESS`, and `SOURCE_CODE_URL` in production environment variables, and fail startup in production if `SUPPORT_EMAIL` or `GRIEVANCE_OFFICER_NAME` is blank.

- **`LEG-02` | P1 | Area D | `src/pages/SeoContentPages.tsx:63-65,202,293,322,347,372,422,548`, `src/pages/SitemapPage.tsx:10-12`, `src/seo/seoData.json`, `src/seo/evergreenContent.json`, `index.html:63-65`**
  - **Evidence:** Hardcoded launch prices (`₹99`, `₹149`, JSON-LD `"price": "99"` / `"149"`) appear in static SEO content, FAQs, `<noscript>`, and Product structured data.
  - **Why it matters:** After `2026-12-25T23:59:59+05:30`, live checkout charges `₹495`/`₹745` while SEO pages and Google rich results continue advertising `₹99`/`₹149` (misleading price discrepancy and Google Merchant/Schema violation).
  - **Exact fix:** Pull prices dynamically on React pages via `useOfferState()`, add `"Launch offer till 25 Dec 2026"` context to static prose, or re-run prerender/update `seoData.json` automatically on offer expiry.

- **`LEG-03` | P1 | Area D | `src/pages/InfoPages.tsx:310-312` vs `server/`**
  - **Evidence:** Privacy Policy commits to deleting birth details and report content `"until you ask us to delete them, or 3 years after your last order, whichever is earlier"`. No deletion endpoint, admin erasure tool, or Firestore TTL policy exists in the codebase.
  - **Why it matters:** Legal promise without technical implementation creates DPDP compliance exposure.
  - **Exact fix:** Add an admin `/api/admin/orders/:id/erase` endpoint that strips birth details/report/PII while retaining tax invoice fields, and document a scheduled cleanup job or Firestore TTL field.

- **`LEG-04` | P2 | Area D | `src/components/PolicyModal.tsx:77-97`**
  - **Evidence:** The checkout modal's Privacy summary omits data retention timelines, third-party processors (Razorpay, Firebase, Gemini, Meta, Resend), and the `"In case of any difference, the English version applies"` note present on `InfoPages.tsx`.
  - **Why it matters:** Consistency between checkout disclosures and full policy pages.
  - **Exact fix:** Link to the full `/privacy`, `/terms`, and `/refund-policy` pages inside `PolicyModal.tsx` and include the English-prevails line.

---

### Area E — Frontend & UX

All 4 locales (`en`, `hn`, `hi`, `bn`) have **302 identical keys** (0 missing, 0 extra), 0 Devanagari words in `hn.json` (the 82 matches in `bn.json` are shared danda punctuation `।`, and 1 Bengali token in `hi.json` is the language switcher name `বাংলা`), `CosmicBackground` is error-boundary wrapped with safe `requestIdleCallback` fallback, and phone surfaces use solid `rgba(17,13,51,0.88)` without `backdrop-filter`. Remaining issues:

- **`UX-01` | P1 | Area E | `src/pages/ReportPage.tsx:102-104`**
  - **Evidence:** Polling only continues while `res.status === 'generating' && Date.now() - startedAt < 6 * 60 * 1000`. It does not poll if `res.status === 'paid'`, and after 6 minutes it stops silently with no "Check again" button.
  - **Why it matters:** A customer whose generation takes >6 min or hits a transient delay is stuck on a spinner forever with no action.
  - **Exact fix:** Also poll on `'paid'`, and after timeout show a clear status card with a manual "Refresh status" button plus support links.

- **`UX-02` | P1 | Area E | `src/pages/ReportPage.tsx:184-198`**
  - **Evidence:** Error state shows only the error string and a Link to `/find-report`, with no Retry button.
  - **Why it matters:** Brief network blips on mobile data force users to reload the whole browser tab.
  - **Exact fix:** Add a `Retry` button that re-invokes `fetchStatus()`.

- **`UX-03` | P1 | Area E | `src/lib/browser.ts:26-33`**
  - **Evidence:** `document.cookie = \`_fbc=fb.1.${Date.now()}.${fbclid}; max-age=${90 * 86400}; path=/; SameSite=Lax\`;` — missing `Secure` flag, no sanitization on `fbclid`, and `getCookie()` uses `.split('=')[1]` (breaks if a cookie value contains `=`).
  - **Why it matters:** Potential cookie injection/corruption and missing `Secure` attribute on HTTPS.
  - **Exact fix:** Restrict `fbclid` to `/^[A-Za-z0-9._-]+$/`, append `; Secure` on HTTPS, and parse cookies with `c.slice(name.length + 1)`.

- **`UX-04` | P2 | Area E | `src/pages/AdminPage.tsx:327-351,392`**
  - **Evidence:** Admin table buttons use `min-h-[38px]` instead of `min-h-[48px]`.
  - **Why it matters:** Smaller touch targets on mobile admin access.
  - **Exact fix:** Change to `min-h-[44px]` or `min-h-[48px]`.

- **`UX-05` | P2 | Area E | `src/lib/pdf.ts:6`**
  - **Evidence:** `const lowMemory = ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4) <= 2;` — iOS Safari does not implement `deviceMemory`, so all iPhones always render `html2canvas` at `scale: 2`.
  - **Why it matters:** Long multi-page reports at `scale: 2` can trigger canvas memory crashes on older iPhones.
  - **Exact fix:** Include iOS Safari user-agent detection or cap `scale: 1.5` on screens `< 768px`.

- **`UX-06` | P2 | Area E | `src/pages/ReportPage.tsx`**
  - **Evidence:** `ReportPage` relies solely on `SeoHead.tsx` to inject `noindex,nofollow` after React hydrates (unlike `AdminPage.tsx:56-64`, which also guards locally).
  - **Why it matters:** Defense-in-depth against accidental indexing of private customer report pages.
  - **Exact fix:** Pair with `X-Robots-Tag: noindex, nofollow` in `vercel.json` (see `SEO-02`).

---

### Area F — Performance

- **`PERF-01` | P0 | Area F | `server/report/generate.ts:162,168`**
  - **Evidence:**
    ```ts
    const models = [env('GEMINI_MODEL', 'gemini-3.8-flash'), env('GEMINI_FALLBACK_MODEL', 'gemini-3.5-flash-lite')];
    ...
    const res = await ai.models.generateContent({ model, contents: user, config: { ... } });
    ```
    No per-call timeout / `AbortSignal` is configured across `2 models × 2 attempts = 4 retries`, and default model names (`gemini-3.8-flash`, `gemini-3.5-flash-lite`) are unverified.
  - **Why it matters:** Invalid model names break 100% of paid report deliveries; hung API calls stall the entire serverless function up to `maxDuration: 300` seconds.
  - **Exact fix:** Verify and set valid production Gemini model IDs via env vars / defaults, and wrap each `generateContent()` call in an `AbortController` timeout (e.g., 45–60s per attempt).

- **`PERF-02` | P1 | Area F | `npm run build` output**
  - **Evidence:** Main entry JS bundle `dist/assets/index-CMIeXHZM.js` is **699.34 kB (207.56 kB gzip)**; `html2pdf` is cleanly lazy-loaded at 934.71 kB (265.08 kB gzip).
  - **Why it matters:** Heavy initial JS slows parse/execute time (INP/LCP) on mid-range Android devices over 4G.
  - **Exact fix:** Inspect chunk composition with Vite visualizer; split i18n JSONs (`hi.json`, `bn.json`, `en.json`), `evergreenContent.json`, and `seoData.json` so initial home load only downloads `hn.json` and home code.

- **`PERF-03` | P1 | Area F | `server/app.ts:210-213`**
  - **Evidence:** `GET /api/reports/:id` synchronously executes `await generate(order)` (calling Gemini) inside the HTTP GET handler.
  - **Why it matters:** Mobile proxies/in-app WebViews often drop idle HTTP GET connections after 30–60s even while the Vercel function keeps running, producing spurious client errors.
  - **Exact fix:** Keep generation bounded with `PERF-01` timeout, or kick off generation in background (`waitUntil`) and return `{ status: 'generating' }` immediately so 4s polling finishes cleanly.

- **`PERF-04` | P2 | Area F | `vercel.json:7`, `public/fonts/`**
  - **Evidence:** `swisseph-wasm/wasm/` totals ~2.8 MB (`swisseph.data` 2.15 MB, `swisseph.wasm` 562 KB, `swisseph.js` 74 KB) and is included via `includeFiles`. Self-hosted `cormorant-garamond-600-latin.woff2` is 23.4 kB and preloaded; Razorpay, `html2pdf.js`, Meta Pixel, and non-Latin fonts are lazy-loaded.
  - **Why it matters:** Cold start includes loading the 2.15 MB ephemeris data file; verify cold-start latency after deploying to Vercel.
  - **Exact fix:** Benchmark cold start post-deploy and keep `swisseph` singleton warm across invocations (already cached via module-level promise).

---

### Area G — SEO

All 23 public routes prerender cleanly with `title <= 58 chars`, `desc <= 152 chars`, `h1=1`, canonical `https://www.thevedicpulse.in...`, `og:image`, `og:locale=en_IN`, valid JSON-LD with zero fake ratings, 165–2,898 words per page, clean `robots.txt` & `sitemap.xml` (23 URLs), 301 non-www→www & http→https redirects in `vercel.json`, and zero old domains left.

- **`SEO-01` | P1 | Area G | `src/seo/seoData.json` (and prerendered HTML)**
  - **Evidence:** JSON-LD `Product.Offer.price` is hardcoded to `"99"` / `"149"` in `seoData.json` (cross-ref `LEG-02`).
  - **Why it matters:** Google structured data mismatch after `25 Dec 2026` when live price switches to `₹495`/`₹745`.
  - **Exact fix:** Read current `priceFor()` during `scripts/prerender.mjs` and include `priceValidUntil: "2026-12-25"` during the launch offer window.

- **`SEO-02` | P2 | Area G | `vercel.json:27-35`**
  - **Evidence:** Private routes (`/report/*`, `/find-report`, `/sample/*`, `/admin`) are disallowed in `robots.txt` and rely on client-side `<meta name="robots" content="noindex,nofollow">`.
  - **Why it matters:** Bots that do not execute JS only see `robots.txt`, not an HTTP `noindex` header.
  - **Exact fix:** Add `{ "source": "/(report|find-report|sample|admin)(.*)", "headers": [{ "key": "X-Robots-Tag", "value": "noindex, nofollow" }] }` to `vercel.json`.

---

### Area H — Tracking

- **`TRK-01` | P1 | Area H | `src/lib/pixel.ts:24-26`**
  - **Evidence:** `track()` calls `window.fbq?.('track', ...)`. Because `initPixel()` defers creating `window.fbq` until `requestIdleCallback` / `setTimeout(1500)`, any `PageView`, `ViewContent`, `Lead`, or `InitiateCheckout` fired before the script initializes is silently dropped.
  - **Why it matters:** Lost conversion/funnel signals in Meta Ads Manager on fast mobile sessions.
  - **Exact fix:** Define the lightweight `fbq` stub queue synchronously inside `initPixel()` (keeping `fbevents.js` network script lazy-loaded) so early `track()` calls are queued and replayed once loaded.

- **`TRK-02` | P1 | Area H | `server/integrations.ts:25`, `.env.example:37`**
  - **Evidence:** `META_GRAPH_VERSION` defaults to `'v26.0'` and `access_token` is passed in the URL query string (`?access_token=...`).
  - **Why it matters:** Calling a non-existent/invalid Graph API version drops all CAPI `Purchase` events silently; tokens in query strings risk appearing in network/proxy error logs.
  - **Exact fix:** Pin `META_GRAPH_VERSION` to a verified active Meta Graph API version (e.g., `v21.0` / `v22.0`) and pass `access_token` in the JSON request body (or `Authorization: Bearer` header).

- **`TRK-03` | P2 | Area H | `src/lib/browser.ts:33`**
  - **Evidence:** `if (fbclid && !getCookie('_fbc'))` — if a user returns later via a new ad click (`fbclid`), `_fbc` is never refreshed with the latest click ID.
  - **Why it matters:** Attributes repeat-click conversions to an older ad click instead of the winning ad.
  - **Exact fix:** Update `_fbc` whenever the URL contains a new `fbclid` different from the existing cookie's suffix.

---

### Area I — Configuration & Infrastructure

- **`INF-01` | P1 | Area I | `server/config.ts:29`**
  - **Evidence:** `export const SITE_URL = env('SITE_URL', 'http://localhost:3000').replace(/\/$/, '');`
  - **Why it matters:** If `SITE_URL` is accidentally omitted on deploy, emails, Razorpay `callback_url`, and CAPI `event_source_url` point to `localhost:3000` (or trigger Host header fallback in `SEC-05`).
  - **Exact fix:** Throw in production if `SITE_URL` is unset, or fall back to `'https://www.thevedicpulse.in'`.

- **`INF-02` | P1 | Area I | `package.json:7`**
  - **Evidence:** `package.json` specifies `"engines": { "node": ">=20.0.0" }`, runtime is `v22.24.0`, yet `npm ci --dry-run` reports `EBADENGINE` warnings for `@firebase/component@0.7.6`, `@firebase/database@1.1.8`, `@firebase/database-compat@2.1.10`, and `@firebase/util@1.15.4` requiring `node >=24.12.0`.
  - **Why it matters:** Version mismatch can break builds or runtime behavior across Node 20/22/24 environments.
  - **Exact fix:** Align `engines.node` with Vercel's runtime and lock `@firebase/*` / `firebase-admin` to a version officially supporting that Node LTS release.

- **`INF-03` | P2 | Area I | `server/db.ts:89-94`**
  - **Evidence:** `listReviews(true, 12)` queries the latest 200 review docs and filters `approved` in memory.
  - **Why it matters:** 200 unapproved/spam reviews would push legitimate approved reviews out of the query window and empty the home page reviews section.
  - **Exact fix:** Add a composite index on `(approved, createdAt desc)` and query `.where('approved', '==', true).orderBy('createdAt', 'desc').limit(limit)`.

---

### Area J — Code Quality & Licence

- **`COD-01` | P1 | Area J | `src/components/Layout.tsx:254`, `package.json:6`, `README.md:14-15`, live `/api/public-config`**
  - **Evidence:** Project uses Swiss Ephemeris under `AGPL-3.0-or-later`, which requires offering the complete corresponding source code to users over the network. `Layout.tsx:254` renders the link only when `config.sourceCodeUrl` is non-empty, and live `/api/public-config` returns `sourceCodeUrl: ""`.
  - **Why it matters:** Active AGPL-3.0 licence non-compliance in production unless a public repository URL is configured (or a commercial Swiss Ephemeris licence is held).
  - **Exact fix:** Publish the source repository, set `SOURCE_CODE_URL` in production env vars, and verify the footer & `/about` link renders cleanly.

- **`COD-02` | P2 | Area J | `server/astro/core.ts`, `server/astro/muhurat.ts`, `server/astro/places.ts`, `package.json`**
  - **Evidence:** Multiple `// eslint-disable-next-line @typescript-eslint/no-explicit-any` / `any` annotations inside `server/astro/` (`muhurat.ts:33,51,58,62,68,75`, `places.ts:31,40`). Also `package.json` has no `"lint"` script (`npm run lint` fails).
  - **Why it matters:** Weakened type safety in core calculation modules; missing lint script prevents automated checks.
  - **Exact fix:** Define typed interfaces for `Swe`, `CityRecord`, and `tzlookup`, and add a working ESLint script to `package.json`.

- **`COD-03` | P2 | Area J | `server/app.ts:13,263`**
  - **Evidence:** `GET /api/admin/orders?limit=...` uses `Math.min(200, Number(req.query.limit ?? 50))` without guarding `NaN` or `<= 0`. Zod `date` refinement (line 13) uses `Date.parse(...)`, which rolls over invalid calendar dates like `2023-02-31` to `2023-03-03` (caught later by Luxon with HTTP 400).
  - **Why it matters:** Minor input validation hygiene.
  - **Exact fix:** Clamp limit with `Math.max(1, Math.min(200, Number(req.query.limit) || 50))` and validate calendar dates strictly with Luxon `DateTime.fromISO(d).isValid` in Zod.

---

### Area K — Failure Handling

- **`FLH-01` | P1 | Area K | `server/db.ts:38-40,75-86`**
  - **Evidence:** `claimGeneration()` sets `status: 'generating'` and `generatingSince` inside the transaction, but does NOT increment `attempts` atomically. `canClaim()` checks `(o.attempts ?? 0) < 4` only when `status === 'failed'`, NOT when `status === 'generating'` is stale (>4 min).
  - **Why it matters:** If Gemini consistently times out or crashes the worker before writing `status: 'failed'`, the order can loop through stale `generating` retries indefinitely, burning API quota without ever reaching `failed` status.
  - **Exact fix:** Atomically increment `attempts` inside `claimGeneration()` and enforce `(o.attempts ?? 0) < 4` on stale `generating` claims too.

- **`FLH-02` | P1 | Area K | `server/app.ts:74-77`**
  - **Evidence:** After 4 failed generation attempts, `generate()` writes `status: 'failed'` and logs to `console.error`, with no ops alert email/webhook or automatic refund reminder.
  - **Why it matters:** Paying customers who silently hit Gemini/Firestore failures wait until they manually complain.
  - **Exact fix:** Send an alert email via `sendEmail(BUSINESS.email, ...)` whenever an order reaches `attempts >= 4` / permanent `failed`.

- **`FLH-03` | P2 | Area K | `src/pages/ReportPage.tsx:263-295`**
  - **Evidence:** On `status === 'failed'`, customer sees support email/WhatsApp links (which use fallback `support@thevedicpulse.in` if `biz.email` is empty), with no button to retry generation or track refund status.
  - **Why it matters:** Recoverable transient outages require manual admin intervention.
  - **Exact fix:** Consider one rate-limited customer-triggered retry button on transient failures before showing permanent-failure support escalation.

---

## 4. Test Log (Commands Executed & Exact Results)

| Command / Test | Result |
| :--- | :--- |
| `npm ci --dry-run` | Exit 0 (`up to date in 829ms`); warning `EBADENGINE` for 4 `@firebase/*` packages requiring `node >=24.12.0` (container is `v22.24.0`, `package.json` declares `>=20.0.0`). |
| `npm run typecheck:server` | Exit 0 (no errors). |
| `npx tsc --noEmit` | Exit 0 (no errors). |
| `npm run selftest` | Exit 0 — ended with **`ALL ASTRO TESTS PASSED`**. |
| `npm run build` | Exit 0 — `vite build` 838ms; `[prerender] Wrote 23 static routes, robots.txt, and sitemap.xml for https://www.thevedicpulse.in`. Key chunks: `index` 699.34 kB (207.56 kB gzip), `html2pdf` 934.71 kB (265.08 kB gzip, lazy), `index.css` 72.79 kB (13.61 kB gzip). |
| `npm audit --json` | Exit 0 — **0 vulnerabilities** (`prod: 178`, `dev: 51`, `total: 304`). |
| `npx tsx /tmp/audit_a.mts` (Astro & edge cases) | Reference chart `1995-12-12 13:00 IST Mumbai` verified (`Ayanamsa 23.703593`, Lagna Pisces `1°03'21"`, sub-lord Mars window **`12:59–13:00`**). Kharmas ingresses: `2026-12-16T10:25:02+05:30`, `2027-01-14T21:10:25+05:30`. New Delhi panchang `2027-01-15`: exact (`07:15–17:45`, Rahu Kaal `11:11–12:30`, Shukla Saptami, Revati). Varsha Pravesh 2027: `2027-12-12T17:52:59+05:30`, Taurus `24°50'59"`, Muntha Vrishchika H7. Edge cases passed (1943 wartime `+06:30`, 1900 LMT `+05:21:10`, NY DST, Sydney DST, 29 Feb, Howrah/Bombay/Burdwan/Calcutta aliases, invalid dates rejected). Tromsø 69.6°N panchang/muhurat throw `Sunrise/sunset not found` (caught as 400). |
| `npx tsx /tmp/audit_a2.mts` (10 Muhurat JSON spot checks) | **10/10 matched** exact-day engine output (`griha_pravesh`, `vehicle`, `business`, `marriage`, `engagement`). |
| `npx tsx /tmp/audit_final.mts` + matrix symmetry | Marriage Jul–Sep 2027 `blockedPeriods`: 2 contiguous blocks. `VASHYA_PTS` symmetric, `YONI_PTS` symmetric, `GANA_PTS` `[0,1]=6/5`. |
| `npx tsx /tmp/audit_b.mts` (pricing & HMACs) | Offer expiry exact (`2026-12-25T23:59:59+05:30` = ₹99/₹149; `2026-12-26T00:00:00+05:30` = ₹495/₹745). **`verifyCheckoutSignature` accepted forged HMAC with empty secret (`true`)**. `verifyWebhookSignature` rejected empty secret (`false`). `NODE_ENV=production` without `VERCEL_ENV` returned `paymentMode() === 'demo'`. |
| `curl` `/api/health` | HTTP 200 (2.9 ms) — `ok: true, payments: "demo", db: "memory", gemini: true, email: false, capi: false`. |
| `curl` `/api/public-config` (headers & body) | HTTP 200, `Cache-Control: public, max-age=30`, missing Express security headers. `business.email`, `phone`, `whatsapp`, `grievanceOfficer`, `sourceCodeUrl` all `""`. |
| `curl` `/api/places?q=Howrah` | HTTP 200 (404 ms cold load) — returned `Haora, West Bengal, India`. |
| `curl` `/api/preview` | HTTP 200 (184 ms) — valid teaser with `LAGNA_NEAR_CHANGE` warning. |
| `curl` `/api/admin/orders` (no/wrong pw) | HTTP 404. |
| `curl` `/api/orders` wrong `shownPrice: 495` | HTTP 409 `{"error":"PRICE_CHANGED","price":99}`. |
| `curl` `/api/orders` tampered `amountPaise: 100` | Ignored client amount; charged `9900` paise. |
| `curl` `/api/orders` invalid `addonOf` + `shownPrice: 49` | **HTTP 200 — silently charged `₹99` (`9900` paise)** (`PAY-03` confirmed). |
| `curl` demo lifecycle + IDOR + double complete | Wrong key → HTTP 404; unpaid → `status: "unpaid"`; `demo-complete` → HTTP 200; double `demo-complete` → HTTP 200 (idempotent). |
| `curl` `/api/preview` invalid date `2023-02-31` | HTTP 400 (caught by Luxon after passing Zod). |
| i18n check script (`en`, `hn`, `hi`, `bn`) | 302/302 keys in all 4 files, 0 missing, 0 extra, 0 Devanagari words in `hn.json`, no cross-script leakage. |
| Prerendered SEO check (`dist/` 23 routes) | All 23 routes: `title <= 58`, `desc <= 152`, `h1=1`, canonical `https://www.thevedicpulse.in...`, valid JSON-LD, 0 fake ratings, 165–2,898 words. `sitemap.xml`: 23 URLs. Old domain grep: 0 hits. |
| Static security grep | 0 hardcoded secrets, 0 `VITE_` client secrets, 0 `dangerouslySetInnerHTML`/`innerHTML`/`eval`, 0 `TODO`/`FIXME`, 0 customer PII in `console.log`. All 14 production deps imported. |
| `ls -la node_modules/swisseph-wasm/wasm/` | Confirmed present: `swisseph.data` (2.15 MB), `swisseph.wasm` (562 KB), `swisseph.js` (74 KB). |

---

## 5. `NOT VERIFIED` List

| Check | Reason |
| :--- | :--- |
| **Lighthouse mobile (Performance, SEO, Best Practices, Accessibility)** | Chromium / Lighthouse CLI are not installed in this container. |
| **Live Gemini report generation quality & latency** | Current runtime `GEMINI_API_KEY` is not verified functional and default models `gemini-3.8-flash` / `gemini-3.5-flash-lite` could not be validated end-to-end without incurring failed/external API calls. |
| **Real Razorpay live/test charge, UPI intent, & `callback_url` in FB/IG WebViews** | Preview runs in `demo` mode without live/test Razorpay credentials or real Android/iOS FB/IG WebView devices. |
| **Real Vercel deployment, cold start latency, & non-www → www 301** | Not deployed to Vercel in this read-only audit; verified `vercel.json` config statically only. |
| **Firestore live security rules & production indexes** | No `firestore.rules` in repo and no live Firebase Console access. |
| **Resend sender domain DNS (SPF/DKIM/DMARC)** | `RESEND_API_KEY` not set in preview (`email: false`). |
| **Meta Pixel / CAPI Test Events deduplication in Events Manager** | `META_CAPI_TOKEN` not set in preview (`capi: false`). |
| **Visual QA at 320px–1280px, `360x640` fold, & PDF rendering on physical phones** | No headless browser/physical devices available in this audit container. |

---

## 6. Prioritised Fix Plan (Ready-to-Paste Instructions)

### P0 Fixes (Do Before Launch)
1. **Fix `PAY-01` & `PAY-02` & `PAY-04` (Payment verification hardening):**
   > In `server/payments.ts`, update `verifyCheckoutSignature` to return `false` immediately if `env('RAZORPAY_KEY_SECRET')` or `signature` is empty. In `server/app.ts`, update `/api/payments/webhook`, `GET /api/reports/:id` recovery, and `POST /api/reports/recover` to verify `amount === order.amountPaise` and `currency === 'INR'` (and `status === 'captured'` for `payment.captured` webhook events) before calling `markPaid()`. Add `signal: AbortSignal.timeout(15000)` to all Razorpay `fetch()` calls in `server/payments.ts`.

2. **Fix `PERF-01` (Gemini models & timeout):**
   > In `server/report/generate.ts`, verify and set valid production Gemini model defaults for `GEMINI_MODEL` and `GEMINI_FALLBACK_MODEL`, and wrap each `ai.models.generateContent()` call in an `AbortController` timeout (e.g., 55 seconds per attempt) so a hung API call fails cleanly instead of stalling up to 300s.

3. **Fix `LEG-01` & `COD-01` (Legal contact details & AGPL source link):**
   > Set real production values for `BUSINESS_LEGAL_NAME`, `BUSINESS_ADDRESS`, `SUPPORT_EMAIL`, `SUPPORT_PHONE`, `WHATSAPP_NUMBER`, `GRIEVANCE_OFFICER_NAME`, and `SOURCE_CODE_URL` in Vercel env vars. Update `server/config.ts` / startup check so production fails loudly if `SUPPORT_EMAIL`, `GRIEVANCE_OFFICER_NAME`, or `SITE_URL` is missing, and verify `/contact`, `/privacy`, `/terms`, and the footer AGPL link show real values with no placeholders.

4. **Fix `SEC-01` (`.gitignore` and `firestore.rules`):**
   > Add a `.gitignore` covering `node_modules/`, `dist/`, `.env*` (keeping `.env.example`), and `*.pem`/`*service-account*.json`. Add `firestore.rules` denying all client-side reads and writes (`allow read, write: if false;`) and deploy it to the Firebase project.

### P1 Fixes (Do Before Running Ads)
5. **Fix `PAY-03`, `PAY-05`, `PAY-07` (Add-on price check, transactional `markPaid`, `IS_PROD` guard):**
   > In `server/app.ts` line 151, remove the `!b.addonOf` guard so any mismatch between `shownPrice` and server-computed `amountPaise / 100` always returns `409 PRICE_CHANGED`. In `server/db.ts`, add a transactional `claimPayment(id, paymentId)` method so concurrent checkout callback and webhook calls never double-send email/CAPI. In `server/config.ts:36` and `server/db.ts:114`, replace `env('VERCEL_ENV') === 'production'` with `IS_PROD`.

6. **Fix `SEC-02`, `SEC-03`, `SEC-04`, `SEC-05`, `SEC-06` (Auth lockout, rate limiting, prompt hygiene, Host header, Express security headers):**
   > In `server/app.ts`, rate-limit failed attempts on the `admin` middleware (5 per 15 min per IP), avoid `hits.clear()` and spoofable `x-forwarded-for` (set `trust proxy` to `1`), restrict `person.name`/`partner.name` in Zod to safe characters to mitigate prompt injection, always use `SITE_URL` in production inside `baseUrl()`, and add Express middleware setting `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and `X-Frame-Options: SAMEORIGIN`.

7. **Fix `TRK-01` & `TRK-02` & `UX-03` (Meta Pixel queue, Graph API version, `_fbc` cookie):**
   > In `src/lib/pixel.ts`, initialize the lightweight `window.fbq` queue stub immediately inside `initPixel()` while keeping `fbevents.js` lazy-loaded so early funnel events aren't dropped. In `server/integrations.ts`, pin `META_GRAPH_VERSION` to a verified active Meta Graph API version and move `access_token` out of the URL query string into the JSON body/header. In `src/lib/browser.ts`, sanitize `fbclid`, add `; Secure` to `_fbc` on HTTPS, and fix `getCookie()` to handle `=` inside cookie values.

8. **Fix `AST-01`, `AST-02`, `AST-03` (Astrology edge accuracy):**
   > In `server/astro/year.ts`, set `munthaSign` and `munthaHouseFromVarshaLagna` to `null` when `chart.meta.timeKnown === false`, and change `saturnFromMoon` from a `Map` to an array so retrograde re-entries aren't overwritten. In `server/astro/core.ts`, add a Lagna sub-lord boundary proximity warning (`LAGNA_SUBLORD_NEAR_CHANGE`) when the sub-lord flips within ±5 minutes.

9. **Fix `LEG-02` / `SEO-01` (Hardcoded launch prices in static SEO/JSON-LD):**
   > Remove hardcoded `₹99`/`₹149` from `src/pages/SeoContentPages.tsx`, `src/pages/SitemapPage.tsx`, `src/seo/seoData.json`, `src/seo/evergreenContent.json`, and `index.html` `<noscript>`, or drive them from `server/config.ts` / `useOfferState()` and add `priceValidUntil: "2026-12-25"` in JSON-LD during the offer window.

10. **Fix `FLH-01`, `FLH-02`, `UX-01`, `UX-02` (Retry/failure UX & ops alerts):**
    > In `server/db.ts`, atomically increment `attempts` inside `claimGeneration()` and cap stale `generating` retries at 4. In `server/app.ts`, email `BUSINESS.email` when an order permanently fails. In `src/pages/ReportPage.tsx`, poll during both `'paid'` and `'generating'`, and add manual Retry / Refresh buttons on error and timeout states.

11. **Fix `PERF-02`, `PERF-03`, `INF-01`, `INF-02`, `LEG-03`:**
    > Split initial JS bundle (lazy-load non-active i18n JSONs and SEO data), set `SITE_URL` default in `server/config.ts` to `https://www.thevedicpulse.in`, align `engines.node` and `@firebase/*` versions to eliminate `EBADENGINE`, and add an admin erasure endpoint to fulfill the 3-year DPDP retention promise.

### P2 Fixes (Polish & Maintenance)
12. **Clean up P2 items (`AST-04`, `AST-05`, `PAY-08`, `SEC-07`, `SEC-08`, `LEG-04`, `UX-04`, `UX-05`, `SEO-02`, `TRK-03`, `INF-03`, `COD-02`, `COD-03`, `FLH-03`):**
    > Move weekday skip after blocked-period checks in `muhurat.ts`, fix `matching.ts:146` comment, add `HIGH_LATITUDE` warning in `core.ts`, record `refundedAt`/`refundId` and reject duplicate refunds, escape `href` in `reportEmailHtml`, add `X-Robots-Tag: noindex, nofollow` in `vercel.json` for private routes, refresh `_fbc` on new `fbclid`, add Firestore composite index for approved reviews, cap PDF `html2canvas` scale on iOS/mobile, validate calendar dates strictly with Luxon in Zod, guard admin `limit` query param, and add a working ESLint script.
