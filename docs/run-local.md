# Run Local

## 1. Install dependencies

```bash
npm install
```

## 2. Create env file

```bash
cp .env.example .env.local
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env.local
```

## 3. Start development server

```bash
npm run dev
```

## 4. Open the app

- Home: `http://localhost:3000`
- Dashboard: `http://localhost:3000/dashboard`
- Billing: `http://localhost:3000/dashboard/billing`
- Health: `http://localhost:3000/api/health`

## Optional Stripe setup

Add these values to `.env.local` when ready:

- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`
- `STRIPE_ONE_TIME_PRICE_ID`
- `STRIPE_SUBSCRIPTION_PRICE_ID`
- `NEXT_PUBLIC_APP_URL`

Without Stripe env vars, the app still runs and the billing page shows configuration guidance.