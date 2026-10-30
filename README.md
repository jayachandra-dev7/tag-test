# CiteImpact Tracking Test Site

A React + Vite single-page app used to prove that Meta Pixel and GA4 collect
events correctly, can build audiences, and stay fully blocked until a
visitor consents.

All tracking goes through a single fixed script, `public/js/citeimpact-tag.js`
(served at `/js/citeimpact-tag.js`), loaded once in `index.html`'s `<head>`:

```html
<script src="/js/citeimpact-tag.js"
        data-meta-id="1655531279439574"
        data-ga4-id="G-VRPCLV3VX3"
        data-client-id="test-site"
        data-collector=""
        defer></script>
```

No component calls `fbq()` or `gtag()` directly, and there is no Meta
`<noscript>` pixel anywhere — both would bypass consent. All React
components talk to the tag only through the small wrapper in
`src/citeimpact.js` (`track`, `grantConsent`, `revokeConsent`,
`resetConsent`, `consentState`, `status`, `getLog`), which just calls the
corresponding `window.CiteImpact.*` method.

## Pages (client-side routes via react-router)

| Route | Component | Purpose |
| --- | --- | --- |
| `/` | `src/pages/Home.jsx` | Hero + CTAs to Pricing and Contact |
| `/features` | `src/pages/Features.jsx` | Feature overview, `LearnMore` event, "features but no pricing" audience note |
| `/pricing` | `src/pages/Pricing.jsx` | `ViewContent` on load, `SelectPlan` per plan button, feeds **pricing-viewers** |
| `/contact` | `src/pages/Contact.jsx` | Demo request form → `Lead` + `book_demo` on submit, feeds **demo-requesters** |
| `/thank-you` | `src/pages/ThankYou.jsx` | Post-submit confirmation |
| `/privacy` | `src/pages/Privacy.jsx` | Placeholder policy naming Meta and Google as vendors |
| `/debug` | `src/pages/Debug.jsx` | Live status + event log test dashboard (`noindex`, footer-only link) |

## Running locally

```bash
npm install
npm run dev
```

Open the printed `http://localhost:...` URL — not `file://`, since
`sendBeacon`/`localStorage` behave inconsistently under the `file://`
protocol.

```bash
npm run build    # production build to dist/
npm run preview  # preview the production build
```

## Test checklist

### 1. Decline → nothing loads

1. Open the site in a private/incognito window with DevTools Network tab open.
2. Click **Decline** on the consent banner.
3. Filter the Network tab for `facebook.com` / `facebook.net` and for
   `googletagmanager.com`. **Confirm zero requests** to either host, on this
   page or after navigating to other pages.
4. In the console, run `CiteImpact.status()` — confirm `meta: false` and
   `ga4: false`.

### 2. Accept → both tags load and fire

1. Reset state: on `/debug`, click **Reset consent** (or clear
   `localStorage` for the site) and reload.
2. Click **Accept** on the consent banner.
3. Confirm in the Network tab that requests to `connect.facebook.net/.../fbevents.js`
   and `www.googletagmanager.com/gtag/js?id=G-VRPCLV3VX3` now fire.
4. Install the **Meta Pixel Helper** Chrome extension — confirm it detects
   pixel ID `1655531279439574` and shows a `PageView` event firing.
5. In **Meta Events Manager → Test Events**, confirm `PageView` (and later
   `ViewContent`, `Lead`, custom `SelectPlan`/`LearnMore`/`book_demo` events)
   appear as you browse the site.
6. In **GA4 → Admin → DebugView** or the **Realtime** report, confirm
   `page_view`, `view_item` (mapped from `ViewContent`), `select_item`
   (mapped from `SelectPlan`), and `generate_lead` (mapped from `Lead`)
   show up with matching event counts.
7. On `/debug`, confirm the live event log shows each event with its
   `event_id`, and that the same `event_id` appears in both Meta Test Events
   and the browser console log for a given interaction (useful later for
   CAPI dedup, see TODO below).

### 3. Building the `pricing-viewers` audience

**In Meta Ads Manager:**

1. Go to **Audiences → Create Audience → Custom Audience → Website**.
2. Source: the Pixel configured above (`1655531279439574`).
3. Condition: **URL contains** `/pricing`.
4. Retention window: 30 days (adjust as needed) → name it
   `pricing-viewers` → Create.

**In GA4:**

1. Go to **Admin → Data display → Audiences → New audience → Create a
   custom audience**.
2. Add condition: **Page path and screen class** → contains `pricing` (or
   use the `view_item` event with `plan_page = pricing` as the condition).
3. Name it `pricing-viewers` → Save.

The same pattern (condition on the `book_demo` / `generate_lead` event)
builds the **demo-requesters** audience in both platforms.

## TODO — not implemented

`api/TODO-conversions-api.js` is a comment-only placeholder for a future
Vercel serverless function implementing the **Meta Conversions API** (CAPI)
as a server-side complement to the client Pixel. It documents (without
building):

- Reading the Meta access token from an environment variable
  (`META_CAPI_ACCESS_TOKEN`), never committed to the repo.
- Reusing the **same `event_id`** the browser already generated for a given
  event, so Meta dedupes the client (Pixel) and server (CAPI) copies of the
  same event instead of double-counting it.

This function is intentionally **not built yet** — do not implement it
without separate instructions.
