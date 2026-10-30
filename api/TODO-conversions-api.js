/*
 * TODO — DO NOT BUILD YET.
 *
 * This is a placeholder describing a future Vercel serverless function for
 * the Meta Conversions API (server-side event forwarding). It is not wired
 * into any route and exports nothing executable.
 *
 * Intended shape, once built:
 *
 *   - File: api/conversions.js (Vercel serverless function)
 *   - Trigger: called from the client (e.g. via CONFIG.collector, or a
 *     dedicated fetch) with the SAME event payload already sent to fbq(),
 *     including the same `event_id` the browser generated via
 *     CiteImpact's uid(). Meta dedupes client (Pixel) and server (CAPI)
 *     events that share an event_id, so this value must be passed through
 *     unchanged, never regenerated server-side.
 *   - Auth: reads a Meta access token from the environment variable
 *     META_CAPI_ACCESS_TOKEN (set in Vercel project settings, never
 *     committed to the repo).
 *   - Behavior: forwards { event_name, event_id, event_time, action_source,
 *     user_data (hashed, server-side only), custom_data } to
 *     https://graph.facebook.com/v<version>/<pixel-id>/events using the
 *     token above.
 *   - Must still respect consent: only forward events for visitors who
 *     have granted consent (mirror the client-side gate — never forward
 *     an event that CiteImpact itself would have blocked).
 */
