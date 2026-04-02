# Stripe And Cloud Run Notes

## Stripe flow in this sandbox

- Billing UI lives at `/dashboard/billing`
- Checkout creation happens through a Server Action
- Stripe webhook receiver lives at `/api/webhooks/stripe`
- Webhook handling is routed into the `billing` feature service layer

## Cloud Run fit

This project uses `output: "standalone"` and includes a `Dockerfile` that runs on port `8080`, which matches common Cloud Run deployment expectations.

## Suggested deploy command

```bash
gcloud run deploy nextjs-stripe-sandbox \
  --source . \
  --region YOUR_REGION \
  --allow-unauthenticated
```

## Recommended env vars in Cloud Run

- `NEXT_PUBLIC_APP_URL`
- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`
- `STRIPE_PRICE_ID`

## Health checks

Use `/api/health` for a lightweight health endpoint.
