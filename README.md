# tag-test

Simple React site for testing a GA4 tag across route changes and sample interactions.

## Setup

1. Install dependencies with `npm install`
2. Copy `.env.example` to `.env`
3. Add your Google OAuth credentials to `.env`
4. Run `npm run dev`

The site now loads GA4 with measurement ID `G-VRPCLV3VX3` by default. If you want to override it later, add `.env` with `VITE_GA_MEASUREMENT_ID=...`.

## GA4 OAuth Test

The `/ga4-connection-test` page now expects a local backend in this repo.

Required Google Cloud OAuth redirect URI:

`http://localhost:3001/api/google-analytics/oauth/callback`

For the separate BigQuery connection flow, also add:

`http://localhost:3001/api/bigquery/oauth/callback`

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

## What to test

- Route change pageviews on Home, Pricing, and Contact
- CTA click events
- Newsletter form submission event
- Video play event
