# tag-test

Simple React site for testing a GA4 tag across route changes and sample interactions.

## Setup

1. Install dependencies with `npm install`
2. Run `npm run dev`

The site now loads GA4 with measurement ID `G-VRPCLV3VX3` by default. If you want to override it later, add `.env` with `VITE_GA_MEASUREMENT_ID=...`.

## What to test

- Route change pageviews on Home, Pricing, and Contact
- CTA click events
- Newsletter form submission event
- Video play event
