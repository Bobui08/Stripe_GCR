# Dual Checkout Plan

## Goal

Support both Stripe Checkout flows in the same app with 2 clearly separated actions:

- `One-time payment`
- `Subscription`

The current code already uses `Checkout Session`, which is correct. The change here is UX and configuration clarity: instead of 1 generic button + 1 `STRIPE_PRICE_ID`, the app should expose 2 explicit paths and validate that each path uses the correct Stripe Price type.

## Current State

The current flow is centered around a single `priceId`:

- Env uses `STRIPE_PRICE_ID`
- UI shows 1 checkout button
- Backend retrieves the Stripe Price and auto-detects:
  - `one_time` -> `mode: 'payment'`
  - `recurring` -> `mode: 'subscription'`

Relevant files:

- `src/server/env/env.ts`
- `.env.example`
- `src/features/billing/components/checkout-card.tsx`
- `src/features/billing/components/checkout-workbench.tsx`
- `src/features/billing/schemas/create-checkout-session.schema.ts`
- `src/features/billing/server/billing.service.ts`
- `src/features/billing/actions/create-checkout-session.action.ts`
- `src/features/billing/types/billing-debug.ts`
- `src/app/api/stripe/checkout/route.ts`
- `docs/run-local.md`
- `docs/stripe-cloud-run.md`

## Target UX

On the billing screen, render 2 distinct actions instead of 1 generic action:

- `Pay one-time`
- `Start subscription`

Expected behavior:

- Each button calls the same internal checkout API.
- The request must include the selected checkout kind, for example:
  - `checkoutKind: 'one_time'`
  - `checkoutKind: 'subscription'`
- The server resolves the matching configured Price for that kind.
- The server validates the Stripe Price type before creating the session.
- The UI should show which flow was selected and which Price ID is being used.

## Recommended Design

### 1. Separate env vars by business intent

Replace the single generic Stripe Price env with 2 explicit env vars:

- `STRIPE_ONE_TIME_PRICE_ID`
- `STRIPE_SUBSCRIPTION_PRICE_ID`

Reason:

- A `Price` is what determines one-time vs recurring on Stripe.
- Two explicit env vars remove ambiguity.
- The UI can enable/disable each button independently.

Optional transition strategy:

- Keep `STRIPE_PRICE_ID` temporarily for backward compatibility.
- Prefer the new env vars in all UI and API paths.
- Remove the legacy env after the dual-button flow is stable.

Files to update:

- `.env.example`
- `src/server/env/env.ts`
- `docs/run-local.md`
- `docs/stripe-cloud-run.md`

### 2. Make the API explicit about checkout kind

Update the checkout request schema so the frontend states its intent directly.

Suggested request shape:

```json
{
  "checkoutKind": "one_time",
  "quantity": 1
}
```

or

```json
{
  "checkoutKind": "subscription",
  "quantity": 1
}
```

Do not rely on the frontend to send arbitrary `priceId` for the primary flow. The server should own the mapping:

- `one_time` -> `STRIPE_ONE_TIME_PRICE_ID`
- `subscription` -> `STRIPE_SUBSCRIPTION_PRICE_ID`

Reason:

- Prevents wrong or mixed Stripe Prices from being used by mistake.
- Keeps business rules on the server.
- Makes logs easier to read.

Files to update:

- `src/features/billing/schemas/create-checkout-session.schema.ts`
- `src/app/api/stripe/checkout/route.ts`
- `src/features/billing/actions/create-checkout-session.action.ts`

### 3. Validate the Price type on the server

Keep the current `stripe.prices.retrieve(priceId)` step, but change the rule:

- If checkout kind is `one_time`, the retrieved Stripe Price must be `one_time`
- If checkout kind is `subscription`, the retrieved Stripe Price must be `recurring`

If the configured Price does not match the expected kind, return a clear error instead of silently continuing.

Example mismatch cases:

- One-time button uses a recurring price
- Subscription button uses a one-time price

This is the key step that makes the 2-button UX trustworthy.

Files to update:

- `src/features/billing/server/billing.service.ts`

### 4. Keep one API endpoint, but improve response metadata

The existing route `/api/stripe/checkout` can stay.

Enhance the success response and debug snapshots with fields such as:

- `checkoutKind`
- `resolvedPriceId`
- `priceType`
- `mode`

This will make the workbench much easier to read when switching between the 2 flows.

Files to update:

- `src/features/billing/types/billing-debug.ts`
- `src/server/stripe/debug-store.ts`
- `src/app/api/stripe/checkout/route.ts`
- `src/features/billing/server/billing.service.ts`

### 5. Update the billing UI to show 2 distinct actions

The current workbench uses:

- one button
- one displayed Price ID
- one generic request preview

Change it to:

- one-time card or button group
- subscription card or button group
- per-flow config state
- per-flow request preview

Suggested UI behavior:

- Show 2 buttons side by side on desktop, stacked on mobile
- Label them clearly:
  - `Thanh toan 1 lan`
  - `Bat dau goi dang ky`
- If one env var is missing, disable only that button
- Show the mapped Price ID for each flow
- Show the selected flow in the latest API response summary

Files to update:

- `src/features/billing/components/checkout-card.tsx`
- `src/features/billing/components/checkout-workbench.tsx`

### 6. Improve webhook visibility for subscription events

The current webhook handling already tracks:

- `checkout.session.completed`
- `payment_intent.succeeded`

For the subscription button, it would be useful to also record at least one billing-specific event for debugging, for example:

- `invoice.paid`
- or `customer.subscription.created`

This is not strictly required for the initial button split, but it will make the subscription flow more legible in the dashboard timeline.

Files to update:

- `src/app/api/webhooks/stripe/route.ts`
- `src/features/billing/server/billing.service.ts`

## Proposed Data Model

Suggested internal enum:

```ts
type CheckoutKind = 'one_time' | 'subscription';
```

Suggested server-side mapping:

```ts
const stripePriceByKind = {
  one_time: env.STRIPE_ONE_TIME_PRICE_ID,
  subscription: env.STRIPE_SUBSCRIPTION_PRICE_ID,
};
```

Suggested resolved behavior:

- `one_time` -> expect Stripe `price.type === 'one_time'` -> create Checkout Session with `mode: 'payment'`
- `subscription` -> expect Stripe `price.type === 'recurring'` -> create Checkout Session with `mode: 'subscription'`

## Implementation Steps

1. Add 2 new env vars and wire them into env parsing.
2. Update docs and `.env.example`.
3. Extend the checkout request schema with `checkoutKind`.
4. Refactor checkout service to resolve Price by kind on the server.
5. Add strict validation between requested kind and Stripe `price.type`.
6. Expand debug payloads so the selected flow is visible.
7. Split the workbench UI into 2 explicit actions.
8. Add at least one subscription-specific webhook event to the debug timeline.
9. Verify both flows manually in Stripe Sandbox.

## Manual Test Plan

### One-time flow

- Set `STRIPE_ONE_TIME_PRICE_ID` to a Stripe one-time price
- Click `Thanh toan 1 lan`
- Confirm API response shows:
  - `checkoutKind: one_time`
  - `priceType: one_time`
  - `mode: payment`
- Complete Checkout
- Confirm webhook and return page show a successful payment flow

### Subscription flow

- Set `STRIPE_SUBSCRIPTION_PRICE_ID` to a Stripe recurring price
- Click `Bat dau goi dang ky`
- Confirm API response shows:
  - `checkoutKind: subscription`
  - `priceType: recurring`
  - `mode: subscription`
- Complete Checkout
- Confirm webhook timeline includes checkout completion and at least one subscription-relevant billing event

### Misconfiguration tests

- Set `STRIPE_ONE_TIME_PRICE_ID` to a recurring price and confirm the API rejects it
- Set `STRIPE_SUBSCRIPTION_PRICE_ID` to a one-time price and confirm the API rejects it
- Remove one env var and confirm only the corresponding button is disabled

## Risks

- If the app keeps accepting arbitrary `priceId` from the browser, the 2-button split can still be bypassed accidentally.
- Subscription flows can look "successful" at Checkout level even when the app lacks useful billing webhook visibility.
- Reusing the single current debug shape without `checkoutKind` will make the UI harder to interpret once 2 flows exist.

## Recommendation

Implement the dual-button version with server-owned Price mapping and strict Price-type validation.

That gives you:

- clear UX
- correct Stripe mode selection
- safer configuration
- easier debugging

This is a better long-term shape than keeping 1 generic button and relying on users to remember which Stripe Price is currently stored in env.
