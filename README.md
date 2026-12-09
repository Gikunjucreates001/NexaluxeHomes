# Nexaluxe Homes

A Next.js storefront foundation for Nexaluxe Homes, built from scratch in this workspace.

## Getting started

```bash
npm install
npm run dev
```

The first pass is a front-end prototype. Product details are limited to information observed on the existing public Nexaluxe catalogue. Checkout, live stock, delivery, and AI responses still need the client's verified data and service credentials before they can be connected.

## Vercel deployment

The `nexaluxe-homes` Vercel project uses this repository's `main` branch and Next.js auto-detection. The production build command is `npm run build` (`next build`) from the repository root.

Set these variables in Vercel for each environment that needs Supabase:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `NEXT_PUBLIC_SITE_URL` (the canonical public site URL, such as the production Vercel domain)

Keep secret keys in Vercel's encrypted environment variables. Never commit `.env.local`, service-role keys, or payment-provider credentials. A push to `main` should start a production deployment; a local CLI deployment can be run with `vercel deploy --prod`.
