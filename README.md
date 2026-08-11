# tag-test

Simple React site for testing a GA4 tag across route changes and sample interactions.

## Setup

1. Install dependencies with `npm install`
2. Copy `.env.example` to `.env`
3. Add your Google OAuth credentials to `.env`
4. Run `npm run dev`

The site now loads GA4 with measurement ID `G-VRPCLV3VX3` by default. If you want to override it later, add `.env` with `VITE_GA_MEASUREMENT_ID=...`.

## GA4 OAuth Test

The sandbox now supports both local Express-backed testing and deployed Vercel
API route testing.

Required Google Cloud OAuth redirect URIs for the deployed sandbox:

- `https://tag-test-sandy.vercel.app/api/google-analytics/oauth/callback`
- `https://tag-test-sandy.vercel.app/api/bigquery/oauth/callback`

If you also test locally, register:

- `http://127.0.0.1:8000/api/google-analytics/oauth/callback`
- `http://127.0.0.1:8000/api/bigquery/oauth/callback`

Backend endpoints:

- `GET /api/google-analytics/oauth/start`
- `GET /api/google-analytics/oauth/callback`
- `GET /api/google-analytics/session`
- `GET /api/google-analytics/properties`
- `GET /api/google-analytics/properties/:propertyId/event-counts`
- `GET /api/bigquery/oauth/start`
- `GET /api/bigquery/oauth/callback`
- `GET /api/bigquery/session`
- `GET /api/bigquery/projects`
- `GET /api/bigquery/projects/:projectId/datasets`
- `GET /api/bigquery/projects/:projectId/datasets/:datasetId/tables`
- `GET /api/bigquery/projects/:projectId/datasets/:datasetId/ga4-export-status`
- `POST /api/bigquery/projects/:projectId/datasets/:datasetId/query-preview`
- `POST /api/bigquery/projects/:projectId/datasets/:datasetId/test-source-query`

## MOI Attribution Validation

The client-side tag now sends the attribution parameters described in the MOI
attribution document on the GA4 config call while preserving the sandbox test
signal `test_source=loclshop_test` on the `page_view` event.

Manual setup still required outside code:

- Create the event-scoped custom dimensions in GA4 UI
- Create the `path_depth` custom metric in GA4 UI
- Link GA4 to BigQuery with both Daily and Streaming export enabled

BigQuery export behavior to expect:

- `analytics_<property_id>` is one dataset per property
- `events_intraday_YYYYMMDD` receives streaming updates throughout the day
- `events_YYYYMMDD` is the stable daily export table
- The intraday table is removed after the daily table is finalized

## What to test

- Route change pageviews on Home, Pricing, and Contact
- CTA click events
- Newsletter form submission event
- Video play event
