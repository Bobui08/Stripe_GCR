# Next.js Fullstack Stripe Sandbox

Generic Next.js fullstack starter built to test `Stripe` and `Google Cloud Run` integration inside a clean, scalable codebase.

## Stack

- Next.js App Router
- TypeScript strict mode
- Tailwind CSS v4
- Zod for boundary validation
- Stripe SDK for checkout + webhooks
- Dockerfile ready for Cloud Run

## Scripts

- `npm run dev`
- `npm run build`
- `npm run start`
- `npm run lint`
- `npm run typecheck`
- `npm run format`

## Local run

1. Copy `.env.example` to `.env.local`
2. Install dependencies
3. Run `npm run dev`
4. Open `http://localhost:3000`

## Important routes

- `/`: project overview
- `/dashboard`: internal sandbox dashboard
- `/dashboard/billing`: Stripe Checkout workbench with API response + webhook timeline
- `/api/stripe/checkout`: local API route that creates Checkout Sessions
- `/api/stripe/debug`: local debug state for the billing inspector UI
- `/api/health`: health endpoint for Cloud Run checks
- `/api/webhooks/stripe`: Stripe webhook endpoint

## Architecture docs

- [Architecture](./docs/architecture.md)
- [Reference Sources](./docs/references.md)
- [Run Local](./docs/run-local.md)
- [Stripe + Cloud Run Notes](./docs/stripe-cloud-run.md)
