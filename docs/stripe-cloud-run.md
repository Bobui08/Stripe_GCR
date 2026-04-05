# Stripe And Cloud Run Notes

## Stripe flow in this sandbox

- Billing UI lives at `/dashboard/billing`
- Checkout creation happens through the internal API route at `/api/stripe/checkout`
- The API accepts `checkoutKind` and maps it to a server-owned Stripe Price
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
- `STRIPE_ONE_TIME_PRICE_ID`
- `STRIPE_SUBSCRIPTION_PRICE_ID`

## Health checks

Use `/api/health` for a lightweight health endpoint.